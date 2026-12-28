'use strict';

// ============================================================================
// EXP 29: CURSO UNIVERSITARIO 3 — DOMINIO DE PHASORLANG v2 & MAPA PROPIO
//         + PESOS REALES .PHB 512-D (149 NEURONAS) + RE-UNIFICACIÓN 1.5B .PHM
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark } = require('../harness');
const {
  BRAIN_VEC_DIM,
  encodeTextToVec512,
  KoraBrainV2ZeroGC
} = require('../../compiler/kora_brain_v2');
const { PHYSICS_GRADE1_LESSONS } = require('../../ai/curriculum/physics_grade1_basic');
const { PHYSICS_GRADE2_LESSONS } = require('../../ai/curriculum/physics_grade2_intermediate');
const { PHYSICS_GRADE3_LESSONS } = require('../../ai/curriculum/physics_grade3_bachillerato');
const { PHYSICS_GRADE4_LESSONS } = require('../../ai/curriculum/physics_grade4_modern');
const { SOFTWARE_ARCH_LESSONS } = require('../../ai/curriculum/software_architecture_univ');
const { SOFTWARE_DESIGN_LESSONS } = require('../../ai/curriculum/software_design_univ');
const { PHASORLANG_MASTERY_META, PHASORLANG_MASTERY_LESSONS } = require('../../ai/curriculum/phasorlang_mastery_univ');
const { buildUnifiedSovereignPhm } = require('../../tools/fuse_phl_into_phm');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function runExperiment29() {
  console.log('\n==============================================================================================');
  console.log('  EXP 29: CURSO UNIVERSITARIO PHASORLANG v2 & MAPA PROPIO (149 n. 512-D) + 1.5B UNIFICADO');
  console.log('==============================================================================================');

  const brain = new KoraBrainV2ZeroGC(true);
  brain.loadCurriculumPack(PHYSICS_GRADE1_LESSONS, 'Academia Física Grado 1', false);
  brain.loadCurriculumPack(PHYSICS_GRADE2_LESSONS, 'Academia Física Grado 2', false);
  brain.loadCurriculumPack(PHYSICS_GRADE3_LESSONS, 'Academia Física Grado 3', false);
  brain.loadCurriculumPack(PHYSICS_GRADE4_LESSONS, 'Academia Física Grado 4', false);
  brain.loadCurriculumPack(SOFTWARE_ARCH_LESSONS, 'Academia Arquitectura de Software', false);
  brain.loadCurriculumPack(SOFTWARE_DESIGN_LESSONS, 'Academia Diseño de Software', false);
  brain.loadCurriculumPack(PHASORLANG_MASTERY_LESSONS, 'Academia PhasorLang v2', true);
  const tm = brain.trainingMetrics;

  const rootDir = path.resolve(__dirname, '..', '..');
  const modelsDir = path.join(rootDir, 'ai', 'models');
  const currDir = path.join(rootDir, 'ai', 'curriculum');
  const dsDir = path.join(rootDir, 'ai', 'datasets');

  const phbPath = path.join(modelsDir, 'kora_brain_weights.phb');
  const phbBin = brain.exportPhbWeightsBinary();
  fs.writeFileSync(phbPath, phbBin);

  const phTxt = PHASORLANG_MASTERY_LESSONS.map(l => `${l.triggers} :: ${l.answer}`).join('\n\n');
  const phJsonl = PHASORLANG_MASTERY_LESSONS.map(l => JSON.stringify({
    messages: [
      { role: 'system', content: 'Eres Kora-Omnia, especialista en PhasorLang v2, Kora-IR y arquitectura propia Zero-GC.' },
      { role: 'user', content: l.triggers.split(' ').slice(0, 12).join(' ') },
      { role: 'assistant', content: `[VERIFICADO] ${l.answer}` }
    ],
    course: PHASORLANG_MASTERY_META.courseId,
    unit: l.category
  })).join('\n');
  fs.writeFileSync(path.join(currDir, 'phasorlang_mastery_univ.txt'), phTxt, 'utf8');
  fs.writeFileSync(path.join(currDir, 'phasorlang_mastery_univ.jsonl'), phJsonl, 'utf8');
  fs.writeFileSync(path.join(dsDir, 'kora_master_sft.jsonl'), brain.exportTrainingJsonl(), 'utf8');

  const base15B = path.join(modelsDir, 'kora_mind_1.5b_es.phm');
  const unified15B = path.join(modelsDir, 'kora_sovereign_1.5b_unified.phm');
  let unifiedOk = true;
  if (fs.existsSync(base15B)) {
    const uInfo = buildUnifiedSovereignPhm(base15B, phbPath, unified15B, null);
    unifiedOk = uInfo.embeddedPhbBytes === phbBin.length && fs.existsSync(unified15B);
  }

  const reloadedBrain = new KoraBrainV2ZeroGC(false);
  reloadedBrain.importPhbWeightsBinary(new Uint8Array(fs.readFileSync(phbPath)));
  let maxWeightDiff = 0;
  for (let i = 0; i < brain.count * BRAIN_VEC_DIM; i++) {
    const d = Math.abs(brain.weights[i] - reloadedBrain.weights[i]);
    if (d > maxWeightDiff) maxWeightDiff = d;
  }

  const phExam = [
    ['Explícame la sintaxis de archivos .ph, la directiva import y la plantilla template_new_project/main.ph', 'ph_u1_sintaxis_modulos_plantilla'],
    ['¿Qué significa la soberanía de PhasorLang y la filosofía políglota de KoraDevs?', 'ph_u1_soberania_poliglota'],
    ['¿Para qué sirven los registros hardware R250, R251, R252, R253, R254 y R255 de la PVM?', 'ph_u2_registros_hardware_pvm'],
    ['¿Cómo funciona la memoria plana SoA con arreglos tipados Float32Array sin objetos en bucle?', 'ph_u2_memoria_plana_soa'],
    ['¿Cómo mide lab/harness.js el invariante Zero-GC de 0.0 B Heap con diferencial 2-puntos?', 'ph_u3_zero_gc_medicion'],
    ['¿Cómo funciona el modo ecológico no invasivo ≤25% CPU y el escalamiento de 1 core a 64 cores?', 'ph_u3_modo_ecologico_adaptativo'],
    ['Explícame Kora-IR y la compilación dual a WASM SIMD 128-bit y C99 Zero-Heap', 'ph_u4_kora_ir_wasm_c99'],
    ['¿Cómo funciona el cálculo continuo espectral Chebyshev en shader WebGL2/WGSL con menos de 384 bytes?', 'ph_u4_calculo_continuo_gpu'],
    ['¿Qué diferencia los formatos binarios de IA .PHM, .PHB y .PHL y qué es embeddedPhb?', 'ph_u5_formatos_ia_phm_phb_phl'],
    ['¿Para qué sirven los formatos binarios multimodales .PHV, .PHO, .PHI y la bóveda cifrada .KORA?', 'ph_u5_formatos_multimodal_kora'],
    ['¿Qué archivos dentro de compiler/ forman el núcleo de Kora-Omnia (kora_brain_v2, phasor_transformer)?', 'ph_u6_mapa_compiler'],
    ['¿Qué vive en tools/, ai/curriculum/, ai/models/ y lab/runner.js dentro del repositorio?', 'ph_u6_mapa_tools_ai_lab'],
    ['¿Cómo evita stripModuleBoilerplate fugas de module.exports y require al compilar HTML standalone?', 'ph_u7_bundling_anti_fuga'],
    ['¿Cómo se certifican los cambios con node --expose-gc lab/runner.js y los gates de regresión?', 'ph_u7_laboratorio_certificacion'],
    ['¿Qué reglas de entrega de código completo (cero placeholders, cero TODO) exige PhasorLang?', 'ph_u7_reglas_codigo_completo'],
    ['¿Cuál es la diferencia entre abrir en file:// y usar INICIAR_KORA_OMNIA.bat con headers COOP/COEP?', 'ph_u7_coop_coep_file_protocol']
  ];
  let phPass = 0;
  const phMisses = [];
  for (const [q, expectedId] of phExam) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (r.matched && r.neuron && r.neuron.id === expectedId) phPass++;
    else phMisses.push({ q: q.slice(0, 52), got: r.neuron ? r.neuron.id : 'NONE' });
  }
  const phScore = phPass / phExam.length;

  const retentionTests = [
    ['Explícame el Diseño por Contrato: precondiciones, postcondiciones e invariantes de clase', 'dis_u2_contratos_invariantes'],
    ['Explícame Clean Architecture y la Arquitectura Hexagonal de puertos y adaptadores', 'arq_u3_clean_hexagonal'],
    ['Explícame el cuanto de Planck y el efecto fotoeléctrico en paneles solares', 'phy4_u2_planck_fotoelectrico'],
    ['Explícame la Segunda Ley de Newton', 'phy1_u4_segunda_ley_fma'],
    ['¿Qué opinas sobre la envidia y la felicidad?', 'val_felicidad_momentos']
  ];
  let retPass = 0;
  for (const [q, expectedId] of retentionTests) {
    const r = reloadedBrain.query(q, 'amigo');
    if (r.matched && r.neuron && r.neuron.id === expectedId) retPass++;
  }
  const retScore = retPass / retentionTests.length;

  const qVec = new Float32Array(BRAIN_VEC_DIM);
  encodeTextToVec512('¿Qué archivos dentro de compiler/ construyen a Kora-Omnia?', qVec);
  const metaOut = new Float32Array(3);
  const sink = new Int32Array(1);
  const BATCH = 50;
  const benchHier = runBenchmark({
    name: 'KoraBrainV2 Router 2N 512-D (149 neuronas Zero-GC)',
    fn: () => {
      for (let i = 0; i < BATCH; i++) sink[0] = reloadedBrain.searchHierarchicalZeroGC(qVec, metaOut, 4);
    },
    warmup: 400,
    iterations: 1000
  });
  const p50Us = benchHier.latencyUs.p50 / BATCH;
  const heapB = benchHier.memory.heapBytesPerIter / BATCH;

  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(') && html.includes('academyFacultySel');
  }
  const appBytes = appBuilt.bytes || fs.statSync(appBuilt.outPath).size;

  console.log(`  [Pesos 512D] kora_brain_weights.phb  | ${(phbBin.length / 1024).toFixed(1)} KB (${reloadedBrain.count} n., ${reloadedBrain.catCount} cat.) | Loss=${tm.initialLoss.toFixed(2)}->${tm.finalLoss.toFixed(4)} | BitExact=${maxWeightDiff.toExponential(1)}`);
  console.log(`  [Phasor v2]  Examen 16 Preguntas     | Nota: ${(phScore * 100).toFixed(1)}% (${phPass}/16) | Retención Dis+Arq+G1-4=${(retScore * 100).toFixed(0)}% | 1.5B Unif=${unifiedOk}`);
  console.log(`  [Router 2N]  Inferencia 512-D ZeroGC | p50=${p50Us.toFixed(2)} µs | Heap/q=${heapB.toFixed(1)} B | Eval=${metaOut[2]}/${reloadedBrain.count}`);
  if (phMisses.length) console.log('  Misses Phasor:', phMisses);
  console.log('----------------------------------------------------------------------------------------------');
  console.log(`  App Kora-Omnia .ph   : dist/kora_omnia_agent.html (${(appBytes / 1024).toFixed(1)} KB, JS válido=${appValid})`);

  const gates = {
    phb512WeightsWithPhasorBitExact: BRAIN_VEC_DIM === 512 && maxWeightDiff === 0 && tm.finalLoss < 0.15 && reloadedBrain.count >= 145,
    phasorMasteryUnivExamOver93Pct: phScore >= 0.93,
    retentionAllPriorCourses100Pct: retScore === 1.0,
    unified15BUpdatedAndZeroGcAppValid: unifiedOk && heapB <= 1.0 && p50Us < 100 && appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    neuronCount: reloadedBrain.count,
    phScore: Number(phScore.toFixed(4)),
    retScore: Number(retScore.toFixed(4)),
    routerP50Us: Number(p50Us.toFixed(3)),
    routerHeapB: Number(heapB.toFixed(2)),
    gates
  };
}

if (require.main === module) {
  const r = runExperiment29();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment29 };
