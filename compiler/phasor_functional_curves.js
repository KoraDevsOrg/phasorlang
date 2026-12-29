'use strict';

// ============================================================================
// COMPILER/PHASOR_FUNCTIONAL_CURVES.JS — Visión Funcional por Curvas (.PHC / "PHC1")
//
// Principio matemático (propuesto por el usuario):
//   En lugar de guardar píxeles crudos o comprimir toda la imagen en 64 ondas
//   globales borrosas, detectamos cadenas mínimas de 4-5+ píxeles de borde y
//   ajustamos cada cadena analíticamente a una FUNCIÓN DE CURVA BÉZIER CUADRÁTICA:
//       B(t) = (1 - t)^2 * P0 + 2*(1 - t)*t * P1 + t^2 * P2,   t in [0, 1]
//   junto con el color exacto a ambos lados de la frontera (RGB_L, RGB_R) y un
//   campo suave de superficie (parche bilineal 24x24).
//
// Ventajas:
//   - Conserva bordes nítidos (ojos, hocicos, ventanas, techos, siluetas).
//   - Resolución infinita: cada trazo es una función matemática continua.
//   - Memoria plana SoA (TypedArrays) y reconstrucción Zero-GC (0.0 B Heap).
// ============================================================================

const PHC_MAGIC = 0x31434850; // "PHC1"
const PHC_GRID = 24;          // Campo funcional de superficie 24x24 RGB (1,728 B)
const PHC_MAX_CURVES = 512;   // Hasta 512 curvas analíticas Bézier por imagen
const PHC_MIN_CHAIN = 4;      // Mínimo 4 píxeles para ajustar una función de línea/curva
const PHC_MAX_CHAIN = 14;     // Segmentos cortos = máxima fidelidad geométrica

class PhasorFunctionalCurveModel {
  constructor(id, name, maxCurves = PHC_MAX_CURVES) {
    this.id = id || ('phc_' + Date.now().toString(36));
    this.name = name || 'Escena Funcional';
    this.maxCurves = maxCurves;
    this.curveCount = 0;
    this.srcWidth = 0;
    this.srcHeight = 0;
    this.psnrDb = 0;
    this.edgeFidelityPct = 0;
    this.compressionRatio = 0;

    // 1. Campo funcional de color base (24x24x3)
    this.surfaceRgb = new Uint8Array(PHC_GRID * PHC_GRID * 3);

    // 2. Memoria plana SoA de curvas Bézier cuadráticas normalizadas [0..1]
    this.p0x = new Float32Array(maxCurves);
    this.p0y = new Float32Array(maxCurves);
    this.p1x = new Float32Array(maxCurves);
    this.p1y = new Float32Array(maxCurves);
    this.p2x = new Float32Array(maxCurves);
    this.p2y = new Float32Array(maxCurves);
    this.strength = new Float32Array(maxCurves);
    this.thickness = new Float32Array(maxCurves);
    // Color izquierdo y derecho de la curva (difusión de borde nítido)
    this.rgbL = new Uint8Array(maxCurves * 3);
    this.rgbR = new Uint8Array(maxCurves * 3);
    // Firma estructural 16-D para reconocimiento rápido sin alocar
    this.signature = new Float32Array(16);
  }
}

class PhasorFunctionalCurveBankZeroGC {
  constructor() {
    this.models = [];
    // Buffers de trabajo reutilizables (Zero-GC en extracción y reconstrucción)
    this._workCap = 0;
    this._luma = new Float32Array(0);
    this._gx = new Float32Array(0);
    this._gy = new Float32Array(0);
    this._mag = new Float32Array(0);
    this._edge = new Uint8Array(0);
    this._visited = new Uint8Array(0);
    this._chainX = new Int32Array(64);
    this._chainY = new Int32Array(64);
  }

  _ensureWork(nPx) {
    if (nPx <= this._workCap) return;
    this._workCap = nPx;
    this._luma = new Float32Array(nPx);
    this._gx = new Float32Array(nPx);
    this._gy = new Float32Array(nPx);
    this._mag = new Float32Array(nPx);
    this._edge = new Uint8Array(nPx);
    this._visited = new Uint8Array(nPx);
  }

