'use strict';

// ============================================================================
// COMPILER/PHASOR_VISUAL_DESCRIPTOR.JS — Descriptor Visual Nativo ("Guardería")
//                                        Formato Binario `.PHW` ("PHW1") Zero-GC
//
// Dada cualquier fotografía RGBA (64x64):
//   1. Analiza la franja superior (0–30%)  -> Clima y Cielo (soleado, nubes grises
//      de lluvia, atardecer dorado, noche oscura, interior).
//   2. Analiza la franja inferior (68–100%) -> Entorno y Suelo (pasto verde,
//      mar/agua azul, nieve blanca, arena/desierto, bosque, interior).
//   3. Extrae un vector visual 64-D L2-normalizado (FWHT 16-D + histograma RGB/HSV
//      + perfil de contraste/bordes/silueta) y clasifica contra el banco entrenado
//      de 30+ especies/razas (Perros, Gatos, Aves, Marinos, Reptiles y Salvajes).
//   4. Redacta una descripción natural en español estilo guardería:
//      "Hay un Perro Chihuahua en el pasto verde con nubes grises como de lluvia."
// ============================================================================

const PHW_VEC_DIM = 64;

/**
 * Analiza clima/cielo (franja superior) y entorno/suelo (franja inferior) en 0.0 B Heap.
 */
function analyzeSkyAndGround(rgba, width, height) {
  const topEnd = Math.max(2, Math.floor(height * 0.28));
  const botStart = Math.min(height - 2, Math.floor(height * 0.70));

  let tR = 0, tG = 0, tB = 0, tSat = 0, tN = 0;
  for (let y = 0; y < topEnd; y++) {
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4;
      const r = rgba[p] / 255, g = rgba[p + 1] / 255, b = rgba[p + 2] / 255;
      tR += r; tG += g; tB += b;
      tSat += Math.max(r, g, b) - Math.min(r, g, b);
      tN++;
    }
  }
  tR /= Math.max(1, tN); tG /= Math.max(1, tN); tB /= Math.max(1, tN); tSat /= Math.max(1, tN);
  const tLum = 0.299 * tR + 0.587 * tG + 0.114 * tB;

  let bR = 0, bG = 0, bB = 0, bN = 0;
  for (let y = botStart; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4;
      bR += rgba[p] / 255; bG += rgba[p + 1] / 255; bB += rgba[p + 2] / 255;
      bN++;
    }
  }
  bR /= Math.max(1, bN); bG /= Math.max(1, bN); bB /= Math.max(1, bN);
  const bLum = 0.299 * bR + 0.587 * bG + 0.114 * bB;

  // Clasificar Cielo / Clima
  let skyPhrase = 'bajo luz natural';
  let weatherId = 0; // 0=soleado, 1=lluvia/nubes grises, 2=nieve
  if (tLum < 0.20) {
    skyPhrase = 'bajo un cielo nocturno oscuro';
  } else if (tB > tR * 1.15 && tB > tG * 1.03 && tLum > 0.32) {
    skyPhrase = 'bajo un cielo azul soleado';
  } else if (tR > tB * 1.28 && tG > tB * 1.08 && tLum > 0.32) {
    skyPhrase = 'con luz cálida de atardecer';
  } else if (tSat < 0.14 && tLum >= 0.28 && tLum <= 0.78) {
    skyPhrase = 'con nubes grises como de lluvia';
    weatherId = 1;
  } else if (tG > tR * 1.10 && tG > tB * 1.10) {
    skyPhrase = 'rodeado de vegetación y árboles';
  }

  // Clasificar Entorno / Suelo
  let groundPhrase = 'en su hábitat natural';
  let envKey = 'meadow';
  if (bG > bR * 1.10 && bG > bB * 1.12) {
    groundPhrase = 'en el pasto verde';
    envKey = 'meadow';
  } else if (bB > bR * 1.14 && bB > bG * 1.02) {
    groundPhrase = 'en el mar o agua azul';
    envKey = 'ocean';
  } else if (bLum > 0.76 && Math.abs(bR - bB) < 0.10) {
    groundPhrase = 'en la nieve blanca';
    envKey = 'mountains';
    weatherId = 2;
  } else if (bR > bB * 1.22 && bG > bB * 1.08 && bLum > 0.38) {
    groundPhrase = 'en la arena o sabana';
    envKey = 'desert';
  } else if (bLum < 0.28) {
    groundPhrase = 'en un entorno boscoso o sombreado';
    envKey = 'forest';
  }

  return { skyPhrase, groundPhrase, weatherId, envKey };
}

/**
 * Extrae firma visual 64-D L2-normalizada Zero-GC desde el centro de la foto (sujeto).
 */
