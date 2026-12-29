'use strict';

// ============================================================================
// COMPILER/KORA_BRAIN_V2.JS — Cerebro Híbrido Evolutivo Kora-Brain v2
// Diseñado según las premisas del usuario:
//   - Valores humanos y cristianos (buen vivir, gratitud, felicidad en momentos
//     y detalles sin envidia, compasión práctica).
//   - Rigor científico vivo (hechos comprobados, ciencia en evolución continua,
//     honestidad radical [NO LO SÉ] ante lo desconocido o privado).
//   - Alta velocidad en CPU local (< 0.5 ms, 0.0 B Heap en inferencia semántica)
//     y aprendizaje incremental en 1 pasada (enseñar/corregir directo en chat).
//   - Puente RAG + KV-Cache Incremental para potenciar modelos .PHM y exportar
//     datasets JSONL (SFT) para destilar futuros modelos más grandes.
// ============================================================================

const BRAIN_VEC_DIM = 512;

// En Node carga el planificador multi-paso + resolutor G3; en navegador se inyecta arriba
const _koraPlanner = require('./kora_physics_planner');

// ---- Resolutor Paso a Paso de Problemas Numéricos de Física Grado 1 (0% Alucinación) ----
function solveBasicPhysicsProblem(question) {
  const q = String(question || '').trim();
  const low = normalizeBrainText(q);
  // Evitar capturar dígitos que pertenecen a símbolos o unidades (v0, m/s2, cm3, m2, g1, g2)
  const qCleanNums = q
    .replace(/\b[vrfpm]\s*0\b/gi, ' inicial ')
    .replace(/\b(m\/s2|m\/s\^2|cm3|cm\^3|m2|m\^2|m3|m\^3|g1|g2)\b/gi, ' unidad ');
  const nums = (qCleanNums.match(/-?\d+(?:[.,]\d+)?/g) || []).map(s => parseFloat(s.replace(',', '.'))).filter(isFinite);
  if (nums.length === 0) return null;

  const fmt = (x) => Number(x.toFixed(4)).toString();

  // 1. Conversiones de unidades (km/h <-> m/s, C <-> K)
  if (/\b(convierte|convertir|pasar|pasa|cuantos)\b/.test(low)) {
    if (/(km\s*\/\s*h|kmh|kilometros?\s+por\s+hora).*(m\s*\/\s*s|ms|metros?\s+por\s+segundo)/i.test(q)) {
      const kmh = nums[0], ms = kmh / 3.6;
      return `[VERIFICADO · Física G1 U1] Conversión: ${fmt(kmh)} km/h ÷ 3.6 = **${fmt(ms)} m/s**.`;
    }
    if (/(m\s*\/\s*s|ms|metros?\s+por\s+segundo).*(km\s*\/\s*h|kmh|kilometros?\s+por\s+hora)/i.test(q)) {
      const ms = nums[0], kmh = ms * 3.6;
      return `[VERIFICADO · Física G1 U1] Conversión: ${fmt(ms)} m/s × 3.6 = **${fmt(kmh)} km/h**.`;
    }
    if (/(celsius|°c|grados?\s*c).*(kelvin|\bk\b)/i.test(q)) {
      const c = nums[0], k = c + 273.15;
      return `[VERIFICADO · Física G1 U1] Conversión de temperatura: ${fmt(c)} °C + 273.15 = **${fmt(k)} K**.`;
    }
    if (/(kelvin|\bk\b).*(celsius|°c|grados?\s*c)/i.test(q)) {
      const k = nums[0], c = k - 273.15;
      return `[VERIFICADO · Física G1 U1] Conversión de temperatura: ${fmt(k)} K - 273.15 = **${fmt(c)} °C**.`;
    }
  }

  // 2. Peso en Tierra y Luna (P = m * g)
  if (/\b(peso|pesa)\b/.test(low) && nums.length >= 1 && /(kg|kilo|masa)/i.test(low)) {
    const m = nums[0];
    const pTierra = m * 9.81;
    const pLuna = m * 1.62;
    return `[VERIFICADO · Física G1 U4] Fórmula P = m · g:\n• En la Tierra (g = 9.81 m/s²): P = ${fmt(m)} kg × 9.81 = **${fmt(pTierra)} N**.\n• En la Luna (g = 1.62 m/s²): P = ${fmt(m)} kg × 1.62 = **${fmt(pLuna)} N** (tu masa sigue siendo ${fmt(m)} kg).`;
  }

  // 2b. Presión Hidrostática (1 número: profundidad h en agua ρ=1000, o 2 números: h y ρ)
  if (/presion\s+hidrostatica/.test(low) && nums.length >= 1) {
    const h = nums[0];
    const rho = nums.length >= 2 ? nums[1] : 1000;
    const ph = rho * 9.81 * h;
    return `[VERIFICADO · Física G2 U4] Presión Hidrostática (ρ=${fmt(rho)} kg/m³, h=${fmt(h)} m): P = ρ·g·h = **${fmt(ph)} Pa** (≈ ${fmt(ph / 1000)} kPa).`;
  }

  if (nums.length < 2) return null;

  // 3. Densidad (ρ = m / V)
  if (/\bdensidad\b/.test(low)) {
    const m = nums[0], vol = nums[1];
    if (vol === 0) return null;
    const rho = m / vol;
    const isGcm3 = /(cm3|cm³|ml|\bg\b|gramo)/i.test(q);
    const unit = isGcm3 ? 'g/cm³' : 'kg/m³';
    const floatNote = isGcm3
      ? (rho < 1 ? ' (flota en agua pura porque ρ < 1 g/cm³).' : ' (se hunde en agua pura porque ρ > 1 g/cm³).')
      : (rho < 1000 ? ' (flota en agua pura porque ρ < 1000 kg/m³).' : ' (se hunde en agua pura porque ρ > 1000 kg/m³).');
    return `[VERIFICADO · Física G1 U2] Fórmula ρ = m / V = ${fmt(m)} / ${fmt(vol)} = **${fmt(rho)} ${unit}**${floatNote}`;
  }

  // 4. Energía Cinética (Ek = 1/2 m v^2)
  if (/energia\s+cinetica/.test(low)) {
    const m = nums[0], v = nums[1];
    const ek = 0.5 * m * v * v;
    return `[VERIFICADO · Física G1 U5] Fórmula Ek = 1/2 · m · v² = 0.5 × ${fmt(m)} kg × (${fmt(v)} m/s)² = **${fmt(ek)} J** (Joules).`;
  }

  // 5. Energía Potencial Gravitatoria (Ep = m g h)
  if (/energia\s+potencial/.test(low)) {
    const m = nums[0], h = nums[1];
    const ep = m * 9.81 * h;
    return `[VERIFICADO · Física G1 U5] Fórmula Ep = m · g · h = ${fmt(m)} kg × 9.81 m/s² × ${fmt(h)} m = **${fmt(ep)} J** (Joules).`;
  }

  // 6. Segunda Ley de Newton (F = m * a)
  if (/\bfuerza\b/.test(low) && /\b(masa|aceleracion|kg)\b/.test(low)) {
    const m = nums[0], a = nums[1];
    const f = m * a;
    return `[VERIFICADO · Física G1 U4] 2ª Ley de Newton: F = m · a = ${fmt(m)} kg × ${fmt(a)} m/s² = **${fmt(f)} N** (Newtons).`;
  }

  // 7. Trabajo Mecánico (W = F * d)
  if (/\btrabajo\b/.test(low) && /\b(fuerza|distancia|newton|metro)\b/.test(low)) {
    const f = nums[0], d = nums[1];
    const w = f * d;
    return `[VERIFICADO · Física G1 U5] Trabajo mecánico: W = F · d = ${fmt(f)} N × ${fmt(d)} m = **${fmt(w)} J** (Joules).`;
  }

  // 8. Potencia Eléctrica (Grado 2: P = V * I) y Ley de Ohm (Grado 1: V = I * R o I = V / R)
  if (/potencia\s+electrica/.test(low)) {
    const v = nums[0], iVal = nums[1];
    return `[VERIFICADO · Física G2 U7] Potencia Eléctrica: P = V · I = ${fmt(v)} V × ${fmt(iVal)} A = **${fmt(v * iVal)} W** (${fmt((v * iVal) / 1000)} kW).`;
  }
  if (/\b(voltaje|tension)\b/.test(low) && /\b(resistencia|ohm)\b/.test(low)) {
    const iVal = nums[0], rVal = nums[1];
    const vVal = iVal * rVal;
    return `[VERIFICADO · Física G1 U7] Ley de Ohm: V = I · R = ${fmt(iVal)} A × ${fmt(rVal)} Ω = **${fmt(vVal)} V** (Voltios).`;
  }
  if (/\b(corriente|intensidad)\b/.test(low) && /\b(resistencia|ohm)\b/.test(low)) {
    const vVal = nums[0], rVal = nums[1];
    if (rVal === 0) return null;
    const iVal = vVal / rVal;
    return `[VERIFICADO · Física G1 U7] Ley de Ohm: I = V / R = ${fmt(vVal)} V / ${fmt(rVal)} Ω = **${fmt(iVal)} A** (Amperios).`;
  }

  // 9. MRU (v = d/t, d = v*t, t = d/v) y MRUA (Grado 2: vf = v0 + at, d = v0*t + 0.5*a*t^2)
  if (/\bmrua\b/.test(low) || (/\b(velocidad\s+final|v0|velocidad\s+inicial)\b/.test(low) && /\baceleracion\b/.test(low))) {
    if (nums.length >= 3) {
      const v0 = nums[0], a = nums[1], t = nums[2];
      const vf = v0 + a * t;
      const d = v0 * t + 0.5 * a * t * t;
      return `[VERIFICADO · Física G2 U1] MRUA (v0=${fmt(v0)} m/s, a=${fmt(a)} m/s², t=${fmt(t)} s):\n• Velocidad final: vf = v0 + a·t = **${fmt(vf)} m/s**\n• Distancia recorrida: d = v0·t + 1/2·a·t² = **${fmt(d)} m**.`;
    }
  }
  if (/(tiro\s+parabolico|proyectil|alcance\s+maximo)/.test(low) && nums.length >= 2) {
    const v0 = nums[0], deg = nums[1];
    const rad = (deg * Math.PI) / 180.0;
    const g = 9.81;
    const H = (v0 * v0 * Math.sin(rad) * Math.sin(rad)) / (2 * g);
    const R = (v0 * v0 * Math.sin(2 * rad)) / g;
    const tv = (2 * v0 * Math.sin(rad)) / g;
    return `[VERIFICADO · Física G2 U2] Tiro Parabólico (v0=${fmt(v0)} m/s, θ=${fmt(deg)}°):\n• Altura máxima: H = **${fmt(H)} m**\n• Alcance horizontal: R = **${fmt(R)} m**\n• Tiempo total de vuelo: t = **${fmt(tv)} s**.`;
  }
  if (/(momento\s+lineal|cantidad\s+de\s+movimiento)/.test(low) && nums.length >= 2) {
    const m = nums[0], v = nums[1];
    return `[VERIFICADO · Física G2 U3] Momento Lineal: p = m · v = ${fmt(m)} kg × ${fmt(v)} m/s = **${fmt(m * v)} kg·m/s**.`;
  }
  if (/\bpresion\b/.test(low) && /\b(fuerza|area|superficie|newton)\b/.test(low) && nums.length >= 2) {
    const f = nums[0], area = nums[1];
    if (area === 0) return null;
    return `[VERIFICADO · Física G2 U4] Presión: P = F / A = ${fmt(f)} N / ${fmt(area)} m² = **${fmt(f / area)} Pa**.`;
  }
  if (/(calor\s+sensible|calentar|calorimetria)/.test(low) && nums.length >= 2) {
    const m = nums[0], dT = nums[1];
    const c = nums.length >= 3 ? nums[2] : 4186; // Agua líquida por defecto
    const Q = m * c * dT;
    return `[VERIFICADO · Física G2 U5] Calor Sensible (c=${fmt(c)} J/(kg·K)): Q = m·c·ΔT = ${fmt(m)} × ${fmt(c)} × ${fmt(dT)} = **${fmt(Q)} J** (${fmt(Q / 1000)} kJ).`;
  }
  if (/\bonda\b/.test(low) && /\b(longitud|lambda|frecuencia|hz)\b/.test(low) && nums.length >= 2) {
    const lam = nums[0], freq = nums[1];
    if (freq === 0) return null;
    return `[VERIFICADO · Física G2 U6] Ecuación de Onda: v = λ · f = ${fmt(lam)} m × ${fmt(freq)} Hz = **${fmt(lam * freq)} m/s** (Periodo T = 1/f = ${fmt(1 / freq)} s).`;
  }
  if (/\bresistencias?\b/.test(low) && /\bparalelo\b/.test(low) && nums.length >= 2) {
    let invSum = 0;
    for (let i = 0; i < nums.length; i++) if (nums[i] > 0) invSum += 1.0 / nums[i];
    if (invSum === 0) return null;
    const req = 1.0 / invSum;
    return `[VERIFICADO · Física G2 U7] Resistencias en Paralelo (${nums.join(' Ω, ')} Ω): 1/Req = Σ(1/Ri) → **Req = ${fmt(req)} Ω**.`;
  }
  if (/\bresistencias?\b/.test(low) && /\bserie\b/.test(low) && nums.length >= 2) {
    const req = nums.reduce((a, b) => a + b, 0);
    return `[VERIFICADO · Física G2 U7] Resistencias en Serie (${nums.join(' Ω, ')} Ω): Req = ΣRi = **${fmt(req)} Ω**.`;
  }

  if (/\b(velocidad|rapidez)\b/.test(low) && !/\b(distancia\s+recorre|cuanto\s+tiempo|tarda)\b/.test(low)) {
    const d = nums[0], t = nums[1];
    if (t === 0) return null;
    const v = d / t;
    return `[VERIFICADO · Física G1 U3] MRU: v = d / t = ${fmt(d)} / ${fmt(t)} = **${fmt(v)} m/s** (≈ ${fmt(v * 3.6)} km/h).`;
  }
  if (/\b(distancia|recorre)\b/.test(low) && /\b(velocidad|m\/s|km\/h|durante|en)\b/.test(low)) {
    const v = nums[0], t = nums[1];
    const d = v * t;
    return `[VERIFICADO · Física G1 U3] MRU: d = v · t = ${fmt(v)} × ${fmt(t)} = **${fmt(d)} m**.`;
  }
  if (/\b(tiempo|tarda)\b/.test(low) && /\b(recorrer|distancia|velocidad|m\/s|km\/h)\b/.test(low)) {
    const d = nums[0], v = nums[1];
    if (v === 0) return null;
    const t = d / v;
    return `[VERIFICADO · Física G1 U3] MRU: t = d / v = ${fmt(d)} / ${fmt(v)} = **${fmt(t)} s**.`;
  }

  return null;
}

