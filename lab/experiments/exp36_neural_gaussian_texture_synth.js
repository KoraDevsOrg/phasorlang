'use strict';

// ============================================================================
// EXP 36: SINTETIZADOR NEURAL GAUSSIAN SPLAT (.PHN) + TEXTURA TRIPLANAR GPU
//         + MANGA JAPONÉS REFINADO (SCREENTONE 45° + OLAS EN TINTA)
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark } = require('../harness');
const { PhasorNeuralVisualBankZeroGC } = require('../../compiler/phasor_neural_tex_synth');
const { emitCompositionalGlsl300 } = require('../../compiler/phasor_species_composer');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function runExperiment36() {
  console.log('\n==============================================================================================');
  console.log('  EXP 36: SINTETIZADOR NEURAL GAUSSIAN SPLAT (.PHN) + TRIPLANAR GPU + MANGA 45° REFINADO      ');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const phnPath = path.join(rootDir, 'ai', 'models', 'kora_neural_visuals.phn');
  const rawPhn = new Uint8Array(fs.readFileSync(phnPath));

  // 1. Validar carga bit-exacta .PHN (5 modelos fotográficos entrenados de Stanford Dogs + iNaturalist)
  const bank = new PhasorNeuralVisualBankZeroGC();
  const imp = bank.importPhnBinary(rawPhn);
  const reExp = bank.exportPhnBinary();
  let bitExact = rawPhn.length === reExp.length;
  if (bitExact) {
    for (let i = 0; i < rawPhn.length; i++) {
      if (rawPhn[i] !== reExp[i]) { bitExact = false; break; }
    }
  }
  const avgPsnr = bank.models.reduce((s, m) => s + (m.psnrDb || 0), 0) / Math.max(1, bank.models.length);

  // 2. Benchmark Zero-GC de síntesis continua RGBA (64x64)
  const targetModel = bank.models[0];
  const bench = runBenchmark({
    name: 'PhasorNeuralVisualBank synthesizeToRgbaZeroGC (64x64 K=96)',
    fn: () => { bank.synthesizeToRgbaZeroGC(targetModel, 64, 64); },
    warmup: 20,
    iterations: 60
  });
  const p50Ms = bench.latencyUs.p50 / 1000;
  const heapB = bench.memory.heapBytesPerIter;

  // 3. Validar shader GPU con textura neural triplanar (`uNeuralTex`) y Manga 45° refinado
  const glsl = emitCompositionalGlsl300();
  const shaderOk = glsl.includes('uNeuralTex') && glsl.includes('uHasNeuralTex')
    && glsl.includes('rot2(0.785398)') && glsl.includes('inkWave');

  // 4. Recompilar Kora-Omnia + Hub v2 y validar JS + 0 fugas CJS + UI .PHN
  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(')
      && html.includes('PRETRAINED_PHN_B64') && html.includes('btnTrainPhotoPhn') && html.includes('phnPreviewCanvas');
  }

  console.log(`  [Banco .PHN] kora_neural_visuals.phn | ${(rawPhn.length / 1024).toFixed(2)} KB (${imp.count} modelos fotos CC · PSNR prom=${avgPsnr.toFixed(2)} dB) | BitExact=${bitExact}`);
  console.log(`  [Síntesis]   64x64 K=96 Zero-GC      | p50=${p50Ms.toFixed(2)} ms | Heap/render=${heapB.toFixed(1)} B`);
  console.log(`  [GPU+Manga]  Triplanar uNeuralTex    | ShaderOK=${shaderOk} | App Kora-Omnia válida=${appValid}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    phnBankBitExactWithRealPhotos: imp.count >= 5 && bitExact && avgPsnr >= 14.0,
    neuralSynthesisZeroGcFast: heapB <= 1.0 && p50Ms < 25,
    triplanarNeuralAndRefinedMangaShaderOk: shaderOk,
    omniaAppWithPhnToolsValid: appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    modelCount: imp.count,
    phnBytes: rawPhn.length,
    avgPsnrDb: Number(avgPsnr.toFixed(2)),
    synthP50Ms: Number(p50Ms.toFixed(3)),
    synthHeapB: Number(heapB.toFixed(2)),
    gates
  };
}

if (require.main === module) {
  const r = runExperiment36();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment36 };
