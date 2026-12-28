'use strict';

// ============================================================================
// EXP 06: IA VERDE ZERO-GC — KAN ENTRENABLE vs MLP FP32, BITNET 1.58-BIT (i2)
//         vs FP32 DENSO, SSM O(1) vs KV-CACHE TRANSFORMER Y SANDBOX DE AGENTES
// ============================================================================

const path = require('path');
const { runBenchmark, printComparisonTable } = require('../harness');

const root = path.resolve(__dirname, '../..');
const {
  ChebyshevKanZeroGC,
  TernaryLinearI2ZeroGC,
  SsmCellZeroGC,
  PhasorAgentZeroGC,
  AGENT_CAP,
  AGENT_ERR,
  makeRng
} = require(path.join(root, 'compiler/green_ai'));

// Referencia MLP FP32 clásico (2 -> 32 -> 32 -> 1 con tanh) para comparar contra KAN compacto
class StandardMlpFP32 {
  constructor(inDim, h1, h2, outDim, seed = 42) {
    const rng = makeRng(seed);
    this.inDim = inDim; this.h1 = h1; this.h2 = h2; this.outDim = outDim;
    this.w1 = new Float32Array(h1 * inDim); this.b1 = new Float32Array(h1);
    this.w2 = new Float32Array(h2 * h1);    this.b2 = new Float32Array(h2);
    this.w3 = new Float32Array(outDim * h2); this.b3 = new Float32Array(outDim);
    for (let i = 0; i < this.w1.length; i++) this.w1[i] = (rng() * 2 - 1) * 0.5;
    for (let i = 0; i < this.w2.length; i++) this.w2[i] = (rng() * 2 - 1) * 0.35;
    for (let i = 0; i < this.w3.length; i++) this.w3[i] = (rng() * 2 - 1) * 0.35;
    this.a1 = new Float32Array(h1);
    this.a2 = new Float32Array(h2);
    this.d2 = new Float32Array(h2);
    this.d1 = new Float32Array(h1);
  }
  get paramCount() {
    return this.w1.length + this.b1.length + this.w2.length + this.b2.length + this.w3.length + this.b3.length;
  }
  get modelBytes() { return this.paramCount * 4; }

  forward(x) {
    const { inDim, h1, h2, w1, b1, w2, b2, w3, b3, a1, a2 } = this;
    for (let i = 0; i < h1; i++) {
      let s = b1[i];
      for (let j = 0; j < inDim; j++) s += w1[i * inDim + j] * x[j];
      a1[i] = Math.tanh(s);
    }
    for (let i = 0; i < h2; i++) {
      let s = b2[i];
      for (let j = 0; j < h1; j++) s += w2[i * h1 + j] * a1[j];
      a2[i] = Math.tanh(s);
    }
    let out = b3[0];
    for (let j = 0; j < h2; j++) out += w3[j] * a2[j];
    return out;
  }

  trainStep(x, yTrue, lr) {
    const pred = this.forward(x);
    const diff = pred - yTrue;
    const { inDim, h1, h2, w1, b1, w2, b2, w3, b3, a1, a2, d1, d2 } = this;
    b3[0] -= lr * diff;
    for (let j = 0; j < h2; j++) {
      d2[j] = diff * w3[j] * (1 - a2[j] * a2[j]);
      w3[j] -= lr * diff * a2[j];
    }
    for (let i = 0; i < h1; i++) d1[i] = 0;
    for (let i = 0; i < h2; i++) {
      const g2 = d2[i];
      b2[i] -= lr * g2;
      for (let j = 0; j < h1; j++) {
        d1[j] += g2 * w2[i * h1 + j];
        w2[i * h1 + j] -= lr * g2 * a1[j];
      }
    }
    for (let i = 0; i < h1; i++) {
      const g1 = d1[i] * (1 - a1[i] * a1[i]);
      b1[i] -= lr * g1;
      for (let j = 0; j < inDim; j++) w1[i * inDim + j] -= lr * g1 * x[j];
    }
    return diff * diff;
  }
}

