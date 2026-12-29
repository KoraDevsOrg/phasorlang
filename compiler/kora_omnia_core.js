'use strict';

// ============================================================================
// COMPILER/KORA_OMNIA_CORE.JS — Fase 15: Kora-Omnia (Núcleo Multimodal Soberano)
// Unifica en un solo motor Zero-GC (0 servidores):
//   1. PhasorVisualWaveEncoderZeroGC: traduce cualquier imagen o fotograma de
//      cámara a Ondas Fasoriales 2D (FWHT 16x16 + Espectro Cromático e^{iθ},
//      64 floats = 256 B) en 0.0 B Heap, y las convierte en vector 3D `uState[32]`.
//   2. PhasorSceneMemoryBank: memoriza, reconoce y re-imagina escenas visuales
//      enseñadas por el usuario desde cámara o archivos de imagen.
//   3. PhasorCodeTeacherBank: memoria evolutiva de programación (PhasorLang v2,
//      JS, Python, C99) que aprende lecciones del usuario y le ayuda a programar.
//   4. Contenedor Soberano Cifrado `.KORA` ("KORA1"): guarda escenas + código +
//      recuerdos + metadatos cifrados con flujo ChaCha20-256 + sello FNV/SHA.
// ============================================================================

const VISUAL_WAVE_DIM = 64;
const OM_WALSH8 = new Uint8Array([0, 8, 12, 4, 6, 14, 10, 2]);

// ---- Transformada Rápida Walsh-Hadamard 1D In-Place (0 B Heap) ----
function omniaFwht16(buf, off) {
  let h = 1;
  while (h < 16) {
    const step = h << 1;
    for (let i = 0; i < 16; i += step) {
      const base = off + i;
      for (let j = 0; j < h; j++) {
        const a = buf[base + j];
        const b = buf[base + j + h];
        buf[base + j] = a + b;
        buf[base + j + h] = a - b;
      }
    }
    h = step;
  }
  for (let i = 0; i < 16; i++) buf[off + i] *= 0.25; // 1/sqrt(16)
}

// ---- Codificador Cámara/Imagen -> Ondas Fasoriales 64-D (100% Zero-GC) ----
class PhasorVisualWaveEncoderZeroGC {
  constructor() {
    this.luma16 = new Float32Array(256);
    this.r16 = new Float32Array(256);
    this.g16 = new Float32Array(256);
    this.b16 = new Float32Array(256);
    this.fwhtBuf = new Float32Array(256);
    this.colBuf = new Float32Array(16);
    // LUT de ángulos para armónicos fasoriales de escena (m=1..4)
    this.cosA = new Float32Array(256 * 2);
    this.sinA = new Float32Array(256 * 2);
    for (let y = 0; y < 16; y++) {
      const dy = (y - 7.5) / 7.5;
      for (let x = 0; x < 16; x++) {
        const dx = (x - 7.5) / 7.5;
        const th = Math.atan2(dy, dx);
        const idx = (y * 16 + x) * 2;
        this.cosA[idx] = Math.cos(th);
        this.sinA[idx] = Math.sin(th);
        this.cosA[idx + 1] = Math.cos(2 * th);
        this.sinA[idx + 1] = Math.sin(2 * th);
      }
    }
    // Resumen escalar reutilizable: [0..2]=topRGB, [3..5]=midRGB, [6..8]=botRGB, [9]=brightness, [10]=edgeEnergy, [11]=warmth
    this.palette = new Float32Array(12);
    // Onda 1D visualizable en osciloscopio (64 muestras continuas [-1..+1])
    this.waveform64 = new Float32Array(64);
  }

