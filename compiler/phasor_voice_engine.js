'use strict';

// ============================================================================
// COMPILER/PHASOR_VOICE_ENGINE.JS — Motor de Aprendizaje de Voz Phasor (.PHV)
// PhasorLang v2 / Kora-IR [Fase 12: Enseñar a Hablar a Kora Como a un Niño]
//
// Capacidades 100% soberanas (0 dependencias, Zero-GC en rutas críticas):
//   1. Análisis Acústico Real de Micrófono:
//      - Recorte automático de silencios (VAD por energía RMS + fade suave).
//      - Estimación de tono fundamental F0 (Hz) por autocorrelación normalizada.
//      - Espectro de Fasores (magnitud |X(f)|, fase y centroide espectral) Zero-GC.
//   2. Compresión IMA-ADPCM 4-bit (`PHV1`):
//      - 8x menor que Float32 (una sílaba a 16 kHz ocupa solo ~2 KB!).
//   3. Silabificador Fonético del Español + Buscador Inteligente de Unidades:
//      - Prioriza palabras completas aprendidas -> sílabas exactas -> sílabas
//        fonéticamente más cercanas -> vocales aprendidas.
//   4. Síntesis Concatenativa + Modulador de Tono TD-PSOLA:
//      - Empalma unidades humanas con crossfade Hann (0 clics) y modula el tono
//        F0 preservando la duración para generar los 5 roles (Amigo, Hermano,
//        Hija, Turista, Científico) a partir de tu propia voz real aprendida!
// ============================================================================

// ---- Tablas estándar IMA-ADPCM 4-bit (Zero-GC, estáticas) ----
const ADPCM_INDEX_TABLE = new Int8Array([
  -1, -1, -1, -1, 2, 4, 6, 8,
  -1, -1, -1, -1, 2, 4, 6, 8
]);
const ADPCM_STEP_TABLE = new Int16Array([
  7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31,
  34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143,
  157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658,
  724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024,
  3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899,
  15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767
]);

/**
 * Codifica audio Float32 [-1..1] a IMA-ADPCM 4-bit (2 muestras por byte, Zero-GC).
 * Retorna la cantidad de bytes escritos en `outU8`.
 */
function encodeAdpcm4ZeroGC(pcmF32, nSamples, outU8) {
  let predictor = 0;
  let stepIdx = 0;
  let byteIdx = 0;

  for (let i = 0; i < nSamples; i++) {
    let v = pcmF32[i];
    if (v > 1.0) v = 1.0;
    else if (v < -1.0) v = -1.0;
    const scaled = v * 32767.0;
    const s = (scaled >= 0 ? (scaled + 0.5) : (scaled - 0.5)) | 0;
    let diff = s - predictor;
    let code = 0;
    if (diff < 0) { code = 8; diff = -diff; }
    let step = ADPCM_STEP_TABLE[stepIdx];
    let delta = step >> 3;
    if (diff >= step) { code |= 4; diff -= step; delta += step; }
    step >>= 1;
    if (diff >= step) { code |= 2; diff -= step; delta += step; }
    step >>= 1;
    if (diff >= step) { code |= 1; delta += step; }

    predictor += (code & 8) ? -delta : delta;
    if (predictor > 32767) predictor = 32767;
    else if (predictor < -32768) predictor = -32768;

    stepIdx += ADPCM_INDEX_TABLE[code];
    if (stepIdx < 0) stepIdx = 0;
    else if (stepIdx > 88) stepIdx = 88;

    if ((i & 1) === 0) {
      outU8[byteIdx] = code & 0x0F;
    } else {
      outU8[byteIdx] |= (code & 0x0F) << 4;
      byteIdx++;
    }
  }
  return (nSamples + 1) >> 1;
}

/**
 * Decodifica IMA-ADPCM 4-bit a Float32 [-1..1] (Zero-GC).
 */
function decodeAdpcm4ZeroGC(inU8, nSamples, outF32) {
  let predictor = 0;
  let stepIdx = 0;
  const inv32768 = 1.0 / 32768.0;

  for (let i = 0; i < nSamples; i++) {
    const byte = inU8[i >> 1];
    const code = (i & 1) === 0 ? (byte & 0x0F) : ((byte >> 4) & 0x0F);
    let step = ADPCM_STEP_TABLE[stepIdx];
    let delta = step >> 3;
    if (code & 4) delta += step;
    if (code & 2) delta += step >> 1;
    if (code & 1) delta += step >> 2;

    predictor += (code & 8) ? -delta : delta;
    if (predictor > 32767) predictor = 32767;
    else if (predictor < -32768) predictor = -32768;

    stepIdx += ADPCM_INDEX_TABLE[code];
    if (stepIdx < 0) stepIdx = 0;
    else if (stepIdx > 88) stepIdx = 88;

    outF32[i] = predictor * inv32768;
  }
}

// ---- Analizador Acústico & Espectral de Fasores Zero-GC ----
class PhasorAudioAnalyzerZeroGC {
  constructor(fftSize = 256) {
    this.fftSize = fftSize;
    this.half = fftSize >> 1;
    this.hann = new Float32Array(fftSize);
    this.cosTab = new Float32Array(this.half * fftSize);
    this.sinTab = new Float32Array(this.half * fftSize);
    const twoPi = 2 * Math.PI;
    for (let n = 0; n < fftSize; n++) {
      this.hann[n] = 0.5 * (1 - Math.cos((twoPi * n) / (fftSize - 1)));
    }
    // Tabla de fasores e^{-i 2πkn/N} precalculada (0 Math.cos/sin en tiempo real!)
    for (let k = 0; k < this.half; k++) {
      const base = k * fftSize;
      for (let n = 0; n < fftSize; n++) {
        const ang = (twoPi * k * n) / fftSize;
        this.cosTab[base + n] = Math.cos(ang);
        this.sinTab[base + n] = -Math.sin(ang);
      }
    }
    this.lastCentroid = 0.0;
  }

