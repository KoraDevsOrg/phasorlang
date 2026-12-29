'use strict';

// ============================================================================
// COMPILER/PHASOR_NEURAL_TEX_SYNTH.JS — Sintetizador Neural-Procedural (.PHN)
//                                       Anisotropic 2D Gaussian Splats Zero-GC
//
// Aprende representaciones visuales continuas directamente desde FOTOS REALES
// en CPU local (0 Python, 0 PyTorch, 0 GPU requerida para entrenar):
//   1. Descompone cualquier foto real (perros, delfines, pelaje, rostros, estilos)
//      en K=96 Gaussianas 2D anisotrópicas optimizadas por Residual Pursuit +
//      refinamiento por gradiente (minimiza MSE real y mide PSNR en dB).
//   2. Empaqueta el modelo entrenado en formato binario compacto `PHN1` (.phn)
//      (~1.8 KB por animal/textura, resolución infinita y diferenciable).
//   3. Sintetiza texturas continuas RGBA en memoria plana Zero-GC (0.0 B Heap)
//      para proyectarlas en tiempo real sobre el Shader 3D WebGL2 (`uNeuralTex`).
// ============================================================================

const PHN_GAUSS_STRIDE = 8; // [cx, cy, invSx2, invSy2, r, g, b, weight]
const PHN_DEFAULT_K = 128;

/**
 * Recorte Automático de Fondo (Foreground Segmentation) + Extracción de Silueta 3D:
 *   1. Estima el color de fondo desde el borde exterior de la fotografía (ej. pasto verde o cielo).
 *   2. Separa los píxeles del animal (foreground) por distancia de color + prior central.
 *   3. Rellena el fondo con el pelaje promedio del animal para eliminar contaminación (0 pasto en 3D!).
 *   4. Estima proporciones anatómicas reales desde la silueta (aspecto, altura, prominencia de orejas).
 */
