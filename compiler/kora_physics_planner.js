'use strict';

// ============================================================================
// COMPILER/KORA_PHYSICS_PLANNER.JS — Planificador Simbólico-Neuronal Multi-Paso
// PhasorLang v2 / Kora-Brain v2 [Ajuste #1 + Física Grado 3 Bachillerato]
//
//   1. Extractor de Magnitudes Físicas con Unidades SI:
//      número (+ notación científica 1.6e-19 / 2x10^6) + unidad (kg, N, m/s²,
//      km, cm, µC, Hz, K, °, Wb, espiras...) + rol semántico por contexto
//      ("radio" → r, "altura" → h, "periodo" → T, "reposo" → v0 = 0 ...).
//   2. Planificador por Encadenamiento de Fórmulas (Grafo SoA Zero-GC):
//      tabla de 25 fórmulas (salida, máscara de entradas, banderas físicas)
//      en Int8Array/Int32Array; el motor deduce variables intermedias
//      (F=ma → MRUA → Ek …) y reconstruye solo los pasos necesarios por
//      retroceso de dependencias. Núcleo numérico con 0.0 B de Heap.
//   3. Honestidad Radical: si faltan datos, NO inventa valores: responde
//      [NO LO SÉ · Datos insuficientes] indicando qué magnitudes faltan.
//   4. Resolutor Exacto Física Grado 3: gravitación, órbitas y escape,
//      MCU/centrípeta, resorte y péndulo, decibeles, Doppler, Snell, lentes,
//      primera ley, Carnot, Coulomb, Lorentz, Faraday y transformadores.
// ============================================================================

const PHYS_G = 9.81;
const PHYS_GRAV_G = 6.674e-11;
const PHYS_K_COULOMB = 8.99e9;
const PHYS_SOUND_V = 343;
const PHYS_TWO_PI = 2 * Math.PI;
const PHYS_C = 299792458;             // Velocidad de la luz en el vacío (m/s)
const PHYS_H_PLANCK = 6.62607015e-34; // Constante de Planck (J·s)
const PHYS_HBAR = PHYS_H_PLANCK / PHYS_TWO_PI;
const PHYS_EV_J = 1.602176634e-19;    // 1 eV en Joules
const PHYS_M_ELECTRON = 9.1093837e-31;
const PHYS_H0_HUBBLE = 70.0;          // km/s/Mpc (valor estándar escolar)

const PHYS_BODIES = {
  tierra: { M: 5.972e24, R: 6.371e6, label: 'la Tierra' },
  luna: { M: 7.342e22, R: 1.7374e6, label: 'la Luna' },
  marte: { M: 6.417e23, R: 3.3895e6, label: 'Marte' },
  sol: { M: 1.989e30, R: 6.957e8, label: 'el Sol' }
};

// ---- Tabla de unidades (orden: más específicas primero) ----
const PHYS_UNITS = [
  ['m/s2', 'accel', 1], ['m/s^2', 'accel', 1], ['m/s²', 'accel', 1],
  ['km/h', 'vel', 1 / 3.6], ['km/s', 'vel', 1000], ['m/s', 'vel', 1],
  ['w/m2', 'intensity', 1], ['w/m^2', 'intensity', 1], ['w/m²', 'intensity', 1],
  ['n/m', 'kspring', 1],
  ['μc', 'charge', 1e-6], ['uc', 'charge', 1e-6], ['nc', 'charge', 1e-9], ['mc', 'charge', 1e-3],
  ['°c', 'tempC', 1], ['grados celsius', 'tempC', 1], ['celsius', 'tempC', 1],
  ['kelvin', 'tempK', 1],
  ['espiras', 'turns', 1], ['vueltas', 'turns', 1],
  ['grados', 'angle', 1], ['°', 'angle', 1],
  ['khz', 'freq', 1e3], ['mhz', 'freq', 1e6], ['ghz', 'freq', 1e9], ['thz', 'freq', 1e12], ['hz', 'freq', 1],
  ['mev', 'ev', 1e6], ['kev', 'ev', 1e3], ['ev', 'ev', 1],
  ['mpc', 'mpc', 1],
  ['anos', 'year', 1], ['ano', 'year', 1], ['dias', 'day', 1], ['dia', 'day', 1],
  ['km', 'len', 1e3], ['cm', 'len', 1e-2], ['mm', 'len', 1e-3], ['nm', 'len', 1e-9], ['pm', 'len', 1e-12],
  ['kg', 'mass', 1], ['kn', 'force', 1e3], ['kj', 'energy', 1e3], ['kw', 'power', 1e3],
  ['wb', 'flux', 1], ['ohm', 'ohm', 1], ['ω', 'ohm', 1],
  ['min', 'time', 60],
  ['m', 'len', 1], ['g', 'mass', 1e-3], ['n', 'force', 1], ['j', 'energy', 1],
  ['w', 'power', 1], ['v', 'volt', 1], ['k', 'tempK', 1], ['t', 'tesla', 1],
  ['c', 'charge', 1], ['s', 'time', 1], ['h', 'time', 3600]
];

function physEscapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}

const PHYS_UNIT_LOOKUP = new Map(PHYS_UNITS.map(u => [u[0], u]));
const PHYS_QTY_RE_SRC =
  '(-?\\d+(?:[.,]\\d+)?)(?:\\s*(?:e|x\\s*10\\s*\\^|×\\s*10\\s*\\^|\\*\\s*10\\s*\\^)\\s*([-+]?\\d+))?' +
  '(?:\\s*(' + PHYS_UNITS.map(u => physEscapeRe(u[0])).join('|') + ')(?![a-z0-9]))?';

const PHYS_DIGIT_WORDS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];

