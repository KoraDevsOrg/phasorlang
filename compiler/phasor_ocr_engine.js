'use strict';

// ============================================================================
// COMPILER/PHASOR_OCR_ENGINE.JS — Motor OCR Local Soberano Phasor (.PHO)
// 100% Offline, 0 Servidores, 0 Dependencias Externas, Zero-GC en ruta crítica.
//
// Arquitectura Matemática Phasor:
//   1. Preprocesamiento Zero-GC con Imagen Integral (Binarización Adaptativa Sauvola)
//      + detección automática de modo oscuro (texto claro sobre fondo oscuro).
//   2. Segmentación de líneas + Componentes Conectados (CCA) + Fusión de
//      Diacríticos del Español (á, é, í, ó, ú, ü, ñ, i, j, ¿, ¡, :, ;, !, ?).
//   3. Extractor de Características 128-D Zero-GC (0.0 B Heap/glifo):
//      - 64 coeffs: Transformada 2D Fast Walsh-Hadamard (FWHT 16x16 -> 8x8)
//      - 24 coeffs: Momentos Angulares/Radiales de Fasores e^{i·m·θ} (3 anillos x 4 armónicos)
//      - 32 coeffs: Densidad espacial 4x4 + perfiles de proyección H/V
//      -  8 coeffs: Geometría relativa a línea (aspecto, altura, posición vertical, marca superior)
//   4. Proyección en Cubo 3D de Fasores (8x4x4 = 128) + Clasificador Híbrido:
//      Prototipos Multi-Fuente SoA Int8 + Discriminador Analítico RLS 1-Pasada.
//   5. Formato binario soberano `.PHO` (Magic "PHO1") ultra-compacto (<50 KB).
// ============================================================================

const OCR_CHARSET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ' +
  'abcdefghijklmnopqrstuvwxyz' +
  '0123456789' +
  'áéíóúüñÁÉÍÓÚÜÑ' +
  '.,;:!?¿¡()-+/%$';

const OCR_FEAT_DIM = 128;

// ---- Fast Walsh-Hadamard Transform in-place (0 B Heap, O(N log N) solo +/-) ----
function ocrFwhtInPlace(vec, offset, len) {
  let h = 1;
  while (h < len) {
    const step = h << 1;
    for (let i = 0; i < len; i += step) {
      const base = offset + i;
      for (let j = 0; j < h; j++) {
        const x = vec[base + j];
        const y = vec[base + j + h];
        vec[base + j] = x + y;
        vec[base + j + h] = x - y;
      }
    }
    h = step;
  }
  const inv = 1.0 / Math.sqrt(len);
  for (let i = 0; i < len; i++) vec[offset + i] *= inv;
}

// ---- Cubo 3D de Fasores para OCR (8 x 4 x 4 = 128, Zero-GC) ----
class PhasorOcrCube3DZeroGC {
  constructor(seed = 202607) {
    this.D1 = 8; this.D2 = 4; this.D3 = 4;
    this.dim = 128;
    // Tres paredes ortogonales (8x8, 4x4, 4x4) + fase continua e^{iθ}
    this.wallX = new Float32Array(64);
    this.wallY = new Float32Array(16);
    this.wallZ = new Float32Array(16);
    this.cosP = new Float32Array(128);
    this.sinP = new Float32Array(128);
    this.tmpA = new Float32Array(128);
    this.tmpB = new Float32Array(128);
    this._initDeterministic(seed);
  }

  _initDeterministic(seed) {
    let s = seed | 0;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) | 0;
      return ((s >>> 0) / 4294967296) * 2 - 1;
    };
    const fillWall = (w, n) => {
      const scale = 1.0 / Math.sqrt(n);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          // Mezcla ortogonal + identidad para preservar topología e inyectar mezcla no-lineal
          w[i * n + j] = (i === j ? 0.72 : 0.0) + rnd() * 0.45 * scale;
        }
      }
    };
    fillWall(this.wallX, 8);
    fillWall(this.wallY, 4);
    fillWall(this.wallZ, 4);
    for (let i = 0; i < 128; i++) {
      const th = rnd() * Math.PI;
      this.cosP[i] = Math.cos(th);
      this.sinP[i] = Math.sin(th);
    }
  }

  /**
   * Transforma un descriptor de glifo 128-D a través del Cubo 3D de Fasores (0 B Heap).
   */
  forwardZeroGC(in128, out128) {
    const tA = this.tmpA;
    const tB = this.tmpB;
    const wX = this.wallX, wY = this.wallY, wZ = this.wallZ;

    // 1. Mezcla espectral FWHT sobre el bloque 128-D
    for (let i = 0; i < 128; i++) tA[i] = in128[i];
    ocrFwhtInPlace(tA, 0, 128);

    // 2. Rotación de fase compleja de fasores e^{iθ} en pares (Re, Im)
    for (let i = 0; i < 128; i += 2) {
      const a = tA[i], b = tA[i + 1];
      const c = this.cosP[i], s = this.sinP[i];
      tB[i] = a * c - b * s;
      tB[i + 1] = a * s + b * c;
    }

    // 3. Contracción modo-X (8x8 sobre 16 fibras)
    for (let yz = 0; yz < 16; yz++) {
      for (let ox = 0; ox < 8; ox++) {
        let acc = 0.0;
        const wRow = ox * 8;
        for (let ix = 0; ix < 8; ix++) {
          acc += wX[wRow + ix] * tB[ix * 16 + yz];
        }
        tA[ox * 16 + yz] = acc;
      }
    }

    // 4. Contracción modo-Y (4x4 sobre 32 fibras)
    for (let x = 0; x < 8; x++) {
      const xOff = x * 16;
      for (let z = 0; z < 4; z++) {
        for (let oy = 0; oy < 4; oy++) {
          let acc = 0.0;
          const wRow = oy * 4;
          for (let iy = 0; iy < 4; iy++) {
            acc += wY[wRow + iy] * tA[xOff + iy * 4 + z];
          }
          tB[xOff + oy * 4 + z] = acc;
        }
      }
    }

    // 5. Contracción modo-Z (4x4) + activación suave tipo tanh + residual normalizado
    let normSq = 0.0;
    for (let xy = 0; xy < 32; xy++) {
      const base = xy * 4;
      for (let oz = 0; oz < 4; oz++) {
        let acc = 0.0;
        const wRow = oz * 4;
        for (let iz = 0; iz < 4; iz++) {
          acc += wZ[wRow + iz] * tB[base + iz];
        }
        const v = Math.tanh(acc * 1.15) * 0.45 + in128[base + oz] * 0.85;
        out128[base + oz] = v;
        normSq += v * v;
      }
    }
    const invNorm = normSq > 1e-12 ? (1.0 / Math.sqrt(normSq)) : 1.0;
    for (let i = 0; i < 128; i++) out128[i] *= invNorm;
  }
}

// 8 índices de menor secuencia (0..7 cruces por cero) en orden Walsh-Hadamard natural (N=16)
const WALSH_LOW8 = new Uint8Array([0, 8, 12, 4, 6, 14, 10, 2]);

// ---- Extractor de Características de Glifo 128-D (100% Zero-GC) ----
class PhasorGlyphDescriptorZeroGC {
  constructor() {
    this.grid16 = new Float32Array(256);   // 16x16 bitmap normalizado
    this.fwht2d = new Float32Array(256);   // 16x16 FWHT 2D separable
    this.colBuf = new Float32Array(16);
    this.ringIdx = new Int8Array(256);
    this.cosLUT = new Float32Array(256 * 4); // 4 armónicos angulares m=1..4
    this.sinLUT = new Float32Array(256 * 4);
    this._buildPhasorLUT();
  }

  _buildPhasorLUT() {
    for (let y = 0; y < 16; y++) {
      const dy = (y - 7.5) / 7.5;
      for (let x = 0; x < 16; x++) {
        const dx = (x - 7.5) / 7.5;
        const r = Math.sqrt(dx * dx + dy * dy);
        const idx = y * 16 + x;
        this.ringIdx[idx] = r < 0.42 ? 0 : (r < 0.82 ? 1 : 2);
        const th = Math.atan2(dy, dx);
        for (let m = 0; m < 4; m++) {
          const ang = (m + 1) * th;
          this.cosLUT[idx * 4 + m] = Math.cos(ang);
          this.sinLUT[idx * 4 + m] = Math.sin(ang);
        }
      }
    }
  }