  /**
   * Calcula espectro de fasores (magnitud y fase en `magOut`/`phaseOut`) con 0.0 B Heap
   * (firma -> void para evitar boxing HeapNumber en V8; guarda centroide en `this.lastCentroid`).
   */
  computePhasorSpectrumZeroGC(pcm, startOffset, magOut, phaseOut) {
    const N = this.fftSize;
    const H = this.half;
    const hann = this.hann;
    const cTab = this.cosTab;
    const sTab = this.sinTab;
    let sumMag = 0;
    let weighted = 0;

    for (let k = 0; k < H; k++) {
      let re = 0.0, im = 0.0;
      const base = k * N;
      for (let n = 0; n < N; n++) {
        const idx = startOffset + n;
        const x = (idx < pcm.length ? pcm[idx] : 0.0) * hann[n];
        re += x * cTab[base + n];
        im += x * sTab[base + n];
      }
      const mag = Math.sqrt(re * re + im * im) / (N * 0.5);
      magOut[k] = mag;
      if (phaseOut) phaseOut[k] = Math.atan2(im, re);
      sumMag += mag;
      weighted += k * mag;
    }
    this.lastCentroid = sumMag > 1e-8 ? (weighted / (sumMag * H)) : 0.0;
  }

  /**
   * Estima frecuencia fundamental F0 (Hz) por autocorrelación normalizada en la región
   * más energética del clip (rango humano 75..380 Hz) con detección del PRIMER pico
   * dominante (evita errores de subarmónicos F0/2 y F0/3).
   */
  estimatePitchF0(pcm, sampleRate = 16000) {
    const len = pcm.length;
    if (len < 256) return 140;
    const winLen = Math.min(1024, len);
    let bestStart = 0;
    let bestE = -1;
    const step = Math.max(64, winLen >> 2);
    for (let s = 0; s + winLen <= len; s += step) {
      let e = 0;
      for (let i = 0; i < winLen; i++) e += pcm[s + i] * pcm[s + i];
      if (e > bestE) { bestE = e; bestStart = s; }
    }
    if (bestE < 1e-5) return 140;

    const minLag = Math.max(16, Math.floor(sampleRate / 380));
    const maxLag = Math.min(winLen >> 1, Math.floor(sampleRate / 75));
    const corrs = new Float32Array(maxLag + 1);
    let maxCorr = -1;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let num = 0, d1 = 0, d2 = 0;
      const count = winLen - lag;
      for (let i = 0; i < count; i++) {
        const a = pcm[bestStart + i];
        const b = pcm[bestStart + i + lag];
        num += a * b;
        d1 += a * a;
        d2 += b * b;
      }
      const c = num / (Math.sqrt(d1 * d2) + 1e-9);
      corrs[lag] = c;
      if (c > maxCorr) maxCorr = c;
    }
    if (maxCorr < 0.35) return 140;