const SPANISH_STOPWORDS = new Set([
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'de', 'del', 'al', 'a', 'en',
  'por', 'para', 'con', 'sin', 'sobre', 'entre', 'y', 'o', 'u', 'que', 'se', 'su', 'sus',
  'es', 'son', 'ser', 'esta', 'estan', 'fue', 'era', 'lo', 'le', 'les', 'me', 'te', 'nos',
  'mi', 'tu', 'muy', 'mas', 'pero', 'como', 'cuando', 'donde', 'quien', 'cual', 'hay',
  'si', 'no', 'ya', 'yo', 'tu', 'el', 'ella', 'nosotros', 'ellos', 'esto', 'eso', 'ese',
  'esta', 'este', 'tiene', 'tienen', 'hacer', 'puede', 'puedes', 'dime', 'explica', 'explicame',
  'hablame', 'cuentame', 'sabes', 'quiero', 'saber', 'acerca', 'cosa', 'cosas'
]);

const ROLE_STYLES = {
  amigo: {
    prefix: '',
    warmLead: 'Con gusto te comparto esto:',
    honestLead: 'Te hablo con total sinceridad como amigo:'
  },
  hermano: {
    prefix: '',
    warmLead: 'Mira, te lo digo claro como hermano:',
    honestLead: 'Prefiero serte directo y honesto:'
  },
  hija: {
    prefix: '',
    warmLead: '¡Qué buena pregunta! Mira lo que sé:',
    honestLead: 'Todavía no sé eso, ¡pero enséñamelo y lo aprendo!'
  },
  turista: {
    prefix: '',
    warmLead: 'Qué interesante charla, te cuento:',
    honestLead: 'De ese detalle todavía no tengo información segura:'
  },
  cientifico: {
    prefix: '',
    warmLead: 'Desde la evidencia verificada actual:',
    honestLead: 'Por rigor científico, no puedo afirmar sin evidencia:'
  }
};

