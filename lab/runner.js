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
const { runExperiment49 } = require('./experiments/exp49_pig_and_wolf_sculpture');
const { runExperiment50 } = require('./experiments/exp50_drawing_academy_5_seasons');
const { runExperiment51 } = require('./experiments/exp51_learned_drawing_recall');
const { runExperiment52 } = require('./experiments/exp52_living_drawing_3d_expressions');
const { runExperiment53 } = require('./experiments/exp53_free_pan_camera_and_clean_face');
const { runExperiment54 } = require('./experiments/exp54_image_to_3d_volume');
const { runExperiment55 } = require('./experiments/exp55_3d_sculpting_6_seasons_floodfill');
const { runExperiment56 } = require('./experiments/exp56_sculptor_tutorial_dualview_3d');
const { runExperiment57 } = require('./experiments/exp57_global_ai_benchmark_2026');
const { runExperiment58 } = require('./experiments/exp58_logic_iq_multilobe_validator');
const { runExperiment59 } = require('./experiments/exp59_social_chemistry_brain_training');
const { runExperiment60 } = require('./experiments/exp60_symbolic_math_algebra_lobe');
const { runExperiment61 } = require('./experiments/exp61_general_culture_and_gastronomy');
const { runExperiment62 } = require('./experiments/exp62_creativity_crossdomain_and_3d_critic');
const { runExperiment63 } = require('./experiments/exp63_global_workspace_reflection');
const { runExperiment64 } = require('./experiments/exp64_conversational_anaphora_memory');
const { runExperiment65 } = require('./experiments/exp65_episodic_thread_topic_memory');
const { runExperiment66 } = require('./experiments/exp66_deep_reasoning_and_unbounded_phm');
const { runExperiment67 } = require('./experiments/exp67_autonomous_agentic_discovery_lab');
const { runExperiment68 } = require('./experiments/exp68_universal_custom_agentic_lab');
const { runExperiment69 } = require('./experiments/exp69_formal_theorem_prover_kernel');
const { runExperiment70 } = require('./experiments/exp70_autoformalizer_and_active_pvsnp_attack');
const { runExperiment71 } = require('./experiments/exp71_unified_cognitive_pipeline');
const { runExperiment72 } = require('./experiments/exp72_salto1_memory_consolidation_and_sharded_phm');
const { runExperiment73 } = require('./experiments/exp73_salto2_robotics_pid_ik_c99');
const { runExperiment74 } = require('./experiments/exp74_salto3_procedural_cinema_webm');
const { runExperiment75 } = require('./experiments/exp75_dragon_fire_mountain_village_3d');
const { runExperiment76 } = require('./experiments/exp76_chat_distiller_gemini_notebooklm_phb');
const { runExperiment77 } = require('./experiments/exp77_self_manipulation_and_code_audit');
const { runExperiment78 } = require('./experiments/exp78_kora_self_proposed_upgrades');
const { runExperiment79 } = require('./experiments/exp79_movie_props_and_sets_3d');
const { runExperiment80 } = require('./experiments/exp80_creative_writer_jokes_stories_length');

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
  const exp49 = runExperiment49();
  const exp50 = runExperiment50();
  const exp51 = runExperiment51();
  const exp52 = runExperiment52();
  const exp53 = runExperiment53();
  const exp54 = runExperiment54();
  const exp55 = runExperiment55();
  const exp56 = runExperiment56();
  const exp57 = runExperiment57();
  const exp58 = runExperiment58();
  const exp59 = runExperiment59();
  const exp60 = runExperiment60();
  const exp61 = runExperiment61();
  const exp62 = runExperiment62();
  const exp63 = runExperiment63();
  const exp64 = runExperiment64();
  const exp65 = runExperiment65();
  const exp66 = runExperiment66();
  const exp67 = runExperiment67();
  const exp68 = runExperiment68();
  const exp69 = runExperiment69();
  const exp70 = runExperiment70();
  const exp71 = runExperiment71();
  const exp72 = runExperiment72();
  const exp73 = runExperiment73();
  const exp74 = runExperiment74();
  const exp75 = runExperiment75();
  const exp76 = runExperiment76();
  const exp77 = runExperiment77();
  const exp78 = runExperiment78();
  const exp79 = runExperiment79();
  const exp80 = runExperiment80();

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
      exp48: exp48,
      exp49: exp49,
      exp50: exp50,
      exp51: exp51,
      exp52: exp52,
      exp53: exp53,
      exp54: exp54,
      exp55: exp55,
      exp56: exp56,
      exp57: exp57,
      exp58: exp58,
      exp59: exp59,
      exp60: exp60,
      exp61: exp61,
      exp62: exp62,
      exp63: exp63,
      exp64: exp64,
      exp65: exp65,
      exp66: exp66,
      exp67: exp67,
      exp68: exp68,
      exp69: exp69,
      exp70: exp70,
      exp71: exp71,
      exp72: exp72,
      exp73: exp73,
      exp74: exp74,
      exp75: exp75,
      exp76: exp76,
      exp77: exp77,
      exp78: exp78,
      exp79: exp79,
      exp80: exp80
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
  for (const [k, v] of Object.entries(exp49.gates)) gateChecks.push([`exp49.${k}`, v]);
  for (const [k, v] of Object.entries(exp50.gates)) gateChecks.push([`exp50.${k}`, v]);
  for (const [k, v] of Object.entries(exp51.gates)) gateChecks.push([`exp51.${k}`, v]);
  for (const [k, v] of Object.entries(exp52.gates)) gateChecks.push([`exp52.${k}`, v]);
  for (const [k, v] of Object.entries(exp53.gates)) gateChecks.push([`exp53.${k}`, v]);
  for (const [k, v] of Object.entries(exp54.gates)) gateChecks.push([`exp54.${k}`, v]);
  for (const [k, v] of Object.entries(exp55.gates)) gateChecks.push([`exp55.${k}`, v]);
  for (const [k, v] of Object.entries(exp56.gates)) gateChecks.push([`exp56.${k}`, v]);
  for (const [k, v] of Object.entries(exp57.gates)) gateChecks.push([`exp57.${k}`, v]);
  for (const [k, v] of Object.entries(exp58.gates)) gateChecks.push([`exp58.${k}`, v]);
  for (const [k, v] of Object.entries(exp59.gates)) gateChecks.push([`exp59.${k}`, v]);
  for (const [k, v] of Object.entries(exp60.gates)) gateChecks.push([`exp60.${k}`, v]);
  for (const [k, v] of Object.entries(exp61.gates)) gateChecks.push([`exp61.${k}`, v]);
  for (const [k, v] of Object.entries(exp62.gates)) gateChecks.push([`exp62.${k}`, v]);
  for (const [k, v] of Object.entries(exp63.gates)) gateChecks.push([`exp63.${k}`, v]);
  for (const [k, v] of Object.entries(exp64.gates)) gateChecks.push([`exp64.${k}`, v]);
  for (const [k, v] of Object.entries(exp65.gates)) gateChecks.push([`exp65.${k}`, v]);
  for (const [k, v] of Object.entries(exp66.gates)) gateChecks.push([`exp66.${k}`, v]);
  for (const [k, v] of Object.entries(exp67.gates)) gateChecks.push([`exp67.${k}`, v]);
  for (const [k, v] of Object.entries(exp68.gates)) gateChecks.push([`exp68.${k}`, v]);
  for (const [k, v] of Object.entries(exp69.gates)) gateChecks.push([`exp69.${k}`, v]);
  for (const [k, v] of Object.entries(exp70.gates)) gateChecks.push([`exp70.${k}`, v]);
  for (const [k, v] of Object.entries(exp71.gates)) gateChecks.push([`exp71.${k}`, v]);
  for (const [k, v] of Object.entries(exp72.gates)) gateChecks.push([`exp72.${k}`, v]);
  for (const [k, v] of Object.entries(exp73.gates)) gateChecks.push([`exp73.${k}`, v]);
  for (const [k, v] of Object.entries(exp74.gates)) gateChecks.push([`exp74.${k}`, v]);
  for (const [k, v] of Object.entries(exp75.gates)) gateChecks.push([`exp75.${k}`, v]);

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
    exp48_interGlslBytes: exp48.metrics.interGlslBytes,
    exp49_compGlslLines: exp49.metrics.compGlslLines,
    exp50_t1OverallPct: exp50.metrics.t1OverallPct,
    exp50_t5OverallPct: exp50.metrics.t5OverallPct,
    exp51_recalledOverallPct: exp51.metrics.recalledOverallPct,
    exp52_exprPass: exp52.pass,
    exp53_freePanPass: exp53.pass,
    exp54_volBuildMs: exp54.metrics.buildMs,
    exp54_glslBytes: exp54.metrics.glslBytes,
    exp55_whiteChestAlpha: exp55.metrics.whiteChestAlpha,
    exp55_t6Overall3dPct: exp55.metrics.t6Overall3dPct,
    exp56_backCenterRed: exp56.metrics.backCenterRed,
    exp57_mathPct: exp57.metrics.scores.matematicasPct,
    exp57_socialesPct: exp57.metrics.scores.socialesPct,
    exp57_logicaPct: exp57.metrics.scores.razonamientoLogicoPct,
    exp58_logicAccuracyPct: exp58.metrics.accuracyPct,
    exp58_avgSolveUs: exp58.metrics.avgSolveUs,
    exp59_neuronCount: exp59.metrics.neuronCount,
    exp59_socialPct: exp59.metrics.socialPct,
    exp59_chemPct: exp59.metrics.chemPct,
    exp60_symbolicMathPct: exp60.metrics.accuracyPct,
    exp60_avgSolveUs: exp60.metrics.avgSolveUs,
    exp61_neuronCount: exp61.metrics.neuronCount,
    exp61_culturePct: exp61.metrics.culturePct,
    exp61_gastroPct: exp61.metrics.gastroPct,
    exp62_evolvedBridgeKg: exp62.metrics.evolvedLoadKg,
    exp62_criticAfterPct: exp62.metrics.criticAfterPct,
    exp63_avgCoherencePct: exp63.metrics.avgCoherencePct,
    exp63_maxTotalMs: exp63.metrics.maxTotalMs,
    exp64_anaphoraPass: exp64.pass,
    exp65_episodicMemoryPass: exp65.pass,
    exp66_deepReasoningPass: exp66.pass,
    exp67_infScore: exp67.metrics.infScore,
    exp67_throughputPerSec: exp67.metrics.throughputPerSec,
    exp68_dataScore: exp68.metrics.dataScore,
    exp68_bellScore: exp68.metrics.bellScore,
    exp69_provedPass: exp69.metrics.provedPass,
    exp69_refutedPass: exp69.metrics.refutedPass,
    exp70_3satSpeedup: exp70.metrics.speedup,
    exp70_3satSpeedup24: exp70.metrics.speedup24,
    exp71_pipelineMs: exp71.metrics.pvsnpTotalMs,
    exp71_pipelinePass: exp71.pass,
    exp72_salto1Pass: exp72.pass,
    exp73_roboticsPidScore: exp73.metrics.pidScore,
    exp73_fkErrorM: exp73.metrics.fkErrorM,
    exp74_cinemaEval10kMs: exp74.metrics.eval10kMs,
    exp75_dragonGlslLines: exp75.metrics.glslLines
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