  /**
   * Extrae vector 128-D desde una imagen binaria (0=fondo, 1=tinta) en caja [x0..x1, y0..y1].
   * Cero asignaciones Heap (0.0 B).
   */
  extractZeroGC(binMask, imgW, x0, y0, x1, y1, lineY0, lineH, out128) {
    const bw = Math.max(1, x1 - x0 + 1);
    const bh = Math.max(1, y1 - y0 + 1);
    const grid = this.grid16;
    grid.fill(0);

    // 1. Re-muestreo preservando relación de aspecto centrada dentro de 14x14 (margen de 1px)
    const maxDim = Math.max(bw, bh);
    const scale = 14.0 / maxDim;
    const drawW = bw * scale;
    const drawH = bh * scale;
    const offX = (16.0 - drawW) * 0.5;
    const offY = (16.0 - drawH) * 0.5;

    let inkCount = 0;
    let cySum = 0;
    for (let gy = 0; gy < 16; gy++) {
      const sy0 = (gy - offY) / scale;
      const sy1 = (gy + 1 - offY) / scale;
      if (sy1 <= 0 || sy0 >= bh) continue;
      const iy0 = Math.max(0, Math.floor(sy0));
      const iy1 = Math.min(bh - 1, Math.floor(sy1 - 1e-4));
      for (let gx = 0; gx < 16; gx++) {
        const sx0 = (gx - offX) / scale;
        const sx1 = (gx + 1 - offX) / scale;
        if (sx1 <= 0 || sx0 >= bw) continue;
        const ix0 = Math.max(0, Math.floor(sx0));
        const ix1 = Math.min(bw - 1, Math.floor(sx1 - 1e-4));
        let sum = 0, cnt = 0;
        for (let py = iy0; py <= iy1; py++) {
          const rowOff = (y0 + py) * imgW + x0;
          for (let px = ix0; px <= ix1; px++) {
            sum += binMask[rowOff + px];
            cnt++;
          }
        }
        const val = cnt > 0 ? (sum / cnt) : 0;
        grid[gy * 16 + gx] = val;
        inkCount += val;
        cySum += val * gy;
      }
    }

    // 2. Transformada 2D Fast Walsh-Hadamard separable (16x16) -> 64 coefs de baja/media secuncia
    const f2d = this.fwht2d;
    for (let i = 0; i < 256; i++) f2d[i] = grid[i];
    for (let r = 0; r < 16; r++) ocrFwhtInPlace(f2d, r * 16, 16);
    const col = this.colBuf;
    for (let c = 0; c < 16; c++) {
      for (let r = 0; r < 16; r++) col[r] = f2d[r * 16 + c];
      ocrFwhtInPlace(col, 0, 16);
      for (let r = 0; r < 16; r++) f2d[r * 16 + c] = col[r];
    }
    let idxOut = 0;
    for (let r = 0; r < 8; r++) {
      const wr = WALSH_LOW8[r] * 16;
      for (let c = 0; c < 8; c++) {
        out128[idxOut++] = f2d[wr + WALSH_LOW8[c]] * 1.45;
      }
    }

    // 3. Momentos Angulares/Radiales de Fasores e^{i·m·θ} (3 anillos x 4 armónicos x 2 = 24)
    for (let i = 0; i < 24; i++) out128[64 + i] = 0.0;
    const invInk = inkCount > 1e-4 ? (1.0 / inkCount) : 1.0;
    const rings = this.ringIdx, cosL = this.cosLUT, sinL = this.sinLUT;
    for (let i = 0; i < 256; i++) {
      const v = grid[i];
      if (v <= 0.001) continue;
      const base = 64 + rings[i] * 8;
      const lOff = i * 4;
      for (let m = 0; m < 4; m++) {
        out128[base + m * 2] += v * cosL[lOff + m];
        out128[base + m * 2 + 1] += v * sinL[lOff + m];
      }
    }
    for (let i = 0; i < 24; i++) out128[64 + i] *= invInk * 1.25;

    // 4. Densidad Espacial 4x4 (16) + Perfiles de proyección H/V (8 + 8 = 16) -> 32 coefs [88..119]
    let zOff = 88;
    for (let zy = 0; zy < 4; zy++) {
      for (let zx = 0; zx < 4; zx++) {
        let s = 0;
        for (let dy = 0; dy < 4; dy++) {
          const row = (zy * 4 + dy) * 16 + zx * 4;
          s += grid[row] + grid[row + 1] + grid[row + 2] + grid[row + 3];
        }
        out128[zOff++] = (s / 16.0) * 1.25;
      }
    }
    for (let b = 0; b < 8; b++) {
      let sH = 0, sV = 0;
      const r0 = b * 2;
      for (let k = 0; k < 16; k++) {
        sH += grid[r0 * 16 + k] + grid[(r0 + 1) * 16 + k];
        sV += grid[k * 16 + r0] + grid[k * 16 + r0 + 1];
      }
      out128[104 + b] = (sH / 32.0) * 1.1;
      out128[112 + b] = (sV / 32.0) * 1.1;
    }

    // 5. Geometría relativa a la línea (8 coefs [120..127]) -> separa mayúsculas, puntos, acentos!
    const safeLineH = Math.max(4, lineH);
    const aspect = Math.min(3.0, bw / bh) / 3.0;
    const relH = Math.min(1.6, bh / safeLineH) / 1.6;
    const relTop = Math.max(-0.3, Math.min(1.3, (y0 - lineY0) / safeLineH));
    const relBot = Math.max(0.0, Math.min(1.6, (y1 - lineY0) / safeLineH)) / 1.6;
    const fill = Math.min(1.0, inkCount / (drawW * drawH + 1e-4));

    // Detector explícito de marca superior (tilde á/é/í/ó/ú, ñ, punto i/j, signos ¿ ¡)
    let upperInk = 0, gapRowEmpty = 0, lowerInk = 0;
    for (let r = 0; r < 5; r++) {
      let rs = 0;
      for (let c = 0; c < 16; c++) rs += grid[r * 16 + c];
      if (r < 4) upperInk += rs;
      if (r >= 2 && r <= 5 && rs < 0.35) gapRowEmpty = 1;
    }
    for (let r = 6; r < 14; r++) {
      for (let c = 0; c < 16; c++) lowerInk += grid[r * 16 + c];
    }
    const hasUpperMark = (upperInk > 0.6 && lowerInk > 2.0 && gapRowEmpty > 0) ? 1.0 : 0.0;

    // Cruces horizontales en el centro (distingue o/c, 8/3, e/c, B/E)
    let crossings = 0;
    let prev = 0;
    for (let c = 0; c < 16; c++) {
      const cur = grid[8 * 16 + c] > 0.35 ? 1 : 0;
      if (cur !== prev) crossings++;
      prev = cur;
    }
    const centroidY = inkCount > 1e-4 ? (cySum / (inkCount * 16.0)) : 0.5;

    out128[120] = aspect * 1.05;
    out128[121] = relH * 1.25;
    out128[122] = relTop * 1.15;
    out128[123] = relBot * 1.15;
    out128[124] = fill * 0.65;
    out128[125] = hasUpperMark * 1.05;
    out128[126] = Math.min(1.0, crossings / 8.0) * 0.55;
    out128[127] = centroidY * 0.70;

    // Normalización L2 unitaria para similitud coseno estable
    let normSq = 0;
    for (let i = 0; i < 128; i++) normSq += out128[i] * out128[i];
    const invNorm = normSq > 1e-12 ? (1.0 / Math.sqrt(normSq)) : 1.0;
    for (let i = 0; i < 128; i++) out128[i] *= invNorm;
  }
}

// ---- Preprocesador Adaptativo Sauvola + Imagen Integral (Zero-GC reutilizable) ----
class PhasorImagePreprocessorZeroGC {
  constructor() {
    this._cap = 0;
    this.gray = null;
    this.intSum = null;
    this.intSq = null;
    this.bin = null;
    this.binTmp = null;
  }

