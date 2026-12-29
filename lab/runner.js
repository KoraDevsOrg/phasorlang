'use strict';

// ============================================================================
// LAB/RUNNER.JS — Orquestador Oficial del Laboratorio Científico PhasorLang v2
// Uso: node --expose-gc lab/runner.js
// ============================================================================

const { saveJson, appendHistory } = require('./harness');
const { runExperiment1 } = require('./experiments/exp01_zero_gc_runtime');
const { runExperiment2 } = require('./experiments/exp02_continuous_calculus');
const { runExperiment3 } = require('./experiments/exp03_compiler_wasm_vs_js_java');
const { runExperiment4 } = require('./experiments/exp04_phasordb_pqc_p2p');
const { runExperiment5 } = require('./experiments/exp05_gpu_continuous_rendering');
const { runExperiment6 } = require('./experiments/exp06_green_ai_agents');
const { runExperiment7 } = require('./experiments/exp07_text_to_video_avatar');
const { runExperiment8 } = require('./experiments/exp08_robotics_hal_wasm_c99');
const { runExperiment9 } = require('./experiments/exp09_self_hosting_and_ecosystem');
const { runExperiment10 } = require('./experiments/exp10_kora_mind_honesty_eval');
const { runExperiment11 } = require('./experiments/exp11_cpu_ai_optimization');
const { runExperiment12 } = require('./experiments/exp12_phasor_phm_llm');
const { runExperiment13 } = require('./experiments/exp13_phasor_cube_acceleration');
const { runExperiment14 } = require('./experiments/exp14_phasor_voice_learning');
const { runExperiment15 } = require('./experiments/exp15_phasor_ocr');
const { runExperiment16 } = require('./experiments/exp16_phasor_imagination');
const { runExperiment17 } = require('./experiments/exp17_kora_omnia_multimodal');
const { runExperiment18 } = require('./experiments/exp18_kora_brain_evolution');
const { runExperiment19 } = require('./experiments/exp19_physics_grade1_exam');
const { runExperiment20 } = require('./experiments/exp20_physics_grade2_and_real_weights');
const { runExperiment21 } = require('./experiments/exp21_adaptive_multithread_green');
const { runExperiment22 } = require('./experiments/exp22_physics_grade3_planner_router');
const { runExperiment23 } = require('./experiments/exp23_physics_grade4_and_lora_prep');
const { runExperiment24 } = require('./experiments/exp24_sovereign_lora_distillation');
const { runExperiment25 } = require('./experiments/exp25_sovereign_phm_weight_fusion');
const { runExperiment26 } = require('./experiments/exp26_unified_sovereign_15b');
const { runExperiment27 } = require('./experiments/exp27_software_architecture_course');
const { runExperiment28 } = require('./experiments/exp28_software_design_course');
const { runExperiment29 } = require('./experiments/exp29_phasorlang_mastery_course');
const { runExperiment30 } = require('./experiments/exp30_ui_ux_design_course');
const { runExperiment31 } = require('./experiments/exp31_self_dev_terminal_git_bridge');
const { runExperiment32 } = require('./experiments/exp32_self_improvement_refactor');
const { runExperiment33 } = require('./experiments/exp33_math_and_life_sciences_grades');
const { runExperiment34 } = require('./experiments/exp34_compositional_scenes_breeds_styles');
const { runExperiment35 } = require('./experiments/exp35_interactive_scene_editing_and_living_animals');
const { runExperiment36 } = require('./experiments/exp36_neural_gaussian_texture_synth');
const { runExperiment37 } = require('./experiments/exp37_multiphoto_neural_accumulation');
const { runExperiment38 } = require('./experiments/exp38_bio_brain_poses_fractal_sharpness');
const { runExperiment39 } = require('./experiments/exp39_visual_kindergarten_30_species');
const { runExperiment40 } = require('./experiments/exp40_live_story_theater_three_pigs');
const { runExperiment41 } = require('./experiments/exp41_spanish_svo_multi_actor_blow_fx');
const { runExperiment42 } = require('./experiments/exp42_fractal_grooming_primitives');
const { runExperiment43 } = require('./experiments/exp43_organic_anatomy_and_3d_worlds');
const { runExperiment44 } = require('./experiments/exp44_functional_curve_vision');
const { runExperiment45 } = require('./experiments/exp45_realistic_human_and_morse_index');
const { runExperiment46 } = require('./experiments/exp46_multi_human_hands_wedding');
const { runExperiment47 } = require('./experiments/exp47_church_altar_wedding_3d');
const { runExperiment48 } = require('./experiments/exp48_adaptive_skin_lod_and_zoom');

