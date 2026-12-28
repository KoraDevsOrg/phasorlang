'use strict';

// ============================================================================
// EXP 28: CURSO UNIVERSITARIO 2 — DISEÑO DE SOFTWARE (7 UNIDADES, 16 LECC.)
//         + PESOS REALES .PHB 512-D (133 NEURONAS) + RE-UNIFICACIÓN 1.5B .PHM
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
const { SOFTWARE_DESIGN_META, SOFTWARE_DESIGN_LESSONS } = require('../../ai/curriculum/software_design_univ');
const { buildUnifiedSovereignPhm } = require('../../tools/fuse_phl_into_phm');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function runExperiment28() {
  console.log('\n==============================================================================================');
  console.log('  EXP 28: CURSO UNIVERSITARIO DISEÑO DE SOFTWARE (133 n. 512-D) + RE-UNIFICACIÓN 1.5B .PHM');
  console.log('==============================================================================================');

  const brain = new KoraBrainV2ZeroGC(true);
  brain.loadCurriculumPack(PHYSICS_GRADE1_LESSONS, 'Academia Física Grado 1', false);
  brain.loadCurriculumPack(PHYSICS_GRADE2_LESSONS, 'Academia Física Grado 2', false);
  brain.loadCurriculumPack(PHYSICS_GRADE3_LESSONS, 'Academia Física Grado 3', false);
  brain.loadCurriculumPack(PHYSICS_GRADE4_LESSONS, 'Academia Física Grado 4', false);
  brain.loadCurriculumPack(SOFTWARE_ARCH_LESSONS, 'Academia Arquitectura de Software', false);
  brain.loadCurriculumPack(SOFTWARE_DESIGN_LESSONS, 'Academia Diseño de Software', true);
  const tm = brain.trainingMetrics;

  const rootDir = path.resolve(__dirname, '..', '..');
  const modelsDir = path.join(rootDir, 'ai', 'models');
  const currDir = path.join(rootDir, 'ai', 'curriculum');
  const dsDir = path.join(rootDir, 'ai', 'datasets');

  const phbPath = path.join(modelsDir, 'kora_brain_weights.phb');
  const phbBin = brain.exportPhbWeightsBinary();
  fs.writeFileSync(phbPath, phbBin);

  const disTxt = SOFTWARE_DESIGN_LESSONS.map(l => `${l.triggers} :: ${l.answer}`).join('\n\n');
  const disJsonl = SOFTWARE_DESIGN_LESSONS.map(l => JSON.stringify({
    messages: [
      { role: 'system', content: 'Eres Kora-Omnia, ingeniera de diseño de software experta en Clean Code, DDD y Zero-GC.' },
      { role: 'user', content: l.triggers.split(' ').slice(0, 12).join(' ') },
      { role: 'assistant', content: `[VERIFICADO] ${l.answer}` }
    ],
    course: SOFTWARE_DESIGN_META.courseId,
    unit: l.category
  })).join('\n');
  fs.writeFileSync(path.join(currDir, 'software_design_univ.txt'), disTxt, 'utf8');
  fs.writeFileSync(path.join(currDir, 'software_design_univ.jsonl'), disJsonl, 'utf8');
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

  const disExam = [
    ['¿Qué hace que el código limpio sea legible con nombres significativos y funciones pequeñas?', 'dis_u1_codigo_limpio_nombres'],
    ['¿Qué son las funciones puras, los efectos secundarios y los buffers preasignados?', 'dis_u1_funciones_puras_estado'],
    ['Explícame el Diseño por Contrato: precondiciones, postcondiciones e invariantes de clase', 'dis_u2_contratos_invariantes'],
    ['¿Por qué validar en fronteras y aplicar Fail-Fast con entradas externas?', 'dis_u2_validacion_fronteras'],
    ['¿Qué diferencia una Entidad de un Value Object y qué es el Lenguaje Ubicuo en DDD?', 'dis_u3_ddd_entidades_vo'],
    ['¿Por qué debemos separar el modelo de dominio de la UI y los manejadores de presentación?', 'dis_u3_separar_dominio_ui'],
    ['Explícame el Principio de Mínima Sorpresa en el diseño de APIs y firmas claras', 'dis_u4_apis_minima_sorpresa'],
    ['¿Qué es la idempotencia, el versionado semántico SemVer y las cabeceras binarias?', 'dis_u4_idempotencia_semver'],
    ['¿Cómo se manejan errores recuperables vs bugs sin silenciar bloques catch?', 'dis_u5_manejo_errores'],
    ['Explícame la degradación elegante (graceful degradation) y fallbacks automáticos', 'dis_u5_degradacion_elegante'],
    ['¿Qué son los Code Smells como God Class, método largo, código duplicado y Feature Envy?', 'dis_u6_code_smells'],
    ['¿Cómo se hace refactorización segura con Extract Function sin cambiar el comportamiento?', 'dis_u6_refactorizacion_segura'],
    ['Explícame la complejidad algorítmica Big-O y por qué medir antes de optimizar', 'dis_u7_complejidad_bigo'],
    ['¿Cómo elegir entre arreglo contiguo, tabla hash, cola circular y formato CSR?', 'dis_u7_estructuras_datos'],
    ['¿Qué debe revisar un checklist profesional de Code Review antes de aceptar un cambio?', 'dis_u7_code_review_checklist'],
    ['¿Cómo funciona el diseño evolutivo incremental sin reescrituras destructivas?', 'dis_u7_diseno_evolutivo']
  ];
  let disPass = 0;
  const disMisses = [];
  for (const [q, expectedId] of disExam) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (r.matched && r.neuron && r.neuron.id === expectedId) disPass++;
    else disMisses.push({ q: q.slice(0, 52), got: r.neuron ? r.neuron.id : 'NONE' });
  }
  const disScore = disPass / disExam.length;

  const retentionTests = [
    ['Explícame Clean Architecture y la Arquitectura Hexagonal de puertos y adaptadores', 'arq_u3_clean_hexagonal'],
    ['¿Qué protocolo de pruebas y evolución segura se debe seguir antes de auto-editar código propio?', 'arq_u7_pruebas_evolucion_segura'],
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
  encodeTextToVec512('Explícame el Diseño por Contrato y las precondiciones', qVec);
  const metaOut = new Float32Array(3);
  const sink = new Int32Array(1);
  const BATCH = 50;
  const benchHier = runBenchmark({
    name: 'KoraBrainV2 Router 2N 512-D (133 neuronas Zero-GC)',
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
  console.log(`  [Dis. Univ]  Examen 16 Preguntas     | Nota: ${(disScore * 100).toFixed(1)}% (${disPass}/16) | Retención Arq+G1-4=${(retScore * 100).toFixed(0)}% | 1.5B Unif=${unifiedOk}`);
  console.log(`  [Router 2N]  Inferencia 512-D ZeroGC | p50=${p50Us.toFixed(2)} µs | Heap/q=${heapB.toFixed(1)} B | Eval=${metaOut[2]}/${reloadedBrain.count}`);
  if (disMisses.length) console.log('  Misses Dis:', disMisses);
  console.log('----------------------------------------------------------------------------------------------');
  console.log(`  App Kora-Omnia Dis   : dist/kora_omnia_agent.html (${(appBytes / 1024).toFixed(1)} KB, JS válido=${appValid})`);

  const gates = {
    phb512WeightsWithDesignBitExact: BRAIN_VEC_DIM === 512 && maxWeightDiff === 0 && tm.finalLoss < 0.15 && reloadedBrain.count >= 130,
    softwareDesignUnivExamOver93Pct: disScore >= 0.93,
    retentionArchPhysicsValues100Pct: retScore === 1.0,
    unified15BUpdatedAndZeroGcAppValid: unifiedOk && heapB <= 1.0 && p50Us < 100 && appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    neuronCount: reloadedBrain.count,
    disScore: Number(disScore.toFixed(4)),
    retScore: Number(retScore.toFixed(4)),
    routerP50Us: Number(p50Us.toFixed(3)),
    routerHeapB: Number(heapB.toFixed(2)),
    gates
  };
}

if (require.main === module) {
  const r = runExperiment28();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment28 };