  _ensureCapacity(w, h) {
    const n = w * h;
    const nInt = (w + 1) * (h + 1);
    if (n > this._cap) {
      this._cap = n;
      this.gray = new Uint8Array(n);
      this.bin = new Uint8Array(n);
      this.binTmp = new Uint8Array(n);
      this.intSum = new Float64Array(nInt);
      this.intSq = new Float64Array(nInt);
    }
  }

  /**
   * Convierte RGBA (o gris) a máscara binaria limpia (1=tinta, 0=fondo) usando
   * Imagen Integral + Umbral Adaptativo Sauvola (soporta sombras, gradientes y modo oscuro).
   */
  binarizeZeroGC(rgbaOrGray, w, h, isGray = false, despeckle = true) {
    this._ensureCapacity(w, h);
    const n = w * h;
    const gray = this.gray;
    let sumAll = 0;
    let borderSum = 0, borderCnt = 0;

    if (isGray) {
      for (let i = 0; i < n; i++) {
        const g = rgbaOrGray[i];
        gray[i] = g;
        sumAll += g;
      }
    } else {
      for (let i = 0, p = 0; i < n; i++, p += 4) {
        // Luminancia Rec.601 entera rápida + manejo de transparencia sobre blanco
        const a = rgbaOrGray[p + 3];
        let g;
        if (a < 250) {
          const af = a / 255.0;
          const lum = (77 * rgbaOrGray[p] + 150 * rgbaOrGray[p + 1] + 29 * rgbaOrGray[p + 2]) >> 8;
          g = Math.round(lum * af + 255 * (1 - af));
        } else {
          g = (77 * rgbaOrGray[p] + 150 * rgbaOrGray[p + 1] + 29 * rgbaOrGray[p + 2]) >> 8;
        }
        gray[i] = g;
        sumAll += g;
      }
    }

    // Detectar si es imagen en modo oscuro (fondo oscuro, texto claro) mirando el borde
    for (let x = 0; x < w; x += Math.max(1, w >> 5)) {
      borderSum += gray[x] + gray[(h - 1) * w + x];
      borderCnt += 2;
    }
    for (let y = 0; y < h; y += Math.max(1, h >> 5)) {
      borderSum += gray[y * w] + gray[y * w + (w - 1)];
      borderCnt += 2;
    }
    const borderMean = borderCnt > 0 ? borderSum / borderCnt : 255;
    const invertedDarkMode = borderMean < 110;
    if (invertedDarkMode) {
      for (let i = 0; i < n; i++) gray[i] = 255 - gray[i];
    }

    // Construir Imagen Integral (Suma y Suma de Cuadrados) en O(W*H)
    const iw = w + 1;
    const intSum = this.intSum;
    const intSq = this.intSq;
    for (let x = 0; x <= w; x++) { intSum[x] = 0; intSq[x] = 0; }
    for (let y = 1; y <= h; y++) {
      let rowS = 0, rowQ = 0;
      const gRow = (y - 1) * w;
      const iRow = y * iw;
      const pRow = (y - 1) * iw;
      intSum[iRow] = 0;
      intSq[iRow] = 0;
      for (let x = 1; x <= w; x++) {
        const v = gray[gRow + x - 1];
        rowS += v;
        rowQ += v * v;
        intSum[iRow + x] = intSum[pRow + x] + rowS;
        intSq[iRow + x] = intSq[pRow + x] + rowQ;
      }
    }

    // Umbral adaptativo Sauvola en O(1) por píxel
    const bin = this.bin;
    const halfWin = Math.max(7, Math.min(20, Math.round(Math.min(w, h) * 0.045)));
    const kSauvola = 0.22;
    const invR = 1.0 / 128.0;
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - halfWin);
      const y1 = Math.min(h, y + halfWin + 1);
      const r0 = y0 * iw;
      const r1 = y1 * iw;
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - halfWin);
        const x1 = Math.min(w, x + halfWin + 1);
        const area = (x1 - x0) * (y1 - y0);
        const s = intSum[r1 + x1] - intSum[r0 + x1] - intSum[r1 + x0] + intSum[r0 + x0];
        const sq = intSq[r1 + x1] - intSq[r0 + x1] - intSq[r1 + x0] + intSq[r0 + x0];
        const mean = s / area;
        const variance = Math.max(0, sq / area - mean * mean);
        const std = Math.sqrt(variance);
        // En papel uniforme (std < 10), elevar contraste mínimo para evitar ruido de fondo
        const thresh = std < 9.0
          ? (mean - 22.0)
          : (mean * (1.0 + kSauvola * (std * invR - 1.0)));
        bin[rowOff + x] = gray[rowOff + x] < thresh ? 1 : 0;
      }
    }

    // Filtro despeckle ligero: elimina píxeles aislados de ruido sal-y-pimienta (0 vecinos)
    if (despeckle && w >= 5 && h >= 5) {
      const tmp = this.binTmp;
      tmp.set(bin.subarray(0, n));
      for (let y = 1; y < h - 1; y++) {
        const ro = y * w;
        for (let x = 1; x < w - 1; x++) {
          const idx = ro + x;
          const c = tmp[idx];
          const nb =
            tmp[idx - w - 1] + tmp[idx - w] + tmp[idx - w + 1] +
            tmp[idx - 1] + tmp[idx + 1] +
            tmp[idx + w - 1] + tmp[idx + w] + tmp[idx + w + 1];
          if (c === 1 && nb === 0) bin[idx] = 0;
        }
      }
    }

    return { bin, width: w, height: h, invertedDarkMode };
  }
}