  /**
   * Extrae el modelo funcional `.PHC` desde los píxeles RGBA de cualquier imagen:
   *   1) Ajusta el campo de superficie 24x24.
   *   2) Detecta bordes Sobel + Supresión de No-Máximos (NMS).
   *   3) Traza cadenas de 4..14 píxeles y ajusta cada cadena a una Bézier cuadrática
   *      por mínimos cuadrados exactos + muestrea colores RGB a ambos lados.
   */
  extractFromRgba(id, name, rgba, width, height, opts = {}) {
    const W = width | 0;
    const H = height | 0;
    const nPx = W * H;
    this._ensureWork(nPx);

    const maxCurves = Math.min(PHC_MAX_CURVES, opts.maxCurves || PHC_MAX_CURVES);
    const existingIdx = this.models.findIndex(m => m.id === id);
    const model = existingIdx >= 0 ? this.models[existingIdx] : new PhasorFunctionalCurveModel(id, name, maxCurves);
    model.name = name || model.name;
    model.srcWidth = W;
    model.srcHeight = H;

    const luma = this._luma;
    const gxArr = this._gx;
    const gyArr = this._gy;
    const magArr = this._mag;
    const edgeArr = this._edge;
    const visited = this._visited;

    // 1. Campo de superficie funcional 24x24 (promedio de área por celda)
    const surf = model.surfaceRgb;
    for (let gy = 0; gy < PHC_GRID; gy++) {
      const y0 = Math.floor((gy * H) / PHC_GRID);
      const y1 = Math.max(y0 + 1, Math.floor(((gy + 1) * H) / PHC_GRID));
      for (let gx = 0; gx < PHC_GRID; gx++) {
        const x0 = Math.floor((gx * W) / PHC_GRID);
        const x1 = Math.max(x0 + 1, Math.floor(((gx + 1) * W) / PHC_GRID));
        let sr = 0, sg = 0, sb = 0, cnt = 0;
        for (let y = y0; y < y1; y++) {
          let row = y * W;
          for (let x = x0; x < x1; x++) {
            const o = (row + x) * 4;
            sr += rgba[o]; sg += rgba[o + 1]; sb += rgba[o + 2];
            cnt++;
          }
        }
        const so = (gy * PHC_GRID + gx) * 3;
        surf[so] = Math.round(sr / cnt);
        surf[so + 1] = Math.round(sg / cnt);
        surf[so + 2] = Math.round(sb / cnt);
      }
    }

    // 2. Luminancia + Gradiente Sobel 3x3
    for (let i = 0; i < nPx; i++) {
      const o = i * 4;
      luma[i] = 0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2];
      edgeArr[i] = 0;
      visited[i] = 0;
      magArr[i] = 0;
    }

    let sumMag = 0, maxMag = 1;
    for (let y = 1; y < H - 1; y++) {
      const r0 = (y - 1) * W, r1 = y * W, r2 = (y + 1) * W;
      for (let x = 1; x < W - 1; x++) {
        const gx = -luma[r0 + x - 1] + luma[r0 + x + 1]
                   - 2 * luma[r1 + x - 1] + 2 * luma[r1 + x + 1]
                   - luma[r2 + x - 1] + luma[r2 + x + 1];
        const gy = -luma[r0 + x - 1] - 2 * luma[r0 + x] - luma[r0 + x + 1]
                   + luma[r2 + x - 1] + 2 * luma[r2 + x] + luma[r2 + x + 1];
        const m = Math.sqrt(gx * gx + gy * gy);
        const idx = r1 + x;
        gxArr[idx] = gx;
        gyArr[idx] = gy;
        magArr[idx] = m;
        sumMag += m;
        if (m > maxMag) maxMag = m;
      }
    }

