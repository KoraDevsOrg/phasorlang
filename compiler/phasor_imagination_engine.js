'use strict';

// ============================================================================
// COMPILER/PHASOR_IMAGINATION_ENGINE.JS — Fase 14: Phasor Imaginación (.PHI)
// Reinterpretación Semántica Texto / Documento -> Escenas 3D Continuas + Video
// Narrado + Imágenes HD en GPU (WebGL2 SDF+PBR), 100% Offline y Zero-Storage.
//
// Invariantes:
//   - Vector continuo de escena de 32 floats (128 bytes/frame hacia la GPU)
//   - Interpolación Hermite continua entre escenas en 0.0 B Heap (Zero-GC)
//   - Compositor GPU multi-elemento (5 entornos × 6 sujetos 3D × clima × hora)
//   - Formato binario soberano `.PHI` ("PHI1") ~1-3 KB para una película completa
// ============================================================================

const PHI_STATE_DIM = 32;

// Mapa explícito de índices del vector de escena uState[0..31]:
//  0: terrainType     (0=Océano, 1=Montañas, 2=Desierto, 3=Ciudad Futurista, 4=Cosmos)
//  1: subjectType     (0=Paisaje, 1=Avatar 3D, 2=Planeta+Anillos, 3=Átomo Cuántico, 4=Cristal/Templo, 5=Bosque/Faro)
//  2: timeOfDay       (0=Amanecer, 0.28=Día, 0.62=Atardecer, 0.92=Noche/Cosmos)
//  3: weatherType     (0=Despejado, 1=Lluvia, 2=Nieve/Luciérnagas, 3=Chispas Cuánticas)
//  4: weatherAmount   (0..1)
//  5: emotion         (-1=Reflexivo/Dramático, 0=Sereno, +1=Alegre/Luminoso)
//  6: fogDensity      (0..1)
//  7: cloudDensity    (0..1)
//  8: sunElev         (-0.3..1.0)
//  9: sunAzim         (-3.14..3.14)
// 10: skyR            (0..1)
// 11: skyG            (0..1)
// 12: skyB            (0..1)
// 13: horizonR        (0..1)
// 14: horizonG        (0..1)
// 15: horizonB        (0..1)
// 16: accentR         (0..1)
// 17: accentG         (0..1)
// 18: accentB         (0..1)
// 19: groundR         (0..1)
// 20: groundG         (0..1)
// 21: groundB         (0..1)
// 22: camMode         (0=Órbita, 1=Vuelo/Travelling, 2=Primer Plano, 3=Grúa Ascendente)
// 23: camDist         (2.2..9.5)
// 24: camHeight       (0.4..4.2)
// 25: camSpeed        (0.05..0.6)
// 26: subjectScale    (0.6..1.5)
// 27: waveAmp         (0.05..1.0)
// 28: auroraAmount    (0..1)
// 29: starDensity     (0..1)
// 30: bloomGlow       (0.1..1.2)
// 31: sceneProgress   (0..1, actualizado en tiempo real)

function normalizeEs(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function hasAny(normText, words) {
  const padded = ' ' + normText.replace(/[^a-z0-9]+/g, ' ') + ' ';
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w.length <= 3) {
      if (padded.includes(' ' + w + ' ')) return true;
    } else if (normText.includes(w)) {
      return true;
    }
  }
  return false;
}

/**
 * Compila una oración o párrafo a un vector semántico continuo de 32 floats (128 B).
 */