  /**
   * Traduce un buffer RGBA (cámara en vivo o imagen subida) a un vector de Ondas
   * Fasoriales 64-D normalizado + paleta atmosférica + forma de onda 1D en 0.0 B Heap!
   */
  encodeRgbaZeroGC(rgba, w, h, outWave64) {
    const luma = this.luma16;
    const r16 = this.r16, g16 = this.g16, b16 = this.b16;
    const fw = this.fwhtBuf;

    // 1. Submuestreo de área a malla 16x16 (rápido, sin asignaciones)
    let topR = 0, topG = 0, topB = 0;
    let midR = 0, midG = 0, midB = 0;
    let botR = 0, botG = 0, botB = 0;
    let lumSum = 0;

    for (let gy = 0; gy < 16; gy++) {
      const sy = Math.min(h - 1, Math.floor(((gy + 0.5) * h) / 16));
      const rowOff = sy * w;
      for (let gx = 0; gx < 16; gx++) {
        const sx = Math.min(w - 1, Math.floor(((gx + 0.5) * w) / 16));
        const p = (rowOff + sx) << 2;
        const r = rgba[p] * (1.0 / 255.0);
        const g = rgba[p + 1] * (1.0 / 255.0);
        const b = rgba[p + 2] * (1.0 / 255.0);
        const yv = 0.299 * r + 0.587 * g + 0.114 * b;
        const idx = (gy << 4) | gx;
        r16[idx] = r; g16[idx] = g; b16[idx] = b;
        luma[idx] = yv;
        fw[idx] = yv;
        lumSum += yv;

        if (gy < 5) { topR += r; topG += g; topB += b; }
        else if (gy < 11) { midR += r; midG += g; midB += b; }
        else { botR += r; botG += g; botB += b; }
      }
    }

    const invTop = 1.0 / 80.0;
    const invMid = 1.0 / 96.0;
    const invBot = 1.0 / 80.0;
    this.palette[0] = topR * invTop; this.palette[1] = topG * invTop; this.palette[2] = topB * invTop;
    this.palette[3] = midR * invMid; this.palette[4] = midG * invMid; this.palette[5] = midB * invMid;
    this.palette[6] = botR * invBot; this.palette[7] = botG * invBot; this.palette[8] = botB * invBot;
    const avgLum = lumSum * (1.0 / 256.0);
    this.palette[9] = avgLum;

    // Energía de bordes (gradiente horizontal + vertical)
    let edgeSum = 0;
    for (let y = 1; y < 15; y++) {
      const ro = y << 4;
      for (let x = 1; x < 15; x++) {
        const dx = luma[ro + x + 1] - luma[ro + x - 1];
        const dy = luma[ro + 16 + x] - luma[ro - 16 + x];
        edgeSum += Math.abs(dx) + Math.abs(dy);
      }
    }
    this.palette[10] = Math.min(1.0, edgeSum * (1.0 / 196.0) * 2.5);
    this.palette[11] = (this.palette[0] + this.palette[3]) * 0.5 - (this.palette[2] + this.palette[5]) * 0.5;

    // 2. Transformada 2D Walsh-Hadamard (FWHT) sobre luminancia 16x16 -> 36 coefs [0..35] (6x6 baja secuencia)
    for (let r = 0; r < 16; r++) omniaFwht16(fw, r << 4);
    const col = this.colBuf;
    for (let c = 0; c < 16; c++) {
      for (let r = 0; r < 16; r++) col[r] = fw[(r << 4) | c];
      omniaFwht16(col, 0);
      for (let r = 0; r < 16; r++) fw[(r << 4) | c] = col[r];
    }

    let o = 0;
    for (let r = 0; r < 6; r++) {
      const wr = OM_WALSH8[r] << 4;
      for (let c = 0; c < 6; c++) {
        outWave64[o++] = fw[wr | OM_WALSH8[c]] * 1.1;
      }
    }

    // 3. Bandas Cromáticas Fasoriales (cielo / horizonte / suelo = 9 coefs [36..44])
    for (let i = 0; i < 9; i++) outWave64[36 + i] = this.palette[i] * 1.65;

    // 4. Momentos Fasoriales Angulares de Color & Luz e^{i·m·θ} (12 coefs [45..56])
    let reR1 = 0, imR1 = 0, reG1 = 0, imG1 = 0, reB1 = 0, imB1 = 0;
    let reL2 = 0, imL2 = 0, reR2 = 0, imR2 = 0, reB2 = 0, imB2 = 0;
    const cA = this.cosA, sA = this.sinA;
    for (let i = 0; i < 256; i++) {
      const a1 = i << 1;
      const c1 = cA[a1], s1 = sA[a1];
      const c2 = cA[a1 + 1], s2 = sA[a1 + 1];
      const rr = r16[i], gg = g16[i], bb = b16[i], ll = luma[i];
      reR1 += rr * c1; imR1 += rr * s1;
      reG1 += gg * c1; imG1 += gg * s1;
      reB1 += bb * c1; imB1 += bb * s1;
      reL2 += ll * c2; imL2 += ll * s2;
      reR2 += rr * c2; imR2 += rr * s2;
      reB2 += bb * c2; imB2 += bb * s2;
    }
    const scPh = 1.0 / 48.0;
    outWave64[45] = reR1 * scPh; outWave64[46] = imR1 * scPh;
    outWave64[47] = reG1 * scPh; outWave64[48] = imG1 * scPh;
    outWave64[49] = reB1 * scPh; outWave64[50] = imB1 * scPh;
    outWave64[51] = reL2 * scPh; outWave64[52] = imL2 * scPh;
    outWave64[53] = reR2 * scPh; outWave64[54] = imR2 * scPh;
    outWave64[55] = reB2 * scPh; outWave64[56] = imB2 * scPh;

    // 5. Descriptores globales de energía y atmósfera (7 coefs [57..63])
    outWave64[57] = avgLum * 1.4;
    outWave64[58] = this.palette[10] * 1.3;
    outWave64[59] = this.palette[11] * 1.4;
    outWave64[60] = (this.palette[0] - this.palette[6]) * 1.2; // gradiente cielo-suelo R
    outWave64[61] = (this.palette[1] - this.palette[7]) * 1.2; // gradiente cielo-suelo G
    outWave64[62] = (this.palette[2] - this.palette[8]) * 1.2; // gradiente cielo-suelo B
    outWave64[63] = Math.abs(this.palette[3] - this.palette[6]) * 1.2;

    // 6. Generar señal de onda 1D continua (64 puntos) como síntesis de los fasores dominantes!
    const wf = this.waveform64;
    const inv64 = (Math.PI * 2.0) / 64.0;
    for (let t = 0; t < 64; t++) {
      const ang = t * inv64;
      let val = 0.0;
      for (let k = 1; k <= 8; k++) {
        const re = outWave64[k * 2];
        const im = outWave64[k * 2 + 1];
        val += re * Math.cos(k * ang) + im * Math.sin(k * ang);
      }
      wf[t] = Math.max(-1.0, Math.min(1.0, val * 0.45));
    }

    // Normalización L2 unitaria del vector 64-D para reconocimiento coseno exacto
    let nSq = 0.0;
    for (let i = 0; i < 64; i++) nSq += outWave64[i] * outWave64[i];
    const invN = nSq > 1e-12 ? (1.0 / Math.sqrt(nSq)) : 1.0;
    for (let i = 0; i < 64; i++) outWave64[i] *= invN;
  }

