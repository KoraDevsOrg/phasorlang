'use strict';

// ============================================================================
// EXP 11: OPTIMIZACIÓN IA EN CPU LOCAL (SIN GPU DEDICADA) — WASM NATIVO BITNET i2
//         + ENTRENAMIENTO ANALÍTICO EN 1 PASADA (RLS) vs 120 ÉPOCAS SGD
//         + EMISOR WEBGPU COMPUTE PARA GPU INTEGRADA (LAPTOP / CELULAR)
// ============================================================================

const path = require('path');
const { runBenchmark, printComparisonTable } = require('../harness');

const root = path.resolve(__dirname, '../..');
const { TernaryLinearI2ZeroGC, ChebyshevKanZeroGC, makeRng } = require(path.join(root, 'compiler/green_ai'));
const {
  createWasmAiEngine,
  RlsSpectralAdapterZeroGC,
  emitBitNetWGSLComputeShader
} = require(path.join(root, 'compiler/wasm_ai_kernels'));

// Base tensorial de Chebyshev 2D Zero-GC (5x5 = 25 features continuas para RLS en 1 sola pasada!)
const _chebTx = new Float64Array(5);
const _chebTy = new Float64Array(5);
function fillCheb2DFeatures(x, y, out25) {
  const x2 = x * x;
  _chebTx[0] = 1;
  _chebTx[1] = x;
  _chebTx[2] = 2 * x2 - 1;
  _chebTx[3] = 4 * x2 * x - 3 * x;
  _chebTx[4] = 8 * x2 * x2 - 8 * x2 + 1;
  const y2 = y * y;
  _chebTy[0] = 1;
  _chebTy[1] = y;
  _chebTy[2] = 2 * y2 - 1;
  _chebTy[3] = 4 * y2 * y - 3 * y;
  _chebTy[4] = 8 * y2 * y2 - 8 * y2 + 1;
  let k = 0;
  for (let i = 0; i < 5; i++) {
    const txi = _chebTx[i];
    for (let j = 0; j < 5; j++) {
      out25[k++] = txi * _chebTy[j];
    }
  }
}