function analyzeSceneSemantics(text, sceneIndex = 0) {
  const norm = normalizeEs(text);
  const padded = ' ' + norm.replace(/[^a-z0-9]+/g, ' ') + ' ';
  const v = new Float32Array(PHI_STATE_DIM);

  // ---- 1. Entorno / Terreno (terrainType: 0..4) por puntuación semántica ponderada ----
  const tScores = [0, 0, 0, 0, 0]; // 0=Océano, 1=Montañas, 2=Desierto, 3=Ciudad, 4=Cosmos
  const addScore = (idx, words, w = 2) => {
    for (let i = 0; i < words.length; i++) {
      const kw = words[i];
      const hit = kw.length <= 3 ? padded.includes(' ' + kw + ' ') : norm.includes(kw);
      if (hit) tScores[idx] += w;
    }
  };
  addScore(0, ['oceano', 'mar', 'olas', 'ola', 'playa', 'isla', 'barco', 'navegar', 'costa', 'lago', 'horizonte marino'], 3);
  addScore(0, ['agua', 'rio', 'faro'], 1);
  addScore(1, ['montana', 'valle', 'cordillera', 'bosque', 'pradera', 'nieve', 'cumbre', 'naturaleza', 'sendero', 'camino'], 3);
  addScore(1, ['arbol', 'campo', 'tierra'], 1);
  addScore(2, ['desierto', 'duna', 'arena', 'sahara', 'oasis', 'piramide', 'caminante'], 3);
  addScore(3, ['ciudad', 'edificio', 'torre', 'futurista', 'laboratorio', 'robot', 'metropolis', 'arquitectura', 'puente'], 3);
  addScore(3, ['futuro', 'tecnologia', 'cyber', 'ingenieria', 'ciencia'], 1);
  addScore(4, ['espacio', 'cosmos', 'universo', 'galaxia', 'planeta', 'saturno', 'supernova', 'nebulosa', 'astron'], 3);
  addScore(4, ['estrella', 'orbita', 'gravedad', 'luna', 'avatar', 'kora'], 2);

  let terrain = 1; // Montañas por defecto si no hay pista fuerte
  let bestTScore = 0;
  for (let i = 0; i < 5; i++) {
    if (tScores[i] > bestTScore) { bestTScore = tScores[i]; terrain = i; }
  }
  if (bestTScore === 0 && hasAny(norm, ['hola', 'amigo', 'familia', 'habla', 'conversa', 'asistente', 'voz'])) {
    terrain = 4;
  }

  // ---- 2. Sujeto Focal 3D (subjectType: 0..5) ----
  let subject = 0; // Paisaje puro
  if (hasAny(norm, ['avatar', 'asistente', 'kora', 'habla', 'conversa', 'rostro', 'mirada', 'sonrisa', 'companero', 'amigo', 'hermano', 'hija', 'persona', 'explica', 'saluda'])) {
    subject = 1; // Avatar 3D expresivo
  } else if (hasAny(norm, ['planeta', 'saturno', 'tierra', 'jupiter', 'marte', 'sistema solar', 'cosmos', 'luna', 'orbita celeste', 'mundo'])) {
    subject = 2; // Planeta con anillos + luna
  } else if (hasAny(norm, ['atomo', 'cuantic', 'particula', 'cern', 'energia', 'fisica', 'fasor', 'electr', 'proton', 'onda', 'ciencia', 'molecula', 'integral', 'matematica'])) {
    subject = 3; // Átomo / Núcleo cuántico
  } else if (hasAny(norm, ['cristal', 'templo', 'monumento', 'luz divina', 'esperanza', 'fe', 'paz', 'sabiduria', 'piramide', 'santuario', 'faro de luz', 'corazon', 'espiritu'])) {
    subject = 4; // Templo / Cristal de luz
  } else if (hasAny(norm, ['bosque', 'arbol', 'faro', 'torre', 'cabana', 'pinos', 'jardin', 'vida', 'semilla', 'hogar'])) {
    subject = 5; // Bosque / Faro cálido
  }

  // ---- 3. Hora del día y Atmósfera (timeOfDay: 0..1) ----
  let timeOfDay = 0.28; // Día claro por defecto
  if (hasAny(norm, ['noche', 'nocturn', 'estrella', 'luna', 'oscuro', 'cosmos', 'espacio', 'galaxia', 'nebulosa', 'cuantic', 'misterio', 'sueno']) || terrain === 4) {
    timeOfDay = 0.92;
  } else if (hasAny(norm, ['amanecer', 'alba', 'manana', 'despertar', 'nuevo dia'])) {
    timeOfDay = 0.06;
  } else if (hasAny(norm, ['atardecer', 'ocaso', 'dorado', 'crepusculo', 'tarde', 'puesta de sol', 'calido'])) {
    timeOfDay = 0.62;
  } else if (terrain === 3) {
    timeOfDay = 0.80; // Noche neón en ciudad futurista
  }

  // ---- 4. Clima y Partículas (weatherType: 0..3) ----
  let weather = 0;
  let weatherAmt = 0.15;
  if (hasAny(norm, ['lluvia', 'tormenta', 'aguacero', 'gotas', 'tempestad', 'lloviendo'])) {
    weather = 1; weatherAmt = 0.85;
  } else if (hasAny(norm, ['nieve', 'nevando', 'invierno', 'frio', 'luciernaga', 'copos', 'brisa suave', 'magico'])) {
    weather = 2; weatherAmt = 0.78;
  } else if (hasAny(norm, ['cuantic', 'energia', 'chispas', 'particula', 'cosmos', 'estelar', 'fasor', 'estrella', 'avatar', 'cristal'])) {
    weather = 3; weatherAmt = 0.72;
  }

  // ---- 5. Emoción (-1..+1) ----
  let emotion = 0.25;
  if (hasAny(norm, ['feliz', 'alegre', 'sonri', 'gratitud', 'amor', 'paz', 'esperanza', 'luz', 'hermoso', 'maravill', 'buen vivir', 'familia', 'recuerdo'])) {
    emotion = 0.85;
  } else if (hasAny(norm, ['triste', 'tormenta', 'miedo', 'peligro', 'sombra', 'guerra', 'problema', 'alerta', 'duda', 'crisis'])) {
    emotion = -0.65;
  } else if (hasAny(norm, ['ciencia', 'estudio', 'analisis', 'fisica', 'sereno', 'calma', 'reflexion'])) {
    emotion = 0.15;
  }

  // ---- 6. Paleta Cromática Derivada Físicamente (Cielo, Horizonte, Acento, Suelo) ----
  let skyR = 0.12, skyG = 0.34, skyB = 0.68;
  let horR = 0.62, horG = 0.80, horB = 0.95;
  let accR = 0.25, accG = 0.78, accB = 1.00;
  let gndR = 0.18, gndG = 0.36, gndB = 0.24;
  let sunElev = 0.48;
  let aurora = 0.0;
  let stars = 0.05;
  let fog = 0.24;
  let clouds = 0.45;

  if (timeOfDay < 0.18) {
    // Amanecer rosado-dorado
    skyR = 0.22; skyG = 0.26; skyB = 0.56;
    horR = 0.98; horG = 0.64; horB = 0.48;
    accR = 1.00; accG = 0.76; accB = 0.42;
    sunElev = 0.14; stars = 0.18; fog = 0.34;
  } else if (timeOfDay < 0.48) {
    // Mediodía cristalino
    skyR = 0.10; skyG = 0.38; skyB = 0.78;
    horR = 0.68; horG = 0.86; horB = 0.98;
    accR = 0.30; accG = 0.82; accB = 1.00;
    sunElev = 0.62; stars = 0.0; fog = 0.20;
  } else if (timeOfDay < 0.76) {
    // Atardecer dorado-carmín
    skyR = 0.18; skyG = 0.14; skyB = 0.38;
    horR = 1.00; horG = 0.48; horB = 0.22;
    accR = 1.00; accG = 0.68; accB = 0.26;
    sunElev = 0.10; stars = 0.22; fog = 0.32;
  } else {
    // Noche estrellada / cosmos / aurora
    skyR = 0.02; skyG = 0.04; skyB = 0.11;
    horR = 0.08; horG = 0.14; horB = 0.28;
    accR = 0.36; accG = 0.84; accB = 1.00;
    sunElev = -0.15; stars = 0.95; fog = 0.18; clouds = 0.22;
    aurora = hasAny(norm, ['aurora', 'cuantic', 'avatar', 'cosmos', 'energia', 'noche', 'magico', 'esperanza']) ? 0.75 : 0.25;
  }

  // Personalización por terreno
  if (terrain === 0) { gndR = 0.03; gndG = 0.20; gndB = 0.34; }      // Océano profundo
  else if (terrain === 1) { gndR = 0.16; gndG = 0.30; gndB = 0.18; } // Montañas/Valle
  else if (terrain === 2) { gndR = 0.76; gndG = 0.56; gndB = 0.30; } // Dunas doradas
  else if (terrain === 3) { gndR = 0.10; gndG = 0.13; gndB = 0.20; accR = 0.20; accG = 0.88; accB = 1.0; } // Ciudad futurista
  else if (terrain === 4) { gndR = 0.02; gndG = 0.03; gndB = 0.08; stars = 1.0; }

  // Acentos cromáticos semánticos explícitos
  if (hasAny(norm, ['rojo', 'fuego', 'pasion', 'lava', 'supernova', 'marte', 'corazon'])) {
    accR = 1.0; accG = 0.34; accB = 0.26;
  } else if (hasAny(norm, ['verde', 'bosque', 'esmeralda', 'ecolog', 'vida', 'planta', 'sostenible'])) {
    accR = 0.25; accG = 0.92; accB = 0.55;
  } else if (hasAny(norm, ['dorado', 'oro', 'sol', 'luz', 'alegria', 'calido'])) {
    accR = 1.0; accG = 0.80; accB = 0.30;
  } else if (hasAny(norm, ['violeta', 'morado', 'cuantic', 'nebulosa', 'cosmos', 'misterio'])) {
    accR = 0.68; accG = 0.45; accB = 1.0;
  }

  if (weather === 1) { fog = Math.max(fog, 0.52); clouds = 0.85; skyR *= 0.65; skyG *= 0.70; skyB *= 0.78; }

  // ---- 7. Cámara Cinematográfica (encuadre amplio sin recortar bordes ni tapar boca) ----
  let camMode = sceneIndex % 4;
  let camDist = 6.2;
  let camHeight = 1.6;
  let camSpeed = 0.20;
  let subjScale = 1.0;
  if (subject === 1) { camMode = 2; camDist = 4.35; camHeight = 0.35; camSpeed = 0.14; }      // Retrato Avatar bien encuadrado
  else if (subject === 2) { camMode = 0; camDist = 6.1; camHeight = 1.1; camSpeed = 0.18; }  // Planeta + anillos completos
  else if (subject === 3) { camMode = 0; camDist = 5.1; camHeight = 0.8; camSpeed = 0.26; }  // Átomo cuántico completo
  else if (subject === 4) { camMode = 3; camDist = 6.0; camHeight = 1.1; camSpeed = 0.20; }  // Cristal/Templo completo
  else if (subject === 5) { camMode = 0; camDist = 5.6; camHeight = 1.2; camSpeed = 0.16; }  // Bosque / Faro completo
  else if (terrain === 0 || terrain === 1 || terrain === 2) { camMode = 1; camDist = 6.2; camHeight = 1.9; }

  v[0] = terrain;
  v[1] = subject;
  v[2] = timeOfDay;
  v[3] = weather;
  v[4] = weatherAmt;
  v[5] = emotion;
  v[6] = fog;
  v[7] = clouds;
  v[8] = sunElev;
  v[9] = -0.65 + (sceneIndex % 3) * 0.45;
  v[10] = skyR; v[11] = skyG; v[12] = skyB;
  v[13] = horR; v[14] = horG; v[15] = horB;
  v[16] = accR; v[17] = accG; v[18] = accB;
  v[19] = gndR; v[20] = gndG; v[21] = gndB;
  v[22] = camMode;
  v[23] = camDist;
  v[24] = camHeight;
  v[25] = camSpeed;
  v[26] = subjScale;
  v[27] = terrain === 0 ? (weather === 1 ? 0.75 : 0.38) : 0.15;
  v[28] = aurora;
  v[29] = stars;
  v[30] = (subject === 3 || subject === 4 || terrain === 3) ? 0.92 : 0.48;
  v[31] = 0.0;

  const TERRAIN_NAMES = ['Océano PBR', 'Montañas FBM', 'Desierto Dunas', 'Ciudad Futurista', 'Cosmos Estelar'];
  const SUBJECT_NAMES = ['Paisaje Puro', 'Avatar 3D Vivo', 'Planeta + Anillos', 'Átomo Cuántico', 'Cristal de Luz', 'Bosque / Faro'];
  const TIME_NAME = timeOfDay < 0.18 ? 'Amanecer' : (timeOfDay < 0.48 ? 'Día' : (timeOfDay < 0.76 ? 'Atardecer' : 'Noche'));
  const WEATHER_NAMES = ['Despejado', 'Lluvia', 'Nieve / Luciérnagas', 'Chispas Cuánticas'];

  return {
    vector: v,
    tags: {
      terrain: TERRAIN_NAMES[terrain],
      subject: SUBJECT_NAMES[subject],
      timeOfDay: TIME_NAME,
      weather: WEATHER_NAMES[weather],
      emotion: emotion > 0.4 ? 'Luminoso / Alegre' : (emotion < -0.2 ? 'Dramático / Reflexivo' : 'Sereno / Científico')
    }
  };
}