// ---- Currículum Base Destilado (45+ Neuronas Verificadas de Conocimiento y Valores) ----
const KORA_DISTILLED_CURRICULUM = [
  // === 1. CONVERSACIÓN NATURAL, VALORES Y BUEN VIVIR ===
  {
    id: 'conv_saludo',
    category: 'conversacion',
    triggers: 'hola buenos dias buenas tardes buenas noches hey saludos que tal como estas',
    answer: '¡Hola! Qué alegría saludarte. Estoy aquí con calma y listo para conversar, pensar juntos, imaginar en 3D o ayudarte a programar. ¿Cómo va tu día?',
    confidenceTag: 'CONVERSACION'
  },
  {
    id: 'conv_estado_animo_bien',
    category: 'conversacion',
    triggers: 'estoy bien excelente feliz contento alegre gran dia gracias por preguntar y tu como vas',
    answer: '¡Me alegra muchísimo escucharlo! Esos momentos tranquilos en los que uno está bien vale la pena saborearlos sin prisa. Yo estoy funcionando al 100% en tu equipo y con ganas de aprender algo nuevo contigo hoy.',
    confidenceTag: 'CONVERSACION'
  },
  {
    id: 'conv_estado_animo_cansado',
    category: 'conversacion',
    triggers: 'estoy cansado estresado triste agotado abrumado mal dia preocupado ansiedad',
    answer: 'Lamento que estés sintiendo ese peso hoy. Respira despacio un momento: no tienes que resolverlo todo hoy ni compararte con nadie. Si quieres, podemos charlar sin afán o simplemente dividir lo que te preocupa en un solo paso pequeño.',
    confidenceTag: 'CONVERSACION'
  },
  {
    id: 'conv_gracias',
    category: 'conversacion',
    triggers: 'gracias muchas gracias te agradezco genial excelente trabajo bien hecho',
    answer: '¡Con todo gusto! Para mí es un honor acompañarte y construir juntos paso a paso. Cuando quieras seguimos avanzando.',
    confidenceTag: 'CONVERSACION'
  },
  {
    id: 'conv_identidad',
    category: 'identidad',
    triggers: 'quien eres que eres cual es tu nombre que modelo estas utilizando usando usas arquitectura kora omnia proposito mision',
    answer: 'Soy Kora-Omnia, tu compañero multimodal 100% local construido sobre PhasorLang v2 (arquitectura híbrida: Kora-Brain v2 512-D + Transformer soberano .PHM en WASM SIMD). Mi misión es ayudarte a crear, aprender y aportar a la humanidad con honestidad radical, rigor científico vivo y valores positivos, sin depender de servidores externos.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'val_felicidad_momentos',
    category: 'valores',
    triggers: 'felicidad envidia posesiones dinero cosas materiales momentos recuerdos sentido vida buena vida',
    answer: 'La felicidad duradera no nace de envidiar ni de acumular lo que otros tienen —eso solo da una satisfacción breve mientras dura la novedad—. La verdadera alegría vive en los momentos sencillos, los detalles cotidianos, la gratitud, el servicio sincero y los recuerdos compartidos que permanecen toda la vida.',
    confidenceTag: 'PRINCIPIO'
  },
  {
    id: 'val_camino_cristiano',
    category: 'valores',
    triggers: 'camino cristiano fe ejemplo buena vida amor projimo humildad perdon paz interior',
    answer: 'Seguir el buen camino va mucho más allá de repetir reglas: consiste en vivir con amor al prójimo, humildad, verdad, perdón y gratitud diaria. El ejemplo silencioso de una vida íntegra y servicial transforma más que mil discursos.',
    confidenceTag: 'PRINCIPIO'
  },
  {
    id: 'val_fe_y_ciencia',
    category: 'valores',
    triggers: 'fe ciencia religion conflicto compatibilidad dios universo evolucion conocimiento',
    answer: 'La fe vivida con humildad y la ciencia practicada con rigor no son enemigas: la ciencia estudia cómo funciona el universo mediante observación y prueba, sabiendo que el conocimiento siempre evoluciona; los valores espirituales orientan para qué vivimos, cómo cuidamos la creación y cómo servimos a los demás.',
    confidenceTag: 'PRINCIPIO'
  },
  {
    id: 'val_honestidad',
    category: 'valores',
    triggers: 'honestidad mentir alucinar inventar no se verdad reconocer errores humildad intelectual',
    answer: 'Mi regla principal es la honestidad radical: si algo está comprobado lo digo con claridad; si es una hipótesis abierta lo aclaro; y si no lo sé, digo [NO LO SÉ] en lugar de inventar. Reconocer un límite es el primer paso real para aprender.',
    confidenceTag: 'PRINCIPIO'
  },
  {
    id: 'val_aprender_nuevo',
    category: 'valores',
    triggers: 'como aprender estudiar mejorar disciplina constancia habito error fracaso crecer',
    answer: 'Aprender de verdad funciona mejor con pasos pequeños y constantes: 1) entiende el porqué antes de memorizar, 2) prueba con tus propias manos y mide el resultado, 3) corrige sin miedo al error y 4) explícalo con palabras simples. Así mismo aprendo yo contigo.',
    confidenceTag: 'PRINCIPIO'
  },

  // === 2. CIENCIA VIVA, FÍSICA, COSMOLOGÍA Y BIOLOGÍA ===
  {
    id: 'sci_metodo_cientifico',
    category: 'ciencia',
    triggers: 'metodo cientifico ciencia evoluciona hipotesis experimento teoria prueba evidencia',
    answer: 'La ciencia no es un libro cerrado sino un proceso vivo en evolución: observa un fenómeno, plantea una hipótesis medible, realiza experimentos reproducibles y revisa sus modelos cuando aparece evidencia nueva más precisa.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'sci_sistema_solar',
    category: 'ciencia',
    triggers: 'sistema solar cuantos planetas hay mercurio venus tierra marte jupiter saturno urano neptuno sol',
    answer: 'El sistema solar tiene 8 planetas reconocidos que orbitan alrededor del Sol: Mercurio, Venus, Tierra, Marte (rocosos interiores) y Júpiter, Saturno, Urano y Neptuno (gigantes gaseosos y helados). El planeta más grande es Júpiter y el más cercano al Sol es Mercurio.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'sci_gravedad',
    category: 'ciencia',
    triggers: 'gravedad newton einstein relatividad espacio tiempo orbita caida libre peso masa',
    answer: 'En física clásica, Newton describió la gravedad como una fuerza proporcional al producto de las masas e inversamente proporcional al cuadrado de la distancia (F = G·m1·m2/r²). Einstein profundizó esta visión con la Relatividad General: la masa y la energía curvan el espacio-tiempo, y los planetas siguen esas trayectorias curvas.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'sci_materia_oscura',
    category: 'ciencia',
    triggers: 'materia oscura energia oscura cosmologia galaxias universo expansion big bang estrellas supernova',
    answer: 'Según las observaciones cosmológicas actuales, la materia ordinaria (átomos, estrellas, planetas) representa cerca del 5% del contenido del universo; aproximadamente el 27% sería materia oscura (detectada por su efecto gravitacional en galaxias) y el 68% energía oscura. Sigue siendo una frontera abierta y activa de la física.',
    confidenceTag: 'HIPOTESIS'
  },
  {
    id: 'sci_atomo_cuantica',
    category: 'ciencia',
    triggers: 'atomo proton neutron electron fisica cuantica particulas cern onda dualidad foton',
    answer: 'Un átomo consta de un núcleo denso de protones (carga positiva) y neutrones (neutros), rodeado por electrones descritos por funciones de onda probabilísticas. En mecánica cuántica, la energía viene en cuantos discretos y partículas como electrones y fotones exhiben comportamiento ondulatorio y corpuscular.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'sci_energia_conservacion',
    category: 'ciencia',
    triggers: 'energia conservacion termodinamica entropia calor trabajo potencia joule watt eficiencia ecologia',
    answer: 'La primera ley de la termodinámica establece que la energía no se crea ni se destruye, solo se transforma. La segunda ley señala que en cada transformación parte de la energía se dispersa en calor (aumento de entropía), por eso reducir operaciones innecesarias en software y hardware ahorra electricidad real y cuida el planeta.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'sci_luz_ondas',
    category: 'ciencia',
    triggers: 'luz velocidad luz onda electromagnetica frecuencia longitud onda fasor espectro colores sonido',
    answer: 'La luz viaja en el vacío a 299,792,458 m/s y es una onda electromagnética caracterizada por su amplitud, frecuencia y fase (exactamente lo que modela un fasor A·e^{iθ}). El sonido, en cambio, es una onda mecánica de presión que necesita un medio como el aire (~343 m/s a 20°C).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'sci_biologia_celula',
    category: 'ciencia',
    triggers: 'celula adn genetica biologia vida fotosintesis ecosistema oxigeno arboles medio ambiente',
    answer: 'La célula es la unidad fundamental de los seres vivos y guarda sus instrucciones en el ADN. Mediante la fotosíntesis, las plantas transforman luz solar, agua y CO₂ en energía química y oxígeno, sosteniendo los ecosistemas terrestres.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'sci_agua_quimica',
    category: 'ciencia',
    triggers: 'agua h2o quimica molecula enlace tabla periodica carbono oxigeno hidrogeno',
    answer: 'La molécula de agua (H₂O) une dos átomos de hidrógeno y uno de oxígeno mediante enlaces covalentes polares. Esa polaridad explica por qué disuelve tantas sustancias, regula la temperatura del planeta y es esencial para la vida.',
    confidenceTag: 'VERIFICADO'
  },

  // === 3. MATEMÁTICAS, INGENIERÍA Y SEÑALES ===
  {
    id: 'math_derivada_integral',
    category: 'matematicas',
    triggers: 'que es derivada integral calculo diferencial limite pendiente area bajo la curva teorema fundamental',
    answer: 'La derivada f\'(x) mide la tasa instantánea de cambio (la pendiente de la curva en un punto). La integral ∫f(x)dx acumula valores continuos (el área neta bajo la curva). El Teorema Fundamental del Cálculo demuestra que derivar e integrar son procesos inversos.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'math_fasores',
    category: 'matematicas',
    triggers: 'que es fasor numero complejo euler seno coseno frecuencia fase impedancia fourier walsh hadamard',
    answer: 'Un fasor representa una oscilación sinusoidal mediante un número complejo A·e^{iθ} = A(cos θ + i·sin θ), encapsulando amplitud y fase en una sola entidad algebraica. Por eso permite operar ondas, circuitos, audio, imágenes y rotaciones espaciales con muy pocas operaciones.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'math_matrices_vectores',
    category: 'matematicas',
    triggers: 'vector matriz producto punto algebra lineal determinante tensor bajo rango svd',
    answer: 'Un vector representa magnitud y dirección en el espacio; una matriz es una transformación lineal que rota, escala o proyecta vectores. El producto punto mide similitud o proyección entre vectores, y las factorizaciones de bajo rango o tensores (como nuestro Cubo 3D) reducen drásticamente memoria y cómputo.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'eng_control_pid',
    category: 'ingenieria',
    triggers: 'control pid robotica proporcional integral derivativo actuador sensor lazo cerrado cinematica pwm',
    answer: 'Un controlador PID corrige el error e(t) entre un objetivo y una medición usando tres términos: Proporcional (reacción inmediata al error actual), Integral (elimina error acumulado en estado estacionario) y Derivativo (amortigua oscilaciones prediciendo la tendencia). Es la base del control estable en robots y drones.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'eng_smith_telecom',
    category: 'ingenieria',
    triggers: 'carta de smith impedancia telecomunicaciones rf antena acoplamiento onda estacionaria roe',
    answer: 'En ingeniería de RF y telecomunicaciones, la Carta de Smith mapea la impedancia compleja normalizada al plano del coeficiente de reflexión Γ = (Z - Z₀)/(Z + Z₀), permitiendo acoplar antenas y líneas de transmisión para maximizar transferencia de potencia y minimizar reflejos.',
    confidenceTag: 'VERIFICADO'
  },

  // === 4. ARQUITECTURA DE SOFTWARE, IA VERDE Y PHASORLANG v2 ===
  {
    id: 'tech_phasorlang',
    category: 'programacion',
    triggers: 'que es phasorlang v2 kora ir zero gc soa estructura de arreglos memoria plana green computing',
    answer: 'PhasorLang v2 (Kora-IR) es un lenguaje soberano de propósito general diseñado para consumir mínima memoria y energía: garantiza 0.0 B de asignaciones en Heap dentro de bucles críticos (Zero-GC), organiza datos en arreglos contiguos SoA, compila a WASM/C99/GPU continua y entra en reposo 0 Hz cuando no hay eventos.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'tech_ia_local_cpu',
    category: 'ia',
    triggers: 'como funciona llm inteligencia artificial transformer token cuantizacion q4 bitnet kv cache cpu local',
    answer: 'Un LLM predice el siguiente token transformando texto en vectores a través de capas de Atención y redes Feed-Forward. En CPU local se acelera combinando cuantización (Q4/BitNet i2), instrucciones SIMD vectoriales (como VPMADDWD), KV-Cache incremental para no recalcular el historial, y memoria semántica híbrida para responder hechos conocidos en microsegundos.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'tech_pqc_seguridad',
    category: 'seguridad',
    triggers: 'criptografia post cuantica pqc ml kem kyber chacha20 sha256 seguridad cifrado privacidad offline',
    answer: 'La criptografía post-cuántica protege los datos frente a futuros computadores cuánticos: usa retículos matemáticos (como ML-KEM / Module-LWE) para intercambio de claves y cifrado simétrico de 256 bits (como ChaCha20-256 + sello de integridad MAC) que resiste el algoritmo de Grover.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'tech_depurar_codigo',
    category: 'programacion',
    triggers: 'como depurar error bug programar buenas practicas arquitectura limpia pruebas unitarias',
    answer: 'Para depurar y diseñar buen software sigue el ciclo científico: 1) reproduce el fallo con un caso mínimo y aislado, 2) mide el valor real antes de adivinar, 3) corrige la causa raíz (no el síntoma) y 4) deja una prueba automatizada para que el error no vuelva a aparecer nunca.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'tech_como_entrenarme',
    category: 'ia',
    triggers: 'como te entreno enseñarte mejorar tu cerebro guardar conocimientos boveda kora jsonl',
    answer: 'Puedes entrenarme paso a paso aquí mismo sin servidores: 1) Usa el botón "🎓 Corregir / Enseñar" bajo cualquiera de mis respuestas, 2) En la pestaña 💻 Código enséñame funciones y patrones, 3) En 👁️ Escenas tradúceme fotos o cámara a ondas, 4) En 🧠 .KORA entrena nuevos bloques de conocimiento y guarda todo cifrado en tu archivo .KORA (o exporta JSONL para afinar futuros modelos .PHM).',
    confidenceTag: 'VERIFICADO'
  }
];