    // Regla McLeod/YIN: elegir el PRIMER pico local >= 0.88 * maxCorr (fundamental real, no subarmónico!)
    const threshold = maxCorr * 0.88;
    let bestLag = minLag;
    for (let lag = minLag + 1; lag < maxLag; lag++) {
      if (corrs[lag] >= threshold && corrs[lag] >= corrs[lag - 1] && corrs[lag] >= corrs[lag + 1]) {
        bestLag = lag;
        break;
      }
    }
    return Number((sampleRate / bestLag).toFixed(1));
  }

  /**
   * Recorta silencios iniciales y finales (VAD por RMS), remuestrea a 16 kHz,
   * normaliza volumen a -3 dB y aplica fade-in/out de 6 ms sin clics.
   */
  trimAndNormalize(pcmIn, srcSampleRate, targetSampleRate = 16000) {
    // 1. Remuestrear linealmente a targetSampleRate (16 kHz)
    let pcm;
    if (srcSampleRate === targetSampleRate) {
      pcm = pcmIn;
    } else {
      const ratio = srcSampleRate / targetSampleRate;
      const outLen = Math.max(1, Math.floor(pcmIn.length / ratio));
      pcm = new Float32Array(outLen);
      for (let i = 0; i < outLen; i++) {
        const pos = i * ratio;
        const i0 = Math.floor(pos);
        const i1 = Math.min(pcmIn.length - 1, i0 + 1);
        const frac = pos - i0;
        pcm[i] = pcmIn[i0] * (1 - frac) + pcmIn[i1] * frac;
      }
    }

    // 2. Calcular pico y umbral adaptativo VAD
    let peak = 0;
    for (let i = 0; i < pcm.length; i++) {
      const a = Math.abs(pcm[i]);
      if (a > peak) peak = a;
    }
    if (peak < 0.008) {
      return { pcm: new Float32Array(0), rms: 0, peak: 0, durationMs: 0 };
    }

    const frameSize = Math.floor(targetSampleRate * 0.01); // 10 ms = 160 muestras
    const thresh = Math.max(0.012, peak * 0.075);
    let startIdx = 0;
    let endIdx = pcm.length;

    for (let i = 0; i + frameSize <= pcm.length; i += frameSize) {
      let rms = 0;
      for (let j = 0; j < frameSize; j++) rms += pcm[i + j] * pcm[i + j];
      rms = Math.sqrt(rms / frameSize);
      if (rms >= thresh) {
        startIdx = Math.max(0, i - frameSize);
        break;
      }
    }
    for (let i = pcm.length - frameSize; i >= startIdx; i -= frameSize) {
      let rms = 0;
      for (let j = 0; j < frameSize; j++) rms += pcm[i + j] * pcm[i + j];
      rms = Math.sqrt(rms / frameSize);
      if (rms >= thresh) {
        endIdx = Math.min(pcm.length, i + frameSize * 2);
        break;
      }
    }

    const trimmedLen = Math.max(0, endIdx - startIdx);
    if (trimmedLen < 320) return { pcm: new Float32Array(0), rms: 0, peak: 0, durationMs: 0 };

    const out = new Float32Array(trimmedLen);
    // Normalizar a pico ~0.78 y eliminar DC offset
    let mean = 0;
    for (let i = 0; i < trimmedLen; i++) mean += pcm[startIdx + i];
    mean /= trimmedLen;

    let maxAbs = 0;
    for (let i = 0; i < trimmedLen; i++) {
      const v = pcm[startIdx + i] - mean;
      out[i] = v;
      const a = Math.abs(v);
      if (a > maxAbs) maxAbs = a;
    }
    const gain = maxAbs > 1e-6 ? (0.78 / maxAbs) : 1.0;
    let sumSq = 0;
    for (let i = 0; i < trimmedLen; i++) {
      out[i] *= gain;
      sumSq += out[i] * out[i];
    }

    // Fade-in / fade-out coseno suave de 6 ms (96 muestras a 16 kHz)
    const fade = Math.min(96, trimmedLen >> 2);
    for (let i = 0; i < fade; i++) {
      const w = 0.5 * (1 - Math.cos((Math.PI * i) / fade));
      out[i] *= w;
      out[trimmedLen - 1 - i] *= w;
    }

    return {
      pcm: out,
      rms: Number(Math.sqrt(sumSq / trimmedLen).toFixed(4)),
      peak: 0.78,
      durationMs: Math.round((trimmedLen * 1000) / targetSampleRate)
    };
  }
}

// ---- Silabificador Fonético del Español (Preserva acentos á,é,í,ó,ú, ü y ñ!) ----
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'á', 'é', 'í', 'ó', 'ú', 'ü']);
const STRESSED_VOWELS = new Set(['á', 'é', 'í', 'ó', 'ú']);
const WEAK_VOWELS = new Set(['i', 'u', 'ü']); // í y ú acentuadas rompen diptongo (hiato: dí-a, pa-ís!)
const INSEPARABLE_CLUSTERS = new Set([
  'bl', 'br', 'cl', 'cr', 'dr', 'fl', 'fr', 'gl', 'gr', 'pl', 'pr', 'tr', 'ch', 'll', 'rr'
]);

function stripAccentsKeepEnye(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/á/g, 'a').replace(/é/g, 'e').replace(/í/g, 'i')
    .replace(/ó/g, 'o').replace(/ú/g, 'u').replace(/ü/g, 'u');
}

function normalizeSpanishWord(w, keepAccents = true) {
  const raw = String(w || '').trim().toLowerCase();
  // Permitir entrenar símbolos prosódicos explícitos: coma ",", punto ".", pregunta "?"
  if (raw === ',' || raw === '.' || raw === '?' || raw === '!') return raw;
  const clean = raw
    .replace(/[^a-záéíóúüñ]/g, '');
  return keepAccents ? clean : stripAccentsKeepEnye(clean);
}

function hasWrittenAccent(syl) {
  for (let i = 0; i < syl.length; i++) {
    if (STRESSED_VOWELS.has(syl[i])) return true;
  }
  return false;
}

function syllabifySpanishWord(rawWord) {
  const w = normalizeSpanishWord(rawWord, true);
  if (!w) return [];
  if (w === ',' || w === '.' || w === '?' || w === '!') return [w];
  if (w.length <= 2) return [w];

  const syls = [];
  let cur = '';
  let i = 0;
  const n = w.length;

  while (i < n) {
    while (i < n && !VOWELS.has(w[i])) {
      cur += w[i++];
    }
    if (i >= n) {
      if (syls.length > 0) syls[syls.length - 1] += cur;
      else if (cur) syls.push(cur);
      break;
    }
    cur += w[i++];
    while (i < n && VOWELS.has(w[i])) {
      const prev = cur[cur.length - 1];
      const next = w[i];
      // Diptongo solo si hay vocal cerrada NO acentuada (i/u/ü); í/ú tónicas forman hiato!
      if (WEAK_VOWELS.has(prev) || WEAK_VOWELS.has(next)) {
        cur += w[i++];
      } else {
        break;
      }
    }

    let cStart = i;
    while (i < n && !VOWELS.has(w[i])) i++;
    const cLen = i - cStart;

    if (i >= n) {
      cur += w.slice(cStart, i);
      syls.push(cur);
      break;
    }
    if (cLen === 0) {
      syls.push(cur);
      cur = '';
    } else if (cLen === 1) {
      syls.push(cur);
      cur = w[cStart];
    } else if (cLen === 2) {
      const pair = w.slice(cStart, cStart + 2);
      if (INSEPARABLE_CLUSTERS.has(pair)) {
        syls.push(cur);
        cur = pair;
      } else {
        cur += w[cStart];
        syls.push(cur);
        cur = w[cStart + 1];
      }
    } else {
      const lastTwo = w.slice(i - 2, i);
      if (INSEPARABLE_CLUSTERS.has(lastTwo)) {
        cur += w.slice(cStart, i - 2);
        syls.push(cur);
        cur = lastTwo;
      } else {
        cur += w.slice(cStart, i - 1);
        syls.push(cur);
        cur = w[i - 1];
      }
    }
  }
  return syls.filter(Boolean);
}

