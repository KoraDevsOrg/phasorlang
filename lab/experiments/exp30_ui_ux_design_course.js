'use strict';

// ============================================================================
// EXP 30: CURSO UNIVERSITARIO 4 — DISEÑO UI/UX, ESTILOS Y EXPERIENCIA DE USUARIO
//         + PESOS REALES .PHB 512-D (165 NEURONAS) + RE-UNIFICACIÓN 1.5B .PHM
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
const { PHASORLANG_MASTERY_LESSONS } = require('../../ai/curriculum/phasorlang_mastery_univ');
const { UI_UX_DESIGN_META, UI_UX_DESIGN_LESSONS } = require('../../ai/curriculum/ui_ux_design_univ');
const { buildUnifiedSovereignPhm } = require('../../tools/fuse_phl_into_phm');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function runExperiment30() {
  console.log('\n==============================================================================================');
  console.log('  EXP 30: CURSO UNIVERSITARIO DISEÑO UI/UX & ESTILOS (165 n. 512-D) + 1.5B UNIFICADO');
  console.log('==============================================================================================');

  const brain = new KoraBrainV2ZeroGC(true);
  brain.loadCurriculumPack(PHYSICS_GRADE1_LESSONS, 'Academia Física Grado 1', false);
  brain.loadCurriculumPack(PHYSICS_GRADE2_LESSONS, 'Academia Física Grado 2', false);
  brain.loadCurriculumPack(PHYSICS_GRADE3_LESSONS, 'Academia Física Grado 3', false);
  brain.loadCurriculumPack(PHYSICS_GRADE4_LESSONS, 'Academia Física Grado 4', false);
  brain.loadCurriculumPack(SOFTWARE_ARCH_LESSONS, 'Academia Arquitectura de Software', false);
  brain.loadCurriculumPack(SOFTWARE_DESIGN_LESSONS, 'Academia Diseño de Software', false);
  brain.loadCurriculumPack(PHASORLANG_MASTERY_LESSONS, 'Academia PhasorLang v2', false);
  brain.loadCurriculumPack(UI_UX_DESIGN_LESSONS, 'Academia Diseño UI/UX', true);
  const tm = brain.trainingMetrics;

  const rootDir = path.resolve(__dirname, '..', '..');
  const modelsDir = path.join(rootDir, 'ai', 'models');
  const currDir = path.join(rootDir, 'ai', 'curriculum');
  const dsDir = path.join(rootDir, 'ai', 'datasets');

  const phbPath = path.join(modelsDir, 'kora_brain_weights.phb');
  const phbBin = brain.exportPhbWeightsBinary();
  fs.writeFileSync(phbPath, phbBin);

  const uxTxt = UI_UX_DESIGN_LESSONS.map(l => `${l.triggers} :: ${l.answer}`).join('\n\n');
  const uxJsonl = UI_UX_DESIGN_LESSONS.map(l => JSON.stringify({
    messages: [
      { role: 'system', content: 'Eres Kora-Omnia, diseñadora UI/UX universitaria experta en usabilidad, accesibilidad y sistemas de diseño.' },
      { role: 'user', content: l.triggers.split(' ').slice(0, 12).join(' ') },
      { role: 'assistant', content: `[VERIFICADO] ${l.answer}` }
    ],
    course: UI_UX_DESIGN_META.courseId,
    unit: l.category
  })).join('\n');
  fs.writeFileSync(path.join(currDir, 'ui_ux_design_univ.txt'), uxTxt, 'utf8');
  fs.writeFileSync(path.join(currDir, 'ui_ux_design_univ.jsonl'), uxJsonl, 'utf8');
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

  const uxExam = [
    ['Explícame la Ley de Fitts y la Ley de Hick sobre tamaño de botón y tiempo de decisión', 'ux_u1_ley_fitts_hick'],
    ['¿Qué enseñan la Ley de Jakob y la Ley de Miller sobre carga cognitiva y convenciones?', 'ux_u1_ley_jakob_miller'],
    ['¿Por qué un botón debe ir en un lugar mejor que en otro (acción primaria vs destructiva)?', 'ux_u2_ubicacion_botones'],
    ['¿Qué es la zona del pulgar en móvil y por qué los botones deben usar verbos específicos?', 'ux_u2_zona_pulgar_etiquetas'],
    ['Explícame los principios de Gestalt: proximidad, similitud, región común y figura-fondo', 'ux_u3_gestalt_proximidad'],
    ['¿Cómo guían la jerarquía visual, el patrón en F y Z y el espacio en blanco?', 'ux_u3_jerarquia_visual_lectura'],
    ['¿Qué son los Design Tokens en CSS y por qué usar una escala de espaciado de 8px?', 'ux_u4_tokens_escala_8px'],
    ['Explícame la regla de color 60-30-10 y el uso de colores semánticos en modo oscuro', 'ux_u4_color_60_30_10'],
    ['¿Qué buenas prácticas de tipografía, interlineado y longitud de línea de 45 a 75 caracteres existen?', 'ux_u4_tipografia_legibilidad'],
    ['¿Qué relación de contraste exige WCAG 2.2 y por qué no depender solo del color?', 'ux_u5_wcag_contraste'],
    ['¿Cómo hacer una interfaz navegable por teclado con focus-visible y HTML semántico?', 'ux_u5_teclado_semantica'],
    ['¿Cuáles son los 5 estados de interfaz (empty state, loading, error accionable) y el feedback < 100 ms?', 'ux_u6_estados_ui_feedback'],
    ['¿Cómo diseñar microinteracciones suaves respetando prefers-reduced-motion y batería?', 'ux_u6_microinteracciones_movimiento'],
    ['Explícame el diseño responsivo Mobile-First, áreas táctiles de 44 px y cero scroll horizontal', 'ux_u7_responsivo_mobile_first'],
    ['Explícame las Heurísticas de Usabilidad de Jakob Nielsen (estado del sistema, control y libertad)', 'ux_u7_heuristicas_nielsen'],
    ['¿Qué auditoría UI/UX de 5 puntos debe hacerse antes de editar una interfaz?', 'ux_u7_auditoria_ui_antes_editar']
  ];
  let uxPass = 0;
  const uxMisses = [];
  for (const [q, expectedId] of uxExam) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (r.matched && r.neuron && r.neuron.id === expectedId) uxPass++;
    else uxMisses.push({ q: q.slice(0, 52), got: r.neuron ? r.neuron.id : 'NONE' });
  }
  const uxScore = uxPass / uxExam.length;

  const retentionTests = [
    ['¿Qué archivos dentro de compiler/ forman el núcleo de Kora-Omnia (kora_brain_v2, phasor_transformer)?', 'ph_u6_mapa_compiler'],
    ['Explícame el Diseño por Contrato: precondiciones, postcondiciones e invariantes de clase', 'dis_u2_contratos_invariantes'],
    ['Explícame Clean Architecture y la Arquitectura Hexagonal de puertos y adaptadores', 'arq_u3_clean_hexagonal'],
    ['Explícame el cuanto de Planck y el efecto fotoeléctrico en paneles solares', 'phy4_u2_planck_fotoelectrico'],
    ['¿Qué opinas sobre la envidia y la felicidad?', 'val_felicidad_momentos']
  ];
  let retPass = 0;
  for (const [q, expectedId] of retentionTests) {
    const r = reloadedBrain.query(q, 'amigo');
    if (r.matched && r.neuron && r.neuron.id === expectedId) retPass++;
  }
  const retScore = retPass / retentionTests.length;

  const qVec = new Float32Array(BRAIN_VEC_DIM);
  encodeTextToVec512('¿Por qué un botón debe ir en un lugar mejor que en otro?', qVec);
  const metaOut = new Float32Array(3);
  const sink = new Int32Array(1);
  const BATCH = 50;
  const benchHier = runBenchmark({
    name: 'KoraBrainV2 Router 2N 512-D (165 neuronas Zero-GC)',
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
  console.log(`  [UI/UX Univ] Examen 16 Preguntas     | Nota: ${(uxScore * 100).toFixed(1)}% (${uxPass}/16) | Retención Todos=${(retScore * 100).toFixed(0)}% | 1.5B Unif=${unifiedOk}`);
  console.log(`  [Router 2N]  Inferencia 512-D ZeroGC | p50=${p50Us.toFixed(2)} µs | Heap/q=${heapB.toFixed(1)} B | Eval=${metaOut[2]}/${reloadedBrain.count}`);
  if (uxMisses.length) console.log('  Misses UX:', uxMisses);
  console.log('----------------------------------------------------------------------------------------------');
  console.log(`  App Kora-Omnia UX    : dist/kora_omnia_agent.html (${(appBytes / 1024).toFixed(1)} KB, JS válido=${appValid})`);

  const gates = {
    phb512WeightsWithUxBitExact: BRAIN_VEC_DIM === 512 && maxWeightDiff === 0 && tm.finalLoss < 0.15 && reloadedBrain.count >= 160,
    uiUxUnivExamOver93Pct: uxScore >= 0.93,
    retentionAllCourses100Pct: retScore === 1.0,
    unified15BUpdatedAndZeroGcAppValid: unifiedOk && heapB <= 1.0 && p50Us < 100 && appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    neuronCount: reloadedBrain.count,
    uxScore: Number(uxScore.toFixed(4)),
    retScore: Number(retScore.toFixed(4)),
    routerP50Us: Number(p50Us.toFixed(3)),
    routerHeapB: Number(heapB.toFixed(2)),
    gates
  };
}

if (require.main === module) {
  const r = runExperiment30();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment30 };