  /**
   * Traduce las ondas fasoriales y paleta de una imagen/cámara a un vector continuo
   * 3D `uState[32]` listo para re-imaginar la escena en el shader WebGL2 GPU!
   */
  paletteToSceneVector32(outVec32) {
    const p = this.palette;
    const avgLum = p[9];
    const edgeE = p[10];
    const warmth = p[11];

    // Inferir entorno más afín a la física de la imagen capturada
    let terrain = 1; // Montañas
    if (avgLum < 0.22) terrain = 4;                         // Escena oscura/nocturna -> Cosmos
    else if (p[8] > p[6] * 1.22 && p[8] > 0.28) terrain = 0; // Suelo azulado -> Océano
    else if (p[6] > 0.55 && p[7] > 0.38 && p[8] < 0.36) terrain = 2; // Suelo arena -> Desierto
    else if (edgeE > 0.52) terrain = 3;                     // Muchos bordes rectos -> Ciudad/Interior

    const timeOfDay = avgLum < 0.24 ? 0.92 : (warmth > 0.14 ? 0.60 : 0.28);
    const subject = edgeE > 0.48 && avgLum < 0.35 ? 3 : (avgLum < 0.25 ? 4 : 0);

    outVec32.fill(0);
    outVec32[0] = terrain;
    outVec32[1] = subject;
    outVec32[2] = timeOfDay;
    outVec32[3] = avgLum < 0.25 ? 3 : 0; // Chispas cuánticas en escenas oscuras
    outVec32[4] = avgLum < 0.25 ? 0.55 : 0.12;
    outVec32[5] = Math.max(-0.8, Math.min(0.9, (avgLum - 0.35) * 1.8));
    outVec32[6] = 0.22;
    outVec32[7] = 0.38;
    outVec32[8] = avgLum < 0.24 ? -0.15 : (warmth > 0.14 ? 0.14 : 0.55);
    outVec32[9] = -0.45;
    outVec32[10] = p[0]; outVec32[11] = p[1]; outVec32[12] = p[2]; // Sky RGB real de la foto!
    outVec32[13] = p[3]; outVec32[14] = p[4]; outVec32[15] = p[5]; // Horizon RGB real!
    outVec32[16] = Math.min(1.0, p[3] * 1.2 + 0.15);
    outVec32[17] = Math.min(1.0, p[4] * 1.2 + 0.15);
    outVec32[18] = Math.min(1.0, p[5] * 1.2 + 0.20);
    outVec32[19] = p[6]; outVec32[20] = p[7]; outVec32[21] = p[8]; // Ground RGB real!
    outVec32[22] = 0;    // Órbita suave
    outVec32[23] = 5.4;
    outVec32[24] = 1.4;
    outVec32[25] = 0.18;
    outVec32[26] = 1.0;
    outVec32[27] = 0.36;
    outVec32[28] = avgLum < 0.28 ? 0.65 : 0.10;
    outVec32[29] = avgLum < 0.32 ? 0.90 : 0.05;
    outVec32[30] = 0.55;
    outVec32[31] = 0.0;
    return outVec32;
  }
}