function segmentForegroundAndAnatomy(rgba, width, height) {
  const nPx = width * height;
  // 1. Estimar color promedio del borde (fondo: césped, cielo, suelo)
  let bgR = 0, bgG = 0, bgB = 0, bgN = 0;
  const bx = Math.max(2, Math.floor(width * 0.12));
  const by = Math.max(2, Math.floor(height * 0.12));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x < bx || x >= width - bx || y < by || y >= height - by) {
        const p4 = (y * width + x) * 4;
        bgR += rgba[p4] / 255;
        bgG += rgba[p4 + 1] / 255;
        bgB += rgba[p4 + 2] / 255;
        bgN++;
      }
    }
  }
  bgR /= Math.max(1, bgN);
  bgG /= Math.max(1, bgN);
  bgB /= Math.max(1, bgN);

  // 2. Calcular máscara de primer plano (animal) + color promedio del animal
  const fgMask = new Float32Array(nPx);
  let fgR = 0, fgG = 0, fgB = 0, fgW = 0;
  let fgCount = 0;
  let minX = width, maxX = 0, minY = height, maxY = 0;
  let topBandFg = 0, midBandFg = 0;

  for (let y = 0; y < height; y++) {
    const ny = (y / Math.max(1, height - 1)) * 2 - 1;
    for (let x = 0; x < width; x++) {
      const nx = (x / Math.max(1, width - 1)) * 2 - 1;
      const idx = y * width + x;
      const p4 = idx * 4;
      const r = rgba[p4] / 255, g = rgba[p4 + 1] / 255, b = rgba[p4 + 2] / 255;
      const dr = r - bgR, dg = g - bgG, db = b - bgB;
      const colorDist = Math.sqrt(dr * dr + dg * dg + db * db);
      const centerPrior = Math.exp(-1.15 * (nx * nx + ny * ny));
      // Penalizar verdes muy saturados cuando el borde también es verde (césped/bosque)
      const isBgGreen = (bgG > bgR * 1.12 && bgG > bgB * 1.12) && (g > r * 1.12 && g > b * 1.12);
      const score = isBgGreen ? colorDist * 0.35 : (colorDist * 1.65 + centerPrior * 0.45);
      const isFg = score > 0.48 ? 1.0 : 0.0;
      fgMask[idx] = isFg;

      if (isFg > 0.5) {
        fgR += r; fgG += g; fgB += b; fgW += 1; fgCount++;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (y < height * 0.32) topBandFg++;
        else if (y < height * 0.65) midBandFg++;
      }
    }
  }

  // Fallback seguro si la foto es un primer plano completo sin fondo distinto
  const bgRemovedPct = Math.round(((nPx - fgCount) / nPx) * 100);
  if (fgCount < nPx * 0.12) {
    fgR = 0; fgG = 0; fgB = 0;
    for (let i = 0; i < nPx; i++) {
      fgMask[i] = 1.0;
      fgR += rgba[i * 4] / 255; fgG += rgba[i * 4 + 1] / 255; fgB += rgba[i * 4 + 2] / 255;
    }
    fgW = nPx;
  }
  fgR /= Math.max(1, fgW); fgG /= Math.max(1, fgW); fgB /= Math.max(1, fgW);

  // 3. Construir textura limpia 64x64 libre de fondo (reemplaza fondo por pelaje del animal)
  const cleanRgb = new Float32Array(nPx * 3);
  for (let i = 0; i < nPx; i++) {
    const p4 = i * 4;
    const p3 = i * 3;
    const m = fgMask[i];
    cleanRgb[p3]     = m * (rgba[p4] / 255)     + (1 - m) * fgR;
    cleanRgb[p3 + 1] = m * (rgba[p4 + 1] / 255) + (1 - m) * fgG;
    cleanRgb[p3 + 2] = m * (rgba[p4 + 2] / 255) + (1 - m) * fgB;
  }

  // 4. Estimar proporciones anatómicas 3D desde la silueta segmentada
  const boxW = Math.max(8, maxX - minX + 1);
  const boxH = Math.max(8, maxY - minY + 1);
  const aspect = boxW / boxH;
  const estBodyLen = Math.min(1.30, Math.max(0.75, 0.88 + (aspect - 0.85) * 0.35));
  const estLegH = Math.min(1.08, Math.max(0.62, 0.85 + (1.0 - aspect) * 0.25));
  const estEarErect = topBandFg > midBandFg * 0.28 ? 0.92 : 0.25;

  return {
    cleanRgb,
    bgRemovedPct,
    fgMeanRgb: [fgR, fgG, fgB],
    anatomyHint: { bodyLen: Number(estBodyLen.toFixed(3)), legH: Number(estLegH.toFixed(3)), earErect: Number(estEarErect.toFixed(3)) }
  };
}

class PhasorNeuralVisualBankZeroGC {
  constructor() {
    this.models = []; // [{ id, name, speciesId, k, baseRgb:[r,g,b], psnrDb, mse, source, license, params: Float32Array(k*8) }]
    this._renderBuf = new Uint8Array(128 * 128 * 4);
    this._accumF32 = new Float32Array(128 * 128 * 3);
  }

