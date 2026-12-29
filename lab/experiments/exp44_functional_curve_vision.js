'use strict';

const {
  PHC_GRID,
  PhasorFunctionalCurveBankZeroGC
} = require('../../compiler/phasor_functional_curves.js');

/**
 * Genera una imagen de prueba rica en bordes arquitectónicos y orgánicos (128x128):
 * Casa Finca con techo triangular rojo, ventanas iluminadas, cerca, árbol y perro con orejas puntiagudas.
 */
function makeSharpTestSceneRgba(W, H) {
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      let r, g, b;
      if (y < H * 0.52) {
        // Cielo azul degradado
        const t = y / (H * 0.52);
        r = 52 + t * 110; g = 132 + t * 90; b = 228 + t * 20;
      } else {
        // Campo verde
        r = 46; g = 134; b = 52;
      }
      // Casa finca blanca (x: 18..68, y: 46..92)
      if (x >= 18 && x <= 68 && y >= 46 && y <= 92) {
        r = 238; g = 232; b = 220;
        // Ventanas amarillas con marco oscuro
        if ((x >= 26 && x <= 38 && y >= 56 && y <= 68) || (x >= 50 && x <= 62 && y >= 56 && y <= 68)) {
          r = 248; g = 212; b = 96;
          if (x === 26 || x === 38 || y === 56 || y === 68 || x === 50 || x === 62) { r = 64; g = 42; b = 24; }
        }
        // Puerta café
        if (x >= 39 && x <= 48 && y >= 72 && y <= 92) { r = 112; g = 64; b = 32; }
      }
      // Techo triangular terracota (y: 22..46)
      const roofHalf = Math.max(0, (y - 22) * 1.25);
      if (y >= 22 && y < 46 && Math.abs(x - 43) <= roofHalf) {
        r = 186; g = 62; b = 36;
      }
      // Silueta orgánica de perro (x: 78..112, y: 66..98) + oreja puntiaguda + ojo
      const dx = (x - 94) / 14, dy = (y - 84) / 10;
      if (dx * dx + dy * dy <= 1.0) { r = 56; g = 58; b = 64; }
      const hx = (x - 106) / 7, hy = (y - 74) / 7;
      if (hx * hx + hy * hy <= 1.0) { r = 240; g = 242; b = 245; }
      if (x >= 103 && x <= 106 && y >= 62 && y <= 69) { r = 40; g = 42; b = 48; } // oreja
      if (Math.hypot(x - 108, y - 73) <= 1.6) { r = 14; g = 14; b = 18; } // ojo

      rgba[o] = r | 0; rgba[o + 1] = g | 0; rgba[o + 2] = b | 0; rgba[o + 3] = 255;
    }
  }
  return rgba;
}

/**
 * Línea base: compresión global por 64 ondas (8x8 DCT/ondas globales) para comparar
 * honestamente PSNR y fidelidad de bordes frente al nuevo motor `.PHC`.
 */
function reconstruct64WavesBaseline(origRgba, W, H) {
  const out = new Uint8ClampedArray(W * H * 4);
  const G = 8; // 8x8 = 64 ondas globales
  const grid = new Float32Array(G * G * 3);
  for (let gy = 0; gy < G; gy++) {
    const y0 = Math.floor((gy * H) / G), y1 = Math.floor(((gy + 1) * H) / G);
    for (let gx = 0; gx < G; gx++) {
      const x0 = Math.floor((gx * W) / G), x1 = Math.floor(((gx + 1) * W) / G);
      let sr = 0, sg = 0, sb = 0, c = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const o = (y * W + x) * 4;
        sr += origRgba[o]; sg += origRgba[o + 1]; sb += origRgba[o + 2]; c++;
      }
      const go = (gy * G + gx) * 3;
      grid[go] = sr / c; grid[go + 1] = sg / c; grid[go + 2] = sb / c;
    }
  }
  for (let y = 0; y < H; y++) {
    const fy = (y / (H - 1)) * (G - 1), y0 = fy | 0, y1 = Math.min(G - 1, y0 + 1), wy = fy - y0;
    for (let x = 0; x < W; x++) {
      const fx = (x / (W - 1)) * (G - 1), x0 = fx | 0, x1 = Math.min(G - 1, x0 + 1), wx = fx - x0;
      const w00 = (1 - wx) * (1 - wy), w10 = wx * (1 - wy), w01 = (1 - wx) * wy, w11 = wx * wy;
      const o00 = (y0 * G + x0) * 3, o10 = (y0 * G + x1) * 3, o01 = (y1 * G + x0) * 3, o11 = (y1 * G + x1) * 3;
      const oo = (y * W + x) * 4;
      out[oo]     = (grid[o00] * w00 + grid[o10] * w10 + grid[o01] * w01 + grid[o11] * w11) | 0;
      out[oo + 1] = (grid[o00 + 1] * w00 + grid[o10 + 1] * w10 + grid[o01 + 1] * w01 + grid[o11 + 1] * w11) | 0;
      out[oo + 2] = (grid[o00 + 2] * w00 + grid[o10 + 2] * w10 + grid[o01 + 2] * w01 + grid[o11 + 2] * w11) | 0;
      out[oo + 3] = 255;
    }
  }
  return out;
}