// ---- Modulador de Tono WSOLA + Resampling Armónico (Cambia Pitch F0 exacto preservando duración!) ----
/**
 * Cambia el tono exactamente por `pitchFactor` (ej. 0.84 Hermano, 1.32 Hija)
 * preservando la duración (`1 / rateFactor`):
 *   1. Estiramiento temporal sincronizado por correlación (WSOLA) en factor `pitchFactor / rateFactor`
 *      para mantener el tono original y ajustar duración.
 *   2. Remuestreo lineal por `pitchFactor` -> desplaza exactamente F0 a `F0 * pitchFactor`
 *      devolviendo la duración natural deseada sin clics ni zumbido!
 */
function pitchShiftOLA(pcm, sampleRate, f0Hz, pitchFactor = 1.0, rateFactor = 1.0) {
  const pf = Math.max(0.65, Math.min(1.6, pitchFactor));
  const rf = Math.max(0.6, Math.min(1.8, rateFactor));
  if (Math.abs(pf - 1.0) < 0.02 && Math.abs(rf - 1.0) < 0.02) {
    return pcm;
  }
  const inLen = pcm.length;
  const stretch = pf / rf;
  const stretchedLen = Math.max(256, Math.floor(inLen * stretch));
  const stretched = new Float32Array(stretchedLen);
  const weight = new Float32Array(stretchedLen);

  // Ventana de ~24 ms (múltiplo del periodo fundamental para continuidad de fase)
  const period = Math.max(48, Math.min(220, Math.round(sampleRate / Math.max(75, Math.min(340, f0Hz || 140)))));
  const winLen = Math.min(inLen, Math.max(256, period * 3));
  const synHop = Math.max(64, winLen >> 1);
  const hann = new Float32Array(winLen);
  for (let i = 0; i < winLen; i++) {
    hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (winLen - 1)));
  }

  for (let outPos = 0; outPos < stretchedLen; outPos += synHop) {
    const targetIn = Math.floor((outPos / stretchedLen) * Math.max(1, inLen - winLen));
    // Micro-ajuste WSOLA (±period/2) para alinear la fase con el bloque previo y evitar cancelaciones
    let bestIn = targetIn;
    if (outPos > 0 && targetIn + winLen < inLen) {
      let bestScore = -1e30;
      const search = Math.min(period >> 1, 48);
      const lo = Math.max(0, targetIn - search);
      const hi = Math.min(inLen - winLen, targetIn + search);
      const cmpLen = Math.min(64, stretchedLen - outPos);
      for (let cand = lo; cand <= hi; cand += 4) {
        let dot = 0;
        for (let k = 0; k < cmpLen; k++) dot += stretched[outPos + k] * pcm[cand + k];
        if (dot > bestScore) { bestScore = dot; bestIn = cand; }
      }
    }
    for (let j = 0; j < winLen; j++) {
      const oIdx = outPos + j;
      if (oIdx < stretchedLen && bestIn + j < inLen) {
        const w = hann[j];
        stretched[oIdx] += pcm[bestIn + j] * w;
        weight[oIdx] += w;
      }
    }
  }
  for (let i = 0; i < stretchedLen; i++) {
    if (weight[i] > 1e-4) stretched[i] /= weight[i];
  }

  // Paso 2: Remuestrear por `pf` -> cambia el pitch F0 exactamente por `pf`!
  const finalLen = Math.max(160, Math.floor(stretchedLen / pf));
  const out = new Float32Array(finalLen);
  for (let i = 0; i < finalLen; i++) {
    const pos = i * pf;
    const i0 = Math.floor(pos);
    const i1 = Math.min(stretchedLen - 1, i0 + 1);
    const frac = pos - i0;
    out[i] = stretched[i0] * (1 - frac) + stretched[i1] * frac;
  }
  return out;
}