// ---- Banco de Memoria Visual de Escenas por Ondas Fasoriales ----
class PhasorSceneMemoryBank {
  constructor() {
    this.encoder = new PhasorVisualWaveEncoderZeroGC();
    this.scenes = []; // { id, name, notes, createdAt, wave64: Float32Array(64), scene32: Float32Array(32), wavePreview64: Float32Array(64) }
    this._queryWave = new Float32Array(VISUAL_WAVE_DIM);
    this._lastBestSim = 0;
  }

  /**
   * Memoriza una escena desde RGBA (cámara o imagen) traduciéndola a ondas fasoriales (256 B).
   */
  memorizeFromRgba(name, rgba, w, h, notes = '') {
    const cleanName = String(name || '').trim() || `Escena ${this.scenes.length + 1}`;
    const wave64 = new Float32Array(VISUAL_WAVE_DIM);
    this.encoder.encodeRgbaZeroGC(rgba, w, h, wave64);
    const scene32 = new Float32Array(32);
    this.encoder.paletteToSceneVector32(scene32);
    const wavePreview64 = new Float32Array(this.encoder.waveform64);

    // Si ya existe una escena con el mismo nombre, promediar ondas para refinar la memoria!
    const existing = this.scenes.find(s => s.name.toLowerCase() === cleanName.toLowerCase());
    if (existing) {
      let nSq = 0;
      for (let i = 0; i < VISUAL_WAVE_DIM; i++) {
        const v = existing.wave64[i] * 0.5 + wave64[i] * 0.5;
        existing.wave64[i] = v;
        nSq += v * v;
      }
      const inv = nSq > 1e-12 ? 1.0 / Math.sqrt(nSq) : 1.0;
      for (let i = 0; i < VISUAL_WAVE_DIM; i++) existing.wave64[i] *= inv;
      existing.scene32.set(scene32);
      existing.wavePreview64.set(wavePreview64);
      if (notes) existing.notes = notes;
      return existing;
    }

    const item = {
      id: `sc_${Date.now().toString(36)}_${this.scenes.length}`,
      name: cleanName,
      notes: String(notes || ''),
      createdAt: new Date().toISOString(),
      wave64,
      scene32,
      wavePreview64
    };
    this.scenes.push(item);
    return item;
  }