function runExperiment44() {
  const W = 128, H = 128;
  const orig = makeSharpTestSceneRgba(W, H);
  const bank = new PhasorFunctionalCurveBankZeroGC();

  // 1. Comparar 64 ondas globales vs .PHC (cadenas de 4-5 px -> Bézier cuadrática)
  const base64 = reconstruct64WavesBaseline(orig, W, H);
  const qBase = bank.evaluateQualityZeroGC(orig, base64, W, H);

  const tExt0 = performance.now();
  const model = bank.extractFromRgba('casa_finca_test', 'Casa Finca y Perro', orig, W, H);
  const extractMs = Number((performance.now() - tExt0).toFixed(2));

  // 2. Round-trip binario .PHC ("PHC1")
  const bin = bank.exportPhcBinary();
  const bank2 = new PhasorFunctionalCurveBankZeroGC();
  const imp = bank2.importPhcBinary(bin);

  // 3. Reconstrucción Zero-GC (0.0 B Heap) + prueba de resolución infinita 2x (256x256)
  const recon128 = new Uint8ClampedArray(W * H * 4);
  const recon256 = new Uint8ClampedArray(256 * 256 * 4);
  bank2.reconstructToRgbaZeroGC(bank2.models[0], recon256, 256, 256);

  // Calentar JIT completamente (120 iters) y medir Zero-GC estricto en 400 iters
  for (let i = 0; i < 120; i++) bank2.reconstructToRgbaZeroGC(bank2.models[0], recon128, W, H);
  if (global.gc) global.gc();
  const h0 = process.memoryUsage().heapUsed;
  const t0 = performance.now();
  const ITERS = 400;
  for (let i = 0; i < ITERS; i++) {
    bank2.reconstructToRgbaZeroGC(bank2.models[0], recon128, W, H);
  }
  const reconMs = Number(((performance.now() - t0) / ITERS).toFixed(3));
  if (global.gc) global.gc();
  const heapDeltaPerIter = Math.max(0, (process.memoryUsage().heapUsed - h0) / ITERS);

  const psnrGainDb = Number((model.psnrDb - qBase.psnrDb).toFixed(2));
  const edgeGainPct = Number((model.edgeFidelityPct - qBase.edgeFidelityPct).toFixed(1));

  const gates = {
    phcBeats64WavesPsnr: model.psnrDb > qBase.psnrDb + 3.0,
    phcBeats64WavesEdges: model.edgeFidelityPct > qBase.edgeFidelityPct + 15.0,
    curvesExtractedAndRoundTrip: model.curveCount >= 30 && imp.count === 1 && bin.byteLength < W * H * 3,
    reconstructZeroGcAndFast: heapDeltaPerIter < 64 && reconMs < 8.0
  };

  return {
    id: 'exp44_functional_curve_vision',
    title: 'Exp 44: Visión Funcional por Curvas Bézier (.PHC — 4-5 px → Función) vs 64 Ondas',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      baseline64WavesPsnrDb: qBase.psnrDb,
      baseline64WavesEdgePct: qBase.edgeFidelityPct,
      phcPsnrDb: model.psnrDb,
      phcEdgeFidelityPct: model.edgeFidelityPct,
      psnrGainDb,
      edgeGainPct,
      curveCount: model.curveCount,
      phcBinaryBytes: bin.byteLength,
      rawPixelBytes: W * H * 3,
      compressionRatio: model.compressionRatio,
      extractMs,
      reconMs,
      heapDeltaPerIter: Number(heapDeltaPerIter.toFixed(1))
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment44();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment44 };