function physNormalize(q) {
  return String(q || '')
    .toLowerCase()
    .replace(/\u00b5/g, 'μ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// ---- Variables del Planificador (índices de bit en una máscara de 32 bits) ----
const PV_NAMES = ['m', 'F', 'a', 'v0', 'vf', 'v', 't', 'd', 'h', 'Ek', 'Ep', 'W', 'P', 'p', 'r', 'T', 'f', 'omega', 'Fc', 'ac', 'M', 'k', 'L'];
const PV_N = PV_NAMES.length;
const PV = {};
for (let i = 0; i < PV_N; i++) PV[PV_NAMES[i]] = i;

const PV_UNITS = ['kg', 'N', 'm/s²', 'm/s', 'm/s', 'm/s', 's', 'm', 'm', 'J', 'J', 'J', 'W', 'kg·m/s', 'm', 's', 'Hz', 'rad/s', 'N', 'm/s²', 'kg', 'N/m', 'm'];
const PV_LABELS = [
  'masa', 'fuerza', 'aceleración', 'velocidad inicial', 'velocidad final', 'velocidad', 'tiempo',
  'distancia', 'altura', 'energía cinética', 'energía potencial', 'trabajo', 'potencia', 'momento lineal',
  'radio', 'periodo', 'frecuencia', 'velocidad angular', 'fuerza centrípeta', 'aceleración centrípeta',
  'masa del astro central', 'constante elástica', 'longitud del péndulo'
];

const FLAG_FALL = 1;
const FLAG_LIFT = 2;
const FLAG_ORBIT = 4;

function pvMask(names) {
  let m = 0;
  for (const n of names) m |= (1 << PV[n]);
  return m;
}

// ---- Grafo de Fórmulas SoA: [salida, entradas, bandera, expresión legible] ----
const PF_DEFS = [
  ['a', ['F', 'm'], 0, 'a = F / m'],
  ['F', ['m', 'a'], 0, 'F = m · a'],
  ['a', ['vf', 'v0', 't'], 0, 'a = (vf − v0) / t'],
  ['vf', ['v0', 'a', 't'], 0, 'vf = v0 + a · t'],
  ['d', ['v0', 'a', 't'], 0, 'd = v0 · t + ½ · a · t²'],
  ['d', ['h'], FLAG_FALL, 'd = h (caída libre)'],
  ['vf', ['v0', 'a', 'd'], 0, 'vf = √(v0² + 2 · a · d)'],
  ['t', ['vf', 'v0', 'a'], 0, 't = (vf − v0) / a'],
  ['v', ['vf'], 0, 'v = vf'],
  ['Ek', ['m', 'v'], 0, 'Ek = ½ · m · v²'],
  ['Ep', ['m', 'h'], 0, 'Ep = m · g · h'],
  ['W', ['F', 'd'], 0, 'W = F · d'],
  ['W', ['Ep'], FLAG_LIFT, 'W = Ep (trabajo contra la gravedad)'],
  ['P', ['W', 't'], 0, 'P = W / t'],
  ['p', ['m', 'v'], 0, 'p = m · v'],
  ['v', ['M', 'r'], FLAG_ORBIT, 'v = √(G · M / r)'],
  ['v', ['r', 'T'], 0, 'v = 2π · r / T'],
  ['T', ['r', 'v'], 0, 'T = 2π · r / v'],
  ['omega', ['T'], 0, 'ω = 2π / T'],
  ['f', ['T'], 0, 'f = 1 / T'],
  ['T', ['f'], 0, 'T = 1 / f'],
  ['ac', ['v', 'r'], 0, 'a_c = v² / r'],
  ['Fc', ['m', 'v', 'r'], 0, 'F_c = m · v² / r'],
  ['T', ['m', 'k'], 0, 'T = 2π · √(m / k)'],
  ['T', ['L'], 0, 'T = 2π · √(L / g)']
];
const PF_N = PF_DEFS.length;
const PF_OUT = new Int8Array(PF_N);
const PF_IN = new Int32Array(PF_N);
const PF_FLAG = new Int32Array(PF_N);
for (let i = 0; i < PF_N; i++) {
  PF_OUT[i] = PV[PF_DEFS[i][0]];
  PF_IN[i] = pvMask(PF_DEFS[i][1]);
  PF_FLAG[i] = PF_DEFS[i][2];
}

/**
 * Aplica la fórmula `fi` escribiendo el resultado en V[out] (Zero-GC, sin cierres).
 * Retorna false si el dominio es inválido (división por cero, raíz negativa, no finito).
 */
function physApplyFormula(fi, V) {
  let r = 0.0;
  switch (fi) {
    case 0: if (V[0] === 0) return false; r = V[1] / V[0]; break;
    case 1: r = V[0] * V[2]; break;
    case 2: if (V[6] === 0) return false; r = (V[4] - V[3]) / V[6]; break;
    case 3: r = V[3] + V[2] * V[6]; break;
    case 4: r = V[3] * V[6] + 0.5 * V[2] * V[6] * V[6]; break;
    case 5: r = V[8]; break;
    case 6: { const s = V[3] * V[3] + 2.0 * V[2] * V[7]; if (s < 0) return false; r = Math.sqrt(s); break; }
    case 7: if (V[2] === 0) return false; r = (V[4] - V[3]) / V[2]; if (r < 0) return false; break;
    case 8: r = V[4]; break;
    case 9: r = 0.5 * V[0] * V[5] * V[5]; break;
    case 10: r = V[0] * PHYS_G * V[8]; break;
    case 11: r = V[1] * V[7]; break;
    case 12: r = V[10]; break;
    case 13: if (V[6] === 0) return false; r = V[11] / V[6]; break;
    case 14: r = V[0] * V[5]; break;
    case 15: if (V[14] <= 0) return false; r = Math.sqrt((PHYS_GRAV_G * V[20]) / V[14]); break;
    case 16: if (V[15] === 0) return false; r = (PHYS_TWO_PI * V[14]) / V[15]; break;
    case 17: if (V[5] === 0) return false; r = (PHYS_TWO_PI * V[14]) / V[5]; break;
    case 18: if (V[15] === 0) return false; r = PHYS_TWO_PI / V[15]; break;
    case 19: if (V[15] === 0) return false; r = 1.0 / V[15]; break;
    case 20: if (V[16] === 0) return false; r = 1.0 / V[16]; break;
    case 21: if (V[14] === 0) return false; r = (V[5] * V[5]) / V[14]; break;
    case 22: if (V[14] === 0) return false; r = (V[0] * V[5] * V[5]) / V[14]; break;
    case 23: if (V[21] <= 0 || V[0] < 0) return false; r = PHYS_TWO_PI * Math.sqrt(V[0] / V[21]); break;
    case 24: if (V[22] < 0) return false; r = PHYS_TWO_PI * Math.sqrt(V[22] / PHYS_G); break;
    default: return false;
  }
  if (r !== r || r === Infinity || r === -Infinity) return false;
  V[PF_OUT[fi]] = r;
  return true;
}

/**
 * Núcleo Zero-GC: encadenamiento hacia adelante hasta alcanzar `targetIdx`.
 * producer[v] = índice de fórmula que dedujo v (-2 = dato dado, -1 = desconocido).
 * Retorna la máscara final de variables conocidas.
 */
function physForwardChainZeroGC(knownMask, flags, V, producer, targetIdx) {
  let mask = knownMask | 0;
  let changed = true;
  let guard = 0;
  while (changed && guard < 40) {
    changed = false;
    guard++;
    if ((mask >>> targetIdx) & 1) break;
    for (let fi = 0; fi < PF_N; fi++) {
      const o = PF_OUT[fi];
      if ((mask >>> o) & 1) continue;
      const need = PF_IN[fi];
      if ((mask & need) !== need) continue;
      const fl = PF_FLAG[fi];
      if ((flags & fl) !== fl) continue;
      if (!physApplyFormula(fi, V)) continue;
      mask |= (1 << o);
      producer[o] = fi;
      changed = true;
    }
  }
  return mask;
}

/**
 * Retroceso de dependencias (post-orden): escribe en outSteps solo las fórmulas necesarias.
 * state[0] = número de pasos, state[1] = máscara de variables visitadas. Zero-GC.
 */
function physCollectStepsZeroGC(v, producer, outSteps, state) {
  if ((state[1] >>> v) & 1) return;
  state[1] |= (1 << v);
  const fi = producer[v];
  if (fi < 0) return;
  const need = PF_IN[fi];
  for (let u = 0; u < PV_N; u++) {
    if ((need >>> u) & 1) physCollectStepsZeroGC(u, producer, outSteps, state);
  }
  outSteps[state[0]++] = fi;
}

/**
 * Resolución numérica pura del plan (benchmarkable, 0.0 B Heap/iter):
 * reinicia buffers preasignados, encadena fórmulas y recoge los pasos.
 * Retorna el número de pasos (0 si el objetivo no es alcanzable).
 */
function physSolvePlanZeroGC(givenMask, flags, givenVals, targetIdx, V, producer, outSteps, state) {
  for (let i = 0; i < PV_N; i++) {
    V[i] = givenVals[i];
    producer[i] = ((givenMask >>> i) & 1) ? -2 : -1;
  }
  const mask = physForwardChainZeroGC(givenMask, flags, V, producer, targetIdx);
  if (((mask >>> targetIdx) & 1) === 0) return 0;
  state[0] = 0;
  state[1] = 0;
  physCollectStepsZeroGC(targetIdx, producer, outSteps, state);
  return state[0];
}

// ---- Extracción de magnitudes con rol semántico por contexto ----
const PHYS_LEN_KEYS = [
  [/radio/g, 'r'], [/altura|alto|eleva|levanta|profundidad/g, 'h'], [/longitud de onda|lambda/g, 'lam'],
  [/longitud|largo|hilo|cuerda/g, 'L'], [/focal/g, 'fl'], [/objeto/g, 'do'], [/imagen/g, 'di'],
  [/distancia|recorre|separad|desplaza/g, 'd']
];
const PHYS_VEL_KEYS = [
  [/inicial|reposo|parte con|lanza|dispara/g, 'v0'], [/final|alcanza|llega a|hasta/g, 'vf']
];
const PHYS_TIME_KEYS = [[/periodo/g, 'T']];
const PHYS_MASS_KEYS = [[/tierra|planeta|astro|central/g, 'M']];
const PHYS_ENERGY_KEYS = [[/cinetica/g, 'Ek'], [/potencial/g, 'Ep'], [/trabajo/g, 'W'], [/calor/g, 'Q']];

function physNearestKeyBefore(text, table) {
  let bestKey = null;
  let bestPos = -1;
  for (let i = 0; i < table.length; i++) {
    const re = table[i][0];
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      const end = m.index + m[0].length;
      if (end > bestPos) { bestPos = end; bestKey = table[i][1]; }
    }
  }
  return bestKey;
}

function physNearestKeyAfter(text, table) {
  let bestKey = null;
  let bestPos = 1e9;
  for (let i = 0; i < table.length; i++) {
    const re = table[i][0];
    re.lastIndex = 0;
    const m = re.exec(text);
    if (m && m.index < bestPos) { bestPos = m.index; bestKey = table[i][1]; }
  }
  return bestKey;
}

function physClassifyKey(dim, before, after) {
  switch (dim) {
    case 'len': return physNearestKeyBefore(before, PHYS_LEN_KEYS) || physNearestKeyAfter(after, PHYS_LEN_KEYS) || 'd';
    case 'vel': return physNearestKeyBefore(before.slice(-22), PHYS_VEL_KEYS) || 'v';
    case 'time': return physNearestKeyBefore(before.slice(-22), PHYS_TIME_KEYS) || 't';
    case 'mass': return physNearestKeyBefore(before.slice(-14), PHYS_MASS_KEYS) || 'm';
    case 'energy': return physNearestKeyAfter(after, PHYS_ENERGY_KEYS) || physNearestKeyBefore(before.slice(-18), PHYS_ENERGY_KEYS) || 'E';
    case 'force': return 'F';
    case 'accel': return 'a';
    case 'power': return 'P';
    case 'freq': return 'f';
    case 'kspring': return 'k';
    default: return dim;
  }
}

/**
 * Extrae todas las magnitudes físicas del enunciado convertidas a SI.
 * Retorna { norm, items: [{ val, rawVal, unit, scale, dim, key }], flags, body }.
 */
function extractPhysicsQuantities(question) {
  const norm = physNormalize(question);
  // Proteger subíndices de símbolos (v0, n1, n2, m1, q2, t1...) para que no se lean como números
  const prepared = norm
    .replace(/\bv0\b/g, 'vinicial')
    .replace(/(^|[^a-z\/^])([nmqtfrd])([0-9])\b/g, (_, p, l, dgt) => p + l + PHYS_DIGIT_WORDS[Number(dgt)]);
  const re = new RegExp(PHYS_QTY_RE_SRC, 'g');
  const items = [];
  let m;
  while ((m = re.exec(prepared)) !== null) {
    if (m[0].length === 0) { re.lastIndex++; continue; }
    const prevCh = m.index > 0 ? prepared[m.index - 1] : ' ';
    if (/[a-z]/.test(prevCh)) continue;
    let base = parseFloat(m[1].replace(',', '.'));
    if (!isFinite(base)) continue;
    if (m[2] !== undefined) base *= Math.pow(10, parseInt(m[2], 10));
    const unitStr = m[3] || '';
    const u = unitStr ? PHYS_UNIT_LOOKUP.get(unitStr) : null;
    let dim = u ? u[1] : 'num';
    const scale = u ? u[2] : 1;
    let val = base * scale;
    if (dim === 'tempC') { val = base + 273.15; dim = 'temp'; }
    else if (dim === 'tempK') { dim = 'temp'; }
    const before = prepared.slice(Math.max(0, m.index - 30), m.index);
    const after = prepared.slice(m.index + m[0].length, m.index + m[0].length + 16);
    const key = physClassifyKey(dim, before, after);
    items.push({ val, rawVal: base, unit: unitStr, scale, dim, key });
  }

  let flags = 0;
  if (/deja caer|dejar caer|se suelta|soltar|\bcae\b|\bcaer\b|caida libre|llega al suelo/.test(prepared)) flags |= FLAG_FALL;
  if (/\beleva|\blevanta|\bsube\b|\bsubir\b|\belevar|\biza\b/.test(prepared)) flags |= FLAG_LIFT;
  if (/orbita|satelite|orbital/.test(prepared)) flags |= FLAG_ORBIT;
  const rest = /reposo|deja caer|dejar caer|se suelta/.test(prepared);
  let body = null;
  for (const bk of Object.keys(PHYS_BODIES)) {
    if (new RegExp('\\b' + bk + '\\b').test(prepared)) { body = bk; break; }
  }
  return { norm: prepared, items, flags, rest, body };
}

const PHYS_TARGETS = [
  [/energia cinetica/, 'Ek'], [/energia potencial/, 'Ep'], [/fuerza centripeta/, 'Fc'], [/aceleracion centripeta/, 'ac'],
  [/velocidad angular/, 'omega'],
  [/velocidad final|con que velocidad|velocidad llega|velocidad al llegar|velocidad alcanza|llega al suelo/, 'vf'],
  [/momento lineal|cantidad de movimiento/, 'p'], [/potencia/, 'P'], [/trabajo/, 'W'],
  [/periodo/, 'T'], [/frecuencia/, 'f'], [/velocidad orbital|rapidez orbital|velocidad tangencial|velocidad|rapidez/, 'v'],
  [/distancia|recorre|desplazamiento/, 'd'], [/altura/, 'h'], [/aceleracion/, 'a'], [/fuerza/, 'F'],
  [/tiempo|tarda|cuanto dura/, 't']
];

function physDetectTarget(norm) {
  const cueRe = /(¿|calcula|calcular|halla|hallar|determina|encuentra|cual es|cuanto|cuanta|\bque\b)/g;
  let last = -1;
  let m;
  while ((m = cueRe.exec(norm)) !== null) last = m.index + m[0].length;
  const phrase = last >= 0 ? norm.slice(last) : norm;
  for (let i = 0; i < PHYS_TARGETS.length; i++) {
    if (PHYS_TARGETS[i][0].test(phrase)) return PHYS_TARGETS[i][1];
  }
  return null;
}

function fmtPhys(x) {
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax < 1e-3 || ax >= 1e7) return Number(x.toPrecision(5)).toExponential();
  return Number(x.toFixed(4)).toString();
}