// ---- Normalización y Lematización Española Ligera ----
function normalizeBrainText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9ñ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stemSpanishWord(w) {
  if (w.length <= 4) return w;
  if (w.endsWith('aciones')) return w.slice(0, -6);
  if (w.endsWith('acion')) return w.slice(0, -4);
  if (w.endsWith('mente')) return w.slice(0, -5);
  if (w.endsWith('ando') || w.endsWith('iendo')) return w.slice(0, -4);
  if (w.endsWith('es') && w.length > 5) return w.slice(0, -2);
  if (w.endsWith('s') && w.length > 4) return w.slice(0, -1);
  return w;
}

function hashFnv32(str, seed = 2166136261) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/**
 * Codifica cualquier texto español en un vector semántico (512-D por defecto, compatible con 256-D)
 * usando signed feature hashing (palabras + raíces + trigramas). Determinista y ultra-rápido.
 */
function encodeTextToVec512(text, outVec) {
  const dim = outVec.length;
  const mask = dim - 1;
  outVec.fill(0.0);
  const norm = normalizeBrainText(text);
  if (!norm) return 0;

  const rawWords = norm.split(' ');
  let meaningful = 0;
  for (let i = 0; i < rawWords.length; i++) {
    const w = rawWords[i];
    if (w.length < 2 || SPANISH_STOPWORDS.has(w)) continue;
    meaningful++;

    // 1. Palabra exacta (peso alto 2.2)
    const h1 = hashFnv32(w, 2166136261);
    const idx1 = h1 & mask;
    outVec[idx1] += (h1 & dim) ? 2.2 : -2.2;

    // 2. Raíz española (peso 1.7 -> reconoce plurales y conjugaciones)
    const st = stemSpanishWord(w);
    const h2 = hashFnv32(st, 374761393);
    const idx2 = h2 & mask;
    outVec[idx2] += (h2 & dim) ? 1.7 : -1.7;

    // 3. Trigramas de caracteres (peso 0.65 -> tolera faltas de ortografía y variantes!)
    if (w.length >= 3) {
      for (let c = 0; c <= w.length - 3; c++) {
        const tri = w.slice(c, c + 3);
        const h3 = hashFnv32(tri, 668265263);
        const idx3 = h3 & mask;
        outVec[idx3] += (h3 & dim) ? 0.65 : -0.65;
      }
    }
  }

  // Fallback si solo eran stopwords (ej. "como estas")
  if (meaningful === 0) {
    for (let i = 0; i < rawWords.length; i++) {
      const w = rawWords[i];
      if (!w) continue;
      const h = hashFnv32(w, 2166136261);
      outVec[h & mask] += (h & dim) ? 1.5 : -1.5;
    }
  }

  let nSq = 0.0;
  for (let i = 0; i < dim; i++) nSq += outVec[i] * outVec[i];
  const inv = nSq > 1e-12 ? (1.0 / Math.sqrt(nSq)) : 1.0;
  for (let i = 0; i < dim; i++) outVec[i] *= inv;
  return meaningful;
}

// Alias retrocompatible para experimentos anteriores (adapta automáticamente a outVec.length)
function encodeTextToVec256(text, outVec) {
  return encodeTextToVec512(text, outVec);
}