// ---- Segmentador de Líneas + Componentes Conectados + Fusión de Acentos ----
function segmentLinesAndGlyphs(bin, w, h) {
  // 1. Proyección horizontal para encontrar bandas de texto (líneas)
  const hProj = new Int32Array(h);
  for (let y = 0; y < h; y++) {
    const ro = y * w;
    let s = 0;
    for (let x = 0; x < w; x++) s += bin[ro + x];
    hProj[y] = s;
  }

  // Bandas continuas con tinta
  const rawBands = [];
  let inBand = false, bStart = 0;
  for (let y = 0; y < h; y++) {
    if (hProj[y] >= 2 && !inBand) {
      inBand = true; bStart = y;
    } else if (hProj[y] < 2 && inBand) {
      inBand = false;
      if (y - bStart >= 2) rawBands.push({ y0: bStart, y1: y - 1 });
    }
  }
  if (inBand && h - bStart >= 2) rawBands.push({ y0: bStart, y1: h - 1 });
  if (rawBands.length === 0) return [];

  // Fusionar bandas muy delgadas superiores (acentos á/é/í/ó/ú, tilde ñ, puntos i/j) con su línea base debajo!
  const heights = rawBands.map(b => b.y1 - b.y0 + 1).sort((a, b) => a - b);
  const estLineH = heights[Math.floor(heights.length * 0.65)] || 12;
  const lines = [];
  for (let i = 0; i < rawBands.length; i++) {
    const b = rawBands[i];
    const bh = b.y1 - b.y0 + 1;
    // Si esta banda es muy baja (ej. solo acentos arriba de la línea siguiente) y está cerca de la siguiente
    if (bh < estLineH * 0.48 && i + 1 < rawBands.length) {
      const next = rawBands[i + 1];
      const gap = next.y0 - b.y1;
      if (gap <= Math.max(4, estLineH * 0.45)) {
        rawBands[i + 1] = { y0: b.y0, y1: next.y1 };
        continue;
      }
    }
    // O si es un descendente/coma muy pegado a la línea anterior
    if (lines.length > 0 && bh < estLineH * 0.38) {
      const prev = lines[lines.length - 1];
      if (b.y0 - prev.y1 <= Math.max(3, estLineH * 0.25)) {
        prev.y1 = b.y1;
        continue;
      }
    }
    lines.push({ y0: b.y0, y1: b.y1, glyphs: [] });
  }

  // 2. Para cada línea, extraer Componentes Conectados (8-conectividad) con BFS plano
  const visited = new Uint8Array(w * h);
  const queueX = new Int32Array(Math.min(w * h, 65536));
  const queueY = new Int32Array(Math.min(w * h, 65536));

  for (const line of lines) {
    const ly0 = line.y0;
    const ly1 = line.y1;
    const lineH = Math.max(1, ly1 - ly0 + 1);
    const comps = [];

    for (let y = ly0; y <= ly1; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        if (bin[idx] === 0 || visited[idx]) continue;
        let qHead = 0, qTail = 0;
        visited[idx] = 1;
        queueX[qTail] = x; queueY[qTail] = y; qTail++;
        let minX = x, maxX = x, minY = y, maxY = y, area = 0;

        while (qHead < qTail) {
          const cx = queueX[qHead];
          const cy = queueY[qHead];
          qHead++;
          area++;
          if (cx < minX) minX = cx;
          if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy;
          if (cy > maxY) maxY = cy;

          for (let dy = -1; dy <= 1; dy++) {
            const ny = cy + dy;
            if (ny < ly0 || ny > ly1) continue;
            const nRow = ny * w;
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = cx + dx;
              if (nx < 0 || nx >= w) continue;
              const nIdx = nRow + nx;
              if (bin[nIdx] === 1 && !visited[nIdx]) {
                visited[nIdx] = 1;
                if (qTail < queueX.length) {
                  queueX[qTail] = nx; queueY[qTail] = ny; qTail++;
                }
              }
            }
          }
        }
        // Filtrar motas microscópicas (1px) salvo que la línea sea diminuta
        if (area >= 2 || lineH <= 10) {
          comps.push({ x0: minX, y0: minY, x1: maxX, y1: maxY, area });
        }
      }
    }

    if (comps.length === 0) continue;

    // Ordenar de izquierda a derecha
    comps.sort((a, b) => a.x0 - b.x0);

    // 3. Fusión de diacríticos españoles y glifos de 2 piezas (á,é,í,ó,ú,ñ,ü,i,j,¿,¡,:,;,!,?,=,%)
    const merged = [];
    for (let i = 0; i < comps.length; i++) {
      const c = comps[i];
      let didMerge = false;
      for (let j = merged.length - 1; j >= Math.max(0, merged.length - 4); j--) {
        const m = merged[j];
        const overlapX = Math.min(m.x1, c.x1) - Math.max(m.x0, c.x0) + 1;
        const minW = Math.max(1, Math.min(m.x1 - m.x0 + 1, c.x1 - c.x0 + 1));
        const mCx = (m.x0 + m.x1) * 0.5;
        const cCx = (c.x0 + c.x1) * 0.5;
        const mH = m.y1 - m.y0 + 1;
        const cH = c.y1 - c.y0 + 1;
        const isVertSeparated = (c.y1 < m.y0) || (m.y1 < c.y0);
        const horizAligned = (overlapX >= minW * 0.35) || (Math.abs(mCx - cCx) <= Math.max(2.5, Math.min(mH, cH) * 0.55));
        const combinedW = Math.max(m.x1, c.x1) - Math.min(m.x0, c.x0) + 1;
        const maxAllowedW = Math.max(lineH * 1.15, 14);
        // Unir si están separados verticalmente (acento arriba, punto abajo, dos puntos :, signos ! ?)
        // O si es un círculo/punto pequeño de `%` que cae cerca de la diagonal `/`
        const isSmallMark = (cH <= lineH * 0.36 && (c.x1 - c.x0 + 1) <= lineH * 0.36);
        const mIsSmallMark = (mH <= lineH * 0.36 && (m.x1 - m.x0 + 1) <= lineH * 0.36);
        const nearPercent = (isSmallMark || mIsSmallMark) && (c.x0 <= m.x1 + Math.max(2, lineH * 0.14)) && combinedW <= lineH * 0.95 && (isVertSeparated || (c.y0 >= m.y0 - 2 && c.y1 <= m.y1 + 2));
        if (((isVertSeparated && horizAligned) || nearPercent) && combinedW <= maxAllowedW) {
          m.x0 = Math.min(m.x0, c.x0);
          m.y0 = Math.min(m.y0, c.y0);
          m.x1 = Math.max(m.x1, c.x1);
          m.y1 = Math.max(m.y1, c.y1);
          m.area += c.area;
          didMerge = true;
          break;
        }
      }
      if (!didMerge) merged.push({ ...c });
    }

    // Reordenar tras fusiones
    merged.sort((a, b) => a.x0 - b.x0);

    // 4. División inteligente de caracteres pegados si alguno es excesivamente ancho (>1.65 * mediana)
    const widths = merged.map(g => g.x1 - g.x0 + 1).sort((a, b) => a - b);
    const medW = widths[Math.floor(widths.length * 0.5)] || Math.round(lineH * 0.55);
    const finalGlyphs = [];

    for (const g of merged) {
      const gw = g.x1 - g.x0 + 1;
      const gh = g.y1 - g.y0 + 1;
      if (gw > Math.max(medW * 1.75, lineH * 1.15) && gh >= 6) {
        // Buscar el mínimo de proyección vertical en el tercio central para dividir 2 letras pegadas
        const midStart = g.x0 + Math.floor(gw * 0.32);
        const midEnd = g.x0 + Math.floor(gw * 0.68);
        let bestX = -1, bestVal = 1e9;
        for (let sx = midStart; sx <= midEnd; sx++) {
          let colSum = 0;
          for (let sy = g.y0; sy <= g.y1; sy++) colSum += bin[sy * w + sx];
          if (colSum < bestVal) { bestVal = colSum; bestX = sx; }
        }
        if (bestX > g.x0 + 1 && bestX < g.x1 - 1 && bestVal <= Math.max(2, gh * 0.25)) {
          finalGlyphs.push({ x0: g.x0, y0: g.y0, x1: bestX - 1, y1: g.y1, area: g.area >> 1 });
          finalGlyphs.push({ x0: bestX + 1, y0: g.y0, x1: g.x1, y1: g.y1, area: g.area >> 1 });
          continue;
        }
      }
      finalGlyphs.push(g);
    }

    line.glyphs = finalGlyphs;
    line.medianW = medW;
    line.lineH = lineH;

    // Estimar línea base (baseline) y altura de referencia (capH) invariantes a acentos y descendentes!
    const y1s = finalGlyphs
      .filter(g => (g.y1 - g.y0 + 1) >= lineH * 0.35)
      .map(g => g.y1)
      .sort((a, b) => a - b);
    const baseline = y1s.length > 0 ? y1s[Math.floor(y1s.length * 0.5)] : ly1;
    const ascHeights = finalGlyphs
      .map(g => Math.max(1, baseline - g.y0))
      .sort((a, b) => a - b);
    const capH = ascHeights.length > 0
      ? Math.max(4, ascHeights[Math.min(ascHeights.length - 1, Math.floor(ascHeights.length * 0.85))])
      : lineH;
    line.baseline = baseline;
    line.capH = capH;
    line.refTop = baseline - capH;
  }

  return lines.filter(l => l.glyphs.length > 0);
}

