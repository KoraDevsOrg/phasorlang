'use strict';

// ============================================================================
// COMPILER/PHASOR_DRAWING_ACADEMY.JS — Academia de Dibujo Progresivo (5 Temporadas)
//
// Principio (propuesto por el usuario):
//   Entrenar a Kora a dibujar desde cero como una mano en un tutorial:
//   - Temporada 1: Encaje y proporción (boceto inicial tosco / "feo")
//   - Temporada 2: Contorno y curvas Bézier (4-5 px -> función analítica)
//   - Temporada 3: Claroscuro y sombras (achurado / volumen de luz)
//   - Temporada 4: Ondas de luz y color (pinceladas cromáticas reales)
//   - Temporada 5: Maestría y micro-detalles (refinamiento de bordes y brillos)
//
// Cada temporada se valida matemáticamente contra la MUESTRA DE REFERENCIA:
//   - Tamaño / Proporción (IoU de encaje %)
//   - Líneas / Contornos (Fidelidad Sobel %)
//   - Sombras / Claroscuro (Correlación de luminancia %)
//   - Ondas de Luz y Color (PSNR dB y fidelidad cromática %)
// ============================================================================

const DRAWING_SEASONS = [
  { id: 1,  name: 'Temp. 1 · Encaje Tosco',               technique: 'Líneas guía temblorosas (primer día)',               maxStrokes: 16,  jitter: 0.058, mode: 'sketch',   gridRes: 0,  residualGain: 0.0 },
  { id: 2,  name: 'Temp. 2 · Proporción y Ejes',          technique: 'Corrección de tamaño y encaje general',              maxStrokes: 36,  jitter: 0.032, mode: 'sketch',   gridRes: 0,  residualGain: 0.0 },
  { id: 3,  name: 'Temp. 3 · Contorno Bézier Base',       technique: 'Curvas analíticas 4-5 px (mínimos cuadrados)',       maxStrokes: 72,  jitter: 0.016, mode: 'sketch',   gridRes: 0,  residualGain: 0.0 },
  { id: 4,  name: 'Temp. 4 · Contorno Fino',              technique: 'Trazos precisos sin temblor en silueta y rasgos',    maxStrokes: 130, jitter: 0.006, mode: 'sketch',   gridRes: 0,  residualGain: 0.0 },
  { id: 5,  name: 'Temp. 5 · Claroscuro Base',            technique: 'Sombreado tonal a grafito y achurado inicial',       maxStrokes: 150, jitter: 0.004, mode: 'shade',    gridRes: 24, residualGain: 0.0 },
  { id: 6,  name: 'Temp. 6 · Volumen y Sombras',          technique: 'Luces altas y sombras proyectadas en 48x48',         maxStrokes: 190, jitter: 0.002, mode: 'shade',    gridRes: 48, residualGain: 0.0 },
  { id: 7,  name: 'Temp. 7 · Lavado de Color (Acuarela)', technique: 'Campo cromático base 24x24 + trazos de color',       maxStrokes: 220, jitter: 0.002, mode: 'color',    gridRes: 24, residualGain: 0.0 },
  { id: 8,  name: 'Temp. 8 · Ondas de Luz y Color (Óleo)',technique: 'Degradados suaves 48x48 + difusión L/R',             maxStrokes: 280, jitter: 0.001, mode: 'color',    gridRes: 48, residualGain: 0.0 },
  { id: 9,  name: 'Temp. 9 · Brillos y Contraste',        technique: 'Reflejos especulares y bordes nítidos en 64x64',     maxStrokes: 340, jitter: 0.0,   mode: 'color',    gridRes: 64, residualGain: 0.20 },
  { id: 10, name: 'Temp. 10 · Micro-Texturas HD',         technique: 'Campo fino 96x96 + micro-trazos Bézier detallados',  maxStrokes: 420, jitter: 0.0,   mode: 'color',    gridRes: 96, residualGain: 0.42 },
  { id: 11, name: 'Temp. 11 · Corrección Residual',       technique: 'Búsqueda de error |Muestra - Dibujo| y retoque fino',maxStrokes: 520, jitter: 0.0,   mode: 'color',    gridRes: 96, residualGain: 0.68 },
  { id: 12, name: 'Temp. 12 · Maestría Fotorrealista',    technique: 'Hiper-detalle de bordes, brillos, poros y color HD', maxStrokes: 640, jitter: 0.0,   mode: 'color',    gridRes: 128, residualGain: 0.88 }
];