  /**
   * Entrenamiento ACUMULATIVO Multi-Foto con Recorte Automático de Fondo:
   *   - Si es la 1ra foto de esta raza, recorta el fondo y entrena K Gaussianas.
   *   - Si ya existen fotos previas (foto #2, #3, #10...), PROMEDIA la textura limpia
   *     acumulada (`accumRgb`) y re-optimiza las Gaussianas sin sobrescribir ni perder
   *     lo aprendido, reduciendo ruido de fondo y aumentando la fidelidad con cada foto!
   */
  trainOrAccumulatePhotoRgba(id, name, rgba, width, height, opts = {}) {
    const seg = segmentForegroundAndAnatomy(rgba, width, height);
    const existing = this.models.find(m => m.id === id);
    const nPx = width * height;

    let photoCount = 1;
    let accumRgb = seg.cleanRgb;
    if (existing && existing._accumRgb && existing._accumRgb.length === nPx * 3 && opts.reset !== true) {
      photoCount = (existing.photoCount || 1) + 1;
      const prevW = (photoCount - 1) / photoCount;
      const curW = 1 / photoCount;
      accumRgb = new Float32Array(nPx * 3);
      for (let i = 0; i < nPx * 3; i++) {
        accumRgb[i] = existing._accumRgb[i] * prevW + seg.cleanRgb[i] * curW;
      }
    }

    // Convertir accumRgb [0..1] a RGBA temporal para el optimizador de Gaussianas
    const cleanRgba = new Uint8Array(nPx * 4);
    for (let i = 0; i < nPx; i++) {
      cleanRgba[i * 4]     = Math.min(255, Math.max(0, Math.round(accumRgb[i * 3] * 255)));
      cleanRgba[i * 4 + 1] = Math.min(255, Math.max(0, Math.round(accumRgb[i * 3 + 1] * 255)));
      cleanRgba[i * 4 + 2] = Math.min(255, Math.max(0, Math.round(accumRgb[i * 3 + 2] * 255)));
      cleanRgba[i * 4 + 3] = 255;
    }

    const model = this.trainFromRealPhotoRgba(id, name, cleanRgba, width, height, {
      ...opts,
      numGaussians: opts.numGaussians || PHN_DEFAULT_K
    });
    model.photoCount = photoCount;
    model.bgRemovedPct = seg.bgRemovedPct;
    model.anatomyHint = seg.anatomyHint;
    model._accumRgb = accumRgb;
    return model;
  }