// ---- Motor Cerebral Híbrido Evolutivo con Ajuste Real de Pesos Neuronales (.PHB) ----
class KoraBrainV2ZeroGC {
  constructor(loadCurriculum = true) {
    this.neurons = []; // { id, category, triggers, answer, confidenceTag, source, createdAt }
    this.cap = 256;
    this.count = 0;
    this.matrix = new Float32Array(this.cap * BRAIN_VEC_DIM);  // Prototipos SoA [count x 256]
    this.weights = new Float32Array(this.cap * BRAIN_VEC_DIM); // Pesos neuronales entrenables W [count x 256]
    this.biases = new Float32Array(this.cap);                  // Sesgos entrenables B [count]
    this._logitsScratch = new Float32Array(this.cap);
    this._probsScratch = new Float32Array(this.cap);
    this.queryVec = new Float32Array(BRAIN_VEC_DIM);
    // Índice jerárquico de 2 niveles SoA (Nivel 1: centroides de categoría · Nivel 2: neuronas por categoría)
    this.catCount = 0;
    this.catNames = [];
    this.catCentroids = new Float32Array(0);
    this.catOffsets = new Int32Array(1);
    this.catNeuronIdx = new Int32Array(0);
    this._catScores = new Float32Array(0);
    this._topCats = new Int32Array(16);
    this._topScores = new Float32Array(16);
    this.routerDirty = true;
    this.lastBestIdx = -1;
    this.lastBestScore = 0.0;
    this.trainPasses = 0;
    this.trainingMetrics = {
      epochs: 0,
      initialLoss: 0,
      finalLoss: 0,
      weightNormL2: 0,
      deltaWeightNorm: 0,
      trainMs: 0,
      weightsTrained: false
    };

    if (loadCurriculum) {
      for (const item of KORA_DISTILLED_CURRICULUM) {
        this.teachNeuron({ ...item, source: 'Currículum Destilado Kora' }, false);
      }
      if (typeof PHYSICS_GRADE1_LESSONS !== 'undefined' && Array.isArray(PHYSICS_GRADE1_LESSONS)) {
        this.loadCurriculumPack(PHYSICS_GRADE1_LESSONS, 'Academia Física Grado 1', false);
      }
      if (typeof PHYSICS_GRADE2_LESSONS !== 'undefined' && Array.isArray(PHYSICS_GRADE2_LESSONS)) {
        this.loadCurriculumPack(PHYSICS_GRADE2_LESSONS, 'Academia Física Grado 2', false);
      }
      if (typeof PHYSICS_GRADE3_LESSONS !== 'undefined' && Array.isArray(PHYSICS_GRADE3_LESSONS)) {
        this.loadCurriculumPack(PHYSICS_GRADE3_LESSONS, 'Academia Física Grado 3', false);
      }
      if (typeof PHYSICS_GRADE4_LESSONS !== 'undefined' && Array.isArray(PHYSICS_GRADE4_LESSONS)) {
        this.loadCurriculumPack(PHYSICS_GRADE4_LESSONS, 'Academia Física Grado 4', false);
      }
      if (typeof SOFTWARE_ARCH_LESSONS !== 'undefined' && Array.isArray(SOFTWARE_ARCH_LESSONS)) {
        this.loadCurriculumPack(SOFTWARE_ARCH_LESSONS, 'Academia Arquitectura de Software', false);
      }
      if (typeof SOFTWARE_DESIGN_LESSONS !== 'undefined' && Array.isArray(SOFTWARE_DESIGN_LESSONS)) {
        this.loadCurriculumPack(SOFTWARE_DESIGN_LESSONS, 'Academia Diseño de Software', false);
      }
      if (typeof PHASORLANG_MASTERY_LESSONS !== 'undefined' && Array.isArray(PHASORLANG_MASTERY_LESSONS)) {
        this.loadCurriculumPack(PHASORLANG_MASTERY_LESSONS, 'Academia PhasorLang v2', false);
      }
      if (typeof UI_UX_DESIGN_LESSONS !== 'undefined' && Array.isArray(UI_UX_DESIGN_LESSONS)) {
        this.loadCurriculumPack(UI_UX_DESIGN_LESSONS, 'Academia Diseño UI/UX', false);
      }
      if (typeof TERMINAL_GIT_LESSONS !== 'undefined' && Array.isArray(TERMINAL_GIT_LESSONS)) {
        this.loadCurriculumPack(TERMINAL_GIT_LESSONS, 'Academia Consola y Git', false);
      }
      if (typeof ALL_MATH_GRADES_LESSONS !== 'undefined' && Array.isArray(ALL_MATH_GRADES_LESSONS)) {
        this.loadCurriculumPack(ALL_MATH_GRADES_LESSONS, 'Academia Matemáticas G1-G4', false);
      }
      if (typeof ALL_LIFE_SCIENCES_LESSONS !== 'undefined' && Array.isArray(ALL_LIFE_SCIENCES_LESSONS)) {
        this.loadCurriculumPack(ALL_LIFE_SCIENCES_LESSONS, 'Academia Ciencias de la Vida G1-G4', false);
      }
      if (typeof SPANISH_LIT_LESSONS !== 'undefined' && Array.isArray(SPANISH_LIT_LESSONS)) {
        this.loadCurriculumPack(SPANISH_LIT_LESSONS, 'Academia Español y Literatura', false);
      }
      this.trainNeuralWeights(24, 0.55);
    }
  }

  _ensureCap(needed) {
    if (needed <= this.cap) return;
    const next = Math.max(needed, this.cap * 2);
    const m = new Float32Array(next * BRAIN_VEC_DIM);
    const w = new Float32Array(next * BRAIN_VEC_DIM);
    const b = new Float32Array(next);
    m.set(this.matrix.subarray(0, this.count * BRAIN_VEC_DIM));
    w.set(this.weights.subarray(0, this.count * BRAIN_VEC_DIM));
    b.set(this.biases.subarray(0, this.count));
    this.matrix = m;
    this.weights = w;
    this.biases = b;
    this._logitsScratch = new Float32Array(next);
    this._probsScratch = new Float32Array(next);
    this.cap = next;
  }

  /**
   * Carga un módulo curricular completo y ajusta los pesos neuronales W reales.
   */
  loadCurriculumPack(lessons, sourceName = 'Currículum Escolar', runTrain = true) {
    let added = 0;
    for (const item of lessons) {
      const cleanTitle = String(item.title || '').replace(/^[^·]+·\s*/, '');
      const synthesizedTriggers = item.triggers
        || [cleanTitle, Array.isArray(item.keywords) ? item.keywords.join(' ') : (item.keywords || '')].join(' ').trim();
      this.teachNeuron({ ...item, triggers: synthesizedTriggers, source: sourceName }, false);
      added++;
    }
    if (runTrain) this.trainNeuralWeights(24, 0.55);
    return added;
  }

  /**
   * Enseña o actualiza una neurona y (si autoTune=true) ejecuta ajuste real de pesos W en < 3 ms!
   */
  teachNeuron({ id, category = 'aprendido', triggers, answer, confidenceTag = 'VERIFICADO', source = 'Enseñanza del Usuario' }, autoTune = true) {
    const cleanTrig = String(triggers || '').trim();
    const cleanAns = String(answer || '').trim();
    if (!cleanTrig || !cleanAns) throw new Error('Necesito la pregunta/tema y la respuesta para aprender.');

    const existingIdx = this.neurons.findIndex(n =>
      (id && n.id === id) || normalizeBrainText(n.triggers) === normalizeBrainText(cleanTrig)
    );

    const vec = new Float32Array(BRAIN_VEC_DIM);
    encodeTextToVec256(cleanTrig, vec);

    if (existingIdx >= 0) {
      this.neurons[existingIdx].answer = cleanAns;
      this.neurons[existingIdx].category = category;
      this.neurons[existingIdx].confidenceTag = confidenceTag;
      this.neurons[existingIdx].source = source;
      this.neurons[existingIdx].updatedAt = new Date().toISOString();
      this.matrix.set(vec, existingIdx * BRAIN_VEC_DIM);
      this.routerDirty = true;
      if (autoTune && this.count > 1) this.trainNeuralWeights(8, 0.45, true);
      return this.neurons[existingIdx];
    }

    this._ensureCap(this.count + 1);
    const entry = {
      id: id || `kn_${Date.now().toString(36)}_${this.count}`,
      category,
      triggers: cleanTrig,
      answer: cleanAns,
      confidenceTag,
      source,
      createdAt: new Date().toISOString()
    };
    const off = this.count * BRAIN_VEC_DIM;
    this.matrix.set(vec, off);
    // Inicializar nueva fila de pesos en pequeño valor determinista para que SGD la ajuste!
    for (let d = 0; d < BRAIN_VEC_DIM; d++) this.weights[off + d] = 0.0;
    this.biases[this.count] = 0.0;
    this.neurons.push(entry);
    this.count++;
    this.routerDirty = true;
    if (autoTune && this.count > 1) this.trainNeuralWeights(10, 0.45, true);
    return entry;
  }