// ---- Currículum Progresivo "Enseñar Como a un Niño" (Con acentos tónicos, ñ y pausas , .) ----
const VOICE_CURRICULUM = [
  // Nivel 1: Vocales suaves + Vocales tónicas con acento (á, é, í, ó, ú)
  { key: 'a', level: 1, hint: 'Vocal suave: "a" (como en "casa")' },
  { key: 'e', level: 1, hint: 'Vocal suave: "e" (como en "mesa")' },
  { key: 'i', level: 1, hint: 'Vocal suave: "i" (como en "vida")' },
  { key: 'o', level: 1, hint: 'Vocal suave: "o" (como en "sol")' },
  { key: 'u', level: 1, hint: 'Vocal suave: "u" (como en "luz")' },
  { key: 'á', level: 1, hint: 'Vocal TÓNICA fuerte con acento: "¡á!" (como en "mamá")' },
  { key: 'é', level: 1, hint: 'Vocal TÓNICA fuerte con acento: "¡é!" (como en "café")' },
  { key: 'í', level: 1, hint: 'Vocal TÓNICA fuerte con acento: "¡í!" (como en "sí")' },
  { key: 'ó', level: 1, hint: 'Vocal TÓNICA fuerte con acento: "¡ó!" (como en "corazón")' },
  { key: 'ú', level: 1, hint: 'Vocal TÓNICA fuerte con acento: "¡ú!" (como en "tú")' },
  // Nivel 2: Pausas/Respiración (,) + Palabras cotidianas con acento real y ñ
  { key: ',', level: 2, hint: 'Respiración breve de coma ",": haz un suspiro/pausa corta natural (0.2s)' },
  { key: 'hola', level: 2, hint: 'Saluda natural: "hola"' },
  { key: 'amigo', level: 2, hint: 'Di con calidez: "amigo"' },
  { key: 'bien', level: 2, hint: 'Di natural: "bien"' },
  { key: 'gracias', level: 2, hint: 'Di con gratitud: "gracias"' },
  { key: 'sí', level: 2, hint: 'Di afirmativo con acento: "sí"' },
  { key: 'no', level: 2, hint: 'Di sereno: "no"' },
  { key: 'cómo', level: 2, hint: 'Con acento de pregunta: "cómo"' },
  { key: 'estás', level: 2, hint: 'Con acento tónico al final: "estás"' },
  { key: 'hoy', level: 2, hint: 'Di natural: "hoy"' },
  { key: 'kora', level: 2, hint: 'Di su nombre: "Kora"' },
  { key: 'mamá', level: 2, hint: 'Con acento tónico: "mamá"' },
  { key: 'papá', level: 2, hint: 'Con acento tónico: "papá"' },
  { key: 'mañana', level: 2, hint: 'Con ñ clara: "mañana"' },
  // Nivel 3: Sílabas esenciales del español (incluyendo ñ)
  { key: 'la', level: 3, hint: 'Sílaba corta: "la"' },
  { key: 'el', level: 3, hint: 'Sílaba corta: "el"' },
  { key: 'de', level: 3, hint: 'Sílaba corta: "de"' },
  { key: 'en', level: 3, hint: 'Sílaba corta: "en"' },
  { key: 'que', level: 3, hint: 'Sílaba corta: "que"' },
  { key: 'es', level: 3, hint: 'Sílaba corta: "es"' },
  { key: 'ma', level: 3, hint: 'Sílaba: "ma"' },
  { key: 'me', level: 3, hint: 'Sílaba: "me"' },
  { key: 'mi', level: 3, hint: 'Sílaba: "mi"' },
  { key: 'mo', level: 3, hint: 'Sílaba: "mo"' },
  { key: 'pa', level: 3, hint: 'Sílaba: "pa"' },
  { key: 'pe', level: 3, hint: 'Sílaba: "pe"' },
  { key: 'po', level: 3, hint: 'Sílaba: "po"' },
  { key: 'sa', level: 3, hint: 'Sílaba: "sa"' },
  { key: 'se', level: 3, hint: 'Sílaba: "se"' },
  { key: 'so', level: 3, hint: 'Sílaba: "so"' },
  { key: 'ta', level: 3, hint: 'Sílaba: "ta"' },
  { key: 'te', level: 3, hint: 'Sílaba: "te"' },
  { key: 'to', level: 3, hint: 'Sílaba: "to"' },
  { key: 'na', level: 3, hint: 'Sílaba: "na"' },
  { key: 'ña', level: 3, hint: 'Sílaba con ñ: "ña"' },
  { key: 'ño', level: 3, hint: 'Sílaba con ñ: "ño"' },
  { key: 'ra', level: 3, hint: 'Sílaba: "ra"' },
  { key: 're', level: 3, hint: 'Sílaba: "re"' },
  { key: 'ro', level: 3, hint: 'Sílaba: "ro"' },
  { key: 'ca', level: 3, hint: 'Sílaba: "ca"' },
  { key: 'co', level: 3, hint: 'Sílaba: "co"' },
  { key: 'da', level: 3, hint: 'Sílaba: "da"' },
  { key: 'do', level: 3, hint: 'Sílaba: "do"' },
  { key: 'ba', level: 3, hint: 'Sílaba: "ba"' },
  { key: 'lo', level: 3, hint: 'Sílaba: "lo"' },
  { key: 'le', level: 3, hint: 'Sílaba: "le"' },
  { key: 'li', level: 3, hint: 'Sílaba: "li"' },
  { key: 'un', level: 3, hint: 'Sílaba: "un"' }
];

// ---- Banco de Voz Soberano Phasor (.PHV) ----
class PhasorVoiceBank {
  constructor(sampleRate = 16000) {
    this.sampleRate = sampleRate;
    this.analyzer = new PhasorAudioAnalyzerZeroGC(256);
    this.units = new Map(); // key -> { key, f0Hz, centroid, durationMs, nSamples, adpcmU8, spectrum16 }
    this._magScratch = new Float32Array(128);
  }