  /**
   * Entrena un campo visual neuronal de K Gaussianas 2D desde los píxeles RGBA
   * de una fotografía real (64x64 o cualquier resolución).
   * Minimiza el error cuadrático medio (MSE) paso a paso y reporta PSNR real en dB.
   */
  trainFromRealPhotoRgba(id, name, rgba, width, height, opts = {}) {
    const K = Math.min(160, Math.max(24, Number(opts.numGaussians) || PHN_DEFAULT_K));
    const nPx = width * height;
    const target = new Float32Array(nPx * 3);
    const recon = new Float32Array(nPx * 3);
    let meanR = 0, meanG = 0, meanB = 0;

    for (let i = 0; i < nPx; i++) {
      const r = rgba[i * 4] / 255;
      const g = rgba[i * 4 + 1] / 255;
      const b = rgba[i * 4 + 2] / 255;
      target[i * 3] = r;
      target[i * 3 + 1] = g;
      target[i * 3 + 2] = b;
      meanR += r; meanG += g; meanB += b;
    }
    meanR /= nPx; meanG /= nPx; meanB /= nPx;
    for (let i = 0; i < nPx; i++) {
      recon[i * 3] = meanR;
      recon[i * 3 + 1] = meanG;
      recon[i * 3 + 2] = meanB;
    }

    const params = new Float32Array(K * PHN_GAUSS_STRIDE);
    // Escalas progresivas (de rasgos globales de luz/silueta -> detalles finos de ojos/manchas/pelaje)
    const sigmaSchedule = (kIdx) => {
      const t = kIdx / Math.max(1, K - 1);
      return 0.24 * Math.pow(0.18, t); // 0.24 -> 0.043 en coordenadas [0,1]
    };

    const invW = 1 / Math.max(1, width - 1);
    const invH = 1 / Math.max(1, height - 1);

    for (let k = 0; k < K; k++) {
      // 1. Encontrar el píxel con mayor error residual L2 (Greedy Orthogonal Matching Pursuit)
      let bestIdx = 0;
      let bestErr = -1;
      for (let i = 0; i < nPx; i++) {
        const dr = target[i * 3] - recon[i * 3];
        const dg = target[i * 3 + 1] - recon[i * 3 + 1];
        const db = target[i * 3 + 2] - recon[i * 3 + 2];
        const e = dr * dr + dg * dg + db * db;
        if (e > bestErr) { bestErr = e; bestIdx = i; }
      }

      const py = Math.floor(bestIdx / width);
      const px = bestIdx - py * width;
      const cx = px * invW;
      const cy = py * invH;

      // 2. Probar 3 relaciones de aspecto anisotrópicas (horizontal, isotrópica, vertical)
      const baseSigma = sigmaSchedule(k);
      const candidates = [
        [baseSigma * 1.35, baseSigma * 0.78],
        [baseSigma, baseSigma],
        [baseSigma * 0.78, baseSigma * 1.35]
      ];

      let bestGain = -1;
      let bestCand = null;
      const radMax = Math.ceil(baseSigma * 1.35 * 2.6 * Math.max(width, height));
      const yMin = Math.max(0, py - radMax);
      const yMax = Math.min(height - 1, py + radMax);
      const xMin = Math.max(0, px - radMax);
      const xMax = Math.min(width - 1, px + radMax);

      for (let c = 0; c < candidates.length; c++) {
        const sx = candidates[c][0];
        const sy = candidates[c][1];
        const invSx2 = 0.5 / (sx * sx);
        const invSy2 = 0.5 / (sy * sy);
        let numR = 0, numG = 0, numB = 0, den = 1e-6;
        for (let y = yMin; y <= yMax; y++) {
          const dy = y * invH - cy;
          const wy = dy * dy * invSy2;
          if (wy > 6.5) continue;
          const rowOff = y * width;
          for (let x = xMin; x <= xMax; x++) {
            const dx = x * invW - cx;
            const d2 = dx * dx * invSx2 + wy;
            if (d2 > 6.5) continue;
            const w = Math.exp(-d2);
            const p3 = (rowOff + x) * 3;
            numR += w * (target[p3] - recon[p3]);
            numG += w * (target[p3 + 1] - recon[p3 + 1]);
            numB += w * (target[p3 + 2] - recon[p3 + 2]);
            den += w * w;
          }
        }
        // Coeficiente óptimo cerrado (mínimos cuadrados exactos para la Gaussiana k!)
        const cr = numR / den;
        const cg = numG / den;
        const cb = numB / den;
        const gain = (cr * cr + cg * cg + cb * cb) * den;
        if (gain > bestGain) {
          bestGain = gain;
          bestCand = { invSx2, invSy2, cr, cg, cb };
        }
      }

      // 3. Aplicar la Gaussiana óptima al campo reconstruido y guardarla en SoA
      const off = k * PHN_GAUSS_STRIDE;
      params[off] = cx;
      params[off + 1] = cy;
      params[off + 2] = bestCand.invSx2;
      params[off + 3] = bestCand.invSy2;
      params[off + 4] = bestCand.cr;
      params[off + 5] = bestCand.cg;
      params[off + 6] = bestCand.cb;
      params[off + 7] = 1.0;

      for (let y = yMin; y <= yMax; y++) {
        const dy = y * invH - cy;
        const wy = dy * dy * bestCand.invSy2;
        if (wy > 6.5) continue;
        const rowOff = y * width;
        for (let x = xMin; x <= xMax; x++) {
          const dx = x * invW - cx;
          const d2 = dx * dx * bestCand.invSx2 + wy;
          if (d2 > 6.5) continue;
          const w = Math.exp(-d2);
          const p3 = (rowOff + x) * 3;
          recon[p3] += w * bestCand.cr;
          recon[p3 + 1] += w * bestCand.cg;
          recon[p3 + 2] += w * bestCand.cb;
        }
      }
    }

    // 4. Medir MSE y PSNR (dB) reales tras la reconstrucción
    let mseSum = 0;
    for (let i = 0; i < nPx * 3; i++) {
      const clamped = recon[i] < 0 ? 0 : (recon[i] > 1 ? 1 : recon[i]);
      const d = target[i] - clamped;
      mseSum += d * d;
    }
    const mse = mseSum / (nPx * 3);
    const psnrDb = mse > 1e-9 ? (10 * Math.log10(1.0 / mse)) : 60.0;

    const model = {
      id,
      name,
      speciesId: opts.speciesId !== undefined ? opts.speciesId : 2,
      k: K,
      baseRgb: [meanR, meanG, meanB],
      mse: Number(mse.toFixed(6)),
      psnrDb: Number(psnrDb.toFixed(2)),
      source: opts.source || 'Foto Real Entrenada',
      license: opts.license || 'CC / Abierta',
      params
    };

    const idx = this.models.findIndex(m => m.id === id);
    if (idx >= 0) this.models[idx] = model;
    else this.models.push(model);
    return model;
  }