/**
 * Divide un guión, cuento o documento OCR en una línea de tiempo continua multi-escena.
 */
function compileStoryToTimeline(rawText, title = 'Historia Phasor') {
  const clean = String(rawText || '').replace(/\r/g, '').trim();
  if (!clean) {
    return compileStoryToTimeline('Avatar futurista saludando con alegría bajo una aurora estelar.', title);
  }

  // Dividir primero por saltos de párrafo o separador "---"; si es un bloque largo, dividir por frases
  let chunks = clean
    .split(/\n\s*\n+|\n---+\n|\n+/)
    .map(s => s.trim())
    .filter(Boolean);

  if (chunks.length === 1 && chunks[0].length > 135) {
    const sentences = chunks[0].match(/[^.!?]+[.!?]+|[^.!?]+$/g);
    if (sentences && sentences.length > 1) {
      chunks = sentences.map(s => s.trim()).filter(Boolean);
    }
  }

  // Limitar a 16 escenas para ultra-compacidad y claridad
  if (chunks.length > 16) chunks = chunks.slice(0, 16);

  const scenes = [];
  let cursorSec = 0;
  for (let i = 0; i < chunks.length; i++) {
    const text = chunks[i];
    const words = text.split(/\s+/).filter(Boolean).length;
    const durationSec = Number(Math.max(3.8, Math.min(10.5, 1.8 + words * 0.42)).toFixed(2));
    const sem = analyzeSceneSemantics(text, i);
    scenes.push({
      index: i,
      text,
      startSec: Number(cursorSec.toFixed(2)),
      durationSec,
      vector: sem.vector,
      tags: sem.tags
    });
    cursorSec += durationSec;
  }

  return {
    title,
    totalDurationSec: Number(cursorSec.toFixed(2)),
    scenes
  };
}

/**
 * Director Continuo Zero-GC: evalúa el estado de 32 floats en cualquier instante `t`
 * con transiciones Hermite suaves (0.0 B Heap por frame!).
 */
class ImaginationDirectorZeroGC {
  constructor() {
    this.timeline = null;
    this.sceneVectors = null; // Float32Array plano contiguo [numScenes * 32]
    this.sceneStarts = null;  // Float32Array [numScenes]
    this.sceneDurs = null;    // Float32Array [numScenes]
    this.numScenes = 0;
    this.totalDuration = 1.0;
    this.currentState = new Float32Array(PHI_STATE_DIM);
    this.meta = new Float32Array(2); // [0]=activeSceneIdx, [1]=blendWeight (0 B Heap!)
    this.activeSceneIdx = 0;
  }

  get blendWeight() {
    return this.meta[1];
  }