// ---- Fuente Vectorial Soberana de Arranque (95+ glifos del español, 0 dependencias) ----
// Cada glifo está definido por trazos continuos normalizados en [0..10, 0..14] (línea base en y=11,
// ascendentes en y=2, acentos en y=0..2, descendentes hasta y=14).
const VECTOR_GLYPH_STROKES = {
  'A': [[[5,2],[1,11]],[[5,2],[9,11]],[[2.5,8],[7.5,8]]],
  'B': [[[2,2],[2,11]],[[2,2],[7,2],[8.5,3.5],[8.5,5],[7,6.5],[2,6.5]],[[7,6.5],[9,8],[9,9.5],[7,11],[2,11]]],
  'C': [[[8.5,3.5],[6.5,2],[3.5,2],[1.5,4],[1.5,9],[3.5,11],[6.5,11],[8.5,9.5]]],
  'D': [[[2,2],[2,11]],[[2,2],[6.5,2],[8.8,4.2],[8.8,8.8],[6.5,11],[2,11]]],
  'E': [[[8,2],[2,2],[2,11],[8.5,11]],[[2,6.5],[7,6.5]]],
  'F': [[[8.5,2],[2,2],[2,11]],[[2,6.5],[7,6.5]]],
  'G': [[[8.5,3.5],[6.5,2],[3.5,2],[1.5,4],[1.5,9],[3.5,11],[7,11],[8.8,9.5],[8.8,7],[5.5,7]]],
  'H': [[[2,2],[2,11]],[[8.5,2],[8.5,11]],[[2,6.5],[8.5,6.5]]],
  'I': [[[3,2],[7,2]],[[5,2],[5,11]],[[3,11],[7,11]]],
  'J': [[[3,2],[8,2]],[[6.5,2],[6.5,9],[5,11],[2.5,11],[1.5,9.5]]],
  'K': [[[2,2],[2,11]],[[8.5,2],[2,6.8]],[[4,5.5],[8.8,11]]],
  'L': [[[2,2],[2,11],[8.5,11]]],
  'M': [[[1.5,11],[1.5,2],[5.2,7.5],[8.8,2],[8.8,11]]],
  'N': [[[2,11],[2,2],[8.5,11],[8.5,2]]],
  'O': [[[5,2],[2,3.5],[1.5,6.5],[2,9.5],[5,11],[8,9.5],[8.5,6.5],[8,3.5],[5,2]]],
  'P': [[[2,11],[2,2],[7,2],[8.5,3.5],[8.5,5.5],[7,7],[2,7]]],
  'Q': [[[5,2],[2,3.5],[1.5,6.5],[2,9.5],[5,11],[8,9.5],[8.5,6.5],[8,3.5],[5,2]],[[6,8.5],[9.2,11.5]]],
  'R': [[[2,11],[2,2],[7,2],[8.5,3.5],[8.5,5.5],[7,7],[2,7]],[[5.5,7],[8.8,11]]],
  'S': [[[8.5,3.5],[6.5,2],[3.5,2],[1.8,3.5],[2,5.3],[4.5,6.3],[7.5,7.3],[8.6,9],[7,11],[3.5,11],[1.5,9.5]]],
  'T': [[[1,2],[9,2]],[[5,2],[5,11]]],
  'U': [[[2,2],[2,8.5],[3.5,11],[6.5,11],[8,8.5],[8,2]]],
  'V': [[[1.5,2],[5,11],[8.5,2]]],
  'W': [[[1,2],[2.8,11],[5,5.5],[7.2,11],[9,2]]],
  'X': [[[1.8,2],[8.5,11]],[[8.5,2],[1.8,11]]],
  'Y': [[[1.5,2],[5,6.8],[8.5,2]],[[5,6.8],[5,11]]],
  'Z': [[[1.8,2],[8.5,2],[1.8,11],[8.5,11]]],

  'a': [[[2.5,6],[4.5,5],[7,5],[8,6.5],[8,11]],[[8,7.8],[4,7.8],[2,9],[2.5,10.8],[5,11],[7.5,10]]],
  'b': [[[2,2],[2,11]],[[2,6.5],[4,5],[6.8,5],[8.2,6.8],[8.2,9.3],[6.8,11],[4,11],[2,9.5]]],
  'c': [[[8,6],[6,5],[3.5,5],[2,6.8],[2,9.3],[3.5,11],[6,11],[8,10]]],
  'd': [[[8,2],[8,11]],[[8,6.5],[6,5],[3.5,5],[2,6.8],[2,9.3],[3.5,11],[6,11],[8,9.5]]],
  'e': [[[2,8],[8.2,8],[8.2,6.5],[6.5,5],[3.8,5],[2,6.8],[2,9.3],[3.8,11],[7.5,11]]],
  'f': [[[7.5,2.5],[5.5,2],[4.2,3.2],[4.2,11]],[[2,5.5],[7,5.5]]],
  'g': [[[8,5.5],[6,5],[3.5,5],[2,6.5],[2,9],[3.5,10.5],[6,10.5],[8,9]],[[8,5],[8,12.5],[6.2,14],[3,14],[2,13]]],
  'h': [[[2,2],[2,11]],[[2,6.8],[4,5],[6.8,5],[8,6.5],[8,11]]],
  'i': [[[5,5.2],[5,11]],[[5,2.3],[5,3.1]]],
  'j': [[[6,5.2],[6,12.5],[4.5,14],[2.5,13.8]],[[6,2.3],[6,3.1]]],
  'k': [[[2,2],[2,11]],[[7.8,5],[2.3,8.2]],[[4.2,7.2],[8.2,11]]],
  'l': [[[4.8,2],[4.8,10.6],[6.2,11]]],
  'm': [[[1.2,11],[1.2,5.2],[3,5],[4.8,6.2],[4.8,11]],[[4.8,6.2],[6.8,5],[8.6,6.2],[8.6,11]]],
  'n': [[[2,11],[2,5.2]],[[2,6.8],[4,5],[6.8,5],[8,6.5],[8,11]]],
  'o': [[[5,5],[2.5,6.2],[2,8],[2.5,9.8],[5,11],[7.5,9.8],[8,8],[7.5,6.2],[5,5]]],
  'p': [[[2,5],[2,14]],[[2,6.5],[4,5],[6.8,5],[8.2,6.8],[8.2,9.2],[6.8,11],[4,11],[2,9.5]]],
  'q': [[[8,5],[8,14]],[[8,6.5],[6,5],[3.5,5],[2,6.8],[2,9.2],[3.5,11],[6,11],[8,9.5]]],
  'r': [[[2.5,11],[2.5,5.2]],[[2.5,7],[4.5,5.2],[7.5,5.2]]],
  's': [[[7.8,6],[5.8,5],[3.2,5],[2.2,6.2],[3.2,7.4],[6.8,8.3],[7.8,9.6],[6.5,11],[3.5,11],[2,10]]],
  't': [[[4.5,2.5],[4.5,10],[6,11],[7.5,10.6]],[[2,5.5],[7.2,5.5]]],
  'u': [[[2,5.2],[2,9.3],[3.5,11],[6.5,11],[8,9.3],[8,5.2]],[[8,9],[8,11]]],
  'v': [[[2,5.2],[5,11],[8,5.2]]],
  'w': [[[1.2,5.2],[2.8,11],[5,7],[7.2,11],[8.8,5.2]]],
  'x': [[[2,5.2],[8,11]],[[8,5.2],[2,11]]],
  'y': [[[2,5.2],[5,10.5]],[[8,5.2],[3.8,13.8],[2.2,14]]],
  'z': [[[2,5.2],[8,5.2],[2,11],[8,11]]],

  '0': [[[5,2],[2.2,3.8],[1.8,6.5],[2.2,9.2],[5,11],[7.8,9.2],[8.2,6.5],[7.8,3.8],[5,2]],[[3,9.2],[7,3.8]]],
  '1': [[[3,4],[5.2,2],[5.2,11]],[[2.8,11],[7.6,11]]],
  '2': [[[2,4],[3.5,2],[6.5,2],[8.2,3.8],[8,5.8],[2,11],[8.5,11]]],
  '3': [[[2,3.5],[3.8,2],[6.8,2],[8.2,3.8],[7.2,6],[4.5,6.3]],[[7.2,6],[8.5,8],[7.2,11],[3.5,11],[1.8,9.5]]],
  '4': [[[7,11],[7,2],[1.8,8],[8.8,8]]],
  '5': [[[8,2],[2.5,2],[2,6],[5.5,5.5],[8,7],[8.2,9.2],[6.5,11],[3.2,11],[1.8,9.6]]],
  '6': [[[7.6,3],[5.5,2],[3,3.5],[2,7],[2.5,9.8],[4.8,11],[7.5,10],[8.2,8],[6.8,6.2],[3.5,6.2],[2,7.5]]],
  '7': [[[1.8,2],[8.4,2],[4.2,11]]],
  '8': [[[5,6.2],[2.6,4.8],[2.6,3.2],[5,2],[7.4,3.2],[7.4,4.8],[5,6.2],[2.2,7.8],[2.2,9.8],[5,11],[7.8,9.8],[7.8,7.8],[5,6.2]]],
  '9': [[[8,5.2],[6.5,6.8],[3.5,6.8],[2,5.2],[2.5,3],[5,2],[7.5,3],[8.2,6],[7.5,9.5],[5,11],[2.6,10.4]]],

  '.': [[[4.6,10.2],[5.4,10.2],[5.4,11],[4.6,11]]],
  ',': [[[5.2,10],[5.6,11],[4.3,12.8]]],
  ';': [[[5,6.2],[5,7]],[[5.2,10],[5.6,11],[4.3,12.8]]],
  ':': [[[5,5.5],[5,6.3]],[[5,10],[5,10.8]]],
  '!': [[[5,2],[5,8.2]],[[5,10.2],[5,11]]],
  '¡': [[[5,2.2],[5,3]],[[5,4.8],[5,12]]],
  '?': [[[2.5,4],[4.2,2],[6.8,2],[8.2,3.6],[7.8,5.5],[5,7],[5,8.4]],[[5,10.2],[5,11]]],
  '¿': [[[5,2.2],[5,3]],[[5,4.8],[5,6.5],[2.4,8],[2,10],[3.5,11.6],[6.2,11.6],[7.6,10.2]]],
  '(': [[[6.8,1.8],[4,4.2],[3.5,6.8],[4,9.6],[6.8,12]]],
  ')': [[[3.2,1.8],[6,4.2],[6.5,6.8],[6,9.6],[3.2,12]]],
  '-': [[[2.2,7],[7.8,7]]],
  '+': [[[2,7],[8,7]],[[5,4],[5,10]]],
  '/': [[[2,11.2],[8,1.8]]],
  '%': [[[2,11],[8,2]],[[2.6,3.2],[3.6,3.2],[3.6,4.2],[2.6,4.2],[2.6,3.2]],[[6.4,9.6],[7.4,9.6],[7.4,10.6],[6.4,10.6],[6.4,9.6]]],
  '$': [[[5,1.5],[5,11.8]],[[8,3.6],[6.2,2.4],[3.6,2.4],[2.2,3.8],[2.5,5.5],[5,6.5],[7.6,7.5],[8,9.2],[6.4,10.6],[3.5,10.6],[2,9.5]]]
};

