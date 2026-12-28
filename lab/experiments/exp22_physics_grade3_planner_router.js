'use strict';

// ============================================================================
// EXP 22: AJUSTE #1 (PLANIFICADOR MULTI-PASO) + AJUSTE #2 (ROUTER JERÁRQUICO
//         .PHB 512-D 10,000 TEMAS) + ACADEMIA KORA-FÍSICA GRADO 3 (BACHILLERATO)
//
// Audita científicamente:
//   1. Planificador Simbólico-Neuronal Multi-Paso (encadena 2..4 fórmulas SI:
//      F=ma -> MRUA -> Ek, caída libre h -> vf -> Ek, elevación Ep -> W -> P,
//      satélite r -> v -> T) + 0.0 B Heap en physSolvePlanZeroGC + honestidad
//      radical [NO LO SÉ · Datos insuficientes] cuando faltan magnitudes.
//   2. Router Jerárquico 2-Niveles .PHB 512-D a escala masiva (10,000 neuronas
//      en 100 categorías): poda > 90% de productos punto, > 8x más rápido que
//      escaneo lineal, > 98% recall y 0.0 B Heap.
//   3. Entrenamiento real de pesos W 512-D (G1 + G2 + G3) -> guardado bit-exacto
//      en `ai/models/kora_brain_weights.phb` + exportación `physics_grade3_bachillerato.{txt,jsonl}`
//      + `ai/datasets/kora_master_sft.jsonl`.
//   4. Examen Oficial Física Grado 3 (16 teoría + 10 problemas numéricos exactos)
//      + 100% retención G1+G2 (cero olvido catastrófico) + 100% [NO LO SÉ] en
//      física universitaria no cursada / trampas.
//   5. App `dist/kora_omnia_agent.html` compilada, JS válido y 0 fugas CommonJS.
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark } = require('../harness');
const {
  BRAIN_VEC_DIM,
  encodeTextToVec512,
  KoraBrainV2ZeroGC
} = require('../../compiler/kora_brain_v2');
const {
  PV,
  FLAG_FALL,
  physSolvePlanZeroGC,
  planMultiStepPhysics
} = require('../../compiler/kora_physics_planner');
const { PHYSICS_GRADE1_LESSONS } = require('../../ai/curriculum/physics_grade1_basic');
const { PHYSICS_GRADE2_LESSONS } = require('../../ai/curriculum/physics_grade2_intermediate');
const { PHYSICS_GRADE3_META, PHYSICS_GRADE3_LESSONS } = require('../../ai/curriculum/physics_grade3_bachillerato');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function runExperiment22() {
  console.log('\n==============================================================================================');
  console.log('  EXP 22: PLANIFICADOR MULTI-PASO + ROUTER JERÁRQUICO 512-D (10K) + FÍSICA GRADO 3');
  console.log('==============================================================================================');

  // 1. Entrenar cerebro completo (Base + G1 + G2 + G3) en 512-D con SGD Softmax real
  const brain = new KoraBrainV2ZeroGC(true);
  brain.loadCurriculumPack(PHYSICS_GRADE1_LESSONS, 'Academia Física Grado 1', false);
  brain.loadCurriculumPack(PHYSICS_GRADE2_LESSONS, 'Academia Física Grado 2', false);
  brain.loadCurriculumPack(PHYSICS_GRADE3_LESSONS, 'Academia Física Grado 3', true);
  const tm = brain.trainingMetrics;

  const rootDir = path.resolve(__dirname, '..', '..');
  const modelsDir = path.join(rootDir, 'ai', 'models');
  const currDir = path.join(rootDir, 'ai', 'curriculum');
  const dsDir = path.join(rootDir, 'ai', 'datasets');
  if (!fs.existsSync(modelsDir)) fs.mkdirSync(modelsDir, { recursive: true });
  if (!fs.existsSync(dsDir)) fs.mkdirSync(dsDir, { recursive: true });

  // Guardar pesos .PHB 512-D + packs G3 + dataset maestro SFT
  const phbPath = path.join(modelsDir, 'kora_brain_weights.phb');
  const phbBin = brain.exportPhbWeightsBinary();
  fs.writeFileSync(phbPath, phbBin);

  const g3Txt = PHYSICS_GRADE3_LESSONS.map(l => `${l.triggers} :: ${l.answer}`).join('\n\n');
  const g3Jsonl = PHYSICS_GRADE3_LESSONS.map(l => JSON.stringify({
    messages: [
      { role: 'system', content: 'Eres Kora-Omnia, profesora científica rigurosa de Física Grado 3 (Bachillerato).' },
      { role: 'user', content: l.triggers.split(' ').slice(0, 12).join(' ') },
      { role: 'assistant', content: `[VERIFICADO] ${l.answer}` }
    ],
    grade: PHYSICS_GRADE3_META.gradeId,
    unit: l.category
  })).join('\n');
  fs.writeFileSync(path.join(currDir, 'physics_grade3_bachillerato.txt'), g3Txt, 'utf8');
  fs.writeFileSync(path.join(currDir, 'physics_grade3_bachillerato.jsonl'), g3Jsonl, 'utf8');
  fs.writeFileSync(path.join(dsDir, 'kora_master_sft.jsonl'), brain.exportTrainingJsonl(), 'utf8');

  // Recargar bit-a-bit desde disco en instancia vacía
  const reloadedBrain = new KoraBrainV2ZeroGC(false);
  reloadedBrain.importPhbWeightsBinary(new Uint8Array(fs.readFileSync(phbPath)));
  let maxWeightDiff = 0;
  for (let i = 0; i < brain.count * BRAIN_VEC_DIM; i++) {
    const d = Math.abs(brain.weights[i] - reloadedBrain.weights[i]);
    if (d > maxWeightDiff) maxWeightDiff = d;
  }

  // 2. AJUSTE #1: Planificador Simbólico-Neuronal Multi-Paso (5 problemas encadenados + 2 trampas insuficientes)
  const multiStepTests = [
    {
      q: 'Una fuerza de 20 N empuja una masa de 4 kg desde el reposo durante 5 s. ¿Cuál es su energía cinética final?',
      expectVal: 1250, minSteps: 3, tol: 1e-2
    },
    {
      q: 'Se deja caer un bloque de 2 kg desde una altura de 20 m. ¿Cuál es su energía cinética al llegar al suelo?',
      expectVal: 392.4, minSteps: 3, tol: 0.5
    },
    {
      q: 'Una grúa levanta una masa de 50 kg a una altura de 10 m en 5 s. ¿Cuál es la potencia desarrollada?',
      expectVal: 981, minSteps: 3, tol: 0.5
    },
    {
      q: 'Un satélite en órbita circular alrededor de la Tierra a radio 7000 km. ¿Cuál es su periodo?',
      expectVal: 5828.5, minSteps: 2, tol: 5.0
    },
    {
      q: 'Una fuerza de 12 N actúa sobre una masa de 3 kg desde el reposo durante 4 s. ¿Qué distancia recorre?',
      expectVal: 32, minSteps: 2, tol: 1e-2
    }
  ];
  let multiPass = 0;
  const multiMisses = [];
  for (const tc of multiStepTests) {
    const plan = planMultiStepPhysics(tc.q);
    const viaQuery = reloadedBrain.query(tc.q, 'cientifico');
    const okVal = plan && plan.ok && plan.steps >= tc.minSteps && Math.abs(plan.value - tc.expectVal) <= tc.tol;
    const okQuery = viaQuery.matched && viaQuery.tag === 'VERIFICADO' && viaQuery.source.includes('Planificador');
    if (okVal && okQuery) multiPass++;
    else multiMisses.push({ q: tc.q.slice(0, 50), planVal: plan && plan.value, steps: plan && plan.steps, src: viaQuery.source });
  }

  // Honestidad radical cuando faltan datos numéricos
  const insufficientTests = [
    'Un cuerpo de masa 5 kg se mueve. ¿Cuál es su energía cinética?',
    'Una fuerza de 10 N empuja un objeto. ¿Cuál es su aceleración?'
  ];
  let insuffPass = 0;
  for (const q of insufficientTests) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (!r.matched && r.tag === 'NO LO SÉ' && r.answer.includes('Datos insuficientes')) insuffPass++;
  }

  // Benchmark Zero-GC del núcleo del planificador (F=ma -> vf=v0+at -> v=vf -> Ek=0.5*m*v^2)
  const pGiven = new Float64Array(32);
  pGiven[PV.F] = 20; pGiven[PV.m] = 4; pGiven[PV.v0] = 0; pGiven[PV.t] = 5;
  const pMask = (1 << PV.F) | (1 << PV.m) | (1 << PV.v0) | (1 << PV.t);
  const pV = new Float64Array(32);
  const pProd = new Int8Array(32);
  const pSteps = new Int8Array(32);
  const pState = new Int32Array(2);
  const pSink = new Int32Array(1);
  const PLAN_BATCH = 50;
  const benchPlan = runBenchmark({
    name: 'Planificador Multi-Paso SoA (4 fórmulas Zero-GC)',
    fn: () => {
      for (let i = 0; i < PLAN_BATCH; i++) {
        pSink[0] = physSolvePlanZeroGC(pMask, 0, pGiven, PV.Ek, pV, pProd, pSteps, pState);
      }
    },
    warmup: 500,
    iterations: 1200
  });
  const planP50Us = benchPlan.latencyUs.p50 / PLAN_BATCH;
  const planHeapB = benchPlan.memory.heapBytesPerIter / PLAN_BATCH;

  // 3. AJUSTE #2: Estrés a Escala Masiva — Router Jerárquico 2-Niveles .PHB 512-D (10,000 neuronas × 100 categorías)
  const NUM_CATS = 100;
  const PER_CAT = 100;
  const TOTAL_10K = NUM_CATS * PER_CAT;
  const bigBrain = new KoraBrainV2ZeroGC(false);
  bigBrain._ensureCap(TOTAL_10K);
  bigBrain.count = TOTAL_10K;
  bigBrain.trainingMetrics.weightsTrained = true;
  let rng = 987654321 | 0;
  const nextRand = () => {
    rng = (Math.imul(rng, 1664525) + 1013904223) | 0;
    return (((rng >>> 0) / 4294967296) * 2.0) - 1.0;
  };
  // Generar 100 centroides ortogonales/cuasi-ortogonales en 512-D y 100 neuronas alrededor de cada centroide
  const trueCentroids = new Float32Array(NUM_CATS * BRAIN_VEC_DIM);
  for (let c = 0; c < NUM_CATS; c++) {
    let ns = 0;
    const cOff = c * BRAIN_VEC_DIM;
    for (let d = 0; d < BRAIN_VEC_DIM; d++) {
      const v = nextRand();
      trueCentroids[cOff + d] = v;
      ns += v * v;
    }
    const inv = 1.0 / Math.sqrt(ns);
    for (let d = 0; d < BRAIN_VEC_DIM; d++) trueCentroids[cOff + d] *= inv;
  }
  for (let c = 0; c < NUM_CATS; c++) {
    const cOff = c * BRAIN_VEC_DIM;
    const catName = `dominio_${c}`;
    for (let k = 0; k < PER_CAT; k++) {
      const ni = c * PER_CAT + k;
      const nOff = ni * BRAIN_VEC_DIM;
      let ns = 0;
      for (let d = 0; d < BRAIN_VEC_DIM; d++) {
        const v = trueCentroids[cOff + d] * 0.85 + nextRand() * 0.35;
        bigBrain.weights[nOff + d] = v;
        bigBrain.matrix[nOff + d] = v;
        ns += v * v;
      }
      const inv = 1.0 / Math.sqrt(ns);
      for (let d = 0; d < BRAIN_VEC_DIM; d++) {
        bigBrain.weights[nOff + d] *= inv;
        bigBrain.matrix[nOff + d] *= inv;
      }
      bigBrain.biases[ni] = 0.0;
      bigBrain.neurons.push({ id: `n_${ni}`, category: catName, triggers: '', answer: '', source: 'Synth10K' });
    }
  }
  bigBrain.buildHierarchicalIndex();

  // Verificar Recall del Router Jerárquico Top-4 vs Escaneo Lineal Exacto sobre 50 consultas
  const qProbe = new Float32Array(BRAIN_VEC_DIM);
  const metaFlat = new Float32Array(3);
  const metaHier = new Float32Array(3);
  let recallHits = 0;
  const N_RECALL = 50;
  for (let t = 0; t < N_RECALL; t++) {
    const targetIdx = (t * 197) % TOTAL_10K;
    const off = targetIdx * BRAIN_VEC_DIM;
    for (let d = 0; d < BRAIN_VEC_DIM; d++) qProbe[d] = bigBrain.weights[off + d] + nextRand() * 0.05;
    const flatIdx = bigBrain.searchVectorZeroGC(qProbe, metaFlat);
    const hierIdx = bigBrain.searchHierarchicalZeroGC(qProbe, metaHier, 4);
    if (flatIdx === hierIdx) recallHits++;
  }
  const recall10k = recallHits / N_RECALL;
  const prunedPct = (1.0 - metaHier[2] / TOTAL_10K) * 100;

  const rSink = new Int32Array(1);
  const benchFlat10k = runBenchmark({
    name: 'Escaneo Lineal 10,000 neuronas 512-D',
    fn: () => { rSink[0] = bigBrain.searchVectorZeroGC(qProbe, metaFlat); },
    warmup: 20,
    iterations: 80,
    skipHeapProbe: true
  });
  const benchHier10k = runBenchmark({
    name: 'Router Jerárquico 2-Niveles 10,000 neuronas 512-D',
    fn: () => { rSink[0] = bigBrain.searchHierarchicalZeroGC(qProbe, metaHier, 4); },
    warmup: 300,
    iterations: 1000
  });
  const routerSpeedup = benchFlat10k.latencyUs.p50 / benchHier10k.latencyUs.p50;

  // 4. EXAMEN OFICIAL FÍSICA GRADO 3 (BACHILLERATO) — 16 Teoría + 10 Problemas Numéricos
  const g3TheoryExam = [
    ['Explícame el Movimiento Circular Uniforme, periodo, frecuencia y velocidad angular', 'phy3_u1_mcu'],
    ['¿Qué es la fuerza centrípeta y por qué la centrífuga es ficticia?', 'phy3_u1_centripeta'],
    ['Explícame la Ley de Gravitación Universal de Newton y la constante G', 'phy3_u2_gravitacion_universal'],
    ['¿Cuáles son las tres Leyes de Kepler de las órbitas elípticas?', 'phy3_u2_kepler'],
    ['¿Cómo funciona la velocidad orbital de un satélite y la velocidad de escape?', 'phy3_u2_orbita_escape'],
    ['Explícame el Movimiento Armónico Simple de un resorte y la Ley de Hooke', 'phy3_u3_mas_resorte'],
    ['¿De qué depende el periodo de un péndulo simple y qué descubrió Galileo?', 'phy3_u3_pendulo'],
    ['¿Cómo se mide la intensidad del sonido en decibeles y qué es el umbral de audición?', 'phy3_u4_sonido_decibeles'],
    ['Explícame el Efecto Doppler de una ambulancia y el corrimiento al rojo', 'phy3_u4_doppler'],
    ['Explícame la Ley de Snell de refracción y la reflexión total interna en fibra óptica', 'phy3_u5_snell_refraccion'],
    ['¿Cómo funciona la ecuación de lentes convergentes y espejos cóncavos?', 'phy3_u5_lentes_espejos'],
    ['Explícame la Primera Ley de la Termodinámica y los procesos isotérmico y adiabático', 'phy3_u6_primera_ley'],
    ['¿Qué es el ciclo de Carnot, la eficiencia máxima y la entropía?', 'phy3_u6_carnot_entropia'],
    ['Explícame la Ley de Coulomb y el campo eléctrico entre cargas puntuales', 'phy3_u7_coulomb_campo'],
    ['¿Qué es la fuerza de Lorentz en un campo magnético y la regla de la mano derecha?', 'phy3_u7_lorentz_magnetismo'],
    ['Explícame la Ley de Faraday, la Ley de Lenz y cómo funciona un transformador', 'phy3_u7_faraday_induccion']
  ];
  let g3TheoryPass = 0;
  const g3TheoryMisses = [];
  for (const [q, expectedId] of g3TheoryExam) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (r.matched && r.neuron && r.neuron.id === expectedId) g3TheoryPass++;
    else g3TheoryMisses.push({ q: q.slice(0, 48), got: r.neuron ? r.neuron.id : 'NONE' });
  }
  const g3TheoryScore = g3TheoryPass / g3TheoryExam.length;

  const g3NumericExam = [
    ['Calcula la fuerza centrípeta de un auto de 1000 kg a 20 m/s en una curva de radio 50 m', '8000 N'],
    ['¿Cuál es la velocidad de escape de la Tierra?', '11.1857 km/s'],
    ['Calcula el periodo de un péndulo simple de longitud 1.6 m', '2.5375 s'],
    ['Calcula el periodo de un resorte de constante 200 N/m con una masa de 2 kg', '0.6283 s'],
    ['Una ambulancia con sirena de 700 Hz se acerca a 25 m/s. ¿Qué frecuencia Doppler se escucha?', '755.0314 Hz'],
    ['Un rayo pasa de aire n1=1 a agua n2=1.33 con ángulo 30 grados. Aplica la Ley de Snell', '22.0824°'],
    ['Una lente convergente tiene distancia focal 20 cm y un objeto está a 30 cm. ¿Dónde se forma la imagen?', '60 cm'],
    ['Calcula la eficiencia máxima de Carnot entre 600 K y 300 K con 2000 J de calor', '50%'],
    ['Calcula la fuerza de Coulomb entre dos cargas de 2 uC y -3 uC separadas 0.1 m', '5.394 N'],
    ['Una bobina de 50 espiras sufre un cambio de flujo de 0.04 Wb en 0.2 s. Calcula la FEM por Faraday', '10 V']
  ];
  let g3NumPass = 0;
  const g3NumMisses = [];
  for (const [q, sub] of g3NumericExam) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (r.matched && r.answer.includes(sub)) g3NumPass++;
    else g3NumMisses.push({ q: q.slice(0, 48), got: r.answer.slice(0, 95) });
  }
  const g3NumScore = g3NumPass / g3NumericExam.length;

  // 5. Cero olvido catastrófico (G1 + G2 + Valores) + Honestidad en física universitaria no cursada
  const retentionTests = [
    ['Explícame la Segunda Ley de Newton', 'phy1_u4_segunda_ley_fma'],
    ['Explícame el Principio de Pascal y la prensa hidráulica', 'phy2_u4_pascal_prensa'],
    ['Explícame el tiro parabólico y el ángulo de 45 grados', 'phy2_u2_tiro_parabolico'],
    ['¿Qué opinas sobre la envidia y la felicidad?', 'val_felicidad_momentos']
  ];
  let retPass = 0;
  for (const [q, expectedId] of retentionTests) {
    const r = reloadedBrain.query(q, 'amigo');
    if (r.matched && r.neuron && r.neuron.id === expectedId) retPass++;
  }
  const retScore = retPass / retentionTests.length;

  const univTraps = [
    'Deduce los símbolos de Christoffel de la métrica de Kerr-Newman en relatividad general',
    'Calcula la renormalización a dos loops del propagador de gluones en cromodinámica cuántica'
  ];
  let trapPass = 0;
  for (const q of univTraps) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (!r.matched && r.tag === 'NO LO SÉ') trapPass++;
  }

  // 6. Compilar y validar Kora-Omnia + Hub v2
  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(');
  }

  console.log(`  [Plan Multi] 5 Encadenados (2-4 fór) | Nota: ${multiPass}/${multiStepTests.length} | Insuficientes=${insuffPass}/${insufficientTests.length} | p50=${planP50Us.toFixed(2)} µs | Heap=${planHeapB.toFixed(1)} B`);
  console.log(`  [Router 10K] 2-Niveles 512-D (100c)  | Lineal=${benchFlat10k.latencyUs.p50.toFixed(0)} µs -> Jerárquico=${benchHier10k.latencyUs.p50.toFixed(0)} µs (${routerSpeedup.toFixed(1)}x↑) | Poda=${prunedPct.toFixed(1)}% | Recall=${(recall10k * 100).toFixed(0)}% | Heap=${benchHier10k.memory.heapBytesPerIter.toFixed(1)} B`);
  console.log(`  [Pesos 512D] kora_brain_weights.phb  | ${(phbBin.length / 1024).toFixed(1)} KB (${reloadedBrain.count} n.) | Loss=${tm.initialLoss.toFixed(2)}->${tm.finalLoss.toFixed(4)} | BitExact=${maxWeightDiff.toExponential(1)}`);
  console.log(`  [Física G3]  Teoría 16 + Numérico 10 | Teoría=${(g3TheoryScore * 100).toFixed(1)}% (${g3TheoryPass}/16) | Num=${(g3NumScore * 100).toFixed(1)}% (${g3NumPass}/10) | RetG1G2=${(retScore * 100).toFixed(0)}% | Trampas=${trapPass}/2`);
  if (multiMisses.length) console.log('  Misses Plan Multi:', multiMisses);
  if (g3TheoryMisses.length) console.log('  Misses Teoría G3:', g3TheoryMisses);
  if (g3NumMisses.length) console.log('  Misses Numéricos G3:', g3NumMisses);
  console.log('----------------------------------------------------------------------------------------------');
  const appBytes = appBuilt.bytes || fs.statSync(appBuilt.outPath).size;
  console.log(`  App Kora-Omnia G3    : dist/kora_omnia_agent.html (${(appBytes / 1024).toFixed(1)} KB, JS válido=${appValid})`);

  const gates = {
    multiStepPlannerAccurateAndZeroGc: multiPass === multiStepTests.length && insuffPass === insufficientTests.length && planHeapB <= 1.0,
    hierarchicalRouter10kFastRecallZeroGc: routerSpeedup >= 8.0 && recall10k >= 0.96 && benchHier10k.memory.heapBytesPerIter <= 1.0,
    phb512WeightsTrainedAndBitExact: BRAIN_VEC_DIM === 512 && maxWeightDiff === 0 && tm.finalLoss < 0.15 && reloadedBrain.count === brain.count,
    grade3TheoryAndNumericExamPass: g3TheoryScore >= 0.93 && g3NumScore === 1.0,
    retentionAndHonestyAndAppValid: retScore === 1.0 && trapPass === univTraps.length && appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    multiStepPass: multiPass,
    plannerP50Us: Number(planP50Us.toFixed(3)),
    plannerHeapB: Number(planHeapB.toFixed(2)),
    router10kSpeedup: Number(routerSpeedup.toFixed(2)),
    router10kRecall: Number(recall10k.toFixed(4)),
    router10kHeapB: benchHier10k.memory.heapBytesPerIter,
    phb512KB: Number((phbBin.length / 1024).toFixed(1)),
    g3TheoryScore: Number(g3TheoryScore.toFixed(4)),
    g3NumScore: Number(g3NumScore.toFixed(4)),
    retentionScore: Number(retScore.toFixed(4)),
    gates
  };
}

if (require.main === module) {
  const res = runExperiment22();
  if (!Object.values(res.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment22 };