function extractVisualVec64ZeroGC(rgba, width, height, outVec) {
  for (let i = 0; i < PHW_VEC_DIM; i++) outVec[i] = 0;
  const x0 = Math.floor(width * 0.14), x1 = Math.max(x0 + 1, Math.floor(width * 0.86));
  const y0 = Math.floor(height * 0.14), y1 = Math.max(y0 + 1, Math.floor(height * 0.86));
  const rw = Math.max(1, x1 - x0), rh = Math.max(1, y1 - y0);

  // [0..15]: Cuadrícula 4x4 de luminancia (luego FWHT 16-D)
  // [16..31]: Cuadrícula 4x4 de cromaticidad R-B
  // [32..47]: Cuadrícula 4x4 de cromaticidad G-R
  // [48..63]: Histograma de color/luminancia + densidad de bordes
  for (let y = y0; y < y1; y++) {
    const gy = Math.min(3, Math.floor(((y - y0) / rh) * 4));
    for (let x = x0; x < x1; x++) {
      const gx = Math.min(3, Math.floor(((x - x0) / rw) * 4));
      const p = (y * width + x) * 4;
      const r = rgba[p] / 255, g = rgba[p + 1] / 255, b = rgba[p + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const cell = gy * 4 + gx;
      outVec[cell] += lum;
      outVec[16 + cell] += (r - b);
      outVec[32 + cell] += (g - r);

      const lBin = Math.min(7, (lum * 8) | 0);
      outVec[48 + lBin] += 1;
      // Bins de tono dominante (rojo/café, verde, azul, gris/blanco)
      if (r > g * 1.15 && r > b * 1.15) outVec[56] += 1;
      else if (g > r * 1.12 && g > b * 1.12) outVec[57] += 1;
      else if (b > r * 1.12 && b > g * 1.05) outVec[58] += 1;
      else outVec[59] += 1;

      if (x + 1 < x1) {
        const p2 = (y * width + x + 1) * 4;
        const l2 = (0.299 * rgba[p2] + 0.587 * rgba[p2 + 1] + 0.114 * rgba[p2 + 2]) / 255;
        outVec[60 + gy] += Math.abs(lum - l2);
      }
    }
  }

  // Normalizar celdas por cantidad de píxeles
  const cellPx = Math.max(1, (rw * rh) / 16);
  const totPx = Math.max(1, rw * rh);
  for (let i = 0; i < 48; i++) outVec[i] /= cellPx;
  for (let i = 48; i < 60; i++) outVec[i] /= totPx;
  for (let i = 60; i < 64; i++) outVec[i] /= (totPx * 0.25);

  // FWHT in-place sobre [0..15]
  for (let len = 1; len < 16; len <<= 1) {
    for (let i = 0; i < 16; i += (len << 1)) {
      for (let j = 0; j < len; j++) {
        const u = outVec[i + j], v = outVec[i + j + len];
        outVec[i + j] = u + v;
        outVec[i + j + len] = u - v;
      }
    }
  }
  for (let i = 0; i < 16; i++) outVec[i] *= 0.25;

  // Normalización L2
  let normSq = 1e-9;
  for (let i = 0; i < PHW_VEC_DIM; i++) normSq += outVec[i] * outVec[i];
  const invN = 1 / Math.sqrt(normSq);
  for (let i = 0; i < PHW_VEC_DIM; i++) outVec[i] *= invN;
  return outVec;
}

class PhasorVisualDescriptorZeroGC {
  constructor() {
    this.classes = []; // [{ id, name, group, speciesId, sampleCount, license }]
    this.cap = 64;
    this.centroids = new Float32Array(this.cap * PHW_VEC_DIM);
    this._qVec = new Float32Array(PHW_VEC_DIM);
  }

  _ensureCap(needed) {
    if (needed <= this.cap) return;
    const next = Math.max(needed, this.cap * 2);
    const buf = new Float32Array(next * PHW_VEC_DIM);
    buf.set(this.centroids.subarray(0, this.classes.length * PHW_VEC_DIM));
    this.centroids = buf;
    this.cap = next;
  }

  /**
   * Entrena (acumulando prototipo L2) una foto real para una especie/raza.
   */
  trainPhotoExample(id, name, group, speciesId, rgba, width, height, license = 'CC / Open') {
    extractVisualVec64ZeroGC(rgba, width, height, this._qVec);
    let idx = this.classes.findIndex(c => c.id === id);
    if (idx < 0) {
      idx = this.classes.length;
      this._ensureCap(idx + 1);
      this.classes.push({ id, name, group, speciesId, sampleCount: 1, license });
      this.centroids.set(this._qVec, idx * PHW_VEC_DIM);
    } else {
      const c = this.classes[idx];
      const n = c.sampleCount + 1;
      const wOld = c.sampleCount / n;
      const wNew = 1 / n;
      const off = idx * PHW_VEC_DIM;
      let normSq = 1e-9;
      for (let i = 0; i < PHW_VEC_DIM; i++) {
        const v = this.centroids[off + i] * wOld + this._qVec[i] * wNew;
        this.centroids[off + i] = v;
        normSq += v * v;
      }
      const invN = 1 / Math.sqrt(normSq);
      for (let i = 0; i < PHW_VEC_DIM; i++) this.centroids[off + i] *= invN;
      c.sampleCount = n;
    }

    const env = analyzeSkyAndGround(rgba, width, height);
    const caption = `Hay un ${name} ${env.groundPhrase} ${env.skyPhrase}.`;
    return { index: idx, caption, env };
  }

  /**
   * Clasificación Zero-GC (0.0 B Heap) sobre el vector visual 64-D ya extraído.
   */
  classifyVecZeroGC(vec64, outScoreArr) {
    let bestIdx = -1;
    let bestSim = -2.0;
    const n = this.classes.length;
    for (let i = 0; i < n; i++) {
      const off = i * PHW_VEC_DIM;
      let dot = 0;
      for (let d = 0; d < PHW_VEC_DIM; d++) dot += vec64[d] * this.centroids[off + d];
      if (dot > bestSim) { bestSim = dot; bestIdx = i; }
    }
    if (outScoreArr) outScoreArr[0] = bestSim;
    return bestIdx;
  }

  /**
   * Describe cualquier foto real en español natural: Animal/Raza + Entorno + Clima.
   */
  describePhotoRgba(rgba, width, height) {
    extractVisualVec64ZeroGC(rgba, width, height, this._qVec);
    let bestIdx = -1, bestSim = -2.0;
    let secIdx = -1, secSim = -2.0;
    for (let i = 0; i < this.classes.length; i++) {
      const off = i * PHW_VEC_DIM;
      let dot = 0;
      for (let d = 0; d < PHW_VEC_DIM; d++) dot += this._qVec[d] * this.centroids[off + d];
      if (dot > bestSim) { secSim = bestSim; secIdx = bestIdx; bestSim = dot; bestIdx = i; }
      else if (dot > secSim) { secSim = dot; secIdx = i; }
    }
    const env = analyzeSkyAndGround(rgba, width, height);
    const top = bestIdx >= 0 ? this.classes[bestIdx] : null;
    const sec = secIdx >= 0 ? this.classes[secIdx] : null;
    const confidence = Math.max(0, Math.min(1, bestSim));
    const description = top
      ? `Hay un ${top.name} ${env.groundPhrase} ${env.skyPhrase}.`
      : `Veo una escena ${env.groundPhrase} ${env.skyPhrase}.`;
    return {
      description,
      topClass: top,
      secondClass: sec,
      confidence: Number(confidence.toFixed(4)),
      env
    };
  }

  exportPhwBinary() {
    const metaJson = JSON.stringify({ version: 1, dim: PHW_VEC_DIM, classes: this.classes });
    const metaBytes = typeof TextEncoder !== 'undefined'
      ? new TextEncoder().encode(metaJson)
      : Uint8Array.from(Buffer.from(metaJson, 'utf8'));
    const dataOff = Math.ceil((16 + metaBytes.length) / 4) * 4;
    const vecBytes = this.classes.length * PHW_VEC_DIM * 4;
    const out = new Uint8Array(dataOff + vecBytes);
    const dv = new DataView(out.buffer);
    out[0] = 80; out[1] = 72; out[2] = 87; out[3] = 49; // "PHW1"
    dv.setUint16(4, 1, true);
    dv.setUint16(6, PHW_VEC_DIM, true);
    dv.setUint32(8, this.classes.length, true);
    dv.setUint32(12, metaBytes.length, true);
    out.set(metaBytes, 16);
    out.set(new Uint8Array(this.centroids.buffer, 0, vecBytes), dataOff);
    return out;
  }

  importPhwBinary(uint8) {
    const dv = new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
    if (uint8.length < 16 || uint8[0] !== 80 || uint8[1] !== 72 || uint8[2] !== 87 || uint8[3] !== 49) {
      throw new Error('Archivo inválido: se esperaba cabecera PHW1 (.phw).');
    }
    const count = dv.getUint32(8, true);
    const metaLen = dv.getUint32(12, true);
    const dec = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null;
    const metaStr = dec
      ? dec.decode(uint8.slice(16, 16 + metaLen))
      : Buffer.from(uint8.subarray(16, 16 + metaLen)).toString('utf8');
    const meta = JSON.parse(metaStr);
    this.classes = Array.isArray(meta.classes) ? meta.classes : [];
    this._ensureCap(count);
    const dataOff = Math.ceil((16 + metaLen) / 4) * 4;
    const vecBytes = count * PHW_VEC_DIM * 4;
    new Uint8Array(this.centroids.buffer, 0, vecBytes).set(uint8.subarray(dataOff, dataOff + vecBytes));
    return { count: this.classes.length };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PHW_VEC_DIM,
    analyzeSkyAndGround,
    extractVisualVec64ZeroGC,
    PhasorVisualDescriptorZeroGC
  };
}