// Buffers preasignados del planificador (reutilizados en cada consulta)
const _planV = new Float64Array(32);
const _planGiven = new Float64Array(32);
const _planProducer = new Int8Array(32);
const _planSteps = new Int8Array(32);
const _planState = new Int32Array(2);

/**
 * Planificador Multi-Paso completo: texto → magnitudes → plan → explicación paso a paso.
 * Retorna { ok, steps, answer, target, value } | { insufficient, answer, missing } | null.
 */
function planMultiStepPhysics(question) {
  const ext = extractPhysicsQuantities(question);
  const targetName = physDetectTarget(ext.norm);
  if (!targetName) return null;
  const targetIdx = PV[targetName];

  let givenMask = 0;
  let dupConflict = false;
  for (let i = 0; i < PV_N; i++) _planGiven[i] = 0;
  const assumptions = [];
  let plannerItems = 0;
  for (const it of ext.items) {
    const vi = PV[it.key];
    if (vi === undefined) continue;
    plannerItems++;
    if ((givenMask >>> vi) & 1) {
      if (_planGiven[vi] !== it.val) dupConflict = true;
      continue;
    }
    givenMask |= (1 << vi);
    _planGiven[vi] = it.val;
  }
  if (dupConflict) return null;
  if ((givenMask >>> targetIdx) & 1) return null;

  if (ext.rest && !((givenMask >>> PV.v0) & 1)) {
    givenMask |= (1 << PV.v0); _planGiven[PV.v0] = 0;
    assumptions.push('v0 = 0 m/s (parte del reposo)');
  }
  if ((ext.flags & FLAG_FALL) && !((givenMask >>> PV.a) & 1)) {
    givenMask |= (1 << PV.a); _planGiven[PV.a] = PHYS_G;
    assumptions.push('a = g = 9.81 m/s² (caída libre, sin rozamiento del aire)');
    if (!((givenMask >>> PV.v0) & 1)) {
      givenMask |= (1 << PV.v0); _planGiven[PV.v0] = 0;
      assumptions.push('v0 = 0 m/s (se deja caer)');
    }
  }
  if ((ext.flags & FLAG_ORBIT) && !((givenMask >>> PV.M) & 1)) {
    const bk = ext.body || 'tierra';
    givenMask |= (1 << PV.M); _planGiven[PV.M] = PHYS_BODIES[bk].M;
    assumptions.push(`M = ${fmtPhys(PHYS_BODIES[bk].M)} kg (masa de ${PHYS_BODIES[bk].label}), G = 6.674e-11 N·m²/kg²`);
  }

  const nSteps = physSolvePlanZeroGC(givenMask, ext.flags, _planGiven, targetIdx, _planV, _planProducer, _planSteps, _planState);
  if (nSteps === 0) {
    if (plannerItems === 0) return null;
    const missing = new Set();
    for (let fi = 0; fi < PF_N; fi++) {
      if (PF_OUT[fi] !== targetIdx) continue;
      for (let u = 0; u < PV_N; u++) {
        if (((PF_IN[fi] >>> u) & 1) && !((givenMask >>> u) & 1)) missing.add(PV_LABELS[u] + ' (' + PV_NAMES[u] + ')');
      }
    }
    const missList = Array.from(missing).slice(0, 4);
    return {
      ok: false,
      insufficient: true,
      target: targetName,
      missing: missList,
      answer: `[NO LO SÉ · Datos insuficientes] Para calcular la ${PV_LABELS[targetIdx]} (${targetName}) no tengo datos suficientes y no voy a inventar valores. Me falta al menos una de estas magnitudes: ${missList.join(', ')}. Si me las das, encadeno las fórmulas paso a paso.`
    };
  }

  const lines = [];
  const givenList = [];
  for (let i = 0; i < PV_N; i++) {
    if ((givenMask >>> i) & 1) givenList.push(`${PV_NAMES[i]} = ${fmtPhys(_planGiven[i])} ${PV_UNITS[i]}`);
  }
  for (let s = 0; s < nSteps; s++) {
    const fi = _planSteps[s];
    const o = PF_OUT[fi];
    lines.push(`${s + 1}) ${PV_LABELS[o]}: ${PF_DEFS[fi][3]} = **${fmtPhys(_planV[o])} ${PV_UNITS[o]}**`);
  }
  const value = _planV[targetIdx];
  let extra = '';
  if (targetName === 'T' && value >= 120) extra = ` (≈ ${fmtPhys(value / 60)} min)`;
  const answer =
    `[VERIFICADO · Planificador Multi-Paso G3] Datos: ${givenList.join(', ')}.` +
    (assumptions.length ? `\nSupuestos físicos: ${assumptions.join('; ')}.` : '') +
    `\nPlan encadenado de ${nSteps} paso${nSteps > 1 ? 's' : ''}:\n` + lines.join('\n') +
    `\n✅ Resultado: **${PV_LABELS[targetIdx]} ${targetName} = ${fmtPhys(value)} ${PV_UNITS[targetIdx]}**${extra}.`;
  return { ok: true, steps: nSteps, target: targetName, value, answer };
}