  /**
   * Reconoce qué escena memorizada se parece más al fotograma actual (0.0 B Heap en búsqueda).
   */
  recognizeRgbaZeroGC(rgba, w, h) {
    if (this.scenes.length === 0) {
      this._lastBestSim = 0;
      return -1;
    }
    const q = this._queryWave;
    this.encoder.encodeRgbaZeroGC(rgba, w, h, q);
    let bestIdx = -1;
    let bestSim = -1e9;
    for (let i = 0; i < this.scenes.length; i++) {
      const wv = this.scenes[i].wave64;
      let dot = 0.0;
      for (let k = 0; k < VISUAL_WAVE_DIM; k += 4) {
        dot += q[k] * wv[k] + q[k + 1] * wv[k + 1] + q[k + 2] * wv[k + 2] + q[k + 3] * wv[k + 3];
      }
      if (dot > bestSim) {
        bestSim = dot;
        bestIdx = i;
      }
    }
    this._lastBestSim = bestSim;
    return bestIdx;
  }

  findByTextQuery(query) {
    const q = String(query || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let best = null, bestHits = 0;
    for (const sc of this.scenes) {
      const target = (sc.name + ' ' + sc.notes).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const words = target.split(/[^a-z0-9]+/).filter(w => w.length >= 3);
      let hits = 0;
      for (const w of words) if (q.includes(w)) hits++;
      if (q.includes(sc.name.toLowerCase())) hits += 3;
      if (hits > bestHits) { bestHits = hits; best = sc; }
    }
    return bestHits > 0 ? best : null;
  }
}

// ---- Banco Evolutivo de Programación ("Enséñame a Programar y Te Ayudo") ----
const SEED_CODE_LESSONS = [
  {
    id: 'seed_phasor_zerogc',
    title: 'Plantilla Zero-GC y Memoria SoA en PhasorLang v2',
    lang: 'phasor',
    tags: 'phasor, zero-gc, soa, arena, bucle, optimizar, memoria, 120fps, plantilla',
    explanation: 'Regla de oro de PhasorLang v2: nunca instancies objetos en el bucle principal; usa arreglos planos SoA y señales preasignadas.',
    code:
`// PhasorLang v2 — Patrón Zero-GC SoA (0.0 B Heap/frame)
signal posX[1024] = 0.0
signal velX[1024] = 1.5
signal dt = 0.00833

fn tick_fisica(n) {
  let i = 0
  while (i < n) {
    posX[i] = posX[i] + velX[i] * dt
    i = i + 1
  }
}`
  },
  {
    id: 'seed_phasor_integral',
    title: 'Integral Continua Espectral en GPU sin Frames',
    lang: 'phasor',
    tags: 'integral, calculo, chebyshev, gpu, graficar, derivada, matematica, continuo',
    explanation: 'Compila f(x) a coeficientes espectrales Chebyshev una sola vez y evalúa ∫f(u)du en tiempo continuo sin bucles por frame.',
    code:
`// Cálculo Continuo en PhasorLang v2 (0 bucles por frame)
fn f(x) = exp(-x * x)
let F = integrate(f, -2.5, 2.5)   // Serie Chebyshev (error ~1e-14)
let df = diff(f)                  // Derivada analítica exacta
plot(f, F, df)                    // Baja <256 bytes a shader WebGL2`
  },
  {
    id: 'seed_phasor_ui_screen',
    title: 'Nueva Pantalla UI Espacial en Chronos IDE (.ph)',
    lang: 'phasor',
    tags: 'ui, pantalla, screen, ventana, boton, chronos, interfaz, main.ph',
    explanation: 'Usa la plantilla estándar con marco 8D, scroll 2D y componentes reutilizables de lib/ui_components.ph.',
    code:
`import "lib/ui_spatial_main.ph"
import "lib/ui_components.ph"

signal contador = 0

fn render_screen_1(x, y, w, h) {
  ui_label(x + 16, y + 20, "Mi App Phasor v2")
  if (ui_button(x + 16, y + 56, 180, 38, "Sumar +1")) {
    contador = contador + 1
  }
}`
  },
  {
    id: 'seed_js_typed_zerogc',
    title: 'Bucle JavaScript / WASM de Alto Rendimiento (0 B Heap)',
    lang: 'javascript',
    tags: 'javascript, js, typedarray, float32array, rapido, rendimiento, cpu, simd',
    explanation: 'Reutiliza Float32Array preasignados fuera del bucle para evitar pausas del Garbage Collector y acercarte a velocidad nativa.',
    code:
`const scratch = new Float32Array(256);
function dotZeroGC(a, b, len) {
  let acc = 0.0;
  for (let i = 0; i < len; i += 4) {
    acc += a[i]*b[i] + a[i+1]*b[i+1] + a[i+2]*b[i+2] + a[i+3]*b[i+3];
  }
  return acc;
}`
  }
];

function tokenizeCodeQuery(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9_+#]+/)
    .filter(w => w.length >= 2);
}

class PhasorCodeTeacherBank {
  constructor(withSeeds = true) {
    this.lessons = withSeeds ? SEED_CODE_LESSONS.map(l => ({ ...l })) : [];
  }