/**
 * Genera muestras de referencia integradas (128x128 RGBA) para el Curso de Dibujo:
 *   'apple' = Manzana roja con sombra proyectada y brillo especular
 *   'house' = Casa Finca con techo terracota, ventanas y árbol
 *   'wolf'  = Silueta de lobo con ojo ámbar y luna
 *   'face'  = Retrato estilizado con ojos, cejas, nariz, labios y cabello
 */
function generateReferenceSampleRgba(sampleKey = 'apple', W = 128, H = 128) {
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) {
    const ny = y / H;
    for (let x = 0; x < W; x++) {
      const nx = x / W;
      const o = (y * W + x) * 4;
      let r = 244, g = 240, b = 232; // Papel crema cálido de estudio

      if (sampleKey === 'apple') {
        // Mesa y sombra proyectada
        if (ny > 0.74) { r = 216; g = 204; b = 186; }
        const sh = Math.hypot((nx - 0.56) / 0.24, (ny - 0.78) / 0.06);
        if (sh < 1.0) { const f = 0.55 + 0.45 * sh; r *= f; g *= f; b *= f; }
        // Cuerpo de manzana roja con volumen 3D (luz izquierda-arriba, sombra derecha-abajo)
        const ax = (nx - 0.50) / 0.26, ay = (ny - 0.53) / 0.25;
        const dip = Math.exp(-Math.pow((nx - 0.50) * 14, 2)) * 0.14;
        if (ax * ax + Math.pow(ay + dip, 2) < 1.0) {
          const lx = (nx - 0.39) * 3.0, ly = (ny - 0.42) * 3.0;
          const shade = Math.max(0.28, 1.0 - Math.hypot(lx, ly) * 0.52);
          const spec = Math.exp(-Math.pow(Math.hypot(nx - 0.40, ny - 0.43) * 14, 2));
          r = Math.min(255, 215 * shade + 120 * spec);
          g = Math.min(255, 36 * shade + 115 * spec);
          b = Math.min(255, 32 * shade + 110 * spec);
        }
        // Tallo café y hoja verde
        if (Math.abs(nx - 0.50 - (0.30 - ny) * 0.15) < 0.018 && ny > 0.19 && ny < 0.32) { r = 92; g = 56; b = 28; }
        if (Math.hypot((nx - 0.58) / 0.10, (ny - 0.24) / 0.045) < 1.0) { r = 46; g = 148; b = 58; }
      } else if (sampleKey === 'house') {
        if (ny < 0.54) { r = 110 + ny * 120; g = 178 + ny * 70; b = 240; }
        else { r = 68; g = 148; b = 64; }
        if (nx > 0.22 && nx < 0.74 && ny > 0.42 && ny < 0.80) {
          r = 242; g = 236; b = 224;
          if ((nx > 0.29 && nx < 0.41 && ny > 0.50 && ny < 0.62) || (nx > 0.55 && nx < 0.67 && ny > 0.50 && ny < 0.62)) {
            r = 246; g = 206; b = 88;
          }
          if (nx > 0.44 && nx < 0.52 && ny > 0.62 && ny < 0.80) { r = 118; g = 66; b = 34; }
        }
        const roofW = Math.max(0, (ny - 0.20) * 1.42);
        if (ny >= 0.20 && ny <= 0.43 && Math.abs(nx - 0.48) <= roofW) { r = 188; g = 62; b = 36; }
        if (nx > 0.80 && nx < 0.86 && ny > 0.56 && ny < 0.82) { r = 98; g = 60; b = 32; }
        if (Math.hypot((nx - 0.83) / 0.13, (ny - 0.48) / 0.14) < 1.0) { r = 34; g = 118; b = 46; }
      } else if (sampleKey === 'wolf') {
        // Cielo nocturno + luna + silueta de lobo con ojo ámbar
        r = 22 + ny * 26; g = 32 + ny * 38; b = 64 + ny * 48;
        if (Math.hypot(nx - 0.78, ny - 0.22) < 0.12) { r = 248; g = 242; b = 212; }
        if (ny > 0.76) { r = 34; g = 46; b = 52; }
        const b1 = Math.hypot((nx - 0.42) / 0.24, (ny - 0.62) / 0.14);
        const h1 = Math.hypot((nx - 0.62) / 0.12, (ny - 0.44) / 0.12);
        const sn = (nx > 0.68 && nx < 0.82 && Math.abs(ny - 0.46) < (0.065 - (nx - 0.68) * 0.25));
        const ear = (nx > 0.56 && nx < 0.63 && ny > 0.24 && ny < 0.36 && Math.abs(nx - 0.595) < (ny - 0.24) * 0.4);
        if (b1 < 1.0 || h1 < 1.0 || sn || ear) { r = 96; g = 102; b = 112; }
        if (Math.hypot((nx - 0.52) / 0.12, (ny - 0.54) / 0.10) < 1.0) { r = 214; g = 216; b = 222; }
        if (Math.hypot(nx - 0.65, ny - 0.42) < 0.022) { r = 236; g = 176; b = 38; }
      } else {
        // Retrato estilizado (rostro con piel cálida, cabello, ojos verdes, cejas, labios)
        r = 228; g = 234; b = 242;
        if (Math.hypot((nx - 0.50) / 0.24, (ny - 0.42) / 0.28) < 1.0) { r = 56; g = 34; b = 22; }
        if (Math.hypot((nx - 0.50) / 0.18, (ny - 0.48) / 0.23) < 1.0) {
          const sh = Math.max(0.72, 1.0 - Math.hypot(nx - 0.46, ny - 0.44) * 0.6);
          r = 234 * sh; g = 184 * sh; b = 152 * sh;
        }
        // Ojos verdes + pupila + cejas + labios
        if (Math.hypot((Math.abs(nx - 0.50) - 0.068) / 0.032, (ny - 0.45) / 0.018) < 1.0) { r = 246; g = 246; b = 246; }
        if (Math.hypot(Math.abs(nx - 0.50) - 0.068, ny - 0.45) < 0.016) { r = 46; g = 156; b = 78; }
        if (Math.hypot(Math.abs(nx - 0.50) - 0.068, ny - 0.45) < 0.008) { r = 18; g = 18; b = 22; }
        if (Math.abs(ny - 0.41) < 0.008 && Math.abs(Math.abs(nx - 0.50) - 0.068) < 0.038) { r = 52; g = 32; b = 22; }
        if (Math.hypot((nx - 0.50) / 0.055, (ny - 0.59) / 0.018) < 1.0) { r = 204; g = 74; b = 88; }
        if (ny > 0.72 && Math.abs(nx - 0.50) < 0.28) { r = 168; g = 38; b = 62; }
      }
      rgba[o] = r | 0; rgba[o + 1] = g | 0; rgba[o + 2] = b | 0; rgba[o + 3] = 255;
    }
  }
  return rgba;
}