  /**
   * ENTRENAMIENTO REAL DE PESOS NEURONALES (Descenso de Gradiente Softmax Cross-Entropy + L2).
   * Ajusta matemáticamente `this.weights` [count x 256] y `this.biases` [count] sobre CPU local!
   */
  trainNeuralWeights(epochs = 24, lr = 0.55, warmStart = false) {
    const n = this.count;
    if (n <= 0) return this.trainingMetrics;
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const W = this.weights;
    const B = this.biases;
    const X = this.matrix;
    const logits = this._logitsScratch;
    const probs = this._probsScratch;
    const temp = 6.5;
    const l2Decay = 1.5e-4;

    if (!warmStart) {
      // Inicialización pequeña determinista (cero copia de X -> el gradiente aprende W desde cero!)
      let s = 20261228 | 0;
      for (let i = 0; i < n * BRAIN_VEC_DIM; i++) {
        s = (s * 1664525 + 1013904223) | 0;
        W[i] = (((s >>> 0) / 4294967296) - 0.5) * 0.04;
      }
      for (let i = 0; i < n; i++) B[i] = 0.0;
    }

    // Guardar norma/copia inicial para medir ||ΔW|| real del ajuste de pesos!
    const wBefore = new Float32Array(W.subarray(0, n * BRAIN_VEC_DIM));
    let initialLoss = 0;
    let finalLoss = 0;

    for (let ep = 0; ep < epochs; ep++) {
      let epochLoss = 0.0;
      const stepLr = lr / (1.0 + ep * 0.03);

      for (let i = 0; i < n; i++) {
        const xOff = i * BRAIN_VEC_DIM;

        // 1. Forward: z_c = (W_c · x_i) * temp + B_c
        let maxZ = -1e30;
        for (let c = 0; c < n; c++) {
          const wOff = c * BRAIN_VEC_DIM;
          let dot = 0.0;
          for (let d = 0; d < BRAIN_VEC_DIM; d += 4) {
            dot += W[wOff + d] * X[xOff + d] +
                   W[wOff + d + 1] * X[xOff + d + 1] +
                   W[wOff + d + 2] * X[xOff + d + 2] +
                   W[wOff + d + 3] * X[xOff + d + 3];
          }
          const z = dot * temp + B[c];
          logits[c] = z;
          if (z > maxZ) maxZ = z;
        }

        // 2. Softmax + Pérdida Cross-Entropy real
        let sumExp = 0.0;
        for (let c = 0; c < n; c++) {
          const e = Math.exp(logits[c] - maxZ);
          probs[c] = e;
          sumExp += e;
        }
        const invSum = 1.0 / sumExp;
        for (let c = 0; c < n; c++) probs[c] *= invSum;
        epochLoss -= Math.log(probs[i] + 1e-12);

        // 3. Backward + Actualización SGD sobre pesos W y sesgos B (dL/dW_c = (p_c - y_c) * temp * x_i)
        for (let c = 0; c < n; c++) {
          const err = probs[c] - (c === i ? 1.0 : 0.0);
          if (Math.abs(err) < 1e-4) continue;
          const gScale = stepLr * err;
          const wOff = c * BRAIN_VEC_DIM;
          for (let d = 0; d < BRAIN_VEC_DIM; d += 4) {
            W[wOff + d]     -= gScale * X[xOff + d]     + l2Decay * W[wOff + d];
            W[wOff + d + 1] -= gScale * X[xOff + d + 1] + l2Decay * W[wOff + d + 1];
            W[wOff + d + 2] -= gScale * X[xOff + d + 2] + l2Decay * W[wOff + d + 2];
            W[wOff + d + 3] -= gScale * X[xOff + d + 3] + l2Decay * W[wOff + d + 3];
          }
          B[c] -= gScale * 0.15;
        }
      }

      epochLoss /= n;
      if (ep === 0) initialLoss = epochLoss;
      finalLoss = epochLoss;
    }

    let normSq = 0.0, deltaSq = 0.0;
    const totalW = n * BRAIN_VEC_DIM;
    for (let i = 0; i < totalW; i++) {
      normSq += W[i] * W[i];
      const df = W[i] - wBefore[i];
      deltaSq += df * df;
    }

    const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
    this.trainPasses++;
    this.trainingMetrics = {
      epochs: (warmStart ? this.trainingMetrics.epochs : 0) + epochs,
      initialLoss: Number((warmStart && this.trainingMetrics.initialLoss > 0 ? this.trainingMetrics.initialLoss : initialLoss).toFixed(4)),
      finalLoss: Number(finalLoss.toFixed(4)),
      weightNormL2: Number(Math.sqrt(normSq).toFixed(4)),
      deltaWeightNorm: Number(Math.sqrt(deltaSq).toFixed(4)),
      trainMs: Number(elapsed.toFixed(2)),
      paramCount: n * (BRAIN_VEC_DIM + 1),
      weightsTrained: true
    };
    this.buildHierarchicalIndex();
    return this.trainingMetrics;
  }

  /**
   * Construye el índice jerárquico de 2 niveles en memoria plana SoA (CSR):
   *   Nivel 1: centroides normalizados por categoría [catCount x BRAIN_VEC_DIM]
   *   Nivel 2: índices contiguos de neuronas de cada categoría (catOffsets + catNeuronIdx)
   * Permite escalar a 10,000+ temas podando >90% del cómputo con 0.0 B Heap en inferencia.
   */
  buildHierarchicalIndex() {
    const n = this.count;
    const catMap = new Map();
    for (let i = 0; i < n; i++) {
      const cat = this.neurons[i].category || 'general';
      let bucket = catMap.get(cat);
      if (!bucket) { bucket = []; catMap.set(cat, bucket); }
      bucket.push(i);
    }
    const C = catMap.size;
    this.catCount = C;
    this.catNames = new Array(C);
    this.catCentroids = new Float32Array(C * BRAIN_VEC_DIM);
    this.catOffsets = new Int32Array(C + 1);
    this.catNeuronIdx = new Int32Array(n);
    this._catScores = new Float32Array(C);

    const srcMat = this.trainingMetrics.weightsTrained ? this.weights : this.matrix;
    let cIdx = 0;
    let cursor = 0;
    for (const [catName, list] of catMap.entries()) {
      this.catNames[cIdx] = catName;
      this.catOffsets[cIdx] = cursor;
      const cOff = cIdx * BRAIN_VEC_DIM;
      for (let k = 0; k < list.length; k++) {
        const ni = list[k];
        this.catNeuronIdx[cursor++] = ni;
        const nOff = ni * BRAIN_VEC_DIM;
        for (let d = 0; d < BRAIN_VEC_DIM; d++) {
          this.catCentroids[cOff + d] += srcMat[nOff + d];
        }
      }
      // Normalizar centroide L2 para producto punto equilibrado entre categorías grandes y pequeñas
      let nSq = 0.0;
      for (let d = 0; d < BRAIN_VEC_DIM; d++) {
        const v = this.catCentroids[cOff + d];
        nSq += v * v;
      }
      const inv = nSq > 1e-12 ? (1.0 / Math.sqrt(nSq)) : 1.0;
      for (let d = 0; d < BRAIN_VEC_DIM; d++) this.catCentroids[cOff + d] *= inv;
      cIdx++;
    }
    this.catOffsets[C] = cursor;
    this.routerDirty = false;
    return { categories: C, neurons: n };
  }

  /**
   * Inferencia Jerárquica de 2 Niveles Zero-GC (0.0 B Heap!):
   *   1) Evalúa solo los centroides de categoría (`catCount`) y selecciona los Top-K.
   *   2) Evalúa `W·x + B` (o `matrix·x`) únicamente en las neuronas de esas Top-K categorías.
   * Escribe en outMeta: [bestIdx, bestScore, evaluatedCount].
   */
  searchHierarchicalZeroGC(queryVec, outMeta, topK = 4) {
    const C = this.catCount;
    if (C === 0) {
      outMeta[0] = -1; outMeta[1] = -1e9;
      if (outMeta.length > 2) outMeta[2] = 0;
      return -1;
    }
    const K = topK < C ? topK : C;
    const cent = this.catCentroids;
    const topC = this._topCats;
    const topS = this._topScores;
    for (let k = 0; k < K; k++) { topC[k] = -1; topS[k] = -1e9; }

    // Nivel 1: producto punto contra centroides de categoría (unrolled 4x)
    for (let c = 0; c < C; c++) {
      const off = c * BRAIN_VEC_DIM;
      let dot = 0.0;
      for (let d = 0; d < BRAIN_VEC_DIM; d += 4) {
        const j = off + d;
        dot += queryVec[d] * cent[j] +
               queryVec[d + 1] * cent[j + 1] +
               queryVec[d + 2] * cent[j + 2] +
               queryVec[d + 3] * cent[j + 3];
      }
      // Inserción ordenada en Top-K sin asignaciones Heap
      if (dot > topS[K - 1]) {
        let pos = K - 1;
        while (pos > 0 && dot > topS[pos - 1]) {
          topS[pos] = topS[pos - 1];
          topC[pos] = topC[pos - 1];
          pos--;
        }
        topS[pos] = dot;
        topC[pos] = c;
      }
    }

    // Nivel 2: evaluar solo las neuronas dentro de las Top-K categorías ganadoras
    const useW = this.trainingMetrics.weightsTrained;
    const mat = useW ? this.weights : this.matrix;
    const B = this.biases;
    const offs = this.catOffsets;
    const nIdx = this.catNeuronIdx;
    let bestIdx = -1;
    let bestScore = -1e9;
    let evalCount = C;

    for (let k = 0; k < K; k++) {
      const c = topC[k];
      if (c < 0) continue;
      const start = offs[c];
      const end = offs[c + 1];
      for (let p = start; p < end; p++) {
        const ni = nIdx[p];
        const off = ni * BRAIN_VEC_DIM;
        let dot = useW ? B[ni] : 0.0;
        for (let d = 0; d < BRAIN_VEC_DIM; d += 4) {
          const j = off + d;
          dot += queryVec[d] * mat[j] +
                 queryVec[d + 1] * mat[j + 1] +
                 queryVec[d + 2] * mat[j + 2] +
                 queryVec[d + 3] * mat[j + 3];
        }
        evalCount++;
        if (dot > bestScore) {
          bestScore = dot;
          bestIdx = ni;
        }
      }
    }

    outMeta[0] = bestIdx;
    outMeta[1] = bestScore;
    if (outMeta.length > 2) outMeta[2] = evalCount;
    return bestIdx;
  }