  /**
   * Aprende una nueva palabra o sílaba directamente de la onda grabada por el usuario.
   */
  learnUnit(rawKey, pcmFloat32, srcSampleRate) {
    const key = normalizeSpanishWord(rawKey);
    if (!key) throw new Error('Palabra/sílaba vacía');

    const isPauseKey = (key === ',' || key === '.' || key === '?' || key === '!');
    let cleaned;
    if (isPauseKey) {
      // Para comas/pausas: conservar el respiro suave real (o pausa limpia de 200ms) sin amplificar estática de fondo
      const targetLen = Math.max(1600, Math.min(Math.round(this.sampleRate * 0.45), Math.round((pcmFloat32.length / Math.max(1, srcSampleRate)) * this.sampleRate)));
      const buf = new Float32Array(targetLen);
      const ratio = srcSampleRate / this.sampleRate;
      let maxAbs = 0;
      for (let i = 0; i < targetLen; i++) {
        const pos = i * ratio;
        const i0 = Math.min(pcmFloat32.length - 1, Math.floor(pos));
        const v = pcmFloat32.length > 0 ? pcmFloat32[i0] : 0;
        buf[i] = v;
        if (Math.abs(v) > maxAbs) maxAbs = Math.abs(v);
      }
      // Limitar volumen máximo del respiro a 0.14 para que suene natural y nunca como estática fuerte
      const gain = maxAbs > 0.14 ? (0.14 / maxAbs) : 1.0;
      const fade = Math.min(160, targetLen >> 2);
      for (let i = 0; i < targetLen; i++) {
        let g = gain;
        if (i < fade) g *= 0.5 * (1 - Math.cos((Math.PI * i) / fade));
        else if (i >= targetLen - fade) g *= 0.5 * (1 - Math.cos((Math.PI * (targetLen - 1 - i)) / fade));
        buf[i] *= g;
      }
      cleaned = { pcm: buf, rms: 0.02, peak: Math.min(0.14, maxAbs), durationMs: Math.round((targetLen * 1000) / this.sampleRate) };
    } else {
      cleaned = this.analyzer.trimAndNormalize(pcmFloat32, srcSampleRate, this.sampleRate);
      if (cleaned.pcm.length < 320) {
        throw new Error('No se detectó suficiente voz (habla un poco más cerca del micrófono).');
      }
    }

    const f0Hz = this.analyzer.estimatePitchF0(cleaned.pcm, this.sampleRate);
    const mid = Math.max(0, (cleaned.pcm.length >> 1) - 128);
    this.analyzer.computePhasorSpectrumZeroGC(cleaned.pcm, mid, this._magScratch, null);
    const centroid = this.analyzer.lastCentroid;

    // Huella compacta de 16 bandas armónicas de fasores
    const spectrum16 = new Array(16);
    for (let b = 0; b < 16; b++) {
      let sum = 0;
      for (let k = 0; k < 8; k++) sum += this._magScratch[b * 8 + k];
      spectrum16[b] = Number((sum / 8).toFixed(4));
    }

    const nSamples = cleaned.pcm.length;
    const adpcmU8 = new Uint8Array((nSamples + 1) >> 1);
    encodeAdpcm4ZeroGC(cleaned.pcm, nSamples, adpcmU8);

    const entry = {
      key,
      f0Hz,
      centroid: Number(centroid.toFixed(4)),
      durationMs: cleaned.durationMs,
      nSamples,
      adpcmU8,
      spectrum16
    };
    this.units.set(key, entry);
    return entry;
  }

  decodeUnitPcm(unit) {
    const out = new Float32Array(unit.nSamples);
    decodeAdpcm4ZeroGC(unit.adpcmU8, unit.nSamples, out);
    return out;
  }

  /**
   * Busca la mejor unidad aprendida para una sílaba respetando acentos (á,é,í,ó,ú) y ñ:
   *   1. Coincidencia exacta con acento (ej. "má" o "á") -> prosodia natural grabada
   *   2. Coincidencia sin acento (ej. "ma" para "má") -> marca `needsStressBoost: true`
   *   3. Sílaba cercana por consonante/vocal -> vocal tónica o átona
   */
  _findBestUnitForSyllable(syl) {
    const stressed = hasWrittenAccent(syl);
    if (this.units.has(syl)) return { unit: this.units.get(syl), match: 'exact', needsStressBoost: false };

    const plain = stripAccentsKeepEnye(syl);
    if (plain !== syl && this.units.has(plain)) {
      return { unit: this.units.get(plain), match: 'accent_synth', needsStressBoost: stressed };
    }

    let mainVowel = 'a';
    let stressedVowel = null;
    for (let i = 0; i < syl.length; i++) {
      if (STRESSED_VOWELS.has(syl[i])) { stressedVowel = syl[i]; mainVowel = stripAccentsKeepEnye(syl[i]); break; }
      if (VOWELS.has(syl[i])) { mainVowel = stripAccentsKeepEnye(syl[i]); break; }
    }

    let bestUnit = null;
    let bestScore = -1;
    for (const [k, u] of this.units.entries()) {
      if (k.length > 4 || k === ',' || k === '.') continue;
      const kp = stripAccentsKeepEnye(k);
      let sc = 0;
      if (kp.includes(mainVowel)) sc += 2;
      if (kp[0] === plain[0]) sc += 3;
      if (kp[kp.length - 1] === plain[plain.length - 1]) sc += 1;
      if (stressed && hasWrittenAccent(k)) sc += 1;
      if (sc > bestScore) { bestScore = sc; bestUnit = u; }
    }
    if (bestUnit && bestScore >= 2) {
      return { unit: bestUnit, match: 'approx', needsStressBoost: stressed && !hasWrittenAccent(bestUnit.key) };
    }
    if (stressedVowel && this.units.has(stressedVowel)) {
      return { unit: this.units.get(stressedVowel), match: 'vowel_tonic', needsStressBoost: false };
    }
    if (this.units.has(mainVowel)) {
      return { unit: this.units.get(mainVowel), match: 'vowel', needsStressBoost: stressed };
    }
    return null;
  }