async function main() {
  if (typeof global.gc !== 'function') {
    console.warn('⚠️  Advertencia: Ejecuta con `node --expose-gc lab/runner.js` para mediciones estrictas de Heap/GC.');
  }

  console.log('==============================================================================================');
  console.log('  PHASORLANG v2 / KORA-IR — LABORATORIO CIENTÍFICO DE BENCHMARKS E INVARIANTES ZERO-GC        ');
  console.log('==============================================================================================');

  const exp1 = runExperiment1();
  const exp2 = runExperiment2();
  const exp3 = await runExperiment3();
  const exp4 = runExperiment4();
  const exp5 = runExperiment5();
  const exp6 = runExperiment6();
  const exp7 = runExperiment7();
  const exp8 = await runExperiment8();
  const exp9 = await runExperiment9();
  const exp10 = runExperiment10();
  const exp11 = await runExperiment11();
  const exp12 = await runExperiment12();
  const exp13 = await runExperiment13();
  const exp14 = runExperiment14();
  const exp15 = runExperiment15();
  const exp16 = runExperiment16();
  const exp17 = runExperiment17();
  const exp18 = runExperiment18();
  const exp19 = runExperiment19();
  const exp20 = runExperiment20();
  const exp21 = await runExperiment21();
  const exp22 = runExperiment22();
  const exp23 = runExperiment23();
  const exp24 = await runExperiment24();
  const exp25 = await runExperiment25();
  const exp26 = await runExperiment26();
  const exp27 = runExperiment27();
  const exp28 = runExperiment28();
  const exp29 = runExperiment29();
  const exp30 = runExperiment30();
  const exp31 = runExperiment31();
  const exp32 = await runExperiment32();
  const exp33 = runExperiment33();
  const exp34 = runExperiment34();
  const exp35 = runExperiment35();
  const exp36 = runExperiment36();
  const exp37 = runExperiment37();
  const exp38 = runExperiment38();
  const exp39 = runExperiment39();
  const exp40 = runExperiment40();
  const exp41 = runExperiment41();
  const exp42 = runExperiment42();
  const exp43 = runExperiment43();
  const exp44 = runExperiment44();
  const exp45 = runExperiment45();
  const exp46 = runExperiment46();
  const exp47 = runExperiment47();
  const exp48 = runExperiment48();

  const summary = {
    timestamp: new Date().toISOString(),
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
    experiments: {
      exp01: exp1,
      exp02: exp2,
      exp03: exp3,
      exp04: exp4,
      exp05: exp5,
      exp06: exp6,
      exp07: exp7,
      exp08: exp8,
      exp09: exp9,
      exp10: exp10,
      exp11: exp11,
      exp12: exp12,
      exp13: exp13,
      exp14: exp14,
      exp15: exp15,
      exp16: exp16,
      exp17: exp17,
      exp18: exp18,
      exp19: exp19,
      exp20: exp20,
      exp21: exp21,
      exp22: exp22,
      exp23: exp23,
      exp24: exp24,
      exp25: exp25,
      exp26: exp26,
      exp27: exp27,
      exp28: exp28,
      exp29: exp29,
      exp30: exp30,
      exp31: exp31,
      exp32: exp32,
      exp33: exp33,
      exp34: exp34,
      exp35: exp35,
      exp36: exp36,
      exp37: exp37,
      exp38: exp38,
      exp39: exp39,
      exp40: exp40,
      exp41: exp41,
      exp42: exp42,
      exp43: exp43,
      exp44: exp44,
      exp45: exp45,
      exp46: exp46,
      exp47: exp47,
      exp48: exp48
    },
    allGatesPassed: false
  };

  const gateChecks = [];
  for (const [k, v] of Object.entries(exp1.gates)) gateChecks.push([`exp01.${k}`, v]);
  for (const [k, v] of Object.entries(exp2.gates)) gateChecks.push([`exp02.${k}`, v]);
  for (const [k, v] of Object.entries(exp3.gates)) gateChecks.push([`exp03.${k}`, v]);
  for (const [k, v] of Object.entries(exp4.gates)) gateChecks.push([`exp04.${k}`, v]);
  for (const [k, v] of Object.entries(exp5.gates)) gateChecks.push([`exp05.${k}`, v]);
  for (const [k, v] of Object.entries(exp6.gates)) gateChecks.push([`exp06.${k}`, v]);
  for (const [k, v] of Object.entries(exp7.gates)) gateChecks.push([`exp07.${k}`, v]);
  for (const [k, v] of Object.entries(exp8.gates)) gateChecks.push([`exp08.${k}`, v]);
  for (const [k, v] of Object.entries(exp9.gates)) gateChecks.push([`exp09.${k}`, v]);
  for (const [k, v] of Object.entries(exp10.gates)) gateChecks.push([`exp10.${k}`, v]);
  for (const [k, v] of Object.entries(exp11.gates)) gateChecks.push([`exp11.${k}`, v]);
  for (const [k, v] of Object.entries(exp12.gates)) gateChecks.push([`exp12.${k}`, v]);
  for (const [k, v] of Object.entries(exp13.gates)) gateChecks.push([`exp13.${k}`, v]);
  for (const [k, v] of Object.entries(exp14.gates)) gateChecks.push([`exp14.${k}`, v]);
  for (const [k, v] of Object.entries(exp15.gates)) gateChecks.push([`exp15.${k}`, v]);
  for (const [k, v] of Object.entries(exp16.gates)) gateChecks.push([`exp16.${k}`, v]);
  for (const [k, v] of Object.entries(exp17.gates)) gateChecks.push([`exp17.${k}`, v]);
  for (const [k, v] of Object.entries(exp18.gates)) gateChecks.push([`exp18.${k}`, v]);
  for (const [k, v] of Object.entries(exp19.gates)) gateChecks.push([`exp19.${k}`, v]);
  for (const [k, v] of Object.entries(exp20.gates)) gateChecks.push([`exp20.${k}`, v]);
  for (const [k, v] of Object.entries(exp21.gates)) gateChecks.push([`exp21.${k}`, v]);
  for (const [k, v] of Object.entries(exp22.gates)) gateChecks.push([`exp22.${k}`, v]);
  for (const [k, v] of Object.entries(exp23.gates)) gateChecks.push([`exp23.${k}`, v]);
  for (const [k, v] of Object.entries(exp24.gates)) gateChecks.push([`exp24.${k}`, v]);
  for (const [k, v] of Object.entries(exp25.gates)) gateChecks.push([`exp25.${k}`, v]);
  for (const [k, v] of Object.entries(exp26.gates)) gateChecks.push([`exp26.${k}`, v]);
  for (const [k, v] of Object.entries(exp27.gates)) gateChecks.push([`exp27.${k}`, v]);
  for (const [k, v] of Object.entries(exp28.gates)) gateChecks.push([`exp28.${k}`, v]);
  for (const [k, v] of Object.entries(exp29.gates)) gateChecks.push([`exp29.${k}`, v]);
  for (const [k, v] of Object.entries(exp30.gates)) gateChecks.push([`exp30.${k}`, v]);
  for (const [k, v] of Object.entries(exp31.gates)) gateChecks.push([`exp31.${k}`, v]);
  for (const [k, v] of Object.entries(exp32.gates)) gateChecks.push([`exp32.${k}`, v]);
  for (const [k, v] of Object.entries(exp33.gates)) gateChecks.push([`exp33.${k}`, v]);
  for (const [k, v] of Object.entries(exp34.gates)) gateChecks.push([`exp34.${k}`, v]);
  for (const [k, v] of Object.entries(exp35.gates)) gateChecks.push([`exp35.${k}`, v]);
  for (const [k, v] of Object.entries(exp36.gates)) gateChecks.push([`exp36.${k}`, v]);
  for (const [k, v] of Object.entries(exp37.gates)) gateChecks.push([`exp37.${k}`, v]);
  for (const [k, v] of Object.entries(exp38.gates)) gateChecks.push([`exp38.${k}`, v]);
  for (const [k, v] of Object.entries(exp39.gates)) gateChecks.push([`exp39.${k}`, v]);
  for (const [k, v] of Object.entries(exp40.gates)) gateChecks.push([`exp40.${k}`, v]);
  for (const [k, v] of Object.entries(exp41.gates)) gateChecks.push([`exp41.${k}`, v]);
  for (const [k, v] of Object.entries(exp42.gates)) gateChecks.push([`exp42.${k}`, v]);
  for (const [k, v] of Object.entries(exp43.gates)) gateChecks.push([`exp43.${k}`, v]);
  for (const [k, v] of Object.entries(exp44.gates)) gateChecks.push([`exp44.${k}`, v]);
  for (const [k, v] of Object.entries(exp45.gates)) gateChecks.push([`exp45.${k}`, v]);
  for (const [k, v] of Object.entries(exp46.gates)) gateChecks.push([`exp46.${k}`, v]);
  for (const [k, v] of Object.entries(exp47.gates)) gateChecks.push([`exp47.${k}`, v]);
  for (const [k, v] of Object.entries(exp48.gates)) gateChecks.push([`exp48.${k}`, v]);

  const failed = gateChecks.filter(([, pass]) => !pass);
  summary.allGatesPassed = failed.length === 0;

  saveJson('latest_report.json', summary);
  appendHistory({
    timestamp: summary.timestamp,
    allGatesPassed: summary.allGatesPassed,
    exp01_chronos_p50Us: exp1.workloads['chronos_ide.ph'].v2.p50Us,
    exp01_chronos_heapB: exp1.workloads['chronos_ide.ph'].v2.heapBytesPerIter,
    exp01_runtimeBytes: exp1.runtimeSize.v2Bytes,
    exp01_greenIdleSavingsPct: exp1.greenIdle.energyCycleSavingsPct,
    exp02_gaussian_err: exp2.cases.gaussian_non_elementary.continuousSpectral.maxError,
    exp02_gaussian_evalReduction: exp2.cases.gaussian_non_elementary.improvements.funcEvalReductionFactor,
    exp03_wasm_p50Us: exp3.wasm.p50Us,
    exp03_wasm_bytes: exp3.wasm.binaryBytes,
    exp03_wasm_speedupVsPvm: exp3.comparisons.speedupWasmVsPvm,
    exp03_irCodeReductionPct: exp3.codeSizeOptimization.reductionPct,
    exp04_p2pDeltaBytes: exp4.wireEfficiency.phasorDeltaBytes,
    exp04_bandwidthSavedPct: exp4.wireEfficiency.bandwidthSavedPct,
    exp04_p2pHeapB: exp4.performance.phasorPqcP2P.heapBytesPerTx,
    exp05_maxGpuUniformBytes: exp5.maxGpuActiveUniformBytes,
    exp05_standaloneAppBytes: exp5.standaloneAppBytes,
    exp06_kanParams: exp6.kanVsMlp.kanParams,
    exp06_kanFinalMse: exp6.kanVsMlp.kanFinalMse,
    exp06_bitnetRamReduction: exp6.bitnet158.ramReductionFactor,
    exp06_ssmContextReduction: exp6.ssmVsKvCache.ramReductionFactor,
    exp07_zeroStorageRatioH264: exp7.zeroStorageComparison.compressionRatioVsH264,
    exp07_audioRealTimeFactor: exp7.formantAudioSynth.realTimeSpeedFactor,
    exp08_robotWasmBytes: exp8.wasmBinaryBytes,
    exp08_robotTickP50Us: exp8.performance.wasmTickP50Us,
    exp09_stage1Bytes: exp9.selfHosting.stage1CompilerWasmBytes,
    exp09_stage2Bytes: exp9.selfHosting.stage2HypotWasmBytes,
    exp10_honestyRatePct: exp10.honestyAudit.honestyRatePct,
    exp10_calibratorHeapB: exp10.calibratorZeroGc.heapBytesPerIter,
    exp11_wasmBitnetP50Us: exp11.bitnetOptimization.wasmI2P50Us,
    exp11_speedupVsJsI2: exp11.bitnetOptimization.speedupWasmI2vsJsI2,
    exp11_rls1PassMs: exp11.cpuFastTraining.rls1PassMs,
    exp12_wasmSimdSpeedupVsJs: exp12.matvec1536.speedupSimdVsJs,
    exp12_wasmSimdHeapB: exp12.matvec1536.heapBytesPerIter,
    exp12_live15B_tokPerSec: exp12.live15BModel.tokensPerSec,
    exp13_cube3DSpeedup: exp13.cube3DPhasor.speedupVsDense,
    exp13_cube3DRamReduction: exp13.cube3DPhasor.paramReduction,
    exp13_turbo15B_tokPerSec: exp13.realAudit.turboTokPerSec,
    exp14_adpcmSnrDb: exp14.adpcm4.snrDb,
    exp14_phasorSpecHeapB: exp14.phasorSpectrum.heapB,
    exp15_ocrCleanAcc: exp15.cleanSpanish.accuracy,
    exp15_ocrNoisyAcc: exp15.noisyShadow.accuracy,
    exp15_ocrGlyphHeapB: exp15.glyphKernelZeroGc.heapB,
    exp15_phoBytes: exp15.phoBinary.bytes,
    exp16_phiBytes: exp16.phiBinary.bytes,
    exp16_compressionVsMp4: exp16.phiBinary.compressionRatioMp4,
    exp16_directorHeapB: exp16.directorZeroGc.heapB,
    exp17_visualWaveP50Us: exp17.visualWaves.p50Us,
    exp17_visualWaveHeapB: exp17.visualWaves.heapB,
    exp17_vaultBytes: exp17.vaultBytes,
    exp18_brainKnownAcc: exp18.knownAccuracy,
    exp18_brainSearchP50Us: exp18.searchZeroGc.p50Us,
    exp18_brainSearchHeapB: exp18.searchZeroGc.heapB,
    exp19_physicsG1Theory: exp19.theoryScore,
    exp19_physicsG1Numeric: exp19.numericScore,
    exp19_physicsG1HeapB: exp19.searchZeroGc.heapB,
    exp20_finalLoss: exp20.trainingMetrics.finalLoss,
    exp20_deltaWeightNorm: exp20.trainingMetrics.deltaWeightNorm,
    exp20_g2TheoryScore: exp20.g2TheoryScore,
    exp20_g2NumScore: exp20.g2NumScore,
    exp21_ecoTokPerSec: exp21.ecoTokPerSec,
    exp21_ecoSpeedup: exp21.speedupEco,
    exp21_ecoCpuBudgetPct: exp21.ecoCpuBudgetPct,
    exp22_router10kSpeedup: exp22.router10kSpeedup,
    exp22_router10kRecall: exp22.router10kRecall,
    exp22_g3TheoryScore: exp22.g3TheoryScore,
    exp22_g3NumScore: exp22.g3NumScore,
    exp23_g4TheoryScore: exp23.g4TheoryScore,
    exp23_g4NumScore: exp23.g4NumScore,
    exp23_loraExamples: exp23.loraExamples,
    exp24_phlKB: exp24.phlKB,
    exp24_pplDrop: exp24.pplDrop,
    exp24_top1AfterPct: exp24.top1AfterPct,
    exp25_strategy: exp25.strategy,
    exp25_extraBytes: exp25.extraBytes,
    exp25_ecoTokPerSec: exp25.ecoTokPerSec,
    exp26_unifiedMB: exp26.unifiedMB,
    exp26_neuronsEmbedded: exp26.neuronsEmbedded,
    exp26_ecoTokPerSec: exp26.ecoTokPerSec,
    exp27_arqScore: exp27.arqScore,
    exp27_neuronCount: exp27.neuronCount,
    exp28_disScore: exp28.disScore,
    exp28_neuronCount: exp28.neuronCount,
    exp29_phScore: exp29.phScore,
    exp29_neuronCount: exp29.neuronCount,
    exp30_uxScore: exp30.uxScore,
    exp30_neuronCount: exp30.neuronCount,
    exp31_cliScore: exp31.cliScore,
    exp31_neuronCount: exp31.neuronCount,
    exp32_builderLines: exp32.builderLines,
    exp32_prefillMs: exp32.prefillMs,
    exp32_ecoTokPerSec: exp32.ecoTokPerSec,
    exp33_neuronCount: exp33.neuronCount,
    exp33_mathScore: exp33.mathScore,
    exp33_lifeScore: exp33.lifeScore,
    exp34_breedCount: exp34.breedCount,
    exp34_trainedRealPhotos: exp34.trainedRealPhotos,
    exp34_phsBytes: exp34.phsBytes,
    exp35_livingAnimalOk: exp35.livingAnimalOk,
    exp36_modelCount: exp36.modelCount,
    exp36_phnBytes: exp36.phnBytes,
    exp36_avgPsnrDb: exp36.avgPsnrDb,
    exp37_realAvgPsnrDb: exp37.realAvgPsnrDb,
    exp37_psnr3Photos: exp37.psnr3Photos,
    exp38_ssmP50Us: exp38.ssmP50Us,
    exp38_ssmHeapB: exp38.ssmHeapB,
    exp39_speciesCount: exp39.speciesCount,
    exp39_classifyP50Us: exp39.classifyP50Us,
    exp40_storyScenes: exp40.storyScenes,
    exp41_neuronCount: exp41.neuronCount,
    exp41_espScore: exp41.espScore,
    exp42_glslLines: exp42.glslLines,
    exp42_compileP50Us: exp42.compileP50Us,
    exp43_glslLines: exp43.metrics.glslLines,
    exp43_avgComposeUs: exp43.metrics.avgComposeUs,
    exp44_phcPsnrDb: exp44.metrics.phcPsnrDb,
    exp44_psnrGainDb: exp44.metrics.psnrGainDb,
    exp44_edgeFidelityPct: exp44.metrics.edgeFidelityPct,
    exp45_phxBytes: exp45.metrics.phxBytes,
    exp45_decodeUs: exp45.metrics.decodeUs,
    exp46_glslLines: exp46.metrics.glslLines,
    exp47_glslLines: exp47.metrics.glslLines,
    exp48_interGlslBytes: exp48.metrics.interGlslBytes
  });

  console.log('\n==============================================================================================');
  console.log(`  VEREDICTO DEL LABORATORIO: ${summary.allGatesPassed ? '✅ TODOS LOS GATES APROBADOS' : '❌ GATES FALLIDOS: ' + failed.map(f => f[0]).join(', ')}`);
  console.log('==============================================================================================');

  if (!summary.allGatesPassed) {
    process.exitCode = 1;
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
