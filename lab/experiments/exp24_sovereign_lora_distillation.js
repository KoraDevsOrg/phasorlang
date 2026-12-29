'use strict';

// ============================================================================
// EXP 24: DESTILACIÓN SOBERANA REAL PHASOR-LoRA (.PHL) EN CPU LOCAL (🌿 ECO)
//         0 Python · 0 PyTorch · 0 GPU · 0 Servidores · 0.0 B Heap Inferencia
//
// Audita científicamente:
//   1. Destilación real de `ai/models/kora_mind_0.5b_es.phm` con Mini-Batch
//      AdamW + Cross-Entropy exacto sobre los 97,124 tokens en modo 🌿 Eco
//      (≤25% CPU) -> genera `ai/models/kora_sovereign_0.5b.phl` (< 600 KB).
//   2. Caída drástica real de Pérdida y Perplejidad (PPL > 10x↓, Top-1 > 75%).
//   3. Generación real token-a-token ANTES vs DESPUÉS separando el modelo base
//      genérico hacia la identidad/premisas de PhasorLang v2 sin perder el
//      español general ("8 planetas").
//   4. Round-trip binario bit-exacto `.PHL` ("PHL1") + inferencia Zero-GC
//      (`applyLogitDeltaZeroGC`: 0.0 B Heap, < 0.25 ms/token).
//   5. App `dist/kora_omnia_agent.html` compilada con botón `.PHL LoRA` y 0 fugas.
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark } = require('../harness');
const { PhasorLoraAdapterZeroGC } = require('../../compiler/phasor_lora_distiller');
const { runSovereignDistillation } = require('../../tools/distill_phasor_lora');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

async function runExperiment24() {
  console.log('\n==============================================================================================');
  console.log('  EXP 24: DESTILACIÓN SOBERANA PHASOR-LoRA (.PHL) EN CPU (🌿 ECO · 0 PYTHON · 0 GPU)');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const phlPath = path.join(rootDir, 'ai', 'models', 'kora_sovereign_0.5b.phl');

  // 1. Destilación real sobre kora_mind_0.5b_es.phm en modo 🌿 Ecológico
  const res = await runSovereignDistillation({
    powerMode: 'eco',
    rank: 32,
    epochs: 36,
    batchSize: 32,
    lr: 0.01,
    weightDecay: 0.02,
    maxExtra: 6,
    maxAnswerTokens: 32,
    outPath: phlPath,
    silent: true
  });

  const m = res.metrics;
  const pplDrop = m.initialPpl / Math.max(1e-6, m.finalPpl);

  // 2. Verificar round-trip bit-exacto del archivo binario `.PHL` ("PHL1")
  const diskBytes = new Uint8Array(fs.readFileSync(phlPath));
  const reloaded = PhasorLoraAdapterZeroGC.importPhlBinary(diskBytes);
  let maxDiff = 0;
  for (let i = 0; i < res.adapter.B.length; i++) {
    const d = Math.abs(res.adapter.B[i] - reloaded.B[i]);
    if (d > maxDiff) maxDiff = d;
  }

  // 3. Auditar Zero-GC y latencia de `applyLogitDeltaZeroGC` en ruta crítica de inferencia
  const xbDummy = new Float32Array(reloaded.dim);
  for (let i = 0; i < xbDummy.length; i++) xbDummy[i] = Math.sin(i * 0.17) * 0.3;
  const logitsDummy = new Float32Array(97124);
  const sink = new Int32Array(1);
  const logitsI32 = new Int32Array(logitsDummy.buffer);
  const BATCH = 20;
  const benchLora = runBenchmark({
    name: 'Phasor-LoRA applyLogitDeltaZeroGC (r=32 Zero-GC)',
    fn: () => {
      for (let i = 0; i < BATCH; i++) reloaded.applyLogitDeltaZeroGC(xbDummy, logitsDummy);
      sink[0] = logitsI32[reloaded.vocabIds[0]];
    },
    warmup: 200,
    iterations: 600
  });
  const loraP50Us = benchLora.latencyUs.p50 / BATCH;
  const loraHeapB = benchLora.memory.heapBytesPerIter / BATCH;

  // 4. Compilar y validar Kora-Omnia + Hub v2 con soporte `.PHL`
  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(') && html.includes('btnLoadPhl');
  }
  const appBytes = appBuilt.bytes || fs.statSync(appBuilt.outPath).size;

  const sovereignImproved = /kora-ir|zero-gc|soa|wasm|soberan|ecologic/i.test(res.afterPhasor);
  const generalPreserved = /8|ocho/i.test(res.afterGeneral) && /planeta/i.test(res.afterGeneral);

  console.log(`  [Destilación] AdamW (${m.epochs} ép., ${m.adamSteps} pasos) | Loss: ${m.initialLoss} -> ${m.finalLoss} | PPL: ${m.initialPpl} -> ${m.finalPpl} (${pplDrop.toFixed(1)}x↓)`);
  console.log(`  [Precisión]   ${m.samples} tokens reales      | Top-1: ${m.top1BeforePct}% -> ${m.top1AfterPct}% | Train=${m.trainMs} ms | ${m.paramCount} params`);
  console.log(`  [Archivo PHL] kora_sovereign_0.5b.phl | ${(res.phlBytes / 1024).toFixed(1)} KB | BitExact=${maxDiff.toExponential(1)} | Infer=${loraP50Us.toFixed(1)} µs | Heap=${loraHeapB.toFixed(1)} B`);
  console.log(`  [ANTES]       "${res.beforePhasor.replace(/\n/g, ' ').slice(0, 92)}"`);
  console.log(`  [DESPUÉS]     "${res.afterPhasor.replace(/\n/g, ' ').slice(0, 92)}"`);
  console.log(`  [General ES]  "${res.afterGeneral.replace(/\n/g, ' ').slice(0, 72)}" (${res.tokPerSec} tok/s)`);
  console.log('----------------------------------------------------------------------------------------------');
  console.log(`  App Kora-Omnia .PHL  : dist/kora_omnia_agent.html (${(appBytes / 1024).toFixed(1)} KB, JS válido=${appValid})`);

  const gates = {
    realLossAndPerplexityCollapsed: m.finalLoss < m.initialLoss * 0.35 && pplDrop >= 10.0 && m.top1AfterPct >= 75.0,
    phlBinaryCompactAndBitExact: fs.existsSync(phlPath) && res.phlBytes < 600 * 1024 && maxDiff === 0,
    sovereignGenerationImprovedAndGeneralKept: sovereignImproved && generalPreserved,
    loraInferenceZeroGcAndFast: loraHeapB <= 1.0 && loraP50Us < 250,
    omniaAppWithPhlLoaderValid: appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    phlKB: Number((res.phlBytes / 1024).toFixed(1)),
    initialLoss: m.initialLoss,
    finalLoss: m.finalLoss,
    pplDrop: Number(pplDrop.toFixed(2)),
    top1AfterPct: m.top1AfterPct,
    loraP50Us: Number(loraP50Us.toFixed(2)),
    loraHeapB: Number(loraHeapB.toFixed(2)),
    tokPerSec: res.tokPerSec,
    gates
  };
}

if (require.main === module) {
  runExperiment24().then(r => {
    if (!Object.values(r.gates).every(Boolean)) process.exit(1);
  }).catch(err => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { runExperiment24 };