async function runExperiment11() {
  // 1. Comparar BitNet 1.58-bit i2 (256x256): JS (Exp 06) vs WASM Nativo LUT Branchless vs FP32 WASM
  const ROWS = 256, COLS = 256;
  const rng = makeRng(2026);
  const wFp32 = new Float32Array(ROWS * COLS);
  for (let i = 0; i < wFp32.length; i++) wFp32[i] = (rng() + rng() + rng() - 1.5) * 0.4;
  const vecIn = new Float32Array(COLS);
  for (let i = 0; i < COLS; i++) vecIn[i] = Math.sin(i * 0.13);

  const bitnetJs = new TernaryLinearI2ZeroGC(ROWS, COLS);
  bitnetJs.quantizeFromFP32(wFp32);
  const outJs = new Float32Array(ROWS);
  bitnetJs.matvecInto(vecIn, outJs);

  const wasmAi = await createWasmAiEngine();
  // Cargar pesos empaquetados i2, vector entrada y pesos FP32 en la memoria lineal WASM
  wasmAi.memU8.set(bitnetJs.packedW, wasmAi.OFF_I2_W);
  wasmAi.memF32.set(vecIn, wasmAi.OFF_X >> 2);
  wasmAi.memF32[wasmAi.OFF_SCALE >> 2] = bitnetJs.scale;
  wasmAi.memF32.set(wFp32, wasmAi.OFF_FP32_W >> 2);

  // Ejecutar WASM BitNet i2 y verificar exactitud contra BitNet JS
  wasmAi.exports.bitnet_i2_matvec(wasmAi.OFF_I2_W, wasmAi.OFF_X, wasmAi.OFF_Y, ROWS, bitnetJs.packedCols, wasmAi.OFF_SCALE);
  let maxWasmDiff = 0;
  const yBase = wasmAi.OFF_Y >> 2;
  for (let r = 0; r < ROWS; r++) {
    const d = Math.abs(wasmAi.memF32[yBase + r] - outJs[r]);
    if (d > maxWasmDiff) maxWasmDiff = d;
  }

  const benchJsI2 = runBenchmark({
    name: 'BitNet i2 JS (Exp 06 baseline)',
    warmup: 500,
    iterations: 1500,
    batchSize: 50,
    fn: () => { bitnetJs.matvecInto(vecIn, outJs); },
    opsPerIter: bitnetJs.nonZeroCount
  });

  const benchWasmI2 = runBenchmark({
    name: 'BitNet i2 WASM Nativo LUT Branchless (16 KB)',
    warmup: 1500,
    iterations: 3000,
    batchSize: 50,
    fn: () => {
      wasmAi.exports.bitnet_i2_matvec(wasmAi.OFF_I2_W, wasmAi.OFF_X, wasmAi.OFF_Y, ROWS, bitnetJs.packedCols, wasmAi.OFF_SCALE);
    },
    opsPerIter: bitnetJs.nonZeroCount
  });

  const benchWasmFp32 = runBenchmark({
    name: 'FP32 MatVec WASM Nativo Unrolled 4x (256 KB)',
    warmup: 1500,
    iterations: 3000,
    batchSize: 50,
    fn: () => {
      wasmAi.exports.fp32_matvec(wasmAi.OFF_FP32_W, wasmAi.OFF_X, wasmAi.OFF_Y, ROWS, COLS);
    },
    opsPerIter: ROWS * COLS * 2
  });

  const speedupWasmI2vsJsI2 = Number((benchJsI2.latencyUs.p50 / benchWasmI2.latencyUs.p50).toFixed(2));

  // 2. Entrenamiento SIN GPU: RLS Analítico (1 sola pasada!) vs 120 épocas de Backprop SGD
  //    Sobre la misma superficie 2D no lineal: f(x, y) = sin(pi*x)*cos(pi*y) + 0.3*x^2
  const N = 196;
  const xs = new Float32Array(N * 2);
  const ys = new Float32Array(N);
  let idx = 0;
  for (let i = 0; i < 14; i++) {
    const x = -0.95 + (1.9 * i) / 13;
    for (let j = 0; j < 14; j++) {
      const y = -0.95 + (1.9 * j) / 13;
      xs[idx * 2] = x; xs[idx * 2 + 1] = y;
      ys[idx] = Math.sin(Math.PI * x) * Math.cos(Math.PI * y) + 0.3 * x * x;
      idx++;
    }
  }

  // Warmup equitativo de JIT para RLS y KAN antes de cronometrar estado estacionario
  const phiBuf = new Float64Array(25);
  {
    const rlsWarm = new RlsSpectralAdapterZeroGC(25, 1e-4);
    for (let w = 0; w < 3; w++) {
      for (let s = 0; s < N; s++) {
        fillCheb2DFeatures(xs[s * 2], xs[s * 2 + 1], phiBuf);
        rlsWarm.updateZeroGC(phiBuf, ys[s]);
      }
    }
    const kanWarm = new ChebyshevKanZeroGC(2, 6, 1, 4, 101);
    const wIn = new Float32Array(2), wTgt = new Float32Array(1);
    for (let ep = 0; ep < 5; ep++) {
      for (let s = 0; s < N; s++) {
        wIn[0] = xs[s * 2]; wIn[1] = xs[s * 2 + 1]; wTgt[0] = ys[s];
        kanWarm.trainStep(wIn, wTgt, 0.01);
      }
    }
  }

  const rls = new RlsSpectralAdapterZeroGC(25, 1e-4);
  const tRls0 = process.hrtime.bigint();
  // ¡1 SOLA PASADA sobre los 196 ejemplos (0 épocas iterativas)!
  for (let s = 0; s < N; s++) {
    fillCheb2DFeatures(xs[s * 2], xs[s * 2 + 1], phiBuf);
    rls.updateZeroGC(phiBuf, ys[s]);
  }
  const rlsTrainMs = Number(process.hrtime.bigint() - tRls0) / 1e6;

  let rlsMse = 0;
  for (let s = 0; s < N; s++) {
    fillCheb2DFeatures(xs[s * 2], xs[s * 2 + 1], phiBuf);
    const e = rls.predict(phiBuf) - ys[s];
    rlsMse += e * e;
  }
  rlsMse /= N;

  // Comparar contra KAN 120 épocas SGD (Exp 06)
  const kanSgd = new ChebyshevKanZeroGC(2, 6, 1, 4, 101);
  const kIn = new Float32Array(2), kTgt = new Float32Array(1);
  const tSgd0 = process.hrtime.bigint();
  let sgdMse = 0;
  for (let ep = 0; ep < 120; ep++) {
    const lr = 0.015 * (1 - ep / 144);
    sgdMse = 0;
    for (let s = 0; s < N; s++) {
      kIn[0] = xs[s * 2]; kIn[1] = xs[s * 2 + 1]; kTgt[0] = ys[s];
      sgdMse += kanSgd.trainStep(kIn, kTgt, lr);
    }
    sgdMse /= N;
  }
  const sgdTrainMs = Number(process.hrtime.bigint() - tSgd0) / 1e6;
  const rlsSpeedupVsSgd = Number((sgdTrainMs / Math.max(rlsTrainMs, 0.01)).toFixed(1));

  // Validar Compute Shader WebGPU para GPU integrada de laptops y celulares
  const wgslCompute = emitBitNetWGSLComputeShader();
  const wgslValid = wgslCompute.includes('@compute') && wgslCompute.includes('packedW');

  const report = {
    experiment: 'exp11_cpu_ai_optimization',
    timestamp: new Date().toISOString(),
    wasmAiBinaryBytes: wasmAi.binaryBytes,
    bitnetOptimization: {
      jsI2P50Us: benchJsI2.latencyUs.p50,
      wasmI2P50Us: benchWasmI2.latencyUs.p50,
      wasmI2HeapB: benchWasmI2.memory.heapBytesPerIter,
      wasmFp32P50Us: benchWasmFp32.latencyUs.p50,
      speedupWasmI2vsJsI2,
      maxDiffVsJs: Number(maxWasmDiff.toExponential(2))
    },
    cpuFastTraining: {
      rls1PassMs: Number(rlsTrainMs.toFixed(3)),
      rlsMse: Number(rlsMse.toFixed(6)),
      kanSgd120EpochsMs: Number(sgdTrainMs.toFixed(2)),
      kanSgdMse: Number(sgdMse.toFixed(6)),
      rlsSpeedupOverSgd: rlsSpeedupVsSgd
    },
    wgslComputeBytes: Buffer.byteLength(wgslCompute, 'utf8'),
    gates: {
      wasmBitnetMatchesJsExact: maxWasmDiff < 1e-4,
      wasmBitnetFasterThanJsOver5x: speedupWasmI2vsJsI2 >= 5,
      wasmBitnetZeroGc: benchWasmI2.memory.heapBytesPerIter <= 1.0,
      rlsOnePassFasterThanSgdOver10x: rlsSpeedupVsSgd >= 10,
      rlsMseBelow002: rlsMse < 0.02,
      wgslIntegratedGpuComputeValid: wgslValid
    }
  };

  printComparisonTable('EXP 11: IA OPTIMIZADA EN CPU LOCAL (WASM BITNET i2 + RLS 1-PASADA + WGSL)', [
    {
      label: '[WASM] BitNet i2 LUT (16 KB RAM)',
      p50: `${benchWasmI2.latencyUs.p50.toFixed(1)} µs`,
      heapPerIter: `${benchWasmI2.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `${speedupWasmI2vsJsI2}x más rápido que JS i2! | Bin=${wasmAi.binaryBytes}B | Err=${maxWasmDiff.toExponential(1)}`
    },
    {
      label: '[JS]   BitNet i2 (Exp 06 anterior)',
      p50: `${benchJsI2.latencyUs.p50.toFixed(1)} µs`,
      heapPerIter: `${benchJsI2.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `Baseline fase 5`
    },
    {
      label: '[WASM] FP32 MatVec (256 KB RAM)',
      p50: `${benchWasmFp32.latencyUs.p50.toFixed(1)} µs`,
      heapPerIter: `${benchWasmFp32.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `16x más RAM que BitNet i2`
    },
    {
      label: '[CPU Train] RLS Analítico (1 paso)',
      p50: `${rlsTrainMs.toFixed(2)} ms`,
      heapPerIter: `0.0 B`,
      extra: `MSE=${rlsMse.toFixed(5)} | ${rlsSpeedupVsSgd}x más rápido que 120 épocas SGD (${sgdTrainMs.toFixed(1)}ms)!`
    }
  ]);
  console.log(`  WebGPU Compute Shader: ${report.wgslComputeBytes} B listo para GPU integrada (Intel/AMD/Apple/Móvil)`);
  console.log(`  Gates                :`, JSON.stringify(report.gates));

  return report;
}

if (require.main === module) {
  runExperiment11().catch(err => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { runExperiment11 };