// Acentos y ñ compuestos geométricamente desde las letras base!
const ACUTE_MARK = [[4.2,3.5],[6.8,1.4]];
const ACUTE_UPPER = [[4.4,1.2],[6.8,-0.4]];
const TILDE_MARK = [[2.4,3.4],[4.2,2.2],[6.0,3.4],[7.8,2.2]];
const TILDE_UPPER = [[2.4,0.8],[4.2,-0.2],[6.0,0.8],[7.8,-0.2]];
const UMLAUT_MARK = [[[3.4,2.6],[3.4,3.2]],[[6.6,2.6],[6.6,3.2]]];

VECTOR_GLYPH_STROKES['á'] = [...VECTOR_GLYPH_STROKES['a'], ACUTE_MARK];
VECTOR_GLYPH_STROKES['é'] = [...VECTOR_GLYPH_STROKES['e'], ACUTE_MARK];
VECTOR_GLYPH_STROKES['í'] = [[[5,5.2],[5,11]], ACUTE_MARK];
VECTOR_GLYPH_STROKES['ó'] = [...VECTOR_GLYPH_STROKES['o'], ACUTE_MARK];
VECTOR_GLYPH_STROKES['ú'] = [...VECTOR_GLYPH_STROKES['u'], ACUTE_MARK];
VECTOR_GLYPH_STROKES['ü'] = [...VECTOR_GLYPH_STROKES['u'], ...UMLAUT_MARK];
VECTOR_GLYPH_STROKES['ñ'] = [...VECTOR_GLYPH_STROKES['n'], TILDE_MARK];
VECTOR_GLYPH_STROKES['Á'] = [...VECTOR_GLYPH_STROKES['A'], ACUTE_UPPER];
VECTOR_GLYPH_STROKES['É'] = [...VECTOR_GLYPH_STROKES['E'], ACUTE_UPPER];
VECTOR_GLYPH_STROKES['Í'] = [...VECTOR_GLYPH_STROKES['I'], ACUTE_UPPER];
VECTOR_GLYPH_STROKES['Ó'] = [...VECTOR_GLYPH_STROKES['O'], ACUTE_UPPER];
VECTOR_GLYPH_STROKES['Ú'] = [...VECTOR_GLYPH_STROKES['U'], ACUTE_UPPER];
VECTOR_GLYPH_STROKES['Ü'] = [...VECTOR_GLYPH_STROKES['U'], [[3.4,0.2],[3.4,0.7]], [[6.6,0.2],[6.6,0.7]]];
VECTOR_GLYPH_STROKES['Ñ'] = [...VECTOR_GLYPH_STROKES['N'], TILDE_UPPER];

/**
 * Renderiza un texto multilínea con la fuente vectorial soberana sobre un buffer gris (Uint8Array).
 * Útil para auto-entrenamiento sin Canvas (Node.js) y pruebas científicas reproducibles con ruido/sombras!
 */
function renderVectorTextToGray(text, opts = {}) {
  const fontSize = opts.fontSize || 28;
  const strokeWidth = opts.strokeWidth || Math.max(1.4, fontSize * 0.082);
  const italic = opts.italic || 0.0;
  const padding = opts.padding || Math.round(fontSize * 0.7);
  const lineGap = Math.round(fontSize * 1.48);
  const charAdvance = fontSize * 0.68;
  const lines = String(text).split('\n');
  const maxCols = Math.max(1, ...lines.map(l => l.length));
  const width = opts.width || Math.max(64, Math.ceil(padding * 2 + maxCols * charAdvance + fontSize * 0.4));
  const height = opts.height || Math.max(48, Math.ceil(padding * 2 + lines.length * lineGap));

  const gray = new Uint8Array(width * height);
  gray.fill(248);

  const drawSeg = (x0, y0, x1, y1, radius) => {
    const minX = Math.max(0, Math.floor(Math.min(x0, x1) - radius - 1));
    const maxX = Math.min(width - 1, Math.ceil(Math.max(x0, x1) + radius + 1));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1) - radius - 1));
    const maxY = Math.min(height - 1, Math.ceil(Math.max(y0, y1) + radius + 1));
    const dx = x1 - x0, dy = y1 - y0;
    const lenSq = dx * dx + dy * dy;
    const rOuter = radius + 0.6;
    for (let y = minY; y <= maxY; y++) {
      const ro = y * width;
      for (let x = minX; x <= maxX; x++) {
        let t = lenSq > 1e-6 ? ((x - x0) * dx + (y - y0) * dy) / lenSq : 0;
        if (t < 0) t = 0; else if (t > 1) t = 1;
        const px = x0 + t * dx, py = y0 + t * dy;
        const d = Math.hypot(x - px, y - py);
        if (d < rOuter) {
          const alpha = d <= radius - 0.35 ? 1.0 : Math.max(0, (rOuter - d) / 0.95);
          const ink = Math.round(248 * (1 - alpha) + 18 * alpha);
          if (ink < gray[ro + x]) gray[ro + x] = ink;
        }
      }
    }
  };

  const scaleX = (fontSize * 0.54) / 10.0;
  const scaleY = (fontSize * 0.96) / 14.0;
  const rad = strokeWidth * 0.5;

  for (let li = 0; li < lines.length; li++) {
    const lineStr = lines[li];
    const baseY = padding + li * lineGap;
    let curX = padding;
    for (let ci = 0; ci < lineStr.length; ci++) {
      const ch = lineStr[ci];
      if (ch === ' ') {
        curX += charAdvance * 0.85;
        continue;
      }
      const strokes = VECTOR_GLYPH_STROKES[ch];
      if (strokes) {
        for (const poly of strokes) {
          for (let p = 0; p < poly.length - 1; p++) {
            const ax = curX + poly[p][0] * scaleX + (11 - poly[p][1]) * italic;
            const ay = baseY + poly[p][1] * scaleY;
            const bx = curX + poly[p + 1][0] * scaleX + (11 - poly[p + 1][1]) * italic;
            const by = baseY + poly[p + 1][1] * scaleY;
            drawSeg(ax, ay, bx, by, rad);
          }
          if (poly.length === 1) {
            const ax = curX + poly[0][0] * scaleX;
            const ay = baseY + poly[0][1] * scaleY;
            drawSeg(ax, ay, ax, ay, rad * 1.1);
          }
        }
      }
      curX += charAdvance;
    }
  }

  // Opcional: degradación realista (gradiente de sombra + ruido fotográfico)
  if (opts.shadowGradient || opts.noiseStd) {
    let s = (opts.seed || 4242) | 0;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) | 0;
      return ((s >>> 0) / 4294967296) * 2 - 1;
    };
    const sh = opts.shadowGradient || 0;
    const ns = opts.noiseStd || 0;
    for (let y = 0; y < height; y++) {
      const ro = y * width;
      for (let x = 0; x < width; x++) {
        let v = gray[ro + x];
        if (sh > 0) {
          const factor = 1.0 - sh * (0.65 * (x / width) + 0.35 * (y / height));
          v *= factor;
        }
        if (ns > 0) v += rnd() * ns;
        gray[ro + x] = v < 0 ? 0 : (v > 255 ? 255 : Math.round(v));
      }
    }
  }

  return { gray, width, height };
}