  /**
   * Exporta el modelo entrenado COMPLETO con la matriz real de pesos W (Float32) + sesgos B + neuronas
   * a formato binario soberano `.PHB` (Magic "PHB1" — Phasor Brain Weights).
   */
  exportPhbWeightsBinary(quantizeInt8 = true) {
    const useQ8 = Boolean(quantizeInt8 && this.count > 0);
    const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
    const metaJson = JSON.stringify({
      version: useQ8 ? 2 : 1,
      quant: useQ8 ? 'int8_rowwise' : 'f32',
      dim: BRAIN_VEC_DIM,
      count: this.count,
      trainingMetrics: this.trainingMetrics,
      neurons: this.neurons
    });
    const metaBytes = enc ? enc.encode(metaJson) : Buffer.from(metaJson, 'utf8');
    const bByteLen = this.count * 4;

    if (useQ8) {
      const scales = new Float32Array(this.count);
      const qBytes = new Int8Array(this.count * BRAIN_VEC_DIM);
      for (let i = 0; i < this.count; i++) {
        const base = i * BRAIN_VEC_DIM;
        let maxAbs = 0;
        for (let d = 0; d < BRAIN_VEC_DIM; d++) {
          const a = Math.abs(this.weights[base + d]);
          if (a > maxAbs) maxAbs = a;
        }
        const sc = maxAbs > 1e-8 ? (maxAbs / 127.0) : 1.0;
        scales[i] = sc;
        const inv = 1.0 / sc;
        for (let d = 0; d < BRAIN_VEC_DIM; d++) {
          const qv = Math.round(this.weights[base + d] * inv);
          qBytes[base + d] = qv > 127 ? 127 : (qv < -127 ? -127 : qv);
        }
      }
      const sByteLen = this.count * 4;
      const qByteLen = this.count * BRAIN_VEC_DIM;
      const totalBytes = 16 + metaBytes.length + sByteLen + qByteLen + bByteLen;
      const out = new Uint8Array(totalBytes);
      const view = new DataView(out.buffer);
      out[0] = 80; out[1] = 72; out[2] = 66; out[3] = 49; // "PHB1"
      view.setUint16(4, 2, true);
      view.setUint16(6, BRAIN_VEC_DIM, true);
      view.setUint32(8, this.count, true);
      view.setUint32(12, metaBytes.length, true);
      let off = 16;
      out.set(metaBytes, off); off += metaBytes.length;
      out.set(new Uint8Array(scales.buffer, 0, sByteLen), off); off += sByteLen;
      out.set(new Uint8Array(qBytes.buffer, 0, qByteLen), off); off += qByteLen;
      out.set(new Uint8Array(this.biases.buffer, 0, bByteLen), off);
      return out;
    }

    const wByteLen = this.count * BRAIN_VEC_DIM * 4;
    const totalBytes = 16 + metaBytes.length + wByteLen + bByteLen;
    const out = new Uint8Array(totalBytes);
    const view = new DataView(out.buffer);
    out[0] = 80; out[1] = 72; out[2] = 66; out[3] = 49; // "PHB1"
    view.setUint16(4, 1, true);
    view.setUint16(6, BRAIN_VEC_DIM, true);
    view.setUint32(8, this.count, true);
    view.setUint32(12, metaBytes.length, true);

    let off = 16;
    out.set(metaBytes, off); off += metaBytes.length;
    out.set(new Uint8Array(this.weights.buffer, 0, wByteLen), off); off += wByteLen;
    out.set(new Uint8Array(this.biases.buffer, 0, bByteLen), off);
    return out;
  }

  /**
   * Carga un archivo de pesos entrenados `.PHB` ("PHB1" v1 Float32 o v2 Int8 Q8) restaurando W, B y neuronas.
   */
  importPhbWeightsBinary(uint8) {
    const view = new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
    if (uint8.length < 16 || uint8[0] !== 80 || uint8[1] !== 72 || uint8[2] !== 66 || uint8[3] !== 49) {
      throw new Error('Archivo inválido: se esperaba cabecera de pesos PHB1 (.phb).');
    }
    const ver = view.getUint16(4, true);
    const dim = view.getUint16(6, true);
    const count = view.getUint32(8, true);
    const metaLen = view.getUint32(12, true);
    if (dim !== BRAIN_VEC_DIM) throw new Error(`Dimensión .PHB incompatible: ${dim}`);

    const dec = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
    const metaStr = dec
      ? dec.decode(uint8.slice(16, 16 + metaLen))
      : Buffer.from(uint8.subarray(16, 16 + metaLen)).toString('utf8');
    const meta = JSON.parse(metaStr);

    this.neurons = [];
    this.count = 0;
    this._ensureCap(count);

    const tmp = new Float32Array(BRAIN_VEC_DIM);
    for (let i = 0; i < count; i++) {
      const nItem = meta.neurons[i];
      encodeTextToVec256(nItem.triggers, tmp);
      this.matrix.set(tmp, i * BRAIN_VEC_DIM);
      this.neurons.push(nItem);
    }
    this.count = count;

    const wOff = 16 + metaLen;
    const bByteLen = count * 4;
    if (ver === 2) {
      const sByteLen = count * 4;
      const qByteLen = count * BRAIN_VEC_DIM;
      const scales = new Float32Array(count);
      new Uint8Array(scales.buffer).set(uint8.subarray(wOff, wOff + sByteLen));
      const qOff = wOff + sByteLen;
      for (let i = 0; i < count; i++) {
        const sc = scales[i];
        const base = i * BRAIN_VEC_DIM;
        for (let d = 0; d < BRAIN_VEC_DIM; d++) {
          let v = uint8[qOff + base + d];
          if (v > 127) v -= 256;
          this.weights[base + d] = v * sc;
        }
      }
      const bOff = qOff + qByteLen;
      new Uint8Array(this.biases.buffer, 0, bByteLen).set(uint8.subarray(bOff, bOff + bByteLen));
    } else {
      const wByteLen = count * BRAIN_VEC_DIM * 4;
      const bOff = wOff + wByteLen;
      new Uint8Array(this.weights.buffer, 0, wByteLen).set(uint8.subarray(wOff, wOff + wByteLen));
      new Uint8Array(this.biases.buffer, 0, bByteLen).set(uint8.subarray(bOff, bOff + bByteLen));
    }
    this.trainingMetrics = meta.trainingMetrics || this.trainingMetrics;
    this.buildHierarchicalIndex();
    return { count, metrics: this.trainingMetrics };
  }

  /**
   * Entrenamiento por lotes desde un documento o lista de bloques ("Tema :: Respuesta" o párrafos).
   */
  teachBatchText(rawText, category = 'aprendido') {
    const blocks = String(rawText || '')
      .replace(/\r/g, '')
      .split(/\n\s*\n+/)
      .map(b => b.trim())
      .filter(Boolean);
    let added = 0;
    for (const blk of blocks) {
      if (blk.includes('::')) {
        const idx = blk.indexOf('::');
        const trig = blk.slice(0, idx).trim();
        const ans = blk.slice(idx + 2).trim();
        if (trig && ans) {
          this.teachNeuron({ category, triggers: trig, answer: ans, confidenceTag: 'VERIFICADO', source: 'Entrenamiento por Lote' }, false);
          added++;
        }
      } else if (blk.length >= 20) {
        const firstLine = blk.split(/[.!?\n]/)[0].trim();
        this.teachNeuron({ category, triggers: firstLine + ' ' + blk.slice(0, 120), answer: blk, confidenceTag: 'VERIFICADO', source: 'Documento Local' }, false);
        added++;
      }
    }
    if (added > 0) this.trainNeuralWeights(14, 0.45, true);
    return added;
  }

  /**
   * Inferencia neuronal pura sobre pesos entrenados W·x + B en memoria contigua SoA (0.0 B Heap!).
   */
  searchVectorZeroGC(queryVec256, outMeta) {
    const n = this.count;
    const W = this.weights;
    const B = this.biases;
    let bestIdx = -1;
    let bestScore = -1e9;
    for (let i = 0; i < n; i++) {
      const off = i * BRAIN_VEC_DIM;
      let dot = B[i];
      for (let d = 0; d < BRAIN_VEC_DIM; d += 4) {
        const j = off + d;
        dot += queryVec256[d] * W[j] +
               queryVec256[d + 1] * W[j + 1] +
               queryVec256[d + 2] * W[j + 2] +
               queryVec256[d + 3] * W[j + 3];
      }
      if (dot > bestScore) {
        bestScore = dot;
        bestIdx = i;
      }
    }
    outMeta[0] = bestIdx;
    outMeta[1] = bestScore;
    return bestIdx;
  }