  loadTimeline(timeline) {
    this.timeline = timeline;
    const n = timeline.scenes.length;
    this.numScenes = n;
    this.totalDuration = Math.max(0.5, timeline.totalDurationSec);
    this.sceneVectors = new Float32Array(n * PHI_STATE_DIM);
    this.sceneStarts = new Float32Array(n);
    this.sceneDurs = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const sc = timeline.scenes[i];
      this.sceneVectors.set(sc.vector, i * PHI_STATE_DIM);
      this.sceneStarts[i] = sc.startSec;
      this.sceneDurs[i] = sc.durationSec;
    }
    this.evaluateAtTimeZeroGC(0.0);
  }

  /**
   * Evalúa el estado continuo de 32 floats en el instante `tSec` (segundos continuos).
   */
  evaluateAtTimeZeroGC(tSec) {
    return this.evaluateAtMsZeroGC((tSec * 1000.0) | 0);
  }

  /**
   * Evalúa el estado continuo de 32 floats en el instante `tMs` (entero SMI en ms -> 0.0 B Heap!).
   * Hace morphing continuo de colores, luz, cámara, clima y emoción entre escenas.
   */
  evaluateAtMsZeroGC(tMs) {
    const n = this.numScenes;
    if (n <= 0) return 0;
    let t = (tMs | 0) * 0.001;
    if (t < 0) t = 0;
    if (t >= this.totalDuration) t = this.totalDuration - 1e-4;

    // Encontrar escena activa
    let idx = 0;
    for (let i = 0; i < n; i++) {
      if (t >= this.sceneStarts[i]) idx = i;
      else break;
    }
    this.activeSceneIdx = idx;

    const start = this.sceneStarts[idx];
    const dur = Math.max(0.5, this.sceneDurs[idx]);
    const localT = t - start;
    const progress = localT / dur;

    // Ventana de transición cinematográfica suave (último 0.9s hacia la siguiente escena)
    const fadeSec = Math.min(0.95, dur * 0.25);
    const out = this.currentState;
    const vecs = this.sceneVectors;
    const offA = idx * PHI_STATE_DIM;

    if (idx + 1 < n && localT > dur - fadeSec) {
      const u = (localT - (dur - fadeSec)) / fadeSec;
      const w = u * u * (3.0 - 2.0 * u); // Hermite smoothstep
      this.meta[0] = idx;
      this.meta[1] = w;
      const offB = (idx + 1) * PHI_STATE_DIM;
      for (let k = 0; k < PHI_STATE_DIM; k++) {
        // Los selectores discretos (terreno 0, sujeto 1, clima 3, camMode 22) hacen switch limpio en w>=0.5
        if (k === 0 || k === 1 || k === 3 || k === 22) {
          out[k] = w < 0.5 ? vecs[offA + k] : vecs[offB + k];
        } else {
          out[k] = vecs[offA + k] * (1.0 - w) + vecs[offB + k] * w;
        }
      }
      // Suavizar fog/bloom durante el corte de escena (campana parabólica sin trig -> 0.0 B Heap)
      const transitionMist = 4.0 * w * (1.0 - w);
      out[6] = Math.min(1.0, out[6] + transitionMist * 0.42);
      out[30] = out[30] + transitionMist * 0.35;
    } else {
      this.meta[0] = idx;
      this.meta[1] = 0.0;
      for (let k = 0; k < PHI_STATE_DIM; k++) out[k] = vecs[offA + k];
    }
    out[31] = progress;
    return idx;
  }
}

// ---- Serialización Binaria Soberana `.PHI` ("PHI1") ----
function exportPhiBinary(timeline) {
  const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const toBytes = (s) => enc ? enc.encode(s) : Buffer.from(s, 'utf8');

  const titleBytes = toBytes(timeline.title || 'Historia');
  const sceneTextBytes = timeline.scenes.map(sc => toBytes(sc.text));

  let totalBytes = 12 + 2 + titleBytes.length; // Magic(4)+Ver(2)+Dim(2)+Count(4) + titleLen(2)+title
  for (let i = 0; i < timeline.scenes.length; i++) {
    // duration(f32=4) + vector(32 * int16 = 64 B!) + textLen(u16=2) + textBytes
    totalBytes += 4 + PHI_STATE_DIM * 2 + 2 + sceneTextBytes[i].length;
  }

  const buf = new Uint8Array(totalBytes);
  const view = new DataView(buf.buffer);
  buf[0] = 80; buf[1] = 72; buf[2] = 73; buf[3] = 49; // "PHI1"
  view.setUint16(4, 1, true);
  view.setUint16(6, PHI_STATE_DIM, true);
  view.setUint32(8, timeline.scenes.length, true);

  let off = 12;
  view.setUint16(off, titleBytes.length, true); off += 2;
  buf.set(titleBytes, off); off += titleBytes.length;

  for (let i = 0; i < timeline.scenes.length; i++) {
    const sc = timeline.scenes[i];
    view.setFloat32(off, sc.durationSec, true); off += 4;
    for (let k = 0; k < PHI_STATE_DIM; k++) {
      // Escala fija 1000x en Int16 (precisión 0.001, rango [-32.7, +32.7])
      const q = Math.max(-32767, Math.min(32767, Math.round(sc.vector[k] * 1000)));
      view.setInt16(off, q, true); off += 2;
    }
    const tb = sceneTextBytes[i];
    view.setUint16(off, tb.length, true); off += 2;
    buf.set(tb, off); off += tb.length;
  }
  return buf;
}

function importPhiBinary(uint8) {
  const dec = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
  const fromBytes = (arr) => dec ? dec.decode(arr) : Buffer.from(arr).toString('utf8');

  const view = new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
  if (uint8[0] !== 80 || uint8[1] !== 72 || uint8[2] !== 73 || uint8[3] !== 49) {
    throw new Error('Archivo inválido: se esperaba cabecera soberana PHI1 (.phi)');
  }
  const dim = view.getUint16(6, true);
  const count = view.getUint32(8, true);
  if (dim !== PHI_STATE_DIM) throw new Error(`Dimensión incompatible: ${dim}`);

  let off = 12;
  const titleLen = view.getUint16(off, true); off += 2;
  const title = fromBytes(uint8.subarray(off, off + titleLen)); off += titleLen;

  const TERRAIN_NAMES = ['Océano PBR', 'Montañas FBM', 'Desierto Dunas', 'Ciudad Futurista', 'Cosmos Estelar'];
  const SUBJECT_NAMES = ['Paisaje Puro', 'Avatar 3D Vivo', 'Planeta + Anillos', 'Átomo Cuántico', 'Cristal de Luz', 'Bosque / Faro'];
  const WEATHER_NAMES = ['Despejado', 'Lluvia', 'Nieve / Luciérnagas', 'Chispas Cuánticas'];

  const scenes = [];
  let cursor = 0;
  for (let i = 0; i < count; i++) {
    const durationSec = Number(view.getFloat32(off, true).toFixed(2)); off += 4;
    const vec = new Float32Array(PHI_STATE_DIM);
    for (let k = 0; k < PHI_STATE_DIM; k++) {
      vec[k] = view.getInt16(off, true) / 1000.0; off += 2;
    }
    const tLen = view.getUint16(off, true); off += 2;
    const text = fromBytes(uint8.subarray(off, off + tLen)); off += tLen;
    const td = vec[2];
    scenes.push({
      index: i,
      text,
      startSec: Number(cursor.toFixed(2)),
      durationSec,
      vector: vec,
      tags: {
        terrain: TERRAIN_NAMES[Math.round(vec[0])] || 'Escena',
        subject: SUBJECT_NAMES[Math.round(vec[1])] || 'Sujeto',
        timeOfDay: td < 0.18 ? 'Amanecer' : (td < 0.48 ? 'Día' : (td < 0.76 ? 'Atardecer' : 'Noche')),
        weather: WEATHER_NAMES[Math.round(vec[3])] || 'Despejado',
        emotion: vec[5] > 0.4 ? 'Luminoso / Alegre' : (vec[5] < -0.2 ? 'Dramático' : 'Sereno')
      }
    });
    cursor += durationSec;
  }

  return { title, totalDurationSec: Number(cursor.toFixed(2)), scenes };
}