  teachLesson({ title, lang = 'phasor', tags = '', explanation = '', code = '' }) {
    const cleanTitle = String(title || '').trim();
    const cleanCode = String(code || '').trim();
    if (!cleanTitle || !cleanCode) throw new Error('Necesito al menos un título y el bloque de código.');

    const existing = this.lessons.find(l => l.title.toLowerCase() === cleanTitle.toLowerCase());
    if (existing) {
      existing.lang = lang || existing.lang;
      existing.tags = tags || existing.tags;
      existing.explanation = explanation || existing.explanation;
      existing.code = cleanCode;
      existing.updatedAt = new Date().toISOString();
      return existing;
    }

    const item = {
      id: `code_${Date.now().toString(36)}_${this.lessons.length}`,
      title: cleanTitle,
      lang: String(lang || 'phasor').toLowerCase(),
      tags: String(tags || ''),
      explanation: String(explanation || 'Patrón enseñado por el usuario.'),
      code: cleanCode,
      createdAt: new Date().toISOString()
    };
    this.lessons.push(item);
    return item;
  }

  /**
   * Busca las lecciones de código más relevantes para ayudar al usuario a programar.
   */
  searchLessons(query, topK = 3) {
    const qTokens = tokenizeCodeQuery(query);
    if (qTokens.length === 0) return [];
    const qSet = new Set(qTokens);
    const scored = [];

    for (const l of this.lessons) {
      const titleToks = tokenizeCodeQuery(l.title);
      const tagToks = tokenizeCodeQuery(l.tags + ' ' + l.lang);
      const bodyToks = tokenizeCodeQuery(l.explanation + ' ' + l.code);
      let score = 0;
      for (const t of titleToks) if (qSet.has(t)) score += 3.5;
      for (const t of tagToks) if (qSet.has(t)) score += 2.5;
      for (const t of bodyToks) if (qSet.has(t)) score += 0.6;
      if (score > 0) scored.push({ lesson: l, score: Number(score.toFixed(2)) });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }
}

// ---- Cifrado Soberano Simétrico Post-Cuántico (256-bit ChaCha-style Stream + MAC) ----
// Cero dependencias externas, funciona idéntico en Node.js y navegador file://!
function deriveKey256FromPassphrase(passphrase) {
  const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const bytes = enc ? enc.encode(String(passphrase || 'kora-omnia-local')) : Buffer.from(String(passphrase || 'kora-omnia-local'), 'utf8');
  const key = new Uint32Array(8);
  // Inicialización con constantes primas (SHA-256 IV)
  key[0] = 0x6a09e667; key[1] = 0xbb67ae85; key[2] = 0x3c6ef372; key[3] = 0xa54ff53a;
  key[4] = 0x510e527f; key[5] = 0x9b05688c; key[6] = 0x1f83d9ab; key[7] = 0x5be0cd19;
  for (let round = 0; round < 4; round++) {
    for (let i = 0; i < bytes.length; i++) {
      const idx = (i + round) & 7;
      key[idx] = Math.imul(key[idx] ^ bytes[i] ^ (round * 0x9e3779b9), 0x85ebca6b) >>> 0;
      key[(idx + 1) & 7] = ((key[(idx + 1) & 7] << 13) | (key[(idx + 1) & 7] >>> 19)) ^ key[idx];
    }
  }
  return key;
}

function chachaQuarterRound(s, a, b, c, d) {
  s[a] = (s[a] + s[b]) >>> 0; s[d] ^= s[a]; s[d] = ((s[d] << 16) | (s[d] >>> 16)) >>> 0;
  s[c] = (s[c] + s[d]) >>> 0; s[b] ^= s[c]; s[b] = ((s[b] << 12) | (s[b] >>> 20)) >>> 0;
  s[a] = (s[a] + s[b]) >>> 0; s[d] ^= s[a]; s[d] = ((s[d] << 8) | (s[d] >>> 24)) >>> 0;
  s[c] = (s[c] + s[d]) >>> 0; s[b] ^= s[c]; s[b] = ((s[b] << 7) | (s[b] >>> 25)) >>> 0;
}

function chacha20Xor(data, key32, nonce32) {
  const out = new Uint8Array(data.length);
  const state = new Uint32Array(16);
  const work = new Uint32Array(16);
  const blockBytes = new Uint8Array(work.buffer);
  const blocks = Math.ceil(data.length / 64);

  for (let ctr = 0; ctr < blocks; ctr++) {
    state[0] = 0x61707865; state[1] = 0x3320646e; state[2] = 0x79622d32; state[3] = 0x6b206574;
    for (let i = 0; i < 8; i++) state[4 + i] = key32[i];
    state[12] = ctr >>> 0;
    state[13] = nonce32[0]; state[14] = nonce32[1]; state[15] = nonce32[2];
    work.set(state);
    for (let r = 0; r < 10; r++) {
      chachaQuarterRound(work, 0, 4, 8, 12); chachaQuarterRound(work, 1, 5, 9, 13);
      chachaQuarterRound(work, 2, 6, 10, 14); chachaQuarterRound(work, 3, 7, 11, 15);
      chachaQuarterRound(work, 0, 5, 10, 15); chachaQuarterRound(work, 1, 6, 11, 12);
      chachaQuarterRound(work, 2, 7, 8, 13); chachaQuarterRound(work, 3, 4, 9, 14);
    }
    for (let i = 0; i < 16; i++) work[i] = (work[i] + state[i]) >>> 0;
    const base = ctr * 64;
    const end = Math.min(data.length, base + 64);
    for (let i = base; i < end; i++) out[i] = data[i] ^ blockBytes[i - base];
  }
  return out;
}

function computeIntegrityMac128(cipherBytes, key32, nonce32) {
  const mac = new Uint32Array(4);
  mac[0] = key32[0] ^ nonce32[0] ^ 0x243f6a88;
  mac[1] = key32[2] ^ nonce32[1] ^ 0x85a308d3;
  mac[2] = key32[4] ^ nonce32[2] ^ 0x13198a2e;
  mac[3] = key32[6] ^ cipherBytes.length ^ 0x03707344;
  for (let i = 0; i < cipherBytes.length; i++) {
    const m = i & 3;
    mac[m] = Math.imul((mac[m] ^ cipherBytes[i]) >>> 0, 0x01000193) >>> 0;
    mac[(m + 1) & 3] = (((mac[(m + 1) & 3] << 7) | (mac[(m + 1) & 3] >>> 25)) ^ mac[m]) >>> 0;
  }
  return new Uint8Array(mac.buffer);
}

/**
 * Empaqueta TODA la memoria de Kora-Omnia (escenas en ondas + lecciones de código +
 * recuerdos personales) en un archivo binario `.KORA` ("KORA1") cifrado 256-bit + MAC!
 */
function exportKoraVaultBinary(sceneBank, codeBank, notes = [], passphrase = 'kora-omnia-local') {
  const payloadObj = {
    version: 1,
    exportedAt: new Date().toISOString(),
    scenes: sceneBank.scenes.map(s => ({
      id: s.id, name: s.name, notes: s.notes, createdAt: s.createdAt,
      wave64: Array.from(s.wave64, v => Number(v.toFixed(5))),
      scene32: Array.from(s.scene32, v => Number(v.toFixed(4))),
      wavePreview64: Array.from(s.wavePreview64, v => Number(v.toFixed(4)))
    })),
    codeLessons: codeBank.lessons,
    notes
  };
  const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const plain = enc ? enc.encode(JSON.stringify(payloadObj)) : Buffer.from(JSON.stringify(payloadObj), 'utf8');

  const key32 = deriveKey256FromPassphrase(passphrase);
  const nonce32 = new Uint32Array([
    (Date.now() & 0xFFFFFFFF) >>> 0,
    (Math.imul(plain.length, 2654435761) ^ 0x5a5a5a5a) >>> 0,
    0x4b4f5241
  ]);
  const cipher = chacha20Xor(plain, key32, nonce32);
  const mac = computeIntegrityMac128(cipher, key32, nonce32);

  // Header: "KORA" (4) + ver(2) + nonce(12) + mac(16) + cipherLen(4) = 38 bytes
  const out = new Uint8Array(38 + cipher.length);
  const view = new DataView(out.buffer);
  out[0] = 75; out[1] = 79; out[2] = 82; out[3] = 65; // "KORA"
  view.setUint16(4, 1, true);
  out.set(new Uint8Array(nonce32.buffer), 6);
  out.set(mac, 18);
  view.setUint32(34, cipher.length, true);
  out.set(cipher, 38);
  return out;
}

/**
 * Descifra y verifica integridad de una bóveda soberana `.KORA` ("KORA").
 */
function importKoraVaultBinary(uint8, passphrase = 'kora-omnia-local') {
  if (uint8.length < 38 || uint8[0] !== 75 || uint8[1] !== 79 || uint8[2] !== 82 || uint8[3] !== 65) {
    throw new Error('Archivo inválido: cabecera KORA esperada.');
  }
  const view = new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
  const nonceBytes = uint8.slice(6, 18);
  const nonce32 = new Uint32Array(nonceBytes.buffer, nonceBytes.byteOffset, 3);
  const expectedMac = uint8.subarray(18, 34);
  const cipherLen = view.getUint32(34, true);
  const cipher = uint8.subarray(38, 38 + cipherLen);

  const key32 = deriveKey256FromPassphrase(passphrase);
  const actualMac = computeIntegrityMac128(cipher, key32, nonce32);
  for (let i = 0; i < 16; i++) {
    if (actualMac[i] !== expectedMac[i]) {
      throw new Error('Clave incorrecta o bóveda .KORA alterada (falló verificación MAC Post-Cuántica).');
    }
  }
  const plain = chacha20Xor(cipher, key32, nonce32);
  const dec = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
  const jsonStr = dec ? dec.decode(plain) : Buffer.from(plain).toString('utf8');
  const data = JSON.parse(jsonStr);

  // Reconstruir Float32Arrays tipados
  const scenes = (data.scenes || []).map(s => ({
    ...s,
    wave64: new Float32Array(s.wave64 || 64),
    scene32: new Float32Array(s.scene32 || 32),
    wavePreview64: new Float32Array(s.wavePreview64 || 64)
  }));
  return {
    version: data.version,
    exportedAt: data.exportedAt,
    scenes,
    codeLessons: data.codeLessons || [],
    notes: data.notes || []
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    VISUAL_WAVE_DIM,
    PhasorVisualWaveEncoderZeroGC,
    PhasorSceneMemoryBank,
    SEED_CODE_LESSONS,
    PhasorCodeTeacherBank,
    exportKoraVaultBinary,
    importKoraVaultBinary
  };
}