    // 3. Umbral adaptativo + Non-Maximum Suppression (bordes finos de 1 px)
    const meanMag = sumMag / Math.max(1, (W - 2) * (H - 2));
    const thresh = Math.max(28, Math.min(115, meanMag * 1.45));
    for (let y = 1; y < H - 1; y++) {
      const row = y * W;
      for (let x = 1; x < W - 1; x++) {
        const idx = row + x;
        const m = magArr[idx];
        if (m < thresh) continue;
        const ax = Math.abs(gxArr[idx]), ay = Math.abs(gyArr[idx]);
        let m1 = 0, m2 = 0;
        if (ax >= ay) {
          m1 = magArr[idx - 1]; m2 = magArr[idx + 1];
        } else {
          m1 = magArr[idx - W]; m2 = magArr[idx + W];
        }
        if (m >= m1 && m >= m2) edgeArr[idx] = 1;
      }
    }

    // 4. Trazado de cadenas de 4..14 píxeles -> Ajuste analítico a Bézier cuadrática!
    const dx8 = [1, 1, 0, -1, -1, -1, 0, 1];
    const dy8 = [0, 1, 1, 1, 0, -1, -1, -1];
    const cx = this._chainX;
    const cy = this._chainY;
    let cCount = 0;
    const invW = 1 / Math.max(1, W - 1);
    const invH = 1 / Math.max(1, H - 1);

    // Recorrer buscando semillas de borde fuerte primero (2 pasadas: fuertes y medios)
    for (let pass = 0; pass < 2 && cCount < maxCurves; pass++) {
      const seedThresh = pass === 0 ? Math.max(thresh * 1.8, maxMag * 0.22) : thresh;
      for (let y = 1; y < H - 1 && cCount < maxCurves; y++) {
        for (let x = 1; x < W - 1 && cCount < maxCurves; x++) {
          const startIdx = y * W + x;
          if (!edgeArr[startIdx] || visited[startIdx] || magArr[startIdx] < seedThresh) continue;

          let len = 0;
          let curX = x, curY = y;
          let prevDx = 0, prevDy = 0;
          let sumStr = 0;

          while (len < PHC_MAX_CHAIN) {
            const idx = curY * W + curX;
            visited[idx] = 1;
            cx[len] = curX;
            cy[len] = curY;
            sumStr += magArr[idx];
            len++;

            // Buscar el mejor vecino de borde no visitado (priorizando continuidad direccional)
            let bestNx = -1, bestNy = -1, bestScore = -1e9;
            for (let k = 0; k < 8; k++) {
              const nx = curX + dx8[k], ny = curY + dy8[k];
              if (nx <= 0 || nx >= W - 1 || ny <= 0 || ny >= H - 1) continue;
              const nIdx = ny * W + nx;
              if (!edgeArr[nIdx] || visited[nIdx]) continue;
              let score = magArr[nIdx];
              if (len >= 2) {
                const dot = dx8[k] * prevDx + dy8[k] * prevDy;
                if (dot < 0) continue; // Cortar en esquinas agudas (>90°) para conservar picos nítidos!
                score += dot * 80;
              }
              if (score > bestScore) { bestScore = score; bestNx = nx; bestNy = ny; }
            }
            if (bestNx < 0) break;
            prevDx = bestNx - curX;
            prevDy = bestNy - curY;
            curX = bestNx;
            curY = bestNy;
          }

          if (len < PHC_MIN_CHAIN) continue;

          // Ajuste analítico por mínimos cuadrados: P0, P1, P2 normalizados a [0..1]
          const p0x = cx[0] * invW, p0y = cy[0] * invH;
          const p2x = cx[len - 1] * invW, p2y = cy[len - 1] * invH;
          let numX = 0, numY = 0, den = 0;
          for (let i = 1; i < len - 1; i++) {
            const t = i / (len - 1);
            const om = 1 - t;
            const w = 2 * om * t;
            const bx = cx[i] * invW - om * om * p0x - t * t * p2x;
            const by = cy[i] * invH - om * om * p0y - t * t * p2y;
            numX += w * bx;
            numY += w * by;
            den += w * w;
          }
          const p1x = den > 1e-6 ? Math.max(0, Math.min(1, numX / den)) : (p0x + p2x) * 0.5;
          const p1y = den > 1e-6 ? Math.max(0, Math.min(1, numY / den)) : (p0y + p2y) * 0.5;

          // Muestrear color exacto a ambos lados de la normal en el punto medio de la cadena
          const mid = len >> 1;
          const mx = cx[mid], my = cy[mid];
          const tx = cx[len - 1] - cx[0], ty = cy[len - 1] - cy[0];
          const tLen = Math.max(1e-4, Math.sqrt(tx * tx + ty * ty));
          const nx = -ty / tLen, ny = tx / tLen;
          const lx = Math.max(0, Math.min(W - 1, Math.round(mx + nx * 2.0)));
          const ly = Math.max(0, Math.min(H - 1, Math.round(my + ny * 2.0)));
          const rx = Math.max(0, Math.min(W - 1, Math.round(mx - nx * 2.0)));
          const ry = Math.max(0, Math.min(H - 1, Math.round(my - ny * 2.0)));
          const lo = (ly * W + lx) * 4;
          const ro = (ry * W + rx) * 4;

          model.p0x[cCount] = p0x; model.p0y[cCount] = p0y;
          model.p1x[cCount] = p1x; model.p1y[cCount] = p1y;
          model.p2x[cCount] = p2x; model.p2y[cCount] = p2y;
          const avgStr = Math.min(1.0, (sumStr / len) / Math.max(1, maxMag));
          model.strength[cCount] = avgStr;
          model.thickness[cCount] = 1.0 + avgStr * 1.2;
          const co = cCount * 3;
          model.rgbL[co] = rgba[lo]; model.rgbL[co + 1] = rgba[lo + 1]; model.rgbL[co + 2] = rgba[lo + 2];
          model.rgbR[co] = rgba[ro]; model.rgbR[co + 1] = rgba[ro + 1]; model.rgbR[co + 2] = rgba[ro + 2];
          cCount++;
        }
      }
    }