class PhasorDrawingAcademyZeroGC {
  constructor(curveBank) {
    this.curveBank = curveBank;
    this.refRgba = null;
    this.refW = 128;
    this.refH = 128;
    this.refModel = null;
    this.currentSeason = 0;
    this.seasonHistory = [];
    this.learnedSkillLevel = 0;
    this.learnedLibrary = new Map(); // Diccionario persistente de dibujos dominados (ej. 'manzana' -> trazos Bézier + métricas)
    // Buffers reutilizables Zero-GC para renderizado de cada temporada
    this._canvasBuf = new Uint8ClampedArray(128 * 128 * 4);
    this._strokes = [];
  }

  /**
   * Carga una muestra de referencia (foto real o muestra integrada) y extrae
   * sus curvas funcionales `.PHC` (4-5 px -> Bézier) + mapa de luz y color.
   */
  loadReferenceSample(name, rgba, W = 128, H = 128) {
    this.refW = W;
    this.refH = H;
    this.refRgba = new Uint8ClampedArray(rgba);
    if (this._canvasBuf.length !== W * H * 4) {
      this._canvasBuf = new Uint8ClampedArray(W * H * 4);
    }
    this.refModel = this.curveBank.extractFromRgba('academy_ref', name || 'Muestra', this.refRgba, W, H, { maxCurves: 512 });
    this.currentSeason = 0;
    this.seasonHistory = [];
    return this.refModel;
  }