// ---- Shader Composicional WebGL2 (GLSL ES 3.00) — Mundos 3D SDF + PBR ----
function emitImaginationGlsl300() {
  return `#version 300 es
precision highp float;

out vec4 fragColor;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uOrbit;      // (yaw, pitch) interactivo del usuario
uniform float uZoom;
uniform float uVoiceAmp;  // 0..1 amplitud de voz viva
uniform float uMouthOpen; // 0..1 apertura labial sincronizada
uniform float uState[32]; // 128 B exactos de estado continuo Phasor!

// ---- Utilidades Matemáticas y Ruido Continuo ----
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p = rot * p * 2.02 + vec2(17.3, 9.2);
    a *= 0.5;
  }
  return v;
}

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdSphere(vec3 p, float r) { return length(p) - r; }
float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}
float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}
float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
float sdOctahedron(vec3 p, float s) {
  p = abs(p);
  return (p.x + p.y + p.z - s) * 0.57735027;
}

// ---- Terreno Continuo (0=Océano, 1=Montañas, 2=Desierto, 3=Ciudad, 4=Cosmos) ----
float terrainHeight(vec2 xz, int terrainType) {
  if (terrainType == 0) {
    // Océano con olas suaves multicapa
    float amp = uState[27];
    float w1 = sin(xz.x * 1.1 + uTime * 1.35) * cos(xz.y * 0.9 - uTime * 1.05);
    float w2 = sin((xz.x + xz.y) * 2.1 - uTime * 2.0) * 0.35;
    float w3 = (noise2(xz * 1.6 + uTime * 0.45) - 0.5) * 0.5;
    return -0.65 + (w1 + w2 + w3) * amp * 0.24;
  } else if (terrainType == 1) {
    // Montañas alpinas + valle central despejado
    float valley = smoothstep(0.6, 5.5, abs(xz.x));
    float h = fbm(xz * 0.24) * 3.1 + fbm(xz * 0.72) * 0.45;
    return -1.15 + h * (0.28 + 0.85 * valley);
  } else if (terrainType == 2) {
    // Dunas doradas esculpidas por el viento
    float d1 = sin(xz.x * 0.55 + sin(xz.y * 0.35) * 1.5) * 0.55;
    float d2 = fbm(xz * 0.28) * 1.15;
    return -1.0 + d1 + d2;
  } else if (terrainType == 3) {
    // Piso reflectante urbano + bloques de edificios SDF
    vec2 cell = floor(xz * 0.42);
    vec2 local = fract(xz * 0.42) - 0.5;
    float rnd = hash21(cell);
    float road = smoothstep(0.30, 0.36, max(abs(local.x), abs(local.y)));
    float centerClear = smoothstep(2.2, 4.2, length(xz));
    float bH = (0.8 + rnd * 3.2) * (1.0 - road) * centerClear;
    return -1.05 + bH;
  }
  return -100.0; // Cosmos sin suelo
}

// ---- Sujeto Focal 3D Compuesto (devuelve vec2(dist, matId)) ----
// matId: 1=Terreno, 2=Piel/Cuerpo Avatar, 3=Ojos/Emisivo, 4=Planeta, 5=Anillos, 6=Cristal/Acento, 7=Faro/Madera
vec2 mapSubject(vec3 p, int subjType) {
  vec2 res = vec2(1e5, 0.0);
  if (subjType == 0) return res;

  float sc = max(0.5, uState[26]);
  vec3 q = p / sc;

  if (subjType == 1) {
    // AVATAR 3D EXPRESIVO (cabeza orgánica, cuello, hombros, cejas, ojos con parpadeo, boca labial, halo)
    vec3 hp = q - vec3(0.0, 0.35 + sin(uTime * 1.6) * 0.03, 0.0);
    float headYaw = sin(uTime * 0.75) * 0.16;
    float headPitch = sin(uTime * 1.1) * 0.06 + uVoiceAmp * 0.06;
    hp.xz *= rot2(headYaw);
    hp.yz *= rot2(headPitch);

    // Cabeza + mentón estilizado + cuello + hombros
    float skull = sdSphere(hp * vec3(1.06, 0.92, 1.02), 0.72);
    float jaw = sdSphere((hp - vec3(0.0, -0.22, 0.12)) * vec3(1.18, 1.05, 1.1), 0.48);
    float head = smin(skull, jaw, 0.22);
    float neck = sdCapsule(q, vec3(0.0, -0.58, -0.02), vec3(0.0, -0.15, 0.0), 0.21);
    float shoulders = sdCapsule(q, vec3(-0.78, -0.88, -0.04), vec3(0.78, -0.88, -0.04), 0.34);
    float body = smin(head, smin(neck, shoulders, 0.18), 0.14);

    // Boca reactiva a uMouthOpen y emoción
    float emo = uState[5];
    float mouthH = 0.025 + uMouthOpen * 0.095;
    vec3 mp = hp - vec3(0.0, -0.25 - emo * 0.02, 0.62);
    mp.y += emo * 0.12 * mp.x * mp.x; // Sonrisa cuando emoción > 0!
    float mouthCut = sdBox(mp, vec3(0.16, mouthH, 0.12)) - 0.02;
    body = max(body, -mouthCut);

    // Ojos luminosos con parpadeo periódico suave
    float blinkCycle = fract(uTime * 0.26);
    float blink = 1.0 - smoothstep(0.93, 0.96, blinkCycle) * (1.0 - smoothstep(0.96, 0.99, blinkCycle));
    vec3 ep = vec3(abs(hp.x) - 0.23, hp.y - 0.06, hp.z - 0.61);
    float eye = sdSphere(ep * vec3(1.0, 1.0 / max(0.18, blink), 1.6), 0.095);

    // Cejas expresivas (arco amigable/alegre cuando emo > 0!)
    vec3 bp = vec3(abs(hp.x) - 0.23, hp.y - 0.24 - max(0.0, emo) * 0.03, hp.z - 0.62);
    bp.xy *= rot2(emo * 0.18);
    float brow = sdBox(bp, vec3(0.11, 0.016, 0.03)) - 0.01;

    // Anillo orbital cuántico elevado sobre la coronilla (nunca cruza la boca!)
    vec3 rp = q - vec3(0.0, 0.92, -0.10);
    rp.xy *= rot2(0.18);
    rp.yz *= rot2(0.28);
    rp.xz *= rot2(uTime * 0.55);
    float halo = sdTorus(rp, vec2(0.92, 0.022));

    res = vec2(body * sc, 2.0);
    if (eye * sc < res.x) res = vec2(eye * sc, 3.0);
    if (brow * sc < res.x) res = vec2(brow * sc, 3.0);
    if (halo * sc < res.x) res = vec2(halo * sc, 6.0);
    return res;
  }

  if (subjType == 2) {
    // PLANETA CÓSMICO CON ANILLOS INCLINADOS + LUNA EN ÓRBITA
    vec3 pp = q - vec3(0.0, 0.45, 0.0);
    float planet = sdSphere(pp, 1.05);

    vec3 rp = pp;
    rp.xy *= rot2(0.38);
    rp.yz *= rot2(0.28);
    float ringD = max(abs(rp.y) - 0.016, max(length(rp.xz) - 2.15, 1.38 - length(rp.xz)));

    vec3 moonPos = vec3(cos(uTime * 0.65) * 2.45, 0.5 + sin(uTime * 0.65) * 0.4, sin(uTime * 0.65) * 2.45);
    float moon = sdSphere(pp - moonPos, 0.24);

    res = vec2(planet * sc, 4.0);
    if (ringD * sc < res.x) res = vec2(ringD * sc, 5.0);
    if (moon * sc < res.x) res = vec2(moon * sc, 2.0);
    return res;
  }

  if (subjType == 3) {
    // ÁTOMO / NÚCLEO CUÁNTICO CON 3 ÓRBITAS DE FASORES + ELECTRONES EN MOVIMIENTO
    vec3 ap = q - vec3(0.0, 0.45, 0.0);
    float core = sdSphere(ap, 0.34 + 0.03 * sin(uTime * 4.0));
    core = smin(core, sdSphere(ap - vec3(0.22, 0.12, 0.1), 0.22), 0.12);
    core = smin(core, sdSphere(ap - vec3(-0.2, -0.14, -0.12), 0.22), 0.12);

    float orbits = 1e5;
    float electrons = 1e5;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec3 op = ap;
      op.xy *= rot2(fi * 1.047 + 0.35);
      op.yz *= rot2(0.55 + fi * 0.35);
      orbits = min(orbits, sdTorus(op, vec2(1.32, 0.022)));
      float ang = uTime * (1.8 + fi * 0.45) + fi * 2.1;
      vec3 ePos = vec3(cos(ang) * 1.32, 0.0, sin(ang) * 1.32);
      electrons = min(electrons, sdSphere(op - ePos, 0.11));
    }
    res = vec2(core * sc, 6.0);
    if (orbits * sc < res.x) res = vec2(orbits * sc, 3.0);
    if (electrons * sc < res.x) res = vec2(electrons * sc, 3.0);
    return res;
  }

  if (subjType == 4) {
    // CRISTAL FLOTANTE DE LUZ + ANILLOS ARQUITECTÓNICOS DE TEMPLO
    vec3 cp = q - vec3(0.0, 0.65 + sin(uTime * 1.4) * 0.12, 0.0);
    cp.xz *= rot2(uTime * 0.55);
    float crystal = sdOctahedron(cp * vec3(1.15, 0.68, 1.15), 0.92);
    float baseRing = sdTorus(q - vec3(0.0, -0.55, 0.0), vec2(1.35, 0.09));
    float topHalo = sdTorus(q - vec3(0.0, 1.55, 0.0), vec2(0.75, 0.03));
    res = vec2(crystal * sc, 6.0);
    if (baseRing * sc < res.x) res = vec2(baseRing * sc, 2.0);
    if (topHalo * sc < res.x) res = vec2(topHalo * sc, 3.0);
    return res;
  }

  // subjType == 5: BOSQUE / FARO DE LUZ CÁLIDO (en océano usa islote rocoso en vez de pinos en el agua!)
  vec3 fp = q - vec3(0.0, -0.15, 0.0);
  float tower = sdCapsule(fp, vec3(0.0, -0.8, 0.0), vec3(0.0, 1.25, 0.0), 0.26);
  float lantern = sdSphere(fp - vec3(0.0, 1.45, 0.0), 0.25);
  int tTypeSubj = int(floor(uState[0] + 0.5));
  float extra = 1e5;
  if (tTypeSubj == 0) {
    // Islote rocoso sólido bajo el faro sobre el mar
    extra = sdSphere((fp - vec3(0.0, -0.95, 0.0)) * vec3(0.75, 1.8, 0.75), 0.85);
  } else {
    // Siluetas de pinos alrededor en tierra firme
    for (int i = 0; i < 4; i++) {
      float a = float(i) * 1.57 + 0.6;
      vec3 tp = fp - vec3(cos(a) * 1.85, -0.35, sin(a) * 1.85);
      float trunk = sdCapsule(tp, vec3(0.0, -0.6, 0.0), vec3(0.0, 0.4, 0.0), 0.08);
      float crown = sdOctahedron((tp - vec3(0.0, 0.55, 0.0)) * vec3(1.2, 0.75, 1.2), 0.55);
      extra = min(extra, min(trunk, crown));
    }
  }
  res = vec2(tower * sc, 2.0);
  if (lantern * sc < res.x) res = vec2(lantern * sc, 3.0);
  if (extra * sc < res.x) res = vec2(extra * sc, 7.0);
  return res;
}

vec2 mapScene(vec3 p, int terrainType, int subjType) {
  vec2 res = vec2(1e5, 0.0);
  if (terrainType != 4) {
    float th = terrainHeight(p.xz, terrainType);
    res = vec2((p.y - th) * 0.68, 1.0);
  }
  vec2 subj = mapSubject(p, subjType);
  if (subj.x < res.x) res = subj;
  return res;
}

vec3 calcNormal(vec3 p, int terrainType, int subjType) {
  vec2 e = vec2(0.004, 0.0);
  float d = mapScene(p, terrainType, subjType).x;
  return normalize(vec3(
    mapScene(p + e.xyy, terrainType, subjType).x - d,
    mapScene(p + e.yxy, terrainType, subjType).x - d,
    mapScene(p + e.yyx, terrainType, subjType).x - d
  ));
}

// ---- Cielo Atmosférico, Sol, Nubes FBM, Estrellas y Aurora ----
vec3 renderSky(vec3 rd, vec3 sunDir) {
  vec3 skyCol = vec3(uState[10], uState[11], uState[12]);
  vec3 horCol = vec3(uState[13], uState[14], uState[15]);
  vec3 accCol = vec3(uState[16], uState[17], uState[18]);

  float hGrad = pow(1.0 - max(rd.y, 0.0), 3.0);
  vec3 col = mix(skyCol, horCol, hGrad);

  // Sol + dispersión Mie
  float sunAmt = max(dot(rd, sunDir), 0.0);
  col += horCol * pow(sunAmt, 10.0) * 0.45;
  if (uState[8] > -0.05) {
    col += vec3(1.0, 0.94, 0.80) * smoothstep(0.9975, 0.9994, sunAmt) * 2.2;
  }

  // Nubes FBM suaves en bóveda celeste
  float clouds = uState[7];
  if (rd.y > 0.03 && clouds > 0.05) {
    vec2 cuv = rd.xz / (rd.y + 0.18) * 1.4 + vec2(uTime * 0.035, uTime * 0.015);
    float cVal = smoothstep(0.45, 0.82, fbm(cuv));
    vec3 cCol = mix(horCol * 0.95, vec3(1.0), 0.35 + 0.4 * pow(sunAmt, 4.0));
    col = mix(col, cCol, cVal * clouds * smoothstep(0.03, 0.25, rd.y) * 0.72);
  }

  // Campo de estrellas circulares nítidas
  float starDens = uState[29];
  if (starDens > 0.05 && rd.y > -0.25) {
    vec2 suv = vec2(atan(rd.z, rd.x) * 28.0, asin(clamp(rd.y, -1.0, 1.0)) * 28.0);
    vec2 cell = floor(suv);
    vec2 f = fract(suv) - 0.5;
    float rnd = hash21(cell);
    if (rnd > 1.0 - 0.14 * starDens) {
      float d = length(f - (vec2(hash21(cell + 7.1), hash21(cell + 19.3)) - 0.5) * 0.65);
      float twinkle = 0.7 + 0.3 * sin(uTime * 3.0 + rnd * 50.0);
      float star = smoothstep(0.11, 0.01, d) * twinkle * starDens;
      col += mix(vec3(0.85, 0.92, 1.0), accCol, 0.35) * star * 1.3;
    }
  }

  // Aurora boreal / nebulosa cuántica
  float aurora = uState[28];
  if (aurora > 0.05 && rd.y > 0.02) {
    vec2 auv = rd.xz / (rd.y + 0.35) * 1.6;
    float wave = sin(auv.x * 2.2 + uTime * 0.45 + fbm(auv * 1.5) * 3.0);
    float band = smoothstep(0.55, 0.98, 1.0 - abs(wave)) * smoothstep(0.02, 0.38, rd.y) * smoothstep(0.95, 0.35, rd.y);
    col += mix(accCol, vec3(0.2, 0.95, 0.68), 0.45) * band * aurora * 0.75;
  }

  return col;
}

// ---- Efecto Climático en Pantalla (Lluvia / Nieve / Chispas Cuánticas) ----
vec3 applyWeather(vec3 col, vec2 uv, int wType, float wAmt, vec3 accCol) {
  if (wType == 0 || wAmt < 0.05) return col;
  if (wType == 1) {
    // Lluvia inclinada continua
    vec2 ruv = uv * vec2(26.0, 7.5);
    ruv.x += ruv.y * 0.25;
    ruv.y += uTime * 9.5;
    vec2 cell = floor(ruv);
    vec2 f = fract(ruv) - 0.5;
    float rnd = hash21(cell);
    if (rnd > 0.72) {
      float streak = smoothstep(0.08, 0.01, abs(f.x)) * smoothstep(0.45, 0.0, abs(f.y));
      col += vec3(0.65, 0.78, 0.92) * streak * wAmt * 0.35;
    }
  } else {
    // Nieve (wType==2) o Chispas cuánticas / luciérnagas (wType==3)
    vec2 puv = uv * 12.0;
    puv.y += (wType == 2 ? uTime * 0.85 : -uTime * 0.45);
    puv.x += sin(uTime * 0.9 + puv.y * 0.8) * 0.35;
    vec2 cell = floor(puv);
    vec2 f = fract(puv) - 0.5;
    float rnd = hash21(cell);
    if (rnd > 0.78) {
      float d = length(f - (vec2(hash21(cell + 3.1), hash21(cell + 11.7)) - 0.5) * 0.55);
      float glow = smoothstep(0.14, 0.02, d) * (0.65 + 0.35 * sin(uTime * 4.0 + rnd * 25.0));
      vec3 pCol = (wType == 2) ? vec3(0.95, 0.97, 1.0) : mix(accCol, vec3(1.0, 0.88, 0.55), 0.35);
      col += pCol * glow * wAmt * 0.85;
    }
  }
  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  int terrainType = int(floor(uState[0] + 0.5));
  int subjType = int(floor(uState[1] + 0.5));
  int wType = int(floor(uState[3] + 0.5));
  int camMode = int(floor(uState[22] + 0.5));

  vec3 accCol = vec3(uState[16], uState[17], uState[18]);
  vec3 gndCol = vec3(uState[19], uState[20], uState[21]);
  vec3 horCol = vec3(uState[13], uState[14], uState[15]);

  // Cámara cinematográfica continua
  float camDist = max(2.0, uState[23] * uZoom);
  float camH = uState[24];
  float camSpd = uState[25];
  float yaw = uOrbit.x + (camMode == 0 ? uTime * camSpd : (camMode == 2 ? sin(uTime * 0.35) * 0.25 : 0.0));
  float pitch = clamp(uOrbit.y, -0.55, 0.65);

  vec3 target = vec3(0.0, subjType > 0 ? 0.05 : -0.1, 0.0);
  vec3 ro;
  if (camMode == 1 && subjType == 0) {
    // Vuelo panorámico hacia adelante
    ro = vec3(sin(uTime * 0.22) * 1.4, camH, -uTime * 1.15);
    target = ro + vec3(sin(yaw) * 2.5, -0.35 + pitch * 1.5, -3.5);
  } else if (camMode == 3) {
    // Grúa cinematográfica ascendente
    float lift = sin(uState[31] * 3.14159) * 0.85;
    ro = vec3(sin(yaw) * camDist, camH + lift + pitch * 2.2, cos(yaw) * camDist);
  } else {
    ro = vec3(sin(yaw) * camDist, camH + pitch * 2.5, cos(yaw) * camDist);
  }

  vec3 fw = normalize(target - ro);
  vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), fw));
  vec3 up = cross(fw, rt);
  vec3 rd = normalize(fw * 1.55 + rt * uv.x + up * uv.y);

  float sunElev = uState[8];
  float sunAzim = uState[9];
  vec3 sunDir = normalize(vec3(cos(sunAzim) * cos(sunElev), max(0.08, sunElev), sin(sunAzim) * cos(sunElev)));

  vec3 sky = renderSky(rd, sunDir);
  vec3 col = sky;

  // Raymarching SDF + PBR
  float t = 0.0;
  float matId = 0.0;
  bool hit = false;
  for (int i = 0; i < 64; i++) {
    vec3 p = ro + rd * t;
    vec2 d = mapScene(p, terrainType, subjType);
    if (d.x < 0.004 * (1.0 + t * 0.12)) {
      hit = true;
      matId = d.y;
      break;
    }
    t += max(0.025, d.x * 0.92);
    if (t > 42.0) break;
  }

  if (hit) {
    vec3 p = ro + rd * t;
    vec3 n = calcNormal(p, terrainType, subjType);
    float diff = max(dot(n, sunDir), 0.0);
    float amb = 0.22 + 0.28 * max(n.y, 0.0);
    vec3 halfV = normalize(sunDir - rd);
    float spec = pow(max(dot(n, halfV), 0.0), 42.0);
    float fresnel = pow(1.0 - max(dot(n, -rd), 0.0), 4.0);

    vec3 albedo = gndCol;
    vec3 emissive = vec3(0.0);
    float specStr = 0.28;

    if (matId < 1.5) {
      // TERRENO
      if (terrainType == 0) {
        // Océano PBR con reflejo del cielo
        vec3 refl = renderSky(reflect(rd, n), sunDir);
        albedo = mix(gndCol, refl, 0.35 + 0.60 * fresnel);
        specStr = 1.15;
      } else if (terrainType == 1) {
        // Montañas con roca + nieve por altura y pendiente
        float snow = smoothstep(0.55, 1.35, p.y) * smoothstep(0.45, 0.78, n.y);
        float rock = smoothstep(0.25, 0.65, 1.0 - n.y);
        albedo = mix(gndCol, vec3(0.32, 0.30, 0.28), rock);
        albedo = mix(albedo, vec3(0.92, 0.95, 0.99), snow);
      } else if (terrainType == 3) {
        // Ciudad futurista con ventanas luminosas procedurales
        float isWall = step(0.2, 1.0 - abs(n.y));
        vec2 win = fract(vec2(p.x + p.z, p.y) * 3.8);
        float lit = step(0.35, win.x) * step(win.x, 0.75) * step(0.30, win.y) * step(win.y, 0.70) * step(0.45, hash21(floor(vec2(p.x + p.z, p.y) * 3.8)));
        albedo = gndCol * (0.7 + 0.3 * n.y);
        emissive = accCol * isWall * lit * 0.95;
        specStr = 0.75;
      }
    } else if (matId < 2.5) {
      // Cuerpo Avatar / Faro / Luna (cerámica orgánica con dispersión suave)
      albedo = mix(vec3(0.76, 0.80, 0.90), accCol, 0.16);
      emissive = accCol * fresnel * (0.35 + uVoiceAmp * 0.65);
      specStr = 0.55;
    } else if (matId < 3.5) {
      // Ojos / Emisivos / Linterna / Electrones
      albedo = vec3(1.0);
      emissive = mix(accCol, vec3(1.0, 0.96, 0.88), 0.55) * (1.2 + uVoiceAmp * 0.9);
    } else if (matId < 4.5) {
      // Planeta con bandas atmosféricas continuas sin costura vertical (coordenadas 3D)
      float angT = uTime * 0.14;
      vec2 rotXZ = p.xz * rot2(angT);
      float band = fbm(vec2(p.y * 4.2 + sin(rotXZ.x * 1.8) * 0.35, rotXZ.x * 1.3 + rotXZ.y * 1.1));
      albedo = mix(vec3(0.12, 0.32, 0.64), mix(accCol, vec3(0.94, 0.74, 0.50), 0.52), band);
      emissive = accCol * fresnel * 0.90;
      specStr = 0.45;
    } else if (matId < 5.5) {
      // Anillos planetarios con surcos concéntricos
      float r = length(p.xz);
      float rings = 0.6 + 0.4 * sin(r * 24.0);
      albedo = mix(vec3(0.78, 0.70, 0.58), accCol, 0.22) * rings;
      specStr = 0.4;
    } else if (matId < 6.5) {
      // Cristal / Núcleo Cuántico / Halo
      albedo = mix(accCol, vec3(0.9, 0.96, 1.0), 0.35);
      emissive = accCol * (0.45 + 0.75 * fresnel + uState[30] * 0.35);
      specStr = 1.25;
    } else {
      // Bosque / Pinos
      albedo = vec3(0.10, 0.28, 0.16);
      specStr = 0.15;
    }

    vec3 lightCol = mix(horCol, vec3(1.0, 0.97, 0.92), 0.65);
    col = albedo * (amb * mix(sky, vec3(0.55), 0.45) + diff * lightCol * 1.15)
        + lightCol * spec * specStr
        + emissive;

    // Niebla atmosférica continua (distancia)
    float fogAmt = 1.0 - exp(-t * (0.022 + uState[6] * 0.055));
    col = mix(col, sky, clamp(fogAmt, 0.0, 0.96));
  }

  // Clima & Partículas en tiempo real
  col = applyWeather(col, uv, wType, uState[4], accCol);

  // ACES Filmic Tone Mapping + Corrección Gamma + Viñeta sutil
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  float vig = 1.0 - dot(uv * 0.52, uv * 0.52);
  col *= clamp(vig, 0.68, 1.0);

  fragColor = vec4(col, 1.0);
}
`;
}

const exported = {
  PHI_STATE_DIM,
  analyzeSceneSemantics,
  compileStoryToTimeline,
  ImaginationDirectorZeroGC,
  exportPhiBinary,
  importPhiBinary,
  emitImaginationGlsl300
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = exported;
}