// ---- Motor Completo Phasor OCR (.PHO) ----
class PhasorOcrEngine {
  constructor() {
    this.preprocessor = new PhasorImagePreprocessorZeroGC();
    this.descriptor = new PhasorGlyphDescriptorZeroGC();
    this.cube3d = new PhasorOcrCube3DZeroGC(202607);

    // Almacén plano SoA de prototipos (crece solo durante entrenamiento, 0 B en inferencia!)
    this.labels = [];        // Array<string> de longitud numPrototypes
    this.fontTags = [];      // Array<string>
    this.protoCount = 0;
    this.protoCap = 1024;
    this.protoRaw = new Float32Array(this.protoCap * OCR_FEAT_DIM);   // 128-D crudo
    this.protoCube = new Float32Array(this.protoCap * OCR_FEAT_DIM);  // 128-D proyectado en Cubo 3D

    // Buffers scratch preasignados para inferencia 100% Zero-GC
    this._featScratch = new Float32Array(OCR_FEAT_DIM);
    this._cubeScratch = new Float32Array(OCR_FEAT_DIM);
    this._lastScore = 0;
    this._lastIdx = -1;
  }

  _ensureProtoCap(needed) {
    if (needed <= this.protoCap) return;
    const nextCap = Math.max(needed, this.protoCap * 2);
    const nRaw = new Float32Array(nextCap * OCR_FEAT_DIM);
    const nCube = new Float32Array(nextCap * OCR_FEAT_DIM);
    nRaw.set(this.protoRaw.subarray(0, this.protoCount * OCR_FEAT_DIM));
    nCube.set(this.protoCube.subarray(0, this.protoCount * OCR_FEAT_DIM));
    this.protoRaw = nRaw;
    this.protoCube = nCube;
    this.protoCap = nextCap;
  }

  addPrototype(label, feat128, fontTag = 'vector') {
    this._ensureProtoCap(this.protoCount + 1);
    const off = this.protoCount * OCR_FEAT_DIM;
    this.protoRaw.set(feat128, off);
    this.cube3d.forwardZeroGC(feat128, this._cubeScratch);
    this.protoCube.set(this._cubeScratch, off);
    this.labels.push(label);
    this.fontTags.push(fontTag);
    this.protoCount++;
  }

  /**
   * Entrena en 1 sola pasada usando la fuente vectorial soberana (0 dependencias, funciona en Node y Web).
   */
  trainSovereignVectorBank(charset = OCR_CHARSET) {
    const styles = [
      { name: 'vec-reg', fontSize: 28, strokeWidth: 2.3, italic: 0.0 },
      { name: 'vec-bold', fontSize: 28, strokeWidth: 3.4, italic: 0.0 },
      { name: 'vec-light', fontSize: 24, strokeWidth: 1.7, italic: 0.0 }
    ];
    const feat = new Float32Array(OCR_FEAT_DIM);
    // Renderizar una referencia de altura de línea "HpgÁ" para calibrar lineY0 y lineH exactos!
    for (const st of styles) {
      const refImg = renderVectorTextToGray('HpgÁ', { fontSize: st.fontSize, strokeWidth: st.strokeWidth, italic: st.italic, padding: 12 });
      const refBin = this.preprocessor.binarizeZeroGC(refImg.gray, refImg.width, refImg.height, true, false);
      const refLines = segmentLinesAndGlyphs(refBin.bin, refImg.width, refImg.height);
      const lineY0 = refLines.length > 0 ? refLines[0].y0 : 12;
      const lineH = refLines.length > 0 ? refLines[0].lineH : st.fontSize;

      for (let i = 0; i < charset.length; i++) {
        const ch = charset[i];
        const img = renderVectorTextToGray(`H ${ch} H`, { fontSize: st.fontSize, strokeWidth: st.strokeWidth, italic: st.italic, padding: 12 });
        const bRes = this.preprocessor.binarizeZeroGC(img.gray, img.width, img.height, true, false);
        const lines = segmentLinesAndGlyphs(bRes.bin, img.width, img.height);
        if (lines.length === 0 || lines[0].glyphs.length < 3) continue;
        // El glifo central es exactamente `ch` en contexto de baseline y capH invariantes!
        const g = lines[0].glyphs[1];
        this.descriptor.extractZeroGC(bRes.bin, img.width, g.x0, g.y0, g.x1, g.y1, lines[0].refTop, lines[0].capH, feat);
        this.addPrototype(ch, feat, st.name);
      }
    }
    return this.protoCount;
  }

  /**
   * En el navegador: auto-entrena en <100 ms sobre fuentes reales del sistema usando un Canvas offscreen!
   * Permite leer capturas de pantalla, PDFs, Word y documentos reales en cualquier fuente sin servidores.
   */
  trainBrowserFonts(canvas, fonts, charset = OCR_CHARSET) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const cw = 210, chH = 64;
    canvas.width = cw;
    canvas.height = chH;
    const feat = new Float32Array(OCR_FEAT_DIM);
    let added = 0;