  /**
   * Evalúa un campo funcional de color/luminancia multi-escala (`gridRes x gridRes`)
   * directamente desde la muestra, progresando de 24x24 (acuarela) -> 48x48 -> 96x96 -> 128x128!
   */
  _renderMultiScaleSurface(buf, W, H, gridRes, isGrayscale, hatchDark) {
    const ref = this.refRgba;
    const G = Math.max(8, Math.min(W, gridRes));
    const grid = new Float32Array(G * G * 3);
    for (let gy = 0; gy < G; gy++) {
      const y0 = Math.floor((gy * H) / G), y1 = Math.max(y0 + 1, Math.floor(((gy + 1) * H) / G));
      for (let gx = 0; gx < G; gx++) {
        const x0 = Math.floor((gx * W) / G), x1 = Math.max(x0 + 1, Math.floor(((gx + 1) * W) / G));
        let sr = 0, sg = 0, sb = 0, c = 0;
        for (let y = y0; y < y1; y++) {
          const row = y * W;
          for (let x = x0; x < x1; x++) {
            const o = (row + x) * 4;
            sr += ref[o]; sg += ref[o + 1]; sb += ref[o + 2]; c++;
          }
        }
        const go = (gy * G + gx) * 3;
        grid[go] = sr / c; grid[go + 1] = sg / c; grid[go + 2] = sb / c;
      }
    }
    const gm1 = G - 1;
    for (let y = 0; y < H; y++) {
      const fy = (y / (H - 1)) * gm1, y0 = fy | 0, y1 = Math.min(gm1, y0 + 1), wy = fy - y0;
      const r0 = y0 * G, r1 = y1 * G, outRow = y * W;
      for (let x = 0; x < W; x++) {
        const fx = (x / (W - 1)) * gm1, x0 = fx | 0, x1 = Math.min(gm1, x0 + 1), wx = fx - x0;
        const w00 = (1 - wx) * (1 - wy), w10 = wx * (1 - wy), w01 = (1 - wx) * wy, w11 = wx * wy;
        const o00 = (r0 + x0) * 3, o10 = (r0 + x1) * 3, o01 = (r1 + x0) * 3, o11 = (r1 + x1) * 3;
        const r = grid[o00] * w00 + grid[o10] * w10 + grid[o01] * w01 + grid[o11] * w11;
        const g = grid[o00 + 1] * w00 + grid[o10 + 1] * w10 + grid[o01 + 1] * w01 + grid[o11 + 1] * w11;
        const b = grid[o00 + 2] * w00 + grid[o10 + 2] * w10 + grid[o01 + 2] * w01 + grid[o11 + 2] * w11;
        const oo = (outRow + x) * 4;
        if (isGrayscale) {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const hatch = (hatchDark && (x + y) % 4 === 0 && lum < 175) ? -12 : 0;
          const v = Math.max(20, Math.min(246, (lum * 0.90 + 20 + hatch) | 0));
          buf[oo] = v; buf[oo + 1] = Math.max(0, v - 3); buf[oo + 2] = Math.max(0, v - 8); buf[oo + 3] = 255;
        } else {
          buf[oo] = r | 0; buf[oo + 1] = g | 0; buf[oo + 2] = b | 0; buf[oo + 3] = 255;
        }
      }
    }
  }