// ---- Resolutor Exacto Física Grado 3 (Bachillerato) ----
function physPick(items, dim, key) {
  for (const it of items) if (it.dim === dim && (!key || it.key === key)) return it;
  return null;
}
function physAll(items, dim) {
  return items.filter(it => it.dim === dim);
}

function solveGrade3PhysicsProblem(question) {
  const ext = extractPhysicsQuantities(question);
  const t = ext.norm;
  const items = ext.items;
  if (!/[a-z]/.test(t)) return null;
  const nums = physAll(items, 'num');
  const bodyKey = ext.body || 'tierra';
  const body = PHYS_BODIES[bodyKey];

  // 1. Velocidad de escape (solo si pide cálculo numérico o da datos, no preguntas conceptuales "cómo funciona/qué es")
  if (/velocidad de escape/.test(t) && (items.length > 0 || /(calcula|cual es|cuanto|halla|determina)/.test(t)) && !/(como funciona|explica|que es la velocidad de escape)/.test(t)) {
    const mItem = physPick(items, 'mass');
    const rItem = physPick(items, 'len');
    const M = mItem ? mItem.val : body.M;
    const R = rItem ? rItem.val : body.R;
    const vEsc = Math.sqrt((2 * PHYS_GRAV_G * M) / R);
    return `[VERIFICADO · Física G3 U2] Velocidad de escape (M = ${fmtPhys(M)} kg, R = ${fmtPhys(R)} m${mItem ? '' : ', ' + body.label}): v_esc = √(2·G·M/R) = **${fmtPhys(vEsc)} m/s** (≈ ${fmtPhys(vEsc / 1000)} km/s).`;
  }

  // 2. Velocidad orbital y periodo de un satélite (órbita circular)
  if ((ext.flags & FLAG_ORBIT) && /velocidad|rapidez/.test(t)) {
    const rItem = physPick(items, 'len');
    if (rItem) {
      const mItem = physPick(items, 'mass', 'M');
      const M = mItem ? mItem.val : body.M;
      const v = Math.sqrt((PHYS_GRAV_G * M) / rItem.val);
      const T = (PHYS_TWO_PI * rItem.val) / v;
      return `[VERIFICADO · Física G3 U2] Órbita circular alrededor de ${mItem ? 'un astro de ' + fmtPhys(M) + ' kg' : body.label} (r = ${fmtPhys(rItem.val)} m):\n• Velocidad orbital: v = √(G·M/r) = **${fmtPhys(v)} m/s** (≈ ${fmtPhys(v / 1000)} km/s)\n• Periodo: T = 2π·r/v = **${fmtPhys(T)} s** (≈ ${fmtPhys(T / 60)} min).`;
    }
  }

  // 3. Gravitación Universal entre dos masas
  if (/gravitacion|gravitatoria|gravitacional|atraccion gravit/.test(t)) {
    const masses = physAll(items, 'mass');
    const rItem = physPick(items, 'len');
    if (masses.length >= 2 && rItem && rItem.val > 0) {
      const F = (PHYS_GRAV_G * masses[0].val * masses[1].val) / (rItem.val * rItem.val);
      return `[VERIFICADO · Física G3 U2] Ley de Gravitación Universal: F = G·m1·m2/r² = 6.674e-11 × ${fmtPhys(masses[0].val)} × ${fmtPhys(masses[1].val)} / (${fmtPhys(rItem.val)})² = **${fmtPhys(F)} N**.`;
    }
  }

  // 4. Péndulo simple
  if (/pendulo/.test(t)) {
    const lItem = physPick(items, 'len');
    if (lItem && lItem.val > 0) {
      const T = PHYS_TWO_PI * Math.sqrt(lItem.val / PHYS_G);
      return `[VERIFICADO · Física G3 U3] Péndulo simple (L = ${fmtPhys(lItem.val)} m, g = 9.81 m/s²): T = 2π·√(L/g) = **${fmtPhys(T)} s** · frecuencia f = 1/T = **${fmtPhys(1 / T)} Hz** (oscilaciones pequeñas).`;
    }
  }

  // 5. Resorte (Ley de Hooke y MAS)
  if (/resorte|muelle|hooke/.test(t)) {
    const kItem = physPick(items, 'kspring');
    const mItem = physPick(items, 'mass');
    const xItem = physPick(items, 'len');
    if (kItem && mItem && kItem.val > 0) {
      const T = PHYS_TWO_PI * Math.sqrt(mItem.val / kItem.val);
      const w = Math.sqrt(kItem.val / mItem.val);
      return `[VERIFICADO · Física G3 U3] Sistema masa-resorte (m = ${fmtPhys(mItem.val)} kg, k = ${fmtPhys(kItem.val)} N/m): T = 2π·√(m/k) = **${fmtPhys(T)} s** · ω = √(k/m) = **${fmtPhys(w)} rad/s**.`;
    }
    if (kItem && xItem) {
      const F = kItem.val * xItem.val;
      return `[VERIFICADO · Física G3 U3] Ley de Hooke: |F| = k·x = ${fmtPhys(kItem.val)} N/m × ${fmtPhys(xItem.val)} m = **${fmtPhys(F)} N** (fuerza restauradora opuesta al estiramiento).`;
    }
  }

  // 6. Dinámica circular (fuerza y aceleración centrípeta)
  if (/centripeta/.test(t)) {
    const vItem = physPick(items, 'vel');
    const rItem = physPick(items, 'len');
    const mItem = physPick(items, 'mass');
    if (vItem && rItem && rItem.val > 0) {
      const ac = (vItem.val * vItem.val) / rItem.val;
      if (mItem) {
        return `[VERIFICADO · Física G3 U1] Dinámica circular (m = ${fmtPhys(mItem.val)} kg, v = ${fmtPhys(vItem.val)} m/s, r = ${fmtPhys(rItem.val)} m):\n• Aceleración centrípeta: a_c = v²/r = **${fmtPhys(ac)} m/s²**\n• Fuerza centrípeta: F_c = m·v²/r = **${fmtPhys(mItem.val * ac)} N**.`;
      }
      return `[VERIFICADO · Física G3 U1] Aceleración centrípeta: a_c = v²/r = ${fmtPhys(vItem.val)}² / ${fmtPhys(rItem.val)} = **${fmtPhys(ac)} m/s²**.`;
    }
  }

  // 7. MCU (periodo → ω, f, v)
  if (/\bmcu\b|circular uniforme|velocidad angular/.test(t)) {
    const TItem = physPick(items, 'time');
    if (TItem && TItem.val > 0) {
      const w = PHYS_TWO_PI / TItem.val;
      const rItem = physPick(items, 'len');
      return `[VERIFICADO · Física G3 U1] MCU (T = ${fmtPhys(TItem.val)} s): ω = 2π/T = **${fmtPhys(w)} rad/s** · f = 1/T = **${fmtPhys(1 / TItem.val)} Hz**` +
        (rItem ? ` · v = ω·r = **${fmtPhys(w * rItem.val)} m/s**.` : '.');
    }
  }

  // 8. Nivel de intensidad sonora (decibeles)
  if (/decibel|nivel de intensidad|\bdb\b/.test(t)) {
    const iItem = physPick(items, 'intensity') || physPick(items, 'power') || nums[0];
    if (iItem && iItem.val > 0) {
      const beta = 10 * Math.log10(iItem.val / 1e-12);
      return `[VERIFICADO · Física G3 U4] Nivel de intensidad: β = 10·log10(I/I0) = 10·log10(${fmtPhys(iItem.val)} / 1e-12) = **${fmtPhys(beta)} dB**.`;
    }
  }

  // 9. Efecto Doppler (fuente en movimiento, sonido en aire a 343 m/s)
  if (/doppler|sirena|ambulancia|bocina|claxon/.test(t)) {
    const fItem = physPick(items, 'freq');
    const vItem = physPick(items, 'vel');
    if (fItem && vItem && vItem.val < PHYS_SOUND_V) {
      const receding = /aleja/.test(t);
      const fp = receding
        ? fItem.val * PHYS_SOUND_V / (PHYS_SOUND_V + vItem.val)
        : fItem.val * PHYS_SOUND_V / (PHYS_SOUND_V - vItem.val);
      return `[VERIFICADO · Física G3 U4] Efecto Doppler (fuente ${receding ? 'alejándose' : 'acercándose'} a ${fmtPhys(vItem.val)} m/s, v_sonido = 343 m/s): f' = f·v/(v ${receding ? '+' : '−'} v_f) = ${fmtPhys(fItem.val)} × 343 / ${fmtPhys(receding ? PHYS_SOUND_V + vItem.val : PHYS_SOUND_V - vItem.val)} = **${fmtPhys(fp)} Hz** (${receding ? 'más grave' : 'más agudo'}).`;
    }
  }

  // 10. Ley de Snell
  if (/snell|refraccion|indice de refraccion/.test(t)) {
    const aItem = physPick(items, 'angle');
    if (aItem && nums.length >= 2) {
      const n1 = nums[0].val, n2 = nums[1].val;
      const s2 = (n1 * Math.sin((aItem.val * Math.PI) / 180)) / n2;
      if (Math.abs(s2) > 1) {
        const crit = (Math.asin(n2 / n1) * 180) / Math.PI;
        return `[VERIFICADO · Física G3 U5] Ley de Snell (n1 = ${fmtPhys(n1)}, n2 = ${fmtPhys(n2)}, θ1 = ${fmtPhys(aItem.val)}°): sin θ2 = ${fmtPhys(s2)} > 1 → **reflexión total interna** (ángulo crítico θc = ${fmtPhys(crit)}°).`;
      }
      const th2 = (Math.asin(s2) * 180) / Math.PI;
      return `[VERIFICADO · Física G3 U5] Ley de Snell: n1·sin θ1 = n2·sin θ2 → θ2 = asin(${fmtPhys(n1)}·sin ${fmtPhys(aItem.val)}° / ${fmtPhys(n2)}) = **${fmtPhys(th2)}°**.`;
    }
  }

  // 11. Ecuación de lentes y espejos (Gauss)
  if (/lente|espejo/.test(t)) {
    const lens = physAll(items, 'len');
    if (lens.length >= 2) {
      const fItem = lens.find(x => x.key === 'fl') || lens[0];
      const oItem = lens.find(x => x.key === 'do') || lens.find(x => x !== fItem);
      let f = Math.abs(fItem.val);
      if (/divergente|convexo/.test(t)) f = -f;
      const dO = oItem.val;
      const den = 1 / f - 1 / dO;
      const unitLabel = fItem.unit || 'm';
      const sc = fItem.scale || 1;
      if (Math.abs(den) < 1e-15) {
        return `[VERIFICADO · Física G3 U5] Objeto en el foco: 1/d_i = 1/f − 1/d_o = 0 → **no se forma imagen** (los rayos salen paralelos, imagen en el infinito).`;
      }
      const di = 1 / den;
      const M = -di / dO;
      return `[VERIFICADO · Física G3 U5] Ecuación de Gauss (f = ${fmtPhys(f / sc)} ${unitLabel}, d_o = ${fmtPhys(dO / sc)} ${unitLabel}): 1/d_i = 1/f − 1/d_o → **d_i = ${fmtPhys(di / sc)} ${unitLabel}** · Aumento M = −d_i/d_o = **${fmtPhys(M)}** → imagen ${di > 0 ? 'real' : 'virtual'}, ${M < 0 ? 'invertida' : 'derecha'} y ${Math.abs(M) < 1 ? 'más pequeña' : (Math.abs(M) > 1 ? 'más grande' : 'del mismo tamaño')}.`;
    }
  }

  // 12. Eficiencia de Carnot / máquina térmica
  if (/carnot|(eficiencia|rendimiento).*(maquina|motor|termic)|(maquina|motor) termic/.test(t)) {
    const temps = physAll(items, 'temp');
    if (temps.length >= 2) {
      const Th = Math.max(temps[0].val, temps[1].val);
      const Tc = Math.min(temps[0].val, temps[1].val);
      if (Th > 0) {
        const eta = 1 - Tc / Th;
        const qItem = physPick(items, 'energy');
        return `[VERIFICADO · Física G3 U6] Eficiencia máxima de Carnot (T_c = ${fmtPhys(Th)} K, T_f = ${fmtPhys(Tc)} K): η = 1 − T_f/T_c = **${fmtPhys(eta * 100)}%**` +
          (qItem ? ` · Trabajo máximo con Q_c = ${fmtPhys(qItem.val)} J: W = η·Q_c = **${fmtPhys(eta * qItem.val)} J**.` : '. Ninguna máquina real puede superarla (Segunda Ley).');
      }
    }
  }

  // 13. Primera Ley de la Termodinámica
  if (/primera ley|energia interna/.test(t)) {
    const Q = physPick(items, 'energy', 'Q');
    const W = physPick(items, 'energy', 'W');
    if (Q && W) {
      const qSign = /pierde|cede|libera/.test(t) ? -1 : 1;
      const wSign = /sobre el gas|se realiza sobre|recibe trabajo|comprim/.test(t) ? -1 : 1;
      const dU = qSign * Q.val - wSign * W.val;
      return `[VERIFICADO · Física G3 U6] Primera Ley: ΔU = Q − W = ${fmtPhys(qSign * Q.val)} J − (${fmtPhys(wSign * W.val)} J) = **${fmtPhys(dU)} J** (energía interna ${dU >= 0 ? 'aumenta' : 'disminuye'}).`;
    }
  }

  // 14. Transformador
  if (/transformador/.test(t)) {
    const volts = physAll(items, 'volt');
    const turns = physAll(items, 'turns');
    if (volts.length >= 1 && turns.length >= 2 && turns[0].val > 0) {
      const Vs = volts[0].val * turns[1].val / turns[0].val;
      return `[VERIFICADO · Física G3 U7] Transformador ideal (V_p = ${fmtPhys(volts[0].val)} V, N_p = ${fmtPhys(turns[0].val)}, N_s = ${fmtPhys(turns[1].val)}): V_s = V_p·N_s/N_p = **${fmtPhys(Vs)} V** (${Vs < volts[0].val ? 'reductor' : 'elevador'}).`;
    }
  }

  // 15. Ley de Faraday (FEM inducida)
  if (/faraday|\bfem\b|inducida|induccion/.test(t)) {
    const turns = physPick(items, 'turns');
    const flux = physPick(items, 'flux');
    const time = physPick(items, 'time');
    if (flux && time && time.val > 0) {
      const N = turns ? turns.val : 1;
      const emf = (N * flux.val) / time.val;
      return `[VERIFICADO · Física G3 U7] Ley de Faraday-Lenz: |ε| = N·ΔΦ/Δt = ${fmtPhys(N)} × ${fmtPhys(flux.val)} Wb / ${fmtPhys(time.val)} s = **${fmtPhys(emf)} V** (la corriente inducida se opone al cambio de flujo).`;
    }
  }

  // 16. Fuerza de Lorentz
  if (/lorentz|campo magnetico/.test(t)) {
    const q = physPick(items, 'charge');
    const v = physPick(items, 'vel');
    const B = physPick(items, 'tesla');
    if (q && v && B) {
      const ang = physPick(items, 'angle');
      const deg = ang ? ang.val : 90;
      const F = Math.abs(q.val) * v.val * B.val * Math.sin((deg * Math.PI) / 180);
      return `[VERIFICADO · Física G3 U7] Fuerza de Lorentz: F = q·v·B·sin θ = ${fmtPhys(Math.abs(q.val))} C × ${fmtPhys(v.val)} m/s × ${fmtPhys(B.val)} T × sin ${fmtPhys(deg)}° = **${fmtPhys(F)} N** (perpendicular a v y a B).`;
    }
  }

  // 17. Ley de Coulomb y campo eléctrico
  if (/coulomb|carga|campo electrico/.test(t)) {
    const charges = physAll(items, 'charge');
    const rItem = physPick(items, 'len');
    if (charges.length >= 2 && rItem && rItem.val > 0) {
      const prod = charges[0].val * charges[1].val;
      const F = (PHYS_K_COULOMB * Math.abs(prod)) / (rItem.val * rItem.val);
      return `[VERIFICADO · Física G3 U7] Ley de Coulomb: F = k·|q1·q2|/r² = 8.99e9 × ${fmtPhys(Math.abs(charges[0].val))} × ${fmtPhys(Math.abs(charges[1].val))} / (${fmtPhys(rItem.val)})² = **${fmtPhys(F)} N** (${prod < 0 ? 'atracción' : 'repulsión'}).`;
    }
    if (charges.length === 1 && rItem && rItem.val > 0 && /campo electrico/.test(t)) {
      const E = (PHYS_K_COULOMB * Math.abs(charges[0].val)) / (rItem.val * rItem.val);
      return `[VERIFICADO · Física G3 U7] Campo eléctrico de carga puntual: E = k·|Q|/r² = **${fmtPhys(E)} N/C**.`;
    }
  }

  return null;
}