function runExperiment6() {
  // =========================================================================
  // 6A. KAN ESPECTRAL ENTRENABLE vs MLP FP32 (Función no lineal 2D)
  //     f(x, y) = sin(pi * x) * cos(pi * y) + 0.3 * x^2
  // =========================================================================
  const N_SAMPLES = 196; // 14x14 malla en [-1, 1]^2
  const xs = new Float32Array(N_SAMPLES * 2);
  const ys = new Float32Array(N_SAMPLES);
  let idx = 0;
  for (let i = 0; i < 14; i++) {
    const x = -0.95 + (1.9 * i) / 13;
    for (let j = 0; j < 14; j++) {
      const y = -0.95 + (1.9 * j) / 13;
      xs[idx * 2] = x;
      xs[idx * 2 + 1] = y;
      ys[idx] = Math.sin(Math.PI * x) * Math.cos(Math.PI * y) + 0.3 * x * x;
      idx++;
    }
  }

  const kan = new ChebyshevKanZeroGC(2, 6, 1, 4, 101); // 2->6->1 deg=4: ¡solo 97 parámetros (388 B)!
  const mlp = new StandardMlpFP32(2, 32, 32, 1, 101);  // 2->32->32->1: 1,185 parámetros (4,740 B)

  const inScratch = new Float32Array(2);
  const tgtScratch = new Float32Array(1);
  const EPOCHS = 120;

  let kanFinalMse = 0;
  const tKanTrain0 = process.hrtime.bigint();
  for (let ep = 0; ep < EPOCHS; ep++) {
    const lr = 0.015 * (1 - ep / (EPOCHS * 1.2));
    let mse = 0;
    for (let s = 0; s < N_SAMPLES; s++) {
      inScratch[0] = xs[s * 2];
      inScratch[1] = xs[s * 2 + 1];
      tgtScratch[0] = ys[s];
      mse += kan.trainStep(inScratch, tgtScratch, lr);
    }
    kanFinalMse = mse / N_SAMPLES;
  }
  const kanTrainMs = Number(process.hrtime.bigint() - tKanTrain0) / 1e6;

  let mlpFinalMse = 0;
  const tMlpTrain0 = process.hrtime.bigint();
  for (let ep = 0; ep < EPOCHS; ep++) {
    const lr = 0.015 * (1 - ep / (EPOCHS * 1.2));
    let mse = 0;
    for (let s = 0; s < N_SAMPLES; s++) {
      inScratch[0] = xs[s * 2];
      inScratch[1] = xs[s * 2 + 1];
      mse += mlp.trainStep(inScratch, ys[s], lr);
    }
    mlpFinalMse = mse / N_SAMPLES;
  }
  const mlpTrainMs = Number(process.hrtime.bigint() - tMlpTrain0) / 1e6;

  // Benchmark Zero-GC de inferencia KAN vs MLP (ABI void sin return boxing en V8)
  const benchKanInfer = runBenchmark({
    name: 'Phasor KAN (97 params) Inferencia Zero-GC',
    warmup: 1500,
    iterations: 5000,
    batchSize: 50,
    fn: () => { kan.forwardVoid(inScratch); },
    opsPerIter: kan.paramCount * 2
  });

  const benchMlpInfer = runBenchmark({
    name: 'Standard MLP FP32 (1,185 params) Inferencia',
    warmup: 1500,
    iterations: 5000,
    batchSize: 50,
    fn: () => { mlp.forward(inScratch); },
    opsPerIter: mlp.paramCount * 2
  });

  const kanParamReduction = Number((mlp.paramCount / kan.paramCount).toFixed(1));

  // =========================================================================
  // 6B. BITNET 1.58-BIT TERNARY (i2: 2 BITS/PESO, 0 FMUL) vs FP32 DENSO 256x256
  // =========================================================================
  const ROWS = 256, COLS = 256;
  const rng = makeRng(2026);
  const wFp32 = new Float32Array(ROWS * COLS);
  for (let i = 0; i < wFp32.length; i++) {
    // Distribución tipo pesos entrenados (Laplace/Gaussiana alrededor de 0)
    wFp32[i] = (rng() + rng() + rng() - 1.5) * 0.4;
  }
  const vecIn = new Float32Array(COLS);
  for (let i = 0; i < COLS; i++) vecIn[i] = Math.sin(i * 0.13);

  const outFp32 = new Float32Array(ROWS);
  const outI2 = new Float32Array(ROWS);

  const bitnet = new TernaryLinearI2ZeroGC(ROWS, COLS);
  bitnet.quantizeFromFP32(wFp32);

  function fp32Matvec() {
    for (let r = 0; r < ROWS; r++) {
      let acc = 0.0;
      const off = r * COLS;
      for (let c = 0; c < COLS; c++) acc += wFp32[off + c] * vecIn[c];
      outFp32[r] = acc;
    }
  }

  fp32Matvec();
  bitnet.matvecInto(vecIn, outI2);

  // Similitud coseno entre salida BitNet 1.58-bit y salida FP32 exacta
  let dot = 0, nA = 0, nB = 0;
  for (let i = 0; i < ROWS; i++) {
    dot += outFp32[i] * outI2[i];
    nA += outFp32[i] * outFp32[i];
    nB += outI2[i] * outI2[i];
  }
  const cosineSim = dot / (Math.sqrt(nA) * Math.sqrt(nB));

  const benchFp32Mv = runBenchmark({
    name: 'FP32 Dense MatVec 256x256 (65,536 FMULs)',
    warmup: 1000,
    iterations: 2500,
    batchSize: 50,
    fn: fp32Matvec,
    opsPerIter: ROWS * COLS * 2
  });

  const benchI2Mv = runBenchmark({
    name: 'BitNet 1.58-bit i2 MatVec 256x256 (0 FMULs!)',
    warmup: 1000,
    iterations: 2500,
    batchSize: 50,
    fn: () => { bitnet.matvecInto(vecIn, outI2); },
    opsPerIter: bitnet.nonZeroCount
  });

  const bitnetRamRatio = Number((wFp32.byteLength / bitnet.ramBytes).toFixed(1));

  // =========================================================================
  // 6C. MEMORIA DE CONTEXTO: SSM O(1) vs TRANSFORMER KV-CACHE (L = 4,096 tokens)
  // =========================================================================
  const SEQ_LEN = 4096;
  const STATE_DIM = 256;
  const ssm = new SsmCellZeroGC(STATE_DIM);
  for (let t = 0; t < SEQ_LEN; t++) ssm.step(Math.sin(t * 0.01));

  const ssmContextBytes = ssm.stateRamBytes; // 256 * 4 = 1,024 B constantes!
  // Transformer típico (16 capas, d_model=1024, K+V en FP16 = 2*2*1024*16 = 64 KB/token -> 256 MB a 4096 tokens;
  // incluso 1 sola capa d=256 FP32 K+V = 2 * 256 * 4 * 4096 = 8 MB!)
  const singleLayerKvCacheBytes = 2 * STATE_DIM * 4 * SEQ_LEN;
  const ssmContextReduction = Math.round(singleLayerKvCacheBytes / ssmContextBytes);

  // =========================================================================
  // 6D. AGENTE AUTÓNOMO ZERO-GC CON SANDBOX DE PERMISOS (REGLA GEMINI.md)
  // =========================================================================
  const agent = new PhasorAgentZeroGC({ name: 'kora_engineer_agent', brainKan: kan });
  agent.registerTool('calc_integral', AGENT_CAP.LOCAL_MATH, (v) => v * 2.0);
  agent.registerTool('fetch_external_api', AGENT_CAP.NET_EXTERNAL, (v) => v + 100.0);

  const decisionScore = agent.perceiveAndDecide(0.25, -0.4);
  const localOk = agent.invokeTool('calc_integral', decisionScore).code === AGENT_ERR.OK;
  const netBlockedByDefault = agent.invokeTool('fetch_external_api', 1.0).code === AGENT_ERR.ERR_NET_PERMISSION_REQUIRED;
  agent.authorizeNetwork(true);
  const netAllowedAfterConsent = agent.invokeTool('fetch_external_api', 1.0).code === AGENT_ERR.OK;
  const netRelockedAutomatically = agent.invokeTool('fetch_external_api', 1.0).code === AGENT_ERR.ERR_NET_PERMISSION_REQUIRED;
  const agentSandboxPass = localOk && netBlockedByDefault && netAllowedAfterConsent && netRelockedAutomatically;

  const report = {
    experiment: 'exp06_green_ai_agents',
    timestamp: new Date().toISOString(),
    kanVsMlp: {
      kanParams: kan.paramCount,
      kanBytes: kan.modelBytes,
      kanTrainMs: Number(kanTrainMs.toFixed(2)),
      kanFinalMse: Number(kanFinalMse.toFixed(6)),
      kanInferP50Us: benchKanInfer.latencyUs.p50,
      kanInferHeapB: benchKanInfer.memory.heapBytesPerIter,
      mlpParams: mlp.paramCount,
      mlpBytes: mlp.modelBytes,
      mlpTrainMs: Number(mlpTrainMs.toFixed(2)),
      mlpFinalMse: Number(mlpFinalMse.toFixed(6)),
      mlpInferP50Us: benchMlpInfer.latencyUs.p50,
      paramReductionFactor: kanParamReduction
    },
    bitnet158: {
      shape: `${ROWS}x${COLS}`,
      fp32Bytes: wFp32.byteLength,
      i2Bytes: bitnet.ramBytes,
      ramReductionFactor: bitnetRamRatio,
      sparsityPct: bitnet.sparsityPct,
      innerLoopFMULs: 0,
      cosineSimilarityVsFP32: Number(cosineSim.toFixed(4)),
      i2P50Us: benchI2Mv.latencyUs.p50,
      fp32P50Us: benchFp32Mv.latencyUs.p50,
      i2HeapB: benchI2Mv.memory.heapBytesPerIter
    },
    ssmVsKvCache: {
      seqLen: SEQ_LEN,
      ssmBytes: ssmContextBytes,
      kvCacheSingleLayerBytes: singleLayerKvCacheBytes,
      ramReductionFactor: ssmContextReduction
    },
    agentSandbox: {
      localOk,
      netBlockedByDefault,
      netAllowedAfterConsent,
      netRelockedAutomatically,
      passed: agentSandboxPass
    },
    gates: {
      kanConvergedBelow005Mse: kanFinalMse < 0.05,
      kanOver10xSmallerThanMlp: kanParamReduction >= 10,
      kanInferZeroGc: benchKanInfer.memory.heapBytesPerIter <= 1.0,
      bitnetOver15xLessRam: bitnetRamRatio >= 15,
      bitnetCosineOver085: cosineSim >= 0.85,
      bitnetZeroGc: benchI2Mv.memory.heapBytesPerIter <= 1.0,
      ssmOver1000xLessContextRam: ssmContextReduction >= 1000,
      agentNetSandboxEnforced: agentSandboxPass
    }
  };

  printComparisonTable('EXP 06: IA VERDE ZERO-GC (KAN + BITNET 1.58-BIT i2 + SSM O(1) + AGENT SANDBOX)', [
    {
      label: '[Phasor KAN] 97 params (388 B)',
      p50: `${benchKanInfer.latencyUs.p50.toFixed(2)} µs`,
      heapPerIter: `${benchKanInfer.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `MSE=${kanFinalMse.toFixed(4)} | Train=${kanTrainMs.toFixed(1)}ms | ${kanParamReduction}x menos params`
    },
    {
      label: '[Ref MLP] 1,185 params (4.7 KB)',
      p50: `${benchMlpInfer.latencyUs.p50.toFixed(2)} µs`,
      heapPerIter: `${benchMlpInfer.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `MSE=${mlpFinalMse.toFixed(4)} | Train=${mlpTrainMs.toFixed(1)}ms`
    },
    {
      label: '[BitNet i2] 256x256 (16 KB)',
      p50: `${benchI2Mv.latencyUs.p50.toFixed(1)} µs`,
      heapPerIter: `${benchI2Mv.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `${bitnetRamRatio}x↓ RAM | 0 FMUL | Sparsity=${bitnet.sparsityPct}% | Cos=${cosineSim.toFixed(3)}`
    },
    {
      label: '[Ref FP32] 256x256 (256 KB)',
      p50: `${benchFp32Mv.latencyUs.p50.toFixed(1)} µs`,
      heapPerIter: `${benchFp32Mv.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `65,536 FMULs/call`
    }
  ]);
  console.log(`  SSM O(1) vs KV-Cache (4096 tok): SSM=${ssmContextBytes} B vs KV-Cache=${(singleLayerKvCacheBytes / 1024).toFixed(0)} KB (${ssmContextReduction}x menos RAM!)`);
  console.log(`  Agent Network Sandbox          : Local=${localOk} | Bloqueo default=${netBlockedByDefault} | Post-Consent=${netAllowedAfterConsent} | Auto-Relock=${netRelockedAutomatically}`);
  console.log(`  Gates                          :`, JSON.stringify(report.gates));

  return report;
}

if (require.main === module) {
  runExperiment6();
}

module.exports = { runExperiment6 };