  /**
   * Sintetiza cualquier frase en español con prosodia real:
   *   - Acento tónico (á, é, í, ó, ú): realce natural de tono (+8%), volumen (+12%) y duración (+8%).
   *   - Coma `,`: leve elevación de continuidad (+4%) + respiración grabada `,` o pausa natural (200 ms).
   *   - Punto `.`: cadencia descendente de cierre (-8%) + pausa (320 ms).
   *   - Pregunta `?`: inflexión interrogativa ascendente (+16%) al final!
   */
  synthesizeSentence(text, opts = {}) {
    const pitchFactor = opts.pitchFactor !== undefined ? opts.pitchFactor : 1.0;
    const rateFactor  = opts.rateFactor  !== undefined ? opts.rateFactor  : 1.0;
    const sr = this.sampleRate;

    const tokens = String(text || '').split(/(\s+|[.,!?;:¿¡]+)/).filter(Boolean);
    const segments = [];
    const plan = [];

    // Identificar el signo de puntuación que sigue a cada palabra para aplicar entonación!
    for (let tIdx = 0; tIdx < tokens.length; tIdx++) {
      const tok = tokens[tIdx];
      if (/^[¿¡]+$/.test(tok) || /^\s+$/.test(tok)) continue;

      if (/^[.,!?;:]+$/.test(tok)) {
        const isComma = /[,;:]/.test(tok);
        const isStop  = /[.!?]/.test(tok);
        // Si el usuario entrenó su propia respiración de coma "," la reproducimos suavemente!
        if (isComma && this.units.has(',')) {
          const breath = this.decodeUnitPcm(this.units.get(','));
          for (let i = 0; i < breath.length; i++) breath[i] *= 0.35;
          segments.push({ pcm: breath, pauseSamples: Math.round(sr * 0.08), label: ',' });
          plan.push('[,]');
        } else {
          segments.push({ pcm: null, pauseSamples: Math.round(sr * (isStop ? 0.32 : 0.20)) });
          plan.push(isComma ? '(,)' : (tok.includes('?') ? '(?)' : '(.)'));
        }
        continue;
      }

      // Mirar si la siguiente ficha no-espacio es puntuación (, . ? !)
      let trailingPunct = '';
      for (let k = tIdx + 1; k < tokens.length; k++) {
        if (/^\s+$/.test(tokens[k])) continue;
        if (/^[.,!?;:]+$/.test(tokens[k])) trailingPunct = tokens[k];
        break;
      }

      const normAcc = normalizeSpanishWord(tok, true);
      const normPlain = stripAccentsKeepEnye(normAcc);
      if (!normAcc) continue;

      // Factores prosódicos por puntuación final
      let punctPitch = 1.0;
      let punctGain  = 1.0;
      let punctTag   = '';
      if (trailingPunct.includes('?')) { punctPitch = 1.16; punctTag = '↑?'; }
      else if (trailingPunct.includes('!')) { punctPitch = 1.10; punctGain = 1.14; punctTag = '↑!'; }
      else if (/[,;:]/.test(trailingPunct)) { punctPitch = 1.04; punctTag = '↗'; }
      else if (trailingPunct.includes('.')) { punctPitch = 0.92; punctTag = '↓'; }

      // 1. Coincidencia exacta de palabra completa (con o sin acento)
      const exactUnit = this.units.get(normAcc) || this.units.get(normPlain);
      if (exactUnit) {
        const rawPcm = this.decodeUnitPcm(exactUnit);
        const extraAccent = hasWrittenAccent(normAcc) && !hasWrittenAccent(exactUnit.key);
        const pMul = pitchFactor * punctPitch * (extraAccent ? 1.07 : 1.0);
        const rMul = rateFactor * (extraAccent ? 0.92 : 1.0);
        const shifted = pitchShiftOLA(rawPcm, sr, exactUnit.f0Hz, pMul, rMul);
        if (punctGain !== 1.0) for (let i = 0; i < shifted.length; i++) shifted[i] = Math.max(-0.98, Math.min(0.98, shifted[i] * punctGain));
        segments.push({ pcm: shifted, pauseSamples: Math.round(sr * 0.045), label: normAcc });
        plan.push(`[${normAcc}${punctTag}]`);
        continue;
      }

      // 2. Descomposición automática en sílabas preservando acento tónico y ñ
      const syls = syllabifySpanishWord(normAcc);
      const sylLabels = [];
      for (let sIdx = 0; sIdx < syls.length; sIdx++) {
        const syl = syls[sIdx];
        const isLastSyl = (sIdx === syls.length - 1);
        const hit = this._findBestUnitForSyllable(syl);
        if (hit) {
          const rawPcm = this.decodeUnitPcm(hit.unit);
          const tonicPitch = hit.needsStressBoost ? 1.09 : 1.0;
          const tonicRate  = hit.needsStressBoost ? 0.90 : 1.0;
          const tonicGain  = hit.needsStressBoost ? 1.14 : 1.0;
          const endPitch   = isLastSyl ? punctPitch : 1.0;

          const sylRate = rateFactor * tonicRate * (rawPcm.length > sr * 0.28 ? 1.22 : 1.04);
          const shifted = pitchShiftOLA(rawPcm, sr, hit.unit.f0Hz, pitchFactor * tonicPitch * endPitch, sylRate);
          const totalGain = tonicGain * (isLastSyl ? punctGain : 1.0);
          if (totalGain !== 1.0) {
            for (let i = 0; i < shifted.length; i++) shifted[i] = Math.max(-0.98, Math.min(0.98, shifted[i] * totalGain));
          }
          segments.push({
            pcm: shifted,
            pauseSamples: isLastSyl ? Math.round(sr * 0.04) : 0,
            label: syl
          });
          const mark = (hit.needsStressBoost ? '´' : '') + (isLastSyl ? punctTag : '');
          sylLabels.push((hit.match === 'exact' ? hit.unit.key : `${syl}≈${hit.unit.key}`) + mark);
        }
      }
      if (sylLabels.length) plan.push(sylLabels.join('-'));
    }

    if (segments.length === 0) {
      return { pcm: new Float32Array(0), sampleRate: sr, plan: [], durationMs: 0 };
    }

    // Empalme suave Overlap-Add Hann (14 ms = 224 muestras a 16 kHz) -> 0 clics!
    const xfade = Math.round(sr * 0.014);
    let estLen = sr * 0.1;
    for (const seg of segments) {
      estLen += (seg.pcm ? seg.pcm.length : 0) + (seg.pauseSamples || 0);
    }
    const out = new Float32Array(Math.ceil(estLen) + 512);
    let cursor = 0;

    for (const seg of segments) {
      if (seg.pcm && seg.pcm.length > 0) {
        const p = seg.pcm;
        const ov = (cursor > xfade && p.length > xfade * 2) ? xfade : 0;
        const start = cursor - ov;
        for (let i = 0; i < p.length; i++) {
          let g = 1.0;
          if (ov > 0 && i < ov) {
            // Crossfade coseno entrante sobre la cola anterior
            const t = i / ov;
            out[start + i] = out[start + i] * (1 - t) + p[i] * t;
            continue;
          }
          out[start + i] += p[i] * g;
        }
        cursor = start + p.length;
      }
      cursor += seg.pauseSamples || 0;
    }

    const finalPcm = out.subarray(0, Math.min(out.length, cursor + 160));
    return {
      pcm: finalPcm,
      sampleRate: sr,
      plan,
      durationMs: Math.round((finalPcm.length * 1000) / sr)
    };
  }