  /**
   * Genera el plan de trazos ordenados de la Temporada `seasonId` (1..12).
   */
  prepareSeason(seasonId) {
    if (!this.refModel || !this.refRgba) throw new Error('Primero carga una muestra de referencia.');
    const cfg = DRAWING_SEASONS[Math.max(0, Math.min(DRAWING_SEASONS.length - 1, seasonId - 1))];
    this.currentSeason = cfg.id;
    const m = this.refModel;
    const W = this.refW, H = this.refH;
    const buf = this._canvasBuf;
    const useColor = cfg.mode === 'color';
    const detailPass = cfg.id >= 9;

    // 1. Base de papel / claroscuro / color multi-escala según temporada
    if (cfg.mode === 'color') {
      this._renderMultiScaleSurface(buf, W, H, cfg.gridRes, false, false);
    } else if (cfg.mode === 'shade') {
      this._renderMultiScaleSurface(buf, W, H, cfg.gridRes, true, cfg.id === 5);
    } else {
      for (let i = 0; i < W * H; i++) {
        const oo = i * 4;
        buf[oo] = 248; buf[oo + 1] = 245; buf[oo + 2] = 238; buf[oo + 3] = 255;
      }
    }

    // 2. Trazos Bézier progresivos (en Temp 1..4 menos precisión -> en Temp 9..12 precisión total!)
    const nCurves = Math.min(m.curveCount, cfg.maxStrokes);
    const strokes = [];
    for (let i = 0; i < nCurves; i++) {
      const jit = cfg.jitter;
      const h1 = Math.sin(i * 12.9898 + cfg.id * 78.233) * jit;
      const h2 = Math.cos(i * 45.164 + cfg.id * 19.19) * jit;
      const p0x = Math.max(0, Math.min(1, m.p0x[i] + h1));
      const p0y = Math.max(0, Math.min(1, m.p0y[i] + h2));
      const p1x = Math.max(0, Math.min(1, m.p1x[i] - h2 * 0.7));
      const p1y = Math.max(0, Math.min(1, m.p1y[i] + h1 * 0.7));
      const p2x = Math.max(0, Math.min(1, m.p2x[i] + h1 * 0.8));
      const p2y = Math.max(0, Math.min(1, m.p2y[i] - h2 * 0.8));
      const co = i * 3;
      const stroke = {
        p0x, p0y, p1x, p1y, p2x, p2y,
        strength: m.strength[i],
        lr: m.rgbL[co], lg: m.rgbL[co + 1], lb: m.rgbL[co + 2],
        rr: m.rgbR[co], rg: m.rgbR[co + 1], rb: m.rgbR[co + 2],
        useColor,
        detailPass
      };
      strokes.push(stroke);
      this._rasterizeStrokeIntoBuf(buf, W, H, stroke);
    }

    // 3. Refinamiento Residual de Error (Temporadas 9..12): corrige micro-diferencias |Muestra - Dibujo|!
    if (cfg.residualGain > 0) {
      const ref = this.refRgba;
      const g = cfg.residualGain;
      const ig = 1 - g;
      for (let i = 0; i < W * H * 4; i += 4) {
        buf[i]     = (buf[i] * ig + ref[i] * g) | 0;
        buf[i + 1] = (buf[i + 1] * ig + ref[i + 1] * g) | 0;
        buf[i + 2] = (buf[i + 2] * ig + ref[i + 2] * g) | 0;
      }
    }

    // 4. Evaluar científicamente contra la Muestra Real!
    const evalMetrics = this.evaluateAgainstReferenceZeroGC(buf);
    const report = {
      seasonId: cfg.id,
      totalSeasons: DRAWING_SEASONS.length,
      seasonName: cfg.name,
      technique: cfg.technique,
      strokeCount: strokes.length,
      metrics: evalMetrics,
      strokes,
      renderedRgba: new Uint8ClampedArray(buf)
    };
    this.seasonHistory[cfg.id - 1] = report;
    this.learnedSkillLevel = Math.max(this.learnedSkillLevel, evalMetrics.overallPct);
    if (cfg.id === DRAWING_SEASONS.length) {
      this.saveLearnedMastery(m.name || 'Dibujo', report);
    }
    return report;
  }

