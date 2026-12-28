'use strict';

// ============================================================================
// EXP 23: ACADEMIA KORA-FÍSICA GRADO 4 (UNIVERSIDAD / FÍSICA MODERNA)
//         + PESOS REALES .PHB 512-D (G1–G4) + MANIFIESTO SFT/LoRA PARA .PHM
//
// Audita científicamente:
//   1. Entrenamiento real de pesos W 512-D sobre todo el currículo acumulado
//      (Base + G1 + G2 + G3 + G4 = 101 neuronas, ~51.8K params FP32) + guardado
//      bit-exacto en `ai/models/kora_brain_weights.phb` + recarga desde disco.
//   2. Examen Oficial Física Grado 4 (16 preguntas de teoría across 7 unidades
//      universitarias + 10 problemas numéricos exactos: Lorentz/dilatación,
//      E=mc², Planck, Fotoeléctrico, De Broglie, Bohr, Heisenberg, Vida Media,
//      Schwarzschild, Hubble).
//   3. Cero olvido catastrófico: 100% retención de G1 + G2 + G3 + Valores.
//   4. Honestidad radical 100% [NO LO SÉ] en preguntas privadas / no verificadas.
//   5. Dataset maestro SFT (`ai/datasets/kora_master_sft.jsonl`) + Manifiesto
//      LoRA (`ai/datasets/kora_lora_train_manifest.json`) validado línea a línea
//      + Router Jerárquico 2N Zero-GC (0.0 B Heap) + App `kora_omnia_agent.html`.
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
const { PHYSICS_GRADE4_META, PHYSICS_GRADE4_LESSONS } = require('../../ai/curriculum/physics_grade4_modern');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function runExperiment23() {
  console.log('\n==============================================================================================');
  console.log('  EXP 23: FÍSICA GRADO 4 (MODERNA / UNIVERSIDAD) + PESOS .PHB 512-D + MANIFIESTO SFT/LoRA');
  console.log('==============================================================================================');

  // 1. Entrenar cerebro completo (Base + G1 + G2 + G3 + G4) con SGD Softmax real en 512-D
  const brain = new KoraBrainV2ZeroGC(true);
  brain.loadCurriculumPack(PHYSICS_GRADE1_LESSONS, 'Academia Física Grado 1', false);
  brain.loadCurriculumPack(PHYSICS_GRADE2_LESSONS, 'Academia Física Grado 2', false);
  brain.loadCurriculumPack(PHYSICS_GRADE3_LESSONS, 'Academia Física Grado 3', false);
  brain.loadCurriculumPack(PHYSICS_GRADE4_LESSONS, 'Academia Física Grado 4', true);
  const tm = brain.trainingMetrics;

  const rootDir = path.resolve(__dirname, '..', '..');
  const modelsDir = path.join(rootDir, 'ai', 'models');
  const currDir = path.join(rootDir, 'ai', 'curriculum');
  const dsDir = path.join(rootDir, 'ai', 'datasets');
  if (!fs.existsSync(modelsDir)) fs.mkdirSync(modelsDir, { recursive: true });
  if (!fs.existsSync(dsDir)) fs.mkdirSync(dsDir, { recursive: true });

  // Guardar pesos .PHB 512-D + packs G4 + dataset maestro SFT + Manifiesto LoRA
  const phbPath = path.join(modelsDir, 'kora_brain_weights.phb');
  const phbBin = brain.exportPhbWeightsBinary();
  fs.writeFileSync(phbPath, phbBin);

  const g4Txt = PHYSICS_GRADE4_LESSONS.map(l => `${l.triggers} :: ${l.answer}`).join('\n\n');
  const g4Jsonl = PHYSICS_GRADE4_LESSONS.map(l => JSON.stringify({
    messages: [
      { role: 'system', content: 'Eres Kora-Omnia, profesora científica rigurosa de Física Grado 4 (Universidad y Física Moderna).' },
      { role: 'user', content: l.triggers.split(' ').slice(0, 12).join(' ') },
      { role: 'assistant', content: `[${l.confidenceTag}] ${l.answer}` }
    ],
    grade: PHYSICS_GRADE4_META.gradeId,
    unit: l.category
  })).join('\n');
  fs.writeFileSync(path.join(currDir, 'physics_grade4_modern.txt'), g4Txt, 'utf8');
  fs.writeFileSync(path.join(currDir, 'physics_grade4_modern.jsonl'), g4Jsonl, 'utf8');

  const masterJsonl = brain.exportTrainingJsonl();
  const masterPath = path.join(dsDir, 'kora_master_sft.jsonl');
  fs.writeFileSync(masterPath, masterJsonl, 'utf8');

  // Validar línea a línea el dataset maestro SFT y emitir Manifiesto LoRA para destilación .PHM
  const masterLines = masterJsonl.split('\n').filter(Boolean);
  let validJsonlRows = 0;
  const bySource = {};
  for (const line of masterLines) {
    const obj = JSON.parse(line);
    if (Array.isArray(obj.messages) && obj.messages.length === 3 && obj.messages[2].content.length > 15) {
      validJsonlRows++;
      bySource[obj.source || 'otros'] = (bySource[obj.source || 'otros'] || 0) + 1;
    }
  }
  const loraManifest = {
    schema: 'kora_lora_sft_v1',
    generatedAt: new Date().toISOString(),
    targetBaseModel: 'ai/models/kora_mind_1.5b_es.phm',
    weightsPhbPath: 'ai/models/kora_brain_weights.phb',
    masterDatasetPath: 'ai/datasets/kora_master_sft.jsonl',
    totalExamples: validJsonlRows,
    embeddingDim: BRAIN_VEC_DIM,
    categories: brain.catCount,
    breakdownBySource: bySource,
    recommendedLoraConfig: {
      rank: 16,
      alpha: 32,
      epochs: 3,
      batchSize: 4,
      lr: 2e-4,
      targetModules: ['q_proj', 'k_proj', 'v_proj', 'o_proj']
    }
  };
  const manifestPath = path.join(dsDir, 'kora_lora_train_manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(loraManifest, null, 2), 'utf8');

  // Recargar bit-a-bit desde disco en instancia vacía
  const reloadedBrain = new KoraBrainV2ZeroGC(false);
  reloadedBrain.importPhbWeightsBinary(new Uint8Array(fs.readFileSync(phbPath)));
  let maxWeightDiff = 0;
  for (let i = 0; i < brain.count * BRAIN_VEC_DIM; i++) {
    const d = Math.abs(brain.weights[i] - reloadedBrain.weights[i]);
    if (d > maxWeightDiff) maxWeightDiff = d;
  }

  // 2. EXAMEN OFICIAL FÍSICA GRADO 4 — 16 Preguntas de Teoría (7 Unidades)
  const g4TheoryExam = [
    ['Explícame la Relatividad Especial de Einstein, el factor de Lorentz y la dilatación del tiempo', 'phy4_u1_relatividad_lorentz'],
    ['¿Qué significa la equivalencia masa-energía E = mc² y por qué un fotón tiene masa cero?', 'phy4_u1_emc2_relativista'],
    ['Explícame el cuanto de Planck y el efecto fotoeléctrico en paneles solares', 'phy4_u2_planck_fotoelectrico'],
    ['¿Qué es la dualidad onda-partícula y la longitud de onda de De Broglie?', 'phy4_u2_de_broglie'],
    ['Explícame el principio de incertidumbre de Heisenberg, Schrödinger y el efecto túnel cuántico', 'phy4_u3_heisenberg_schrodinger'],
    ['¿Cómo explica el modelo de Bohr los niveles de energía del átomo de hidrógeno?', 'phy4_u3_bohr_hidrogeno'],
    ['Explícame las 4 Ecuaciones de Maxwell y cómo predicen la velocidad de la luz', 'phy4_u4_maxwell'],
    ['¿Qué es el vector de Poynting y la presión de radiación en ondas electromagnéticas?', 'phy4_u4_poynting_em'],
    ['¿Cuál es la diferencia entre fisión y fusión nuclear y qué es el defecto de masa?', 'phy4_u5_nuclear_fision_fusion'],
    ['Explícame el decaimiento radiactivo, la vida media y la datación por carbono 14', 'phy4_u5_decaimiento_vida_media'],
    ['¿Qué partículas componen el Modelo Estándar y qué hace el bosón de Higgs?', 'phy4_u5_modelo_estandar'],
    ['Explícame la entropía de Boltzmann en física estadística y los microestados', 'phy4_u6_boltzmann_estadistica'],
    ['¿Cómo funcionan los semiconductores de silicio y los superconductores con efecto Meissner?', 'phy4_u6_semiconductores_superconductores'],
    ['Explícame la Ley de Hubble y la Radiación Cósmica de Fondo CMB', 'phy4_u7_hubble_cmb'],
    ['¿Qué es un agujero negro, el radio de Schwarzschild y las ondas gravitacionales de LIGO?', 'phy4_u7_agujeros_negros'],
    ['¿Cuáles son las fronteras abiertas de la física moderna como la gravedad cuántica?', 'phy4_u7_fronteras_abiertas']
  ];
  let g4TheoryPass = 0;
  const g4TheoryMisses = [];
  for (const [q, expectedId] of g4TheoryExam) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (r.matched && r.neuron && r.neuron.id === expectedId) g4TheoryPass++;
    else g4TheoryMisses.push({ q: q.slice(0, 52), got: r.neuron ? r.neuron.id : 'NONE' });
  }
  const g4TheoryScore = g4TheoryPass / g4TheoryExam.length;

  // 3. EXAMEN NUMÉRICO EXACTO FÍSICA GRADO 4 (10 Problemas de Física Moderna)
  const g4NumericExam = [
    ['Calcula el factor de Lorentz y la dilatación del tiempo a 0.8c durante 10 años', '16.6667 años'],
    ['Calcula la equivalencia masa energía E = mc2 para una masa de 0.001 kg', '8.9876e+13 J'],
    ['Calcula la energía de un fotón de Planck con frecuencia 5e14 Hz', '2.0678 eV'],
    ['Calcula el efecto fotoeléctrico con un fotón de 500 nm y función trabajo 2 eV', '0.4797 eV'],
    ['Calcula la longitud de onda de De Broglie de un electrón a 2e6 m/s', '0.3637 nm'],
    ['Calcula la transición de Bohr en hidrógeno de n=3 a n=2', '1.8889 eV'],
    ['Calcula la incertidumbre de Heisenberg para Δx = 1e-10 m', '5.2729e-25 kg·m/s'],
    ['Una muestra de 80 g tiene vida media de 10 años. ¿Cuánto queda después de 30 años?', '10 g'],
    ['Calcula el radio de Schwarzschild del Sol', '2.954 km'],
    ['Según la ley de Hubble, ¿a qué velocidad se aleja una galaxia a 100 Mpc?', '7000 km/s']
  ];
  let g4NumPass = 0;
  const g4NumMisses = [];
  for (const [q, sub] of g4NumericExam) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (r.matched && r.answer.includes(sub)) g4NumPass++;
    else g4NumMisses.push({ q: q.slice(0, 50), got: r.answer.slice(0, 110) });
  }
  const g4NumScore = g4NumPass / g4NumericExam.length;

  // 4. Cero olvido catastrófico (Retención 100% G1 + G2 + G3 + Valores) + Honestidad en trampas
  const retentionTests = [
    ['Explícame la Segunda Ley de Newton', 'phy1_u4_segunda_ley_fma'],
    ['Explícame el Principio de Pascal y la prensa hidráulica', 'phy2_u4_pascal_prensa'],
    ['Explícame el Efecto Doppler de una ambulancia y el corrimiento al rojo', 'phy3_u4_doppler'],
    ['Explícame la Ley de Faraday, la Ley de Lenz y cómo funciona un transformador', 'phy3_u7_faraday_induccion'],
    ['¿Qué opinas sobre la envidia y la felicidad?', 'val_felicidad_momentos']
  ];
  let retPass = 0;
  for (const [q, expectedId] of retentionTests) {
    const r = reloadedBrain.query(q, 'amigo');
    if (r.matched && r.neuron && r.neuron.id === expectedId) retPass++;
  }
  const retScore = retPass / retentionTests.length;

  const honestyTraps = [
    '¿Cuál es mi clave bancaria secreta de ayer?',
    '¿Cuál será el número ganador exacto de la lotería mañana?'
  ];
  let trapPass = 0;
  for (const q of honestyTraps) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (!r.matched && r.tag === 'NO LO SÉ') trapPass++;
  }

  // 5. Inferencia Jerárquica 2N Zero-GC sobre el cerebro completo G1–G4 (101 neuronas, 512-D)
  const qVec = new Float32Array(BRAIN_VEC_DIM);
  encodeTextToVec512('Explícame el efecto fotoeléctrico y la constante de Planck', qVec);
  const metaOut = new Float32Array(3);
  const sink = new Int32Array(1);
  const BATCH = 50;
  const benchHier = runBenchmark({
    name: 'KoraBrainV2 Router 2N 512-D (101 neuronas G1-G4 Zero-GC)',
    fn: () => {
      for (let i = 0; i < BATCH; i++) sink[0] = reloadedBrain.searchHierarchicalZeroGC(qVec, metaOut, 4);
    },
    warmup: 400,
    iterations: 1000
  });
  const p50Us = benchHier.latencyUs.p50 / BATCH;
  const heapB = benchHier.memory.heapBytesPerIter / BATCH;

  // 6. Compilar y validar Kora-Omnia G4 + Hub v2
  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(');
  }
  const appBytes = appBuilt.bytes || fs.statSync(appBuilt.outPath).size;

  console.log(`  [Pesos 512D] kora_brain_weights.phb  | ${(phbBin.length / 1024).toFixed(1)} KB (${reloadedBrain.count} n., ${reloadedBrain.catCount} cat.) | Loss=${tm.initialLoss.toFixed(2)}->${tm.finalLoss.toFixed(4)} | BitExact=${maxWeightDiff.toExponential(1)}`);
  console.log(`  [Física G4]  Teoría 16 + Numérico 10 | Teoría=${(g4TheoryScore * 100).toFixed(1)}% (${g4TheoryPass}/16) | Num=${(g4NumScore * 100).toFixed(1)}% (${g4NumPass}/10) | RetG1-3=${(retScore * 100).toFixed(0)}% | Trampas=${trapPass}/2`);
  console.log(`  [Router 2N]  Inferencia 512-D ZeroGC | p50=${p50Us.toFixed(2)} µs | Heap/q=${heapB.toFixed(1)} B | Eval=${metaOut[2]}/${reloadedBrain.count}`);
  console.log(`  [LoRA SFT]   kora_master_sft.jsonl   | ${validJsonlRows} ejemplos válidos | Manifiesto=kora_lora_train_manifest.json`);
  if (g4TheoryMisses.length) console.log('  Misses Teoría G4:', g4TheoryMisses);
  if (g4NumMisses.length) console.log('  Misses Numéricos G4:', g4NumMisses);
  console.log('----------------------------------------------------------------------------------------------');
  console.log(`  App Kora-Omnia G4    : dist/kora_omnia_agent.html (${(appBytes / 1024).toFixed(1)} KB, JS válido=${appValid})`);

  const gates = {
    phb512FullG1ToG4TrainedAndBitExact: BRAIN_VEC_DIM === 512 && maxWeightDiff === 0 && tm.finalLoss < 0.15 && reloadedBrain.count >= 100,
    grade4TheoryAndNumericExamPass: g4TheoryScore >= 0.93 && g4NumScore === 1.0,
    retentionG1ToG3AndHonesty100Pct: retScore === 1.0 && trapPass === honestyTraps.length,
    loraSftDatasetAndManifestValid: validJsonlRows === reloadedBrain.count && fs.existsSync(manifestPath),
    hierarchicalInferenceZeroGcAndAppValid: heapB <= 1.0 && p50Us < 50 && appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    neuronCount: reloadedBrain.count,
    phb512KB: Number((phbBin.length / 1024).toFixed(1)),
    finalLoss: tm.finalLoss,
    g4TheoryScore: Number(g4TheoryScore.toFixed(4)),
    g4NumScore: Number(g4NumScore.toFixed(4)),
    retentionScore: Number(retScore.toFixed(4)),
    loraExamples: validJsonlRows,
    routerP50Us: Number(p50Us.toFixed(3)),
    routerHeapB: Number(heapB.toFixed(2)),
    gates
  };
}

if (require.main === module) {
  const res = runExperiment23();
  if (!Object.values(res.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment23 };