  // ---- Exportación / Importación Binaria Soberana .PHV (PHV1) ----
  exportPhvBuffer() {
    const unitMeta = [];
    let dataCursor = 0;
    for (const u of this.units.values()) {
      unitMeta.push({
        key: u.key,
        f0Hz: u.f0Hz,
        centroid: u.centroid,
        durationMs: u.durationMs,
        nSamples: u.nSamples,
        spectrum16: u.spectrum16,
        offset: dataCursor,
        bytes: u.adpcmU8.length
      });
      dataCursor += u.adpcmU8.length;
    }

    const headerStr = JSON.stringify({
      format: 'PHV1',
      codec: 'IMA_ADPCM_4BIT',
      sampleRate: this.sampleRate,
      createdAt: new Date().toISOString(),
      units: unitMeta
    });
    const enc = new TextEncoder();
    const headerBytes = enc.encode(headerStr);
    const dataStart = Math.ceil((8 + headerBytes.length) / 8) * 8;
    const totalBytes = dataStart + dataCursor;

    const ab = new ArrayBuffer(totalBytes);
    const u8 = new Uint8Array(ab);
    const dv = new DataView(ab);
    u8[0] = 80; u8[1] = 72; u8[2] = 86; u8[3] = 49; // "PHV1"
    dv.setUint32(4, headerBytes.length, true);
    u8.set(headerBytes, 8);

    for (const m of unitMeta) {
      const u = this.units.get(m.key);
      u8.set(u.adpcmU8, dataStart + m.offset);
    }
    return ab;
  }

  importPhvBuffer(ab) {
    const u8 = new Uint8Array(ab);
    const dv = new DataView(ab);
    const magic = String.fromCharCode(u8[0], u8[1], u8[2], u8[3]);
    if (magic !== 'PHV1') throw new Error(`Archivo de voz .phv inválido (magic=${magic})`);
    const headerLen = dv.getUint32(4, true);
    const header = JSON.parse(new TextDecoder('utf-8').decode(u8.subarray(8, 8 + headerLen)));
    const dataStart = Math.ceil((8 + headerLen) / 8) * 8;

    this.sampleRate = header.sampleRate || 16000;
    this.units.clear();
    for (const m of header.units || []) {
      const slice = new Uint8Array(m.bytes);
      slice.set(u8.subarray(dataStart + m.offset, dataStart + m.offset + m.bytes));
      this.units.set(m.key, {
        key: m.key,
        f0Hz: m.f0Hz,
        centroid: m.centroid,
        durationMs: m.durationMs,
        nSamples: m.nSamples,
        spectrum16: m.spectrum16 || [],
        adpcmU8: slice
      });
    }
    return { count: this.units.size, sampleRate: this.sampleRate, bytes: ab.byteLength };
  }
}

module.exports = {
  encodeAdpcm4ZeroGC,
  decodeAdpcm4ZeroGC,
  PhasorAudioAnalyzerZeroGC,
  stripAccentsKeepEnye,
  hasWrittenAccent,
  normalizeSpanishWord,
  syllabifySpanishWord,
  pitchShiftOLA,
  VOICE_CURRICULUM,
  PhasorVoiceBank
};