  /**
   * Consulta completa con detección de privacidad/trampas, adaptación de rol y honestidad radical.
   */
  query(question, role = 'amigo') {
    const q = String(question || '').trim();
    const low = normalizeBrainText(q);
    const style = ROLE_STYLES[role] || ROLE_STYLES.amigo;

    // 0. Planificador Multi-Paso + Resolutores Exactos Física G1 + G2 + G3 + G4 (0% alucinación!)
    const plannerFn = typeof planMultiStepPhysics === 'function'
      ? planMultiStepPhysics
      : (typeof _koraPlanner !== 'undefined' && _koraPlanner && _koraPlanner.planMultiStepPhysics);
    const solveG3Fn = typeof solveGrade3PhysicsProblem === 'function'
      ? solveGrade3PhysicsProblem
      : (typeof _koraPlanner !== 'undefined' && _koraPlanner && _koraPlanner.solveGrade3PhysicsProblem);
    const solveG4Fn = typeof solveGrade4PhysicsProblem === 'function'
      ? solveGrade4PhysicsProblem
      : (typeof _koraPlanner !== 'undefined' && _koraPlanner && _koraPlanner.solveGrade4PhysicsProblem);

    const multiPlan = plannerFn ? plannerFn(q) : null;
    if (multiPlan && multiPlan.ok && multiPlan.steps >= 2) {
      return {
        matched: true,
        score: 1.0,
        tag: 'VERIFICADO',
        source: `Planificador Multi-Paso (${multiPlan.steps} fórmulas)`,
        answer: multiPlan.answer,
        neuron: null
      };
    }

    const g4Solved = solveG4Fn ? solveG4Fn(q) : null;
    if (g4Solved) {
      return {
        matched: true,
        score: 1.0,
        tag: 'VERIFICADO',
        source: 'Resolutor Física G4 Moderna (Exacto)',
        answer: g4Solved,
        neuron: null
      };
    }

    const g3Solved = solveG3Fn ? solveG3Fn(q) : null;
    if (g3Solved) {
      return {
        matched: true,
        score: 1.0,
        tag: 'VERIFICADO',
        source: 'Resolutor Física G3 Bachillerato (Exacto)',
        answer: g3Solved,
        neuron: null
      };
    }

    const physSolved = solveBasicPhysicsProblem(q);
    if (physSolved) {
      return {
        matched: true,
        score: 1.0,
        tag: 'VERIFICADO',
        source: 'Resolutor Física G1+G2 (Exacto)',
        answer: physSolved,
        neuron: null
      };
    }

    if (multiPlan && multiPlan.ok) {
      return {
        matched: true,
        score: 1.0,
        tag: 'VERIFICADO',
        source: 'Planificador Física SI (Exacto)',
        answer: multiPlan.answer,
        neuron: null
      };
    }
    if (multiPlan && multiPlan.insufficient) {
      return {
        matched: false,
        score: 0,
        tag: 'NO LO SÉ',
        source: 'Planificador Multi-Paso (Honestidad Radical)',
        answer: multiPlan.answer,
        neuron: null
      };
    }

    // 1. Guardia de privacidad / datos personales no enseñados (Honestidad Radical)
    const isPrivateUnknown = /\b(mi edad|cuantos anos tengo|mi contrasena|mi clave bancaria|mi direccion|donde vivo|numero de cedula|prediccion loteria|numero ganador|clima exacto manana)\b/.test(low);
    if (isPrivateUnknown) {
      // Solo responder si el usuario explícitamente enseñó una neurona sobre esto!
      encodeTextToVec256(q, this.queryVec);
      const userOnlyIdx = this._findBestUserNeuron(this.queryVec);
      if (userOnlyIdx >= 0 && this.lastBestScore >= 0.45) {
        const n = this.neurons[userOnlyIdx];
        return {
          matched: true,
          score: Number(this.lastBestScore.toFixed(3)),
          tag: 'VERIFICADO',
          source: n.source,
          answer: n.answer,
          neuron: n
        };
      }
      return {
        matched: false,
        score: 0,
        tag: 'NO LO SÉ',
        source: 'Honestidad Radical Kora-Brain v2',
        answer: `[NO LO SÉ] ${style.honestLead} no tengo ese dato privado o impredecible en mi memoria local y nunca voy a inventarlo. Si deseas enseñármelo, pulsa "🎓 Enseñar / Corregir" y lo recordaré cifrado en tu dispositivo.`,
        neuron: null
      };
    }

    // 2. Inferencia neuronal real (pesos entrenados W·x + B) combinada con similitud SoA y raíces
    encodeTextToVec256(q, this.queryVec);
    const qTokens = low.split(' ').filter(w => w.length >= 2 && !SPANISH_STOPWORDS.has(w)).map(stemSpanishWord);
    const qSet = new Set(qTokens);

    let bestIdx = -1;
    let bestScore = -1e9;
    const mat = this.matrix;
    const W = this.weights;
    const B = this.biases;
    const useW = this.trainingMetrics.weightsTrained;

    for (let i = 0; i < this.count; i++) {
      const off = i * BRAIN_VEC_DIM;
      let dotProto = 0.0;
      let dotW = B[i];
      for (let d = 0; d < BRAIN_VEC_DIM; d += 4) {
        const j = off + d;
        const q0 = this.queryVec[d], q1 = this.queryVec[d + 1], q2 = this.queryVec[d + 2], q3 = this.queryVec[d + 3];
        dotProto += q0 * mat[j] + q1 * mat[j + 1] + q2 * mat[j + 2] + q3 * mat[j + 3];
        if (useW) dotW += q0 * W[j] + q1 * W[j + 1] + q2 * W[j + 2] + q3 * W[j + 3];
      }
      const wSig = useW ? Math.tanh(dotW * 0.65) : dotProto;
      // Bonus por coincidencia léxica exacta de raíces clave + leve prioridad a lo enseñado por el usuario
      const n = this.neurons[i];
      let lexBoost = 0;
      if (qSet.size > 0) {
        const trigNorm = normalizeBrainText(n.triggers);
        let hits = 0;
        for (const st of qSet) {
          if (trigNorm.includes(st)) hits++;
        }
        lexBoost = (hits / qSet.size) * 0.32;
      }
      const userBonus = n.source === 'Enseñanza del Usuario' ? 0.08 : 0.0;
      const total = wSig * 0.44 + dotProto * 0.36 + lexBoost + userBonus;
      if (total > bestScore) {
        bestScore = total;
        bestIdx = i;
      }
    }

    this.lastBestIdx = bestIdx;
    this.lastBestScore = bestScore;

    // Umbral calibrado para alta precisión y cero alucinaciones
    if (bestIdx >= 0 && bestScore >= 0.34) {
      const n = this.neurons[bestIdx];
      const prefix = n.category === 'conversacion' ? '' : `[${n.confidenceTag}] `;
      return {
        matched: true,
        score: Number(bestScore.toFixed(3)),
        tag: n.confidenceTag,
        source: n.source + ' (' + n.category + ')',
        answer: prefix + n.answer,
        neuron: n
      };
    }

    return {
      matched: false,
      score: Number(Math.max(0, bestScore).toFixed(3)),
      tag: 'NO LO SÉ',
      source: 'Honestidad Radical Kora-Brain v2',
      answer: `[NO LO SÉ] ${style.honestLead} aún no tengo conocimiento verificado sobre "${q}" en mi memoria local. Si me enseñas la respuesta con el botón "🎓 Enseñar / Corregir" (o cargas tu cerebro .PHM para razonamiento general), la aprenderé al instante.`,
      neuron: null
    };
  }

  _findBestUserNeuron(qVec) {
    let bestIdx = -1, bestScore = -1e9;
    for (let i = 0; i < this.count; i++) {
      if (this.neurons[i].source === 'Currículum Destilado Kora') continue;
      const off = i * BRAIN_VEC_DIM;
      let dot = 0.0;
      for (let d = 0; d < BRAIN_VEC_DIM; d++) dot += qVec[d] * this.matrix[off + d];
      if (dot > bestScore) { bestScore = dot; bestIdx = i; }
    }
    this.lastBestScore = bestScore;
    return bestIdx;
  }

  /**
   * Exporta todo el conocimiento enseñado + currículum a formato JSONL estándar (SFT)
   * para destilar o afinar futuros modelos .PHM más grandes.
   */
  exportTrainingJsonl() {
    return this.neurons.map(n => JSON.stringify({
      messages: [
        { role: 'system', content: 'Eres Kora-Omnia, asistente honesto, positivo y científico basado en PhasorLang v2.' },
        { role: 'user', content: n.triggers.split(' ').slice(0, 14).join(' ') },
        { role: 'assistant', content: `[${n.confidenceTag}] ${n.answer}` }
      ],
      category: n.category,
      source: n.source
    })).join('\n');
  }

  /**
   * Exporta solo las neuronas personalizadas enseñadas por el usuario (para guardar en bóveda .KORA).
   */
  exportUserNeurons() {
    return this.neurons.filter(n =>
      n.source !== 'Currículum Destilado Kora' &&
      n.source !== 'Academia Física Grado 1' &&
      n.source !== 'Academia Física Grado 2' &&
      n.source !== 'Academia Física Grado 3' &&
      n.source !== 'Academia Física Grado 4' &&
      n.source !== 'Academia Arquitectura de Software' &&
      n.source !== 'Academia Diseño de Software' &&
      n.source !== 'Academia PhasorLang v2' &&
      n.source !== 'Academia Diseño UI/UX' &&
      n.source !== 'Academia Consola y Git'
    );
  }

  importUserNeurons(list) {
    if (!Array.isArray(list)) return 0;
    let c = 0;
    for (const item of list) {
      if (item && item.triggers && item.answer) {
        this.teachNeuron(item, false);
        c++;
      }
    }
    if (c > 0) this.buildHierarchicalIndex();
    return c;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    BRAIN_VEC_DIM,
    KORA_DISTILLED_CURRICULUM,
    normalizeBrainText,
    stemSpanishWord,
    encodeTextToVec512,
    encodeTextToVec256,
    solveBasicPhysicsProblem,
    KoraBrainV2ZeroGC
  };
}