    model.curveCount = cCount;
    this._computeSignatureZeroGC(model);

    // Calcular PSNR real y compresión frente a píxeles crudos
    const recon = new Uint8ClampedArray(W * H * 4);
    this.reconstructToRgbaZeroGC(model, recon, W, H);
    const q = this.evaluateQualityZeroGC(rgba, recon, W, H);
    model.psnrDb = q.psnrDb;
    model.edgeFidelityPct = q.edgeFidelityPct;
    const rawBytes = W * H * 3;
    const phcBytes = 24 + PHC_GRID * PHC_GRID * 3 + cCount * 38;
    model.compressionRatio = Number((rawBytes / Math.max(1, phcBytes)).toFixed(2));

    if (existingIdx < 0) this.models.push(model);
    return model;
  }

  _computeSignatureZeroGC(model) {
    const sig = model.signature;
    for (let i = 0; i < 16; i++) sig[i] = 0;
    const n = model.curveCount;
    for (let i = 0; i < n; i++) {
      const dx = model.p2x[i] - model.p0x[i];
      const dy = model.p2y[i] - model.p0y[i];
      const ang = Math.atan2(dy, dx);
      const bin = Math.min(7, Math.floor(((ang + Math.PI) / (2 * Math.PI)) * 8));
      sig[bin] += model.strength[i];
      const quad = (model.p1x[i] > 0.5 ? 1 : 0) + (model.p1y[i] > 0.5 ? 2 : 0);
      sig[8 + quad] += model.strength[i];
    }
    // Promedio RGB global en slots 12..15
    let sr = 0, sg = 0, sb = 0;
    const surf = model.surfaceRgb;
    const cells = PHC_GRID * PHC_GRID;
    for (let i = 0; i < cells; i++) {
      sr += surf[i * 3]; sg += surf[i * 3 + 1]; sb += surf[i * 3 + 2];
    }
    sig[12] = sr / (cells * 255);
    sig[13] = sg / (cells * 255);
    sig[14] = sb / (cells * 255);
    sig[15] = Math.min(1, n / PHC_MAX_CURVES);
    let norm = 0;
    for (let i = 0; i < 16; i++) norm += sig[i] * sig[i];
    norm = Math.sqrt(norm) || 1;
    for (let i = 0; i < 16; i++) sig[i] /= norm;
  }

  /**
   * Reconstrucción Matemática Continua a CUALQUIER resolución (Zero-GC: 0.0 B Heap):
   *   1) Evalúa el campo funcional de superficie 24x24 por interpolación bilineal.
   *   2) Evalúa cada curva analítica Bézier B(t) y pinta la transición nítida
   *      de color (RGB_L / RGB_R) a ambos lados de la frontera!
   */
  reconstructToRgbaZeroGC(model, outRgba, outW, outH) {
    const W = outW | 0;
    const H = outH | 0;
    const surf = model.surfaceRgb;
    const gm1 = PHC_GRID - 1;
    const invWm1 = 1 / Math.max(1, W - 1);
    const invHm1 = 1 / Math.max(1, H - 1);

    // 1. Evaluar campo de superficie continuo
    for (let y = 0; y < H; y++) {
      const fy = y * invHm1 * gm1;
      const y0 = fy | 0;
      const y1 = y0 < gm1 ? y0 + 1 : gm1;
      const wy = fy - y0;
      const row0 = y0 * PHC_GRID, row1 = y1 * PHC_GRID;
      const outRow = y * W;
      for (let x = 0; x < W; x++) {
        const fx = x * invWm1 * gm1;
        const x0 = fx | 0;
        const x1 = x0 < gm1 ? x0 + 1 : gm1;
        const wx = fx - x0;
        const w00 = (1 - wx) * (1 - wy), w10 = wx * (1 - wy);
        const w01 = (1 - wx) * wy,       w11 = wx * wy;
        const o00 = (row0 + x0) * 3, o10 = (row0 + x1) * 3;
        const o01 = (row1 + x0) * 3, o11 = (row1 + x1) * 3;
        const oo = (outRow + x) * 4;
        outRgba[oo]     = (surf[o00] * w00 + surf[o10] * w10 + surf[o01] * w01 + surf[o11] * w11) | 0;
        outRgba[oo + 1] = (surf[o00 + 1] * w00 + surf[o10 + 1] * w10 + surf[o01 + 1] * w01 + surf[o11 + 1] * w11) | 0;
        outRgba[oo + 2] = (surf[o00 + 2] * w00 + surf[o10 + 2] * w10 + surf[o01 + 2] * w01 + surf[o11 + 2] * w11) | 0;
        outRgba[oo + 3] = 255;
      }
    }

    // 2. Evaluar todas las funciones de curvas Bézier cuadráticas B(t) con difusión de color L/R
    const n = model.curveCount;
    const scale = Math.max(1, Math.min(W, H) / 128);
    for (let i = 0; i < n; i++) {
      const p0x = model.p0x[i] * (W - 1), p0y = model.p0y[i] * (H - 1);
      const p1x = model.p1x[i] * (W - 1), p1y = model.p1y[i] * (H - 1);
      const p2x = model.p2x[i] * (W - 1), p2y = model.p2y[i] * (H - 1);
      const co = i * 3;
      const lr = model.rgbL[co], lg = model.rgbL[co + 1], lb = model.rgbL[co + 2];
      const rr = model.rgbR[co], rg = model.rgbR[co + 1], rb = model.rgbR[co + 2];
      const alpha = Math.min(0.92, 0.45 + model.strength[i] * 0.50);
      const invA = 1 - alpha;

      const approxLen = Math.abs(p2x - p0x) + Math.abs(p2y - p0y);
      const steps = Math.max(6, Math.min(48, (approxLen * 1.4) | 0));
      const invS = 1 / steps;

      for (let s = 0; s <= steps; s++) {
        const t = s * invS;
        const om = 1 - t;
        // Posición B(t) y tangente analítica B'(t)
        const bx = om * om * p0x + 2 * om * t * p1x + t * t * p2x;
        const by = om * om * p0y + 2 * om * t * p1y + t * t * p2y;
        const dtx = 2 * om * (p1x - p0x) + 2 * t * (p2x - p1x);
        const dty = 2 * om * (p1y - p0y) + 2 * t * (p2y - p1y);
        const tLen = Math.sqrt(dtx * dtx + dty * dty) || 1;
        const nx = (-dty / tLen) * scale;
        const ny = (dtx / tLen) * scale;

        // Lado izquierdo de la curva (+normal)
        const lx = (bx + nx * 1.1) | 0, ly = (by + ny * 1.1) | 0;
        if (lx >= 0 && lx < W && ly >= 0 && ly < H) {
          const lo = (ly * W + lx) * 4;
          outRgba[lo]     = (outRgba[lo] * invA + lr * alpha) | 0;
          outRgba[lo + 1] = (outRgba[lo + 1] * invA + lg * alpha) | 0;
          outRgba[lo + 2] = (outRgba[lo + 2] * invA + lb * alpha) | 0;
        }
        // Lado derecho de la curva (-normal)
        const rx = (bx - nx * 1.1) | 0, ry = (by - ny * 1.1) | 0;
        if (rx >= 0 && rx < W && ry >= 0 && ry < H) {
          const ro = (ry * W + rx) * 4;
          outRgba[ro]     = (outRgba[ro] * invA + rr * alpha) | 0;
          outRgba[ro + 1] = (outRgba[ro + 1] * invA + rg * alpha) | 0;
          outRgba[ro + 2] = (outRgba[ro + 2] * invA + rb * alpha) | 0;
        }
        // Borde central nítido (promedio ponderado al lado más oscuro para micro-contraste)
        const cx = bx | 0, cy = by | 0;
        if (cx >= 0 && cx < W && cy >= 0 && cy < H) {
          const oo = (cy * W + cx) * 4;
          const lumL = lr + lg + lb, lumR = rr + rg + rb;
          const dr = lumL < lumR ? lr : rr;
          const dg = lumL < lumR ? lg : rg;
          const db = lumL < lumR ? lb : rb;
          const cA = alpha * 0.65, cInv = 1 - cA;
          outRgba[oo]     = (outRgba[oo] * cInv + dr * cA) | 0;
          outRgba[oo + 1] = (outRgba[oo + 1] * cInv + dg * cA) | 0;
          outRgba[oo + 2] = (outRgba[oo + 2] * cInv + db * cA) | 0;
        }
      }
    }
    return outRgba;
  }

  evaluateQualityZeroGC(origRgba, reconRgba, W, H) {
    const nPx = W * H;
    let mse = 0;
    let edgeHits = 0, edgeTotal = 0;
    for (let i = 0; i < nPx; i++) {
      const o = i * 4;
      const dr = origRgba[o] - reconRgba[o];
      const dg = origRgba[o + 1] - reconRgba[o + 1];
      const db = origRgba[o + 2] - reconRgba[o + 2];
      mse += (dr * dr + dg * dg + db * db) / 3;
      if (i > W && i < nPx - W) {
        const gOrig = Math.abs(origRgba[o] - origRgba[o - 4]) + Math.abs(origRgba[o] - origRgba[o - W * 4]);
        if (gOrig > 32) {
          edgeTotal++;
          const gRec = Math.abs(reconRgba[o] - reconRgba[o - 4]) + Math.abs(reconRgba[o] - reconRgba[o - W * 4]);
          if (gRec > 14) edgeHits++;
        }
      }
    }
    mse /= Math.max(1, nPx);
    const psnrDb = mse < 1e-6 ? 50.0 : Number((10 * Math.log10((255 * 255) / mse)).toFixed(2));
    const edgeFidelityPct = edgeTotal > 0 ? Number(((edgeHits / edgeTotal) * 100).toFixed(1)) : 100.0;
    return { psnrDb, edgeFidelityPct };
  }

  /**
   * Exporta el banco completo a binario compacto `.PHC` ("PHC1")
   */
  exportPhcBinary() {
    const enc = new TextEncoder();
    const meta = this.models.map(m => ({
      id: m.id, name: m.name, curveCount: m.curveCount,
      srcWidth: m.srcWidth, srcHeight: m.srcHeight,
      psnrDb: m.psnrDb, edgeFidelityPct: m.edgeFidelityPct, compressionRatio: m.compressionRatio
    }));
    const metaBytes = enc.encode(JSON.stringify(meta));
    let dataBytes = 0;
    for (const m of this.models) {
      dataBytes += PHC_GRID * PHC_GRID * 3 + m.curveCount * (6 * 4 + 2 * 4 + 6) + 16 * 4;
    }
    const total = 16 + metaBytes.length + dataBytes;
    const out = new Uint8Array(total);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, PHC_MAGIC, true);
    dv.setUint32(4, 1, true);
    dv.setUint32(8, this.models.length, true);
    dv.setUint32(12, metaBytes.length, true);
    out.set(metaBytes, 16);
    let off = 16 + metaBytes.length;
    for (const m of this.models) {
      out.set(m.surfaceRgb, off); off += PHC_GRID * PHC_GRID * 3;
      const n = m.curveCount;
      for (let i = 0; i < n; i++) {
        dv.setFloat32(off, m.p0x[i], true); off += 4;
        dv.setFloat32(off, m.p0y[i], true); off += 4;
        dv.setFloat32(off, m.p1x[i], true); off += 4;
        dv.setFloat32(off, m.p1y[i], true); off += 4;
        dv.setFloat32(off, m.p2x[i], true); off += 4;
        dv.setFloat32(off, m.p2y[i], true); off += 4;
        dv.setFloat32(off, m.strength[i], true); off += 4;
        dv.setFloat32(off, m.thickness[i], true); off += 4;
        const co = i * 3;
        out[off++] = m.rgbL[co]; out[off++] = m.rgbL[co + 1]; out[off++] = m.rgbL[co + 2];
        out[off++] = m.rgbR[co]; out[off++] = m.rgbR[co + 1]; out[off++] = m.rgbR[co + 2];
      }
      for (let s = 0; s < 16; s++) { dv.setFloat32(off, m.signature[s], true); off += 4; }
    }
    return out;
  }

  importPhcBinary(uint8) {
    const dv = new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
    if (dv.getUint32(0, true) !== PHC_MAGIC) throw new Error('Archivo .PHC inválido');
    const count = dv.getUint32(8, true);
    const metaLen = dv.getUint32(12, true);
    const meta = JSON.parse(new TextDecoder().decode(uint8.slice(16, 16 + metaLen)));
    this.models = [];
    let off = 16 + metaLen;
    for (let k = 0; k < count; k++) {
      const info = meta[k];
      const m = new PhasorFunctionalCurveModel(info.id, info.name, Math.max(PHC_MAX_CURVES, info.curveCount));
      m.curveCount = info.curveCount;
      m.srcWidth = info.srcWidth; m.srcHeight = info.srcHeight;
      m.psnrDb = info.psnrDb; m.edgeFidelityPct = info.edgeFidelityPct; m.compressionRatio = info.compressionRatio;
      m.surfaceRgb.set(uint8.subarray(off, off + PHC_GRID * PHC_GRID * 3));
      off += PHC_GRID * PHC_GRID * 3;
      for (let i = 0; i < m.curveCount; i++) {
        m.p0x[i] = dv.getFloat32(off, true); off += 4;
        m.p0y[i] = dv.getFloat32(off, true); off += 4;
        m.p1x[i] = dv.getFloat32(off, true); off += 4;
        m.p1y[i] = dv.getFloat32(off, true); off += 4;
        m.p2x[i] = dv.getFloat32(off, true); off += 4;
        m.p2y[i] = dv.getFloat32(off, true); off += 4;
        m.strength[i] = dv.getFloat32(off, true); off += 4;
        m.thickness[i] = dv.getFloat32(off, true); off += 4;
        const co = i * 3;
        m.rgbL[co] = uint8[off++]; m.rgbL[co + 1] = uint8[off++]; m.rgbL[co + 2] = uint8[off++];
        m.rgbR[co] = uint8[off++]; m.rgbR[co + 1] = uint8[off++]; m.rgbR[co + 2] = uint8[off++];
      }
      for (let s = 0; s < 16; s++) { m.signature[s] = dv.getFloat32(off, true); off += 4; }
      this.models.push(m);
    }
    return { count: this.models.length };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PHC_MAGIC,
    PHC_GRID,
    PHC_MAX_CURVES,
    PHC_MIN_CHAIN,
    PhasorFunctionalCurveModel,
    PhasorFunctionalCurveBankZeroGC
  };
}