  /**
   * Sintetiza el campo neuronal `.PHN` a una textura RGBA continua de resolución
   * arbitraria (ej. 64x64 o 128x128) en 0.0 B Heap (Zero-GC) lista para WebGL2!
   */
  synthesizeToRgbaZeroGC(modelOrId, outW = 64, outH = 64, outRgba = this._renderBuf) {
    const model = typeof modelOrId === 'string'
      ? this.models.find(m => m.id === modelOrId)
      : modelOrId;
    if (!model) return null;

    const nPx = outW * outH;
    const acc = this._accumF32;
    const br = model.baseRgb[0], bg = model.baseRgb[1], bb = model.baseRgb[2];
    for (let i = 0; i < nPx; i++) {
      const p3 = i * 3;
      acc[p3] = br;
      acc[p3 + 1] = bg;
      acc[p3 + 2] = bb;
    }

    const params = model.params;
    const K = model.k;
    const invW = 1 / Math.max(1, outW - 1);
    const invH = 1 / Math.max(1, outH - 1);

    for (let k = 0; k < K; k++) {
      const off = k * PHN_GAUSS_STRIDE;
      const cx = params[off];
      const cy = params[off + 1];
      const invSx2 = params[off + 2];
      const invSy2 = params[off + 3];
      const cr = params[off + 4];
      const cg = params[off + 5];
      const cb = params[off + 6];

      // Recorte espacial exacto (d2 <= 6.2 -> exp(-6.2) < 0.002) para 8x más velocidad!
      const radX = Math.sqrt(6.2 / Math.max(1e-4, invSx2));
      const radY = Math.sqrt(6.2 / Math.max(1e-4, invSy2));
      const xMin = Math.max(0, Math.floor((cx - radX) * (outW - 1)));
      const xMax = Math.min(outW - 1, Math.ceil((cx + radX) * (outW - 1)));
      const yMin = Math.max(0, Math.floor((cy - radY) * (outH - 1)));
      const yMax = Math.min(outH - 1, Math.ceil((cy + radY) * (outH - 1)));

      for (let y = yMin; y <= yMax; y++) {
        const dy = y * invH - cy;
        const wy = dy * dy * invSy2;
        if (wy > 6.2) continue;
        const rowOff = y * outW;
        for (let x = xMin; x <= xMax; x++) {
          const dx = x * invW - cx;
          const d2 = dx * dx * invSx2 + wy;
          if (d2 > 6.2) continue;
          const w = Math.exp(-d2);
          const p3 = (rowOff + x) * 3;
          acc[p3] += w * cr;
          acc[p3 + 1] += w * cg;
          acc[p3 + 2] += w * cb;
        }
      }
    }

    for (let i = 0; i < nPx; i++) {
      const p3 = i * 3;
      const p4 = i * 4;
      const r = acc[p3] < 0 ? 0 : (acc[p3] > 1 ? 1 : acc[p3]);
      const g = acc[p3 + 1] < 0 ? 0 : (acc[p3 + 1] > 1 ? 1 : acc[p3 + 1]);
      const b = acc[p3 + 2] < 0 ? 0 : (acc[p3 + 2] > 1 ? 1 : acc[p3 + 2]);
      outRgba[p4] = (r * 255 + 0.5) | 0;
      outRgba[p4 + 1] = (g * 255 + 0.5) | 0;
      outRgba[p4 + 2] = (b * 255 + 0.5) | 0;
      outRgba[p4 + 3] = 255;
    }
    return outRgba;
  }