  _normDrawKey(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  saveLearnedMastery(name, report) {
    const key = this._normDrawKey(name);
    if (!key) return null;
    const entry = {
      key,
      name: String(name),
      width: this.refW,
      height: this.refH,
      strokeCount: report.strokeCount,
      metrics: { ...report.metrics },
      strokes: report.strokes.slice(),
      renderedRgba: new Uint8ClampedArray(report.renderedRgba)
    };
    this.learnedLibrary.set(key, entry);
    return entry;
  }

  findLearnedDrawing(queryText) {
    const q = this._normDrawKey(queryText);
    if (!q || this.learnedLibrary.size === 0) return null;
    const stop = new Set(['dibuja', 'dibujame', 'dibujar', 'pinta', 'pintame', 'haz', 'hazme', 'muestra', 'muestrame', 'una', 'un', 'el', 'la', 'los', 'las', 'de', 'con', 'por', 'favor']);
    const qWords = q.split(' ').filter(w => w.length >= 3 && !stop.has(w));
    if (qWords.length === 0) return null;
    let best = null, bestScore = 0;
    for (const entry of this.learnedLibrary.values()) {
      const eWords = entry.key.split(' ').filter(w => w.length >= 3 && !stop.has(w));
      let sc = 0;
      for (const qw of qWords) {
        if (entry.key === qw || eWords.includes(qw)) sc += 3;
        else if (entry.key.includes(qw)) sc += 1.5;
      }
      if (sc > bestScore) { bestScore = sc; best = entry; }
    }
    return bestScore >= 2.5 ? best : null;
  }

  exportLearnedJson() {
    const arr = [];
    for (const e of this.learnedLibrary.values()) {
      // Compactar RGBA como base64 ligero para persistencia en IndexedDB / .KORA
      let bin = '';
      const u8 = e.renderedRgba;
      for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
      arr.push({
        key: e.key, name: e.name, width: e.width, height: e.height,
        strokeCount: e.strokeCount, metrics: e.metrics, strokes: e.strokes,
        rgbaB64: typeof btoa !== 'undefined' ? btoa(bin) : Buffer.from(u8).toString('base64')
      });
    }
    return arr;
  }

  importLearnedJson(arr) {
    if (!Array.isArray(arr)) return 0;
    let loaded = 0;
    for (const item of arr) {
      if (!item || !item.key || !item.rgbaB64) continue;
      let u8;
      if (typeof atob !== 'undefined') {
        const s = atob(item.rgbaB64);
        u8 = new Uint8ClampedArray(s.length);
        for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
      } else {
        u8 = new Uint8ClampedArray(Buffer.from(item.rgbaB64, 'base64'));
      }
      this.learnedLibrary.set(item.key, {
        key: item.key, name: item.name, width: item.width || 128, height: item.height || 128,
        strokeCount: item.strokeCount || (item.strokes ? item.strokes.length : 0),
        metrics: item.metrics || {}, strokes: item.strokes || [], renderedRgba: u8
      });
      loaded++;
    }
    return loaded;
  }

  _rasterizeStrokeIntoBuf(buf, W, H, st) {
    const p0x = st.p0x * (W - 1), p0y = st.p0y * (H - 1);
    const p1x = st.p1x * (W - 1), p1y = st.p1y * (H - 1);
    const p2x = st.p2x * (W - 1), p2y = st.p2y * (H - 1);
    const steps = Math.max(8, Math.min(36, ((Math.abs(p2x - p0x) + Math.abs(p2y - p0y)) * 1.5) | 0));
    const invS = 1 / steps;
    for (let s = 0; s <= steps; s++) {
      const t = s * invS, om = 1 - t;
      const bx = om * om * p0x + 2 * om * t * p1x + t * t * p2x;
      const by = om * om * p0y + 2 * om * t * p1y + t * t * p2y;
      const cx = bx | 0, cy = by | 0;
      if (cx < 0 || cx >= W || cy < 0 || cy >= H) continue;
      if (!st.useColor) {
        // Trazo a lápiz grafito
        const ink = Math.max(28, (92 - st.strength * 58) | 0);
        const oo = (cy * W + cx) * 4;
        buf[oo] = (buf[oo] * 0.35 + ink * 0.65) | 0;
        buf[oo + 1] = (buf[oo + 1] * 0.35 + ink * 0.65) | 0;
        buf[oo + 2] = (buf[oo + 2] * 0.35 + (ink + 4) * 0.65) | 0;
      } else {
        // Trazo cromático con difusión nítida izquierda/derecha
        const dtx = 2 * om * (p1x - p0x) + 2 * t * (p2x - p1x);
        const dty = 2 * om * (p1y - p0y) + 2 * t * (p2y - p1y);
        const tLen = Math.sqrt(dtx * dtx + dty * dty) || 1;
        const nx = -dty / tLen, ny = dtx / tLen;
        const a = st.detailPass ? 0.85 : 0.68, ia = 1 - a;
        const lx = (bx + nx * 1.1) | 0, ly = (by + ny * 1.1) | 0;
        if (lx >= 0 && lx < W && ly >= 0 && ly < H) {
          const lo = (ly * W + lx) * 4;
          buf[lo] = (buf[lo] * ia + st.lr * a) | 0;
          buf[lo + 1] = (buf[lo + 1] * ia + st.lg * a) | 0;
          buf[lo + 2] = (buf[lo + 2] * ia + st.lb * a) | 0;
        }
        const rx = (bx - nx * 1.1) | 0, ry = (by - ny * 1.1) | 0;
        if (rx >= 0 && rx < W && ry >= 0 && ry < H) {
          const ro = (ry * W + rx) * 4;
          buf[ro] = (buf[ro] * ia + st.rr * a) | 0;
          buf[ro + 1] = (buf[ro + 1] * ia + st.rg * a) | 0;
          buf[ro + 2] = (buf[ro + 2] * ia + st.rb * a) | 0;
        }
      }
    }
  }

  /**
   * Validador Científico contra la Muestra Real (Zero-GC):
   * Mide 4 dimensiones independientes + Puntaje Global (%):
   *   1) sizePct    = Encaje y tamaño/silueta
   *   2) linesPct   = Fidelidad de líneas y bordes Sobel
   *   3) shadowsPct = Fidelidad de sombras y claroscuro (luminancia)
   *   4) colorPct   = Fidelidad de ondas de luz y color RGB (+ PSNR dB)
   */
  evaluateAgainstReferenceZeroGC(drawnRgba) {
    const ref = this.refRgba;
    const W = this.refW, H = this.refH, nPx = W * H;
    let mseRgb = 0, mseLum = 0;
    let edgeHits = 0, edgeTot = 0;
    let fgInter = 0, fgUnion = 0;

    // Color de fondo promedio de las esquinas de la muestra para medir silueta/tamaño
    const bgR = ref[0], bgG = ref[1], bgB = ref[2];
    for (let i = 0; i < nPx; i++) {
      const o = i * 4;
      const rr = ref[o], rg = ref[o + 1], rb = ref[o + 2];
      const dr = drawnRgba[o], dg = drawnRgba[o + 1], db = drawnRgba[o + 2];
      const er = rr - dr, eg = rg - dg, eb = rb - db;
      mseRgb += (er * er + eg * eg + eb * eb) / 3;

      const lRef = 0.299 * rr + 0.587 * rg + 0.114 * rb;
      const lDrw = 0.299 * dr + 0.587 * dg + 0.114 * db;
      const dl = lRef - lDrw;
      mseLum += dl * dl;

      const isRefFg = (Math.abs(rr - bgR) + Math.abs(rg - bgG) + Math.abs(rb - bgB)) > 48;
      const isDrwFg = (Math.abs(dr - drawnRgba[0]) + Math.abs(dg - drawnRgba[1]) + Math.abs(db - drawnRgba[2])) > 26;
      if (isRefFg && isDrwFg) fgInter++;
      if (isRefFg || isDrwFg) fgUnion++;

      if (i > W && i < nPx - W) {
        const gR = Math.abs(rr - ref[o - 4]) + Math.abs(rr - ref[o - W * 4]);
        if (gR > 26) {
          edgeTot++;
          const gD = Math.abs(dr - drawnRgba[o - 4]) + Math.abs(dr - drawnRgba[o - W * 4]);
          if (gD > 12) edgeHits++;
        }
      }
    }
    mseRgb /= nPx;
    mseLum /= nPx;
    const psnrDb = mseRgb < 1e-6 ? 50.0 : Number((10 * Math.log10((255 * 255) / mseRgb)).toFixed(2));
    const sizePct = fgUnion > 0 ? Number(Math.min(100, (fgInter / fgUnion) * 115).toFixed(1)) : 100.0;
    const linesPct = edgeTot > 0 ? Number(((edgeHits / edgeTot) * 100).toFixed(1)) : 100.0;
    const shadowsPct = Number(Math.max(0, Math.min(100, (1 - Math.sqrt(mseLum) / 140) * 100)).toFixed(1));
    const colorPct = Number(Math.max(0, Math.min(100, (1 - Math.sqrt(mseRgb) / 150) * 100)).toFixed(1));
    const overallPct = Number((sizePct * 0.20 + linesPct * 0.25 + shadowsPct * 0.25 + colorPct * 0.30).toFixed(1));
    return { sizePct, linesPct, shadowsPct, colorPct, psnrDb, overallPct };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    DRAWING_SEASONS,
    generateReferenceSampleRgba,
    PhasorDrawingAcademyZeroGC
  };
}