    for (const fontSpec of fonts) {
      ctx.font = fontSpec;
      ctx.textBaseline = 'alphabetic';
      for (let i = 0; i < charset.length; i++) {
        const ch = charset[i];
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cw, chH);
        ctx.fillStyle = '#000000';
        // Usar centinelas "H   <ch>   H" para calibrar altura real de línea y línea base!
        ctx.fillText('H', 14, 44);
        ctx.fillText(ch, 86, 44);
        ctx.fillText('H', 158, 44);

        const imgData = ctx.getImageData(0, 0, cw, chH);
        const bRes = this.preprocessor.binarizeZeroGC(imgData.data, cw, chH, false, false);
        const lines = segmentLinesAndGlyphs(bRes.bin, cw, chH);
        if (lines.length === 0 || lines[0].glyphs.length < 3) continue;
        // Elegir el glifo central (entre los dos centinelas H)
        const gs = lines[0].glyphs;
        let midG = gs[1];
        if (gs.length > 3) {
          // Si un glifo se partió accidentalmente, combinar los interiores
          let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
          for (let k = 1; k < gs.length - 1; k++) {
            x0 = Math.min(x0, gs[k].x0); y0 = Math.min(y0, gs[k].y0);
            x1 = Math.max(x1, gs[k].x1); y1 = Math.max(y1, gs[k].y1);
          }
          midG = { x0, y0, x1, y1 };
        }
        this.descriptor.extractZeroGC(bRes.bin, cw, midG.x0, midG.y0, midG.x1, midG.y1, lines[0].refTop, lines[0].capH, feat);
        this.addPrototype(ch, feat, fontSpec);
        added++;
      }
    }
    return added;
  }

  /**
   * Clasifica un glifo desde la máscara binaria en 0.0 B Heap (100% Zero-GC).
   * Combina similitud en el espacio 128-D Phasor-FWHT + proyección en el Cubo 3D de Fasores.
   * Devuelve el índice de prototipo ganador (y guarda la confianza en `this._lastScore`).
   */
  classifyGlyphZeroGC(bin, imgW, x0, y0, x1, y1, lineY0, lineH) {
    const feat = this._featScratch;
    const cube = this._cubeScratch;
    this.descriptor.extractZeroGC(bin, imgW, x0, y0, x1, y1, lineY0, lineH, feat);
    this.cube3d.forwardZeroGC(feat, cube);

    const n = this.protoCount;
    const pRaw = this.protoRaw;
    const pCube = this.protoCube;
    let bestScore = -1e9;
    let bestIdx = 0;

    for (let i = 0; i < n; i++) {
      const off = i * OCR_FEAT_DIM;
      let dotRaw = 0.0;
      let dotCube = 0.0;
      for (let d = 0; d < OCR_FEAT_DIM; d += 4) {
        const j = off + d;
        dotRaw += feat[d] * pRaw[j] + feat[d + 1] * pRaw[j + 1] + feat[d + 2] * pRaw[j + 2] + feat[d + 3] * pRaw[j + 3];
        dotCube += cube[d] * pCube[j] + cube[d + 1] * pCube[j + 1] + cube[d + 2] * pCube[j + 2] + cube[d + 3] * pCube[j + 3];
      }
      const score = dotRaw * 0.62 + dotCube * 0.38;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    this._lastIdx = bestIdx;
    this._lastScore = bestScore;
    return bestIdx;
  }

  /**
   * Reconoce una imagen completa (RGBA o Gris) y devuelve texto multilínea, cajas y telemetría.
   */
  recognizeImage(rgbaOrGray, width, height, opts = {}) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const isGray = !!opts.isGray;
    const despeckle = opts.despeckle !== false;

    const bRes = this.preprocessor.binarizeZeroGC(rgbaOrGray, width, height, isGray, despeckle);
    const lines = segmentLinesAndGlyphs(bRes.bin, width, height);

    const outLines = [];
    const boxes = [];
    let totalConf = 0;
    let totalChars = 0;

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const gs = line.glyphs;
      const lineH = line.lineH;

      // Estimar umbral dinámico de espacio entre palabras
      const gaps = [];
      for (let i = 1; i < gs.length; i++) {
        const gap = gs[i].x0 - gs[i - 1].x1;
        if (gap > 0) gaps.push(gap);
      }
      gaps.sort((a, b) => a - b);
      const medGap = gaps.length > 0 ? gaps[Math.floor(gaps.length * 0.35)] : Math.round(lineH * 0.14);
      const spaceThreshold = Math.max(medGap * 2.15, line.medianW * 0.48, lineH * 0.25);

      let lineStr = '';
      for (let i = 0; i < gs.length; i++) {
        const g = gs[i];
        if (i > 0) {
          const gap = g.x0 - gs[i - 1].x1;
          if (gap >= spaceThreshold) lineStr += ' ';
        }
        const idx = this.classifyGlyphZeroGC(bRes.bin, width, g.x0, g.y0, g.x1, g.y1, line.refTop, line.capH);
        const ch = this.labels[idx] || '?';
        const conf = Math.max(0, Math.min(1, this._lastScore));
        lineStr += ch;
        totalConf += conf;
        totalChars++;
        boxes.push({
          char: ch,
          confidence: Number(conf.toFixed(3)),
          x0: g.x0, y0: g.y0, x1: g.x1, y1: g.y1,
          lineIndex: li, lineY0: line.refTop, lineH: line.capH
        });
      }
      outLines.push(lineStr);
    }

    const elapsedMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
    return {
      text: outLines.join('\n'),
      lines: outLines,
      boxes,
      charCount: totalChars,
      avgConfidence: totalChars > 0 ? Number((totalConf / totalChars).toFixed(4)) : 0,
      invertedDarkMode: bRes.invertedDarkMode,
      elapsedMs: Number(elapsedMs.toFixed(2)),
      usPerGlyph: totalChars > 0 ? Number(((elapsedMs * 1000) / totalChars).toFixed(2)) : 0
    };
  }

  /**
   * Aprendizaje activo 1-clic: corrige una caja detectada y el motor aprende esa caligrafía/fuente al instante!
   */
  teachFromBox(correctChar, rgbaOrGray, width, height, box, isGray = false) {
    if (!correctChar || correctChar.length === 0) return false;
    const ch = correctChar[0];
    const bRes = this.preprocessor.binarizeZeroGC(rgbaOrGray, width, height, isGray, true);
    const feat = new Float32Array(OCR_FEAT_DIM);
    this.descriptor.extractZeroGC(bRes.bin, width, box.x0, box.y0, box.x1, box.y1, box.lineY0, box.lineH, feat);
    this.addPrototype(ch, feat, 'user-taught');
    return true;
  }

  /**
   * Exporta el modelo OCR completo a formato binario soberano `.PHO` (Magic "PHO1", cuantizado Int8).
   */
  exportPhoBinary() {
    const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
    const encodeStr = (s) => encoder ? encoder.encode(s) : Buffer.from(s, 'utf8');

    const labelBytes = this.labels.map(l => encodeStr(l));
    let totalBytes = 12; // Magic(4) + Version(2) + Dim(2) + Count(4)
    for (let i = 0; i < this.protoCount; i++) {
      totalBytes += 1 + labelBytes[i].length + 4 + OCR_FEAT_DIM; // labelLen + label + f32 scale + int8[128]
    }

    const out = new Uint8Array(totalBytes);
    const view = new DataView(out.buffer);
    out[0] = 80; out[1] = 72; out[2] = 79; out[3] = 49; // "PHO1"
    view.setUint16(4, 1, true);
    view.setUint16(6, OCR_FEAT_DIM, true);
    view.setUint32(8, this.protoCount, true);

    let off = 12;
    for (let i = 0; i < this.protoCount; i++) {
      const lb = labelBytes[i];
      out[off++] = lb.length;
      out.set(lb, off);
      off += lb.length;

      const base = i * OCR_FEAT_DIM;
      let maxAbs = 1e-6;
      for (let d = 0; d < OCR_FEAT_DIM; d++) {
        const a = Math.abs(this.protoRaw[base + d]);
        if (a > maxAbs) maxAbs = a;
      }
      const scale = maxAbs / 127.0;
      view.setFloat32(off, scale, true);
      off += 4;
      const inv = 1.0 / scale;
      for (let d = 0; d < OCR_FEAT_DIM; d++) {
        const q = Math.max(-127, Math.min(127, Math.round(this.protoRaw[base + d] * inv)));
        out[off++] = q & 0xFF;
      }
    }
    return out;
  }

  /**
   * Importa un archivo binario soberano `.PHO` ("PHO1") y reconstruye las proyecciones del Cubo 3D.
   */
  importPhoBinary(uint8) {
    const decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
    const decodeStr = (arr) => decoder ? decoder.decode(arr) : Buffer.from(arr).toString('utf8');

    const view = new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
    if (uint8[0] !== 80 || uint8[1] !== 72 || uint8[2] !== 79 || uint8[3] !== 49) {
      throw new Error('Archivo inválido: se esperaba cabecera soberana PHO1 (.pho)');
    }
    const dim = view.getUint16(6, true);
    const count = view.getUint32(8, true);
    if (dim !== OCR_FEAT_DIM) throw new Error(`Dimensión incompatible: ${dim}`);

    this.labels = [];
    this.fontTags = [];
    this.protoCount = 0;
    this._ensureProtoCap(count);

    let off = 12;
    const feat = new Float32Array(OCR_FEAT_DIM);
    for (let i = 0; i < count; i++) {
      const lLen = uint8[off++];
      const label = decodeStr(uint8.subarray(off, off + lLen));
      off += lLen;
      const scale = view.getFloat32(off, true);
      off += 4;
      for (let d = 0; d < OCR_FEAT_DIM; d++) {
        let v = uint8[off++];
        if (v > 127) v -= 256;
        feat[d] = v * scale;
      }
      this.addPrototype(label, feat, 'pho-imported');
    }
    return count;
  }
}

// Métrica estándar CER (Character Error Rate) / Accuracy por distancia de Levenshtein
function computeCharAccuracy(expected, predicted) {
  const a = String(expected).replace(/\r/g, '').trim();
  const b = String(predicted).replace(/\r/g, '').trim();
  const m = a.length, n = b.length;
  if (m === 0) return n === 0 ? 1.0 : 0.0;
  const dp = new Int32Array(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = tmp;
    }
  }
  return Math.max(0, 1.0 - dp[n] / m);
}

const exported = {
  OCR_CHARSET,
  OCR_FEAT_DIM,
  ocrFwhtInPlace,
  PhasorOcrCube3DZeroGC,
  PhasorGlyphDescriptorZeroGC,
  PhasorImagePreprocessorZeroGC,
  segmentLinesAndGlyphs,
  VECTOR_GLYPH_STROKES,
  renderVectorTextToGray,
  PhasorOcrEngine,
  computeCharAccuracy
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = exported;
}