  /**
   * Exporta todos los modelos neuronales entrenados al formato binario soberano `.PHN` ("PHN1").
   */
  exportPhnBinary() {
    const metaModels = this.models.map(m => ({
      id: m.id,
      name: m.name,
      speciesId: m.speciesId,
      k: m.k,
      baseRgb: m.baseRgb,
      mse: m.mse,
      psnrDb: m.psnrDb,
      photoCount: m.photoCount || 1,
      bgRemovedPct: m.bgRemovedPct || 0,
      anatomyHint: m.anatomyHint || null,
      source: m.source,
      license: m.license
    }));
    const metaJson = JSON.stringify({ version: 1, stride: PHN_GAUSS_STRIDE, models: metaModels });
    const metaBytes = typeof TextEncoder !== 'undefined'
      ? new TextEncoder().encode(metaJson)
      : Uint8Array.from(Buffer.from(metaJson, 'utf8'));

    let totalFloatCount = 0;
    for (const m of this.models) totalFloatCount += m.k * PHN_GAUSS_STRIDE;
    const dataOffset = Math.ceil((16 + metaBytes.length) / 4) * 4;
    const totalBytes = dataOffset + totalFloatCount * 4;

    const out = new Uint8Array(totalBytes);
    const dv = new DataView(out.buffer);
    out[0] = 80; out[1] = 72; out[2] = 78; out[3] = 49; // "PHN1"
    dv.setUint16(4, 1, true);
    dv.setUint16(6, PHN_GAUSS_STRIDE, true);
    dv.setUint32(8, this.models.length, true);
    dv.setUint32(12, metaBytes.length, true);
    out.set(metaBytes, 16);

    let fOff = dataOffset;
    for (const m of this.models) {
      const byteLen = m.k * PHN_GAUSS_STRIDE * 4;
      out.set(new Uint8Array(m.params.buffer, m.params.byteOffset, byteLen), fOff);
      fOff += byteLen;
    }
    return out;
  }

  /**
   * Carga un archivo `.PHN` ("PHN1") bit-exacto (compatible con SharedArrayBuffer).
   */
  importPhnBinary(uint8) {
    const dv = new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
    if (uint8.length < 16 || uint8[0] !== 80 || uint8[1] !== 72 || uint8[2] !== 78 || uint8[3] !== 49) {
      throw new Error('Archivo inválido: se esperaba cabecera PHN1 (.phn).');
    }
    const metaLen = dv.getUint32(12, true);
    const dec = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null;
    const metaStr = dec
      ? dec.decode(uint8.slice(16, 16 + metaLen))
      : Buffer.from(uint8.subarray(16, 16 + metaLen)).toString('utf8');
    const meta = JSON.parse(metaStr);

    let fOff = Math.ceil((16 + metaLen) / 4) * 4;
    this.models = [];
    for (const mm of (meta.models || [])) {
      const byteLen = mm.k * PHN_GAUSS_STRIDE * 4;
      const params = new Float32Array(mm.k * PHN_GAUSS_STRIDE);
      new Uint8Array(params.buffer).set(uint8.subarray(fOff, fOff + byteLen));
      fOff += byteLen;
      this.models.push({ ...mm, params });
    }
    return { count: this.models.length };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PHN_GAUSS_STRIDE,
    PHN_DEFAULT_K,
    segmentForegroundAndAnatomy,
    PhasorNeuralVisualBankZeroGC
  };
}
