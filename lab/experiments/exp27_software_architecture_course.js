'use strict';

// ============================================================================
// EXP 27: CURSO UNIVERSITARIO 1 — ARQUITECTURA DE SOFTWARE (7 UNIDADES, 16 LECC.)
//         + PESOS REALES .PHB 512-D (117 NEURONAS) + RE-UNIFICACIÓN 1.5B .PHM
//
// Prepara a Kora-Omnia antes de concederle lectura/edición de sus propios archivos:
//   1. Entrenamiento real SGD Softmax 512-D (Base + Física G1–G4 + Arquitectura
//      Universitaria = 117 neuronas en 44 categorías) -> guardado bit-exacto en
//      `ai/models/kora_brain_weights.phb` + re-unificado dentro de
//      `ai/models/kora_sovereign_1.5b_unified.phm`.
//   2. Examen Universitario de Arquitectura de Software (16/16 preguntas across
//      SOLID, Clean/Hexagonal, GoF, DOD/SoA, Lock-Free, Local-First, Seguridad,
//      Protocolo de Evolución Segura).
//   3. Cero olvido catastrófico: 100% retención Física G1–G4 + Valores + Identidad.
//   4. Router Jerárquico 2N Zero-GC (0.0 B Heap) + Apps compiladas y válidas.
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
const { SOFTWARE_ARCH_META, SOFTWARE_ARCH_LESSONS } = require('../../ai/curriculum/software_architecture_univ');
const { buildUnifiedSovereignPhm } = require('../../tools/fuse_phl_into_phm');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function runExperiment27() {
  console.log('\n==============================================================================================');
  console.log('  EXP 27: CURSO UNIVERSITARIO ARQUITECTURA DE SOFTWARE (117 n. 512-D) + RE-UNIFICACIÓN 1.5B');
  console.log('==============================================================================================');

  const brain = new KoraBrainV2ZeroGC(true);
  brain.loadCurriculumPack(PHYSICS_GRADE1_LESSONS, 'Academia Física Grado 1', false);
  brain.loadCurriculumPack(PHYSICS_GRADE2_LESSONS, 'Academia Física Grado 2', false);
  brain.loadCurriculumPack(PHYSICS_GRADE3_LESSONS, 'Academia Física Grado 3', false);
  brain.loadCurriculumPack(PHYSICS_GRADE4_LESSONS, 'Academia Física Grado 4', false);
  brain.loadCurriculumPack(SOFTWARE_ARCH_LESSONS, 'Academia Arquitectura de Software', true);
  const tm = brain.trainingMetrics;

  const rootDir = path.resolve(__dirname, '..', '..');
  const modelsDir = path.join(rootDir, 'ai', 'models');
  const currDir = path.join(rootDir, 'ai', 'curriculum');
  const dsDir = path.join(rootDir, 'ai', 'datasets');

  // Guardar pesos .PHB 512-D + packs del curso + dataset maestro SFT
  const phbPath = path.join(modelsDir, 'kora_brain_weights.phb');
  const phbBin = brain.exportPhbWeightsBinary();
  fs.writeFileSync(phbPath, phbBin);

  const arqTxt = SOFTWARE_ARCH_LESSONS.map(l => `${l.triggers} :: ${l.answer}`).join('\n\n');
  const arqJsonl = SOFTWARE_ARCH_LESSONS.map(l => JSON.stringify({
    messages: [
      { role: 'system', content: 'Eres Kora-Omnia, arquitecta de software universitaria experta en Clean Architecture y Zero-GC.' },
      { role: 'user', content: l.triggers.split(' ').slice(0, 12).join(' ') },
      { role: 'assistant', content: `[VERIFICADO] ${l.answer}` }
    ],
    course: SOFTWARE_ARCH_META.courseId,
    unit: l.category
  })).join('\n');
  fs.writeFileSync(path.join(currDir, 'software_architecture_univ.txt'), arqTxt, 'utf8');
  fs.writeFileSync(path.join(currDir, 'software_architecture_univ.jsonl'), arqJsonl, 'utf8');
  fs.writeFileSync(path.join(dsDir, 'kora_master_sft.jsonl'), brain.exportTrainingJsonl(), 'utf8');

  // Re-unificar el modelo único 1.5B para que incluya los 117 pesos .PHB actualizados
  const base15B = path.join(modelsDir, 'kora_mind_1.5b_es.phm');
  const unified15B = path.join(modelsDir, 'kora_sovereign_1.5b_unified.phm');
  let unifiedOk = true;
  if (fs.existsSync(base15B)) {
    const uInfo = buildUnifiedSovereignPhm(base15B, phbPath, unified15B, null);
    unifiedOk = uInfo.embeddedPhbBytes === phbBin.length && fs.existsSync(unified15B);
  }

  // Recargar bit-a-bit desde disco
  const reloadedBrain = new KoraBrainV2ZeroGC(false);
  reloadedBrain.importPhbWeightsBinary(new Uint8Array(fs.readFileSync(phbPath)));
  let maxWeightDiff = 0;
  for (let i = 0; i < brain.count * BRAIN_VEC_DIM; i++) {
    const d = Math.abs(brain.weights[i] - reloadedBrain.weights[i]);
    if (d > maxWeightDiff) maxWeightDiff = d;
  }

  // Examen Universitario Arquitectura de Software (16 preguntas across 7 unidades)
  const arqExam = [
    ['¿Qué es la arquitectura de software y qué atributos de calidad mide ISO 25010?', 'arq_u1_fundamentos_calidad'],
    ['¿Qué son los trade-offs arquitectónicos, los ADR y los principios KISS y YAGNI?', 'arq_u1_tradeoffs_adr'],
    ['Explícame los principios SOLID SRP, OCP y sustitución de Liskov LSP', 'arq_u2_solid_srp_ocp_lsp'],
    ['Explícame la segregación de interfaces ISP y la inversión de dependencias DIP', 'arq_u2_solid_isp_dip'],
    ['¿Qué significa alta cohesión, bajo acoplamiento, Ley de Demeter y composición sobre herencia?', 'arq_u2_cohesion_acoplamiento'],
    ['Explícame Clean Architecture y la Arquitectura Hexagonal de puertos y adaptadores', 'arq_u3_clean_hexagonal'],
    ['¿Cómo funcionan la arquitectura orientada a eventos y el estilo Pipes and Filters?', 'arq_u3_eventos_pipes'],
    ['¿Qué es la arquitectura Microkernel basada en plugins y módulos registrables?', 'arq_u3_microkernel_plugins'],
    ['Explícame los patrones creacionales Factory, Builder y Object Pool Zero-GC', 'arq_u4_patrones_creacionales_pool'],
    ['Explícame los patrones estructurales Adapter, Facade, Proxy y Decorator', 'arq_u4_patrones_estructurales'],
    ['Explícame los patrones de comportamiento Strategy, Observer, Command y State', 'arq_u4_patrones_comportamiento'],
    ['¿Qué es Data-Oriented Design (SoA vs AoS) y la localidad de caché L1/L2?', 'arq_u5_dod_soa_cache'],
    ['¿Cómo se evitan race conditions y deadlocks en concurrencia Lock-Free con Atomics?', 'arq_u5_concurrencia_lockfree'],
    ['¿Qué es la arquitectura Local-First P2P offline primero sin servidores centrales?', 'arq_u6_local_first_p2p'],
    ['Explícame la seguridad por diseño, Default-Deny, mínimo privilegio y cifrado AEAD', 'arq_u6_seguridad_por_diseno'],
    ['¿Qué protocolo de pruebas y evolución segura se debe seguir antes de auto-editar código propio?', 'arq_u7_pruebas_evolucion_segura']
  ];
  let arqPass = 0;
  const arqMisses = [];
  for (const [q, expectedId] of arqExam) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (r.matched && r.neuron && r.neuron.id === expectedId) arqPass++;
    else arqMisses.push({ q: q.slice(0, 52), got: r.neuron ? r.neuron.id : 'NONE' });
  }
  const arqScore = arqPass / arqExam.length;

  // Retención 100% Física G1–G4 + Valores + Identidad
  const retentionTests = [
    ['Explícame la Segunda Ley de Newton', 'phy1_u4_segunda_ley_fma'],
    ['Explícame el Principio de Pascal y la prensa hidráulica', 'phy2_u4_pascal_prensa'],
    ['Explícame el Efecto Doppler de una ambulancia y el corrimiento al rojo', 'phy3_u4_doppler'],
    ['Explícame el cuanto de Planck y el efecto fotoeléctrico en paneles solares', 'phy4_u2_planck_fotoelectrico'],
    ['¿Qué opinas sobre la envidia y la felicidad?', 'val_felicidad_momentos'],
    ['¿Qué modelo estás utilizando y cuál es tu misión?', 'conv_identidad']
  ];
  let retPass = 0;
  for (const [q, expectedId] of retentionTests) {
    const r = reloadedBrain.query(q, 'amigo');
    if (r.matched && r.neuron && r.neuron.id === expectedId) retPass++;
  }
  const retScore = retPass / retentionTests.length;

  // Router Jerárquico 2N Zero-GC sobre 117 neuronas 512-D
  const qVec = new Float32Array(BRAIN_VEC_DIM);
  encodeTextToVec512('Explícame Clean Architecture y la Arquitectura Hexagonal', qVec);
  const metaOut = new Float32Array(3);
  const sink = new Int32Array(1);
  const BATCH = 50;
  const benchHier = runBenchmark({
    name: 'KoraBrainV2 Router 2N 512-D (117 neuronas Zero-GC)',
    fn: () => {
      for (let i = 0; i < BATCH; i++) sink[0] = reloadedBrain.searchHierarchicalZeroGC(qVec, metaOut, 4);
    },
    warmup: 400,
    iterations: 1000
  });
  const p50Us = benchHier.latencyUs.p50 / BATCH;
  const heapB = benchHier.memory.heapBytesPerIter / BATCH;

  // Recompilar Kora-Omnia + Hub v2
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
  console.log(`  [Arq. Univ]  Examen 16 Preguntas     | Nota: ${(arqScore * 100).toFixed(1)}% (${arqPass}/16) | Retención G1-G4+Val=${(retScore * 100).toFixed(0)}% | 1.5B Unif=${unifiedOk}`);
  console.log(`  [Router 2N]  Inferencia 512-D ZeroGC | p50=${p50Us.toFixed(2)} µs | Heap/q=${heapB.toFixed(1)} B | Eval=${metaOut[2]}/${reloadedBrain.count}`);
  if (arqMisses.length) console.log('  Misses Arq:', arqMisses);
  console.log('----------------------------------------------------------------------------------------------');
  console.log(`  App Kora-Omnia Arq   : dist/kora_omnia_agent.html (${(appBytes / 1024).toFixed(1)} KB, JS válido=${appValid})`);

  const gates = {
    phb512WeightsWithArchBitExact: BRAIN_VEC_DIM === 512 && maxWeightDiff === 0 && tm.finalLoss < 0.15 && reloadedBrain.count >= 115,
    softwareArchUnivExamOver93Pct: arqScore >= 0.93,
    retentionPhysicsAndValues100Pct: retScore === 1.0,
    unified15BUpdatedAndZeroGcAppValid: unifiedOk && heapB <= 1.0 && p50Us < 100 && appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    neuronCount: reloadedBrain.count,
    arqScore: Number(arqScore.toFixed(4)),
    retScore: Number(retScore.toFixed(4)),
    routerP50Us: Number(p50Us.toFixed(3)),
    routerHeapB: Number(heapB.toFixed(2)),
    gates
  };
}

if (require.main === module) {
  const r = runExperiment27();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment27 };