// ---- Resolutor Exacto Física Grado 4 (Universidad / Física Moderna) ----
function solveGrade4PhysicsProblem(question) {
  const ext = extractPhysicsQuantities(question);
  const t = ext.norm;
  const items = ext.items;
  if (!/[a-z]/.test(t)) return null;
  const isConceptual = /(como funciona|explica|explicame|que son|que es el|que es la|que dice|cuales son)/.test(t) && items.length === 0;
  if (isConceptual) return null;
  const nums = physAll(items, 'num');

  // 1. Relatividad Especial: Factor de Lorentz γ, dilatación del tiempo y contracción de longitud (v como fracción de c, ej. 0.6c o 0.8 c)
  if (/lorentz|relativ|dilatacion del tiempo|contraccion de la longitud|gamma/.test(t) && !/campo magnetico|fuerza de lorentz/.test(t)) {
    const betaMatch = t.match(/(\d+(?:[.,]\d+)?)\s*c\b/);
    let beta = betaMatch ? parseFloat(betaMatch[1].replace(',', '.')) : null;
    if (beta === null) {
      const vIt = physPick(items, 'vel');
      if (vIt) beta = vIt.val / PHYS_C;
    }
    if (beta !== null && beta > 0 && beta < 1) {
      const gamma = 1.0 / Math.sqrt(1.0 - beta * beta);
      const tYear = physPick(items, 'year');
      const tSec = physPick(items, 'time');
      const lIt = physPick(items, 'len');
      let extra = '';
      if (tYear) extra += `\n• Dilatación del tiempo: Δt = γ·Δt₀ = ${fmtPhys(gamma)} × ${fmtPhys(tYear.val)} años = **${fmtPhys(gamma * tYear.val)} años**.`;
      else if (tSec) extra += `\n• Dilatación del tiempo: Δt = γ·Δt₀ = ${fmtPhys(gamma)} × ${fmtPhys(tSec.val)} s = **${fmtPhys(gamma * tSec.val)} s**.`;
      if (lIt) extra += `\n• Contracción de longitud: L = L₀/γ = ${fmtPhys(lIt.val)} / ${fmtPhys(gamma)} = **${fmtPhys(lIt.val / gamma)} m**.`;
      return `[VERIFICADO · Física G4 U1] Relatividad Especial (v = ${fmtPhys(beta)}c): Factor de Lorentz γ = 1/√(1 − β²) = **${fmtPhys(gamma)}**${extra || '.'}`;
    }
  }

  // 2. Equivalencia Masa-Energía (E = m·c²) — nunca interceptar energía cinética/potencial clásica
  if (/(e\s*=\s*mc2|\bmc2\b|energia en reposo|equivalencia masa|masa en energia)/.test(t) && !/energia cinetica|energia potencial/.test(t)) {
    const mIt = physPick(items, 'mass');
    if (mIt && mIt.val > 0) {
      const E = mIt.val * PHYS_C * PHYS_C;
      const mev = E / (PHYS_EV_J * 1e6);
      return `[VERIFICADO · Física G4 U1] Equivalencia Masa-Energía (m = ${fmtPhys(mIt.val)} kg): E = m·c² = **${fmtPhys(E)} J** (≈ ${fmtPhys(mev)} MeV).`;
    }
  }

  // 3. Efecto Fotoeléctrico (K_max = h·f - φ o h·c/λ - φ)
  if (/fotoelectric/.test(t)) {
    const fIt = physPick(items, 'freq');
    const lamIt = physPick(items, 'len');
    const phiIt = physPick(items, 'ev');
    let ePhotonEv = null;
    if (fIt && fIt.val > 0) ePhotonEv = (PHYS_H_PLANCK * fIt.val) / PHYS_EV_J;
    else if (lamIt && lamIt.val > 0) ePhotonEv = (PHYS_H_PLANCK * PHYS_C / lamIt.val) / PHYS_EV_J;
    else {
      const evs = physAll(items, 'ev');
      if (evs.length >= 2) {
        const kMax = evs[0].val - evs[1].val;
        return `[VERIFICADO · Física G4 U2] Efecto Fotoeléctrico: K_max = E_fotón − φ = ${fmtPhys(evs[0].val)} eV − ${fmtPhys(evs[1].val)} eV = ${kMax >= 0 ? `**${fmtPhys(kMax)} eV**` : '**0 eV** (no arranca electrones: E_fotón < φ)'}.`;
      }
    }
    if (ePhotonEv !== null && phiIt) {
      const kMax = ePhotonEv - phiIt.val;
      return `[VERIFICADO · Física G4 U2] Efecto Fotoeléctrico (E_fotón = ${fmtPhys(ePhotonEv)} eV, φ = ${fmtPhys(phiIt.val)} eV): K_max = h·f − φ = ${kMax >= 0 ? `**${fmtPhys(kMax)} eV**` : '**0 eV** (por debajo de la frecuencia umbral)'}.`;
    }
  }

  // 4. Energía de un Fotón (Planck: E = h·f = h·c/λ)
  if (/foton|planck/.test(t)) {
    const fIt = physPick(items, 'freq');
    const lamIt = physPick(items, 'len');
    if (fIt && fIt.val > 0) {
      const E = PHYS_H_PLANCK * fIt.val;
      return `[VERIFICADO · Física G4 U2] Energía de fotón (Planck, f = ${fmtPhys(fIt.val)} Hz): E = h·f = **${fmtPhys(E)} J** (≈ **${fmtPhys(E / PHYS_EV_J)} eV**).`;
    }
    if (lamIt && lamIt.val > 0) {
      const E = (PHYS_H_PLANCK * PHYS_C) / lamIt.val;
      return `[VERIFICADO · Física G4 U2] Energía de fotón (Planck, λ = ${fmtPhys(lamIt.val)} m): E = h·c/λ = **${fmtPhys(E)} J** (≈ **${fmtPhys(E / PHYS_EV_J)} eV**).`;
    }
  }

  // 5. Longitud de Onda de De Broglie (λ = h / (m·v))
  if (/de broglie|broglie/.test(t)) {
    const vIt = physPick(items, 'vel');
    const mIt = physPick(items, 'mass');
    const isElectron = /electron/.test(t);
    const m = mIt ? mIt.val : (isElectron ? PHYS_M_ELECTRON : null);
    if (m && vIt && vIt.val > 0) {
      const lam = PHYS_H_PLANCK / (m * vIt.val);
      return `[VERIFICADO · Física G4 U2] Longitud de onda de De Broglie (m = ${fmtPhys(m)} kg, v = ${fmtPhys(vIt.val)} m/s): λ = h/(m·v) = **${fmtPhys(lam)} m** (≈ ${fmtPhys(lam * 1e9)} nm).`;
    }
  }

  // 6. Átomo de Hidrógeno de Bohr (E_n = -13.6 / n² eV y transición n1 -> n2)
  if (/bohr|hidrogeno|nivel/.test(t) && (/energia|salto|transicion|foton|nivel/.test(t))) {
    const nMatches = (question.match(/\bn\s*=?\s*(\d+)/gi) || []).map(s => parseInt(s.replace(/\D/g, ''), 10)).filter(n => n >= 1);
    const ns = nMatches.length > 0 ? nMatches : nums.map(x => Math.round(x.val)).filter(n => n >= 1 && n <= 20);
    if (ns.length >= 2) {
      const e1 = -13.6 / (ns[0] * ns[0]);
      const e2 = -13.6 / (ns[1] * ns[1]);
      const dE = Math.abs(e1 - e2);
      const lamNm = (PHYS_H_PLANCK * PHYS_C / (dE * PHYS_EV_J)) * 1e9;
      return `[VERIFICADO · Física G4 U3] Transición de Bohr en Hidrógeno (n=${ns[0]} → n=${ns[1]}): E_${ns[0]} = ${fmtPhys(e1)} eV, E_${ns[1]} = ${fmtPhys(e2)} eV → **ΔE = ${fmtPhys(dE)} eV** (λ ≈ ${fmtPhys(lamNm)} nm).`;
    }
    if (ns.length === 1) {
      const en = -13.6 / (ns[0] * ns[0]);
      return `[VERIFICADO · Física G4 U3] Nivel de Bohr del Hidrógeno (n = ${ns[0]}): E_${ns[0]} = −13.6 / ${ns[0]}² = **${fmtPhys(en)} eV**.`;
    }
  }

  // 7. Incertidumbre de Heisenberg (Δp_min = ħ / (2·Δx))
  if (/heisenberg|incertidumbre/.test(t)) {
    const dxIt = physPick(items, 'len');
    if (dxIt && dxIt.val > 0) {
      const dpMin = PHYS_HBAR / (2.0 * dxIt.val);
      return `[VERIFICADO · Física G4 U3] Principio de Incertidumbre de Heisenberg (Δx = ${fmtPhys(dxIt.val)} m): Δp_min = ħ/(2·Δx) = **${fmtPhys(dpMin)} kg·m/s**.`;
    }
  }

  // 8. Decaimiento Radiactivo / Vida Media (N(t) = N0 · (1/2)^(t / t_half))
  if (/vida media|semivida|decaimiento|radiactiv/.test(t)) {
    const mIt = physPick(items, 'mass');
    const yrs = physAll(items, 'year');
    const days = physAll(items, 'day');
    const secs = physAll(items, 'time');
    const times = yrs.length >= 2 ? yrs : (days.length >= 2 ? days : secs);
    if (mIt && times.length >= 2 && times[0].val > 0) {
      // Orden: primero vida media o tiempo transcurrido (detectar por orden de palabras "vida media")
      const idxHalf = t.indexOf('vida media') >= 0 ? t.indexOf('vida media') : t.indexOf('semivida');
      const idxAfter = Math.max(t.indexOf('despues'), t.indexOf('tras'), t.indexOf('al cabo'));
      const tHalf = (idxAfter >= 0 && idxAfter < idxHalf) ? times[1].val : times[0].val;
      const tElapsed = (idxAfter >= 0 && idxAfter < idxHalf) ? times[0].val : times[1].val;
      const nHalfLives = tElapsed / tHalf;
      const rem = mIt.rawVal * Math.pow(0.5, nHalfLives);
      const uLabel = mIt.unit || 'kg';
      return `[VERIFICADO · Física G4 U5] Decaimiento Radiactivo (N₀ = ${fmtPhys(mIt.rawVal)} ${uLabel}, t½ = ${fmtPhys(tHalf)}, t = ${fmtPhys(tElapsed)} → ${fmtPhys(nHalfLives)} vidas medias): N(t) = N₀·(½)^(t/t½) = **${fmtPhys(rem)} ${uLabel}**.`;
    }
  }

  // 9. Radio de Schwarzschild de un Agujero Negro (r_s = 2·G·M / c²)
  if (/schwarzschild|agujero negro|horizonte de eventos/.test(t)) {
    const mIt = physPick(items, 'mass');
    const hasBody = !!ext.body;
    const M = mIt ? mIt.val : (hasBody ? PHYS_BODIES[ext.body].M : null);
    if (M && M > 0) {
      const rs = (2.0 * PHYS_GRAV_G * M) / (PHYS_C * PHYS_C);
      const extra = rs >= 1000 ? ` (≈ ${fmtPhys(rs / 1000)} km)` : (rs < 0.1 ? ` (≈ ${fmtPhys(rs * 1000)} mm)` : '');
      return `[VERIFICADO · Física G4 U7] Radio de Schwarzschild (M = ${fmtPhys(M)} kg${mIt ? '' : ', ' + PHYS_BODIES[ext.body].label}): r_s = 2·G·M/c² = **${fmtPhys(rs)} m**${extra}.`;
    }
  }

  // 10. Ley de Hubble (v = H0 · d)
  if (/hubble/.test(t)) {
    const dMpc = physPick(items, 'mpc');
    if (dMpc && dMpc.val > 0) {
      const vKmS = PHYS_H0_HUBBLE * dMpc.val;
      return `[VERIFICADO · Física G4 U7] Ley de Hubble (H₀ = 70 km/s/Mpc, d = ${fmtPhys(dMpc.val)} Mpc): v = H₀·d = **${fmtPhys(vKmS)} km/s** (≈ ${fmtPhys(vKmS / (PHYS_C / 1000) * 100)}% de c).`;
    }
  }

  return null;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PHYS_G,
    PHYS_GRAV_G,
    PHYS_C,
    PHYS_H_PLANCK,
    PV_NAMES,
    PV,
    PF_N,
    FLAG_FALL,
    FLAG_LIFT,
    FLAG_ORBIT,
    extractPhysicsQuantities,
    physSolvePlanZeroGC,
    planMultiStepPhysics,
    solveGrade3PhysicsProblem,
    solveGrade4PhysicsProblem,
    fmtPhys
  };
}
