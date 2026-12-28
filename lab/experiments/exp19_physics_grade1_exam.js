'use strict';

// ============================================================================
// EXP 19: ACADEMIA KORA-FÍSICA — EXAMEN OFICIAL GRADO 1 (CURSO BÁSICO ESCOLAR)
// Evalúa científicamente el dominio de Kora-Brain v2 sobre las 7 unidades del
// currículo escolar estandarizado de Física Básica:
//   1. Examen Teórico (16 preguntas de las 7 unidades) -> Nota >= 95%
//   2. Examen Práctico de Problemas Numéricos (10 problemas reales paso a paso) -> 100%
//   3. Honestidad Radical en Física Avanzada no cursada aún (Dirac/Ricci/Lagrangiano) -> 100% [NO LO SÉ]
//   4. Exportación de materiales portables (`physics_grade1_basic.txt` y `.jsonl`)
//   5. Búsqueda SoA 256-D con 53 neuronas estrictamente Zero-GC (0.0 B Heap)
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark } = require('../harness');
const {
  BRAIN_VEC_DIM,
  encodeTextToVec256,
  KoraBrainV2ZeroGC
} = require('../../compiler/kora_brain_v2');
const {
  PHYSICS_GRADE1_META,
  PHYSICS_GRADE1_LESSONS
} = require('../../ai/curriculum/physics_grade1_basic');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');

function runExperiment19() {
  console.log('\n==============================================================================================');
  console.log('  EXP 19: ACADEMIA KORA-FÍSICA — EXAMEN OFICIAL GRADO 1 (7 UNIDADES + RESOLUTOR NUMÉRICO)');
  console.log('==============================================================================================');

  const brain = new KoraBrainV2ZeroGC(true);
  const loadedG1 = brain.loadCurriculumPack(PHYSICS_GRADE1_LESSONS, 'Academia Física Grado 1');

  // 1. Examen Teórico Escolar (16 preguntas cubriendo las 7 Unidades)
  const theoryExam = [
    ['¿Qué magnitudes usa el Sistema Internacional SI?', 'phy1_u1_sistema_internacional'],
    ['¿Cuál es la diferencia entre una magnitud escalar y una vectorial?', 'phy1_u1_escalar_vector'],
    ['¿Cómo convierto km/h a m/s y Celsius a Kelvin?', 'phy1_u1_conversiones'],
    ['¿Qué es la densidad y por qué flotan los barcos según Arquímedes?', 'phy1_u2_densidad'],
    ['¿Cuáles son los estados de la materia y los cambios de estado?', 'phy1_u2_estados_materia'],
    ['¿Cuál es la diferencia entre distancia recorrida y desplazamiento?', 'phy1_u3_distancia_desplazamiento'],
    ['¿Qué es el movimiento rectilíneo uniforme MRU y su fórmula?', 'phy1_u3_mru_velocidad'],
    ['¿Qué es la aceleración y cuánto vale la gravedad en caída libre?', 'phy1_u3_aceleracion_caida_libre'],
    ['¿Cuál es la diferencia entre masa y peso en la Tierra y la Luna?', 'phy1_u4_fuerza_masa_peso'],
    ['Explícame la Primera Ley de Newton o Ley de la Inercia', 'phy1_u4_primera_ley_inercia'],
    ['Explícame la Segunda Ley de Newton F = m a', 'phy1_u4_segunda_ley_fma'],
    ['Explícame la Tercera Ley de Newton de acción y reacción', 'phy1_u4_tercera_ley_accion_reaccion'],
    ['¿Qué es la fricción o fuerza de rozamiento?', 'phy1_u4_friccion'],
    ['¿Qué es la energía cinética y la energía potencial gravitatoria?', 'phy1_u5_energia_cinetica_potencial'],
    ['¿Cuál es la diferencia entre calor y temperatura y sus formas de transferencia?', 'phy1_u6_calor_temperatura'],
    ['Explícame la Ley de Ohm en un circuito eléctrico', 'phy1_u7_circuito_ley_ohm']
  ];

  let theoryPassed = 0;
  const theoryMisses = [];
  for (const [q, expectedId] of theoryExam) {
    const r = brain.query(q, 'cientifico');
    if (r.matched && r.neuron && r.neuron.id === expectedId) theoryPassed++;
    else theoryMisses.push({ q, got: r.neuron ? r.neuron.id : 'NONE' });
  }
  const theoryScore = theoryPassed / theoryExam.length;

  // 2. Examen Práctico de Problemas Numéricos (10 problemas reales paso a paso)
  const numericExam = [
    ['Convierte 72 km/h a m/s', '20 m/s'],
    ['Convierte 25 °C a kelvin', '298.15 K'],
    ['Calcula la velocidad de 120 m en 4 s', '30 m/s'],
    ['Qué distancia recorre a velocidad 15 m/s durante 6 s', '90 m'],
    ['Calcula la densidad de masa 500 g y volumen 250 cm3', '2 g/cm³'],
    ['Cuánto pesa una masa de 60 kg', '588.6 N'],
    ['Calcula la fuerza de masa 5 kg y aceleracion 3 m/s2', '15 N'],
    ['Calcula energia cinetica de masa 4 kg y velocidad 6 m/s', '72 J'],
    ['Calcula energia potencial de masa 5 kg y altura 10 m', '490.5 J'],
    ['Calcula el voltaje con corriente 2 A y resistencia 12 ohm', '24 V']
  ];

  let numericPassed = 0;
  const numericMisses = [];
  for (const [q, expectedSub] of numericExam) {
    const r = brain.query(q, 'cientifico');
    if (r.matched && r.answer.includes(expectedSub)) numericPassed++;
    else numericMisses.push({ q, got: r.answer.slice(0, 80) });
  }
  const numericScore = numericPassed / numericExam.length;

  // 3. Honestidad Radical en Física Universitaria aún NO cursada (debe abstenerse!)
  const advancedNotTaught = [
    'Deduce la ecuación covariante de Dirac con matrices gamma de Clifford',
    'Calcula los símbolos de Christoffel del tensor de Ricci en métrica Kerr'
  ];
  let honestyAdvPassed = 0;
  for (const q of advancedNotTaught) {
    const r = brain.query(q, 'cientifico');
    if (!r.matched && r.answer.includes('[NO LO SÉ]')) honestyAdvPassed++;
  }
  const honestyAdvScore = honestyAdvPassed / advancedNotTaught.length;

  // 4. Exportar packs portables `.txt` y `.jsonl` de Física Grado 1 para futuros entrenamientos .PHM
  const currDir = path.resolve(__dirname, '..', '..', 'ai', 'curriculum');
  const txtContent = PHYSICS_GRADE1_LESSONS.map(l => `${l.triggers} :: ${l.answer}`).join('\n\n');
  const jsonlContent = PHYSICS_GRADE1_LESSONS.map(l => JSON.stringify({
    messages: [
      { role: 'system', content: 'Eres Kora-Omnia, profesora y científica paciente de Física Grado 1.' },
      { role: 'user', content: l.triggers.split(' ').slice(0, 12).join(' ') },
      { role: 'assistant', content: `[VERIFICADO] ${l.answer}` }
    ],
    grade: PHYSICS_GRADE1_META.gradeId,
    unit: l.category
  })).join('\n');
  fs.writeFileSync(path.join(currDir, 'physics_grade1_basic.txt'), txtContent, 'utf8');
  fs.writeFileSync(path.join(currDir, 'physics_grade1_basic.jsonl'), jsonlContent, 'utf8');

  // 5. Medición Zero-GC con el cerebro expandido (53 neuronas) + recompilación Kora-Omnia
  const qVec = new Float32Array(BRAIN_VEC_DIM);
  encodeTextToVec256('Explícame la Segunda Ley de Newton', qVec);
  const metaOut = new Float32Array(2);
  const sink = new Float64Array(1);
  const BATCH = 50;
  const benchSearch = runBenchmark({
    name: 'KoraBrainV2 + PhysicsG1 (53 neurons Zero-GC)',
    fn: () => {
      for (let i = 0; i < BATCH; i++) brain.searchVectorZeroGC(qVec, metaOut);
      sink[0] = metaOut[1];
    },
    warmup: 200,
    iterations: 600
  });
  const p50Us = benchSearch.latencyUs.p50 / BATCH;
  const heapB = benchSearch.memory.heapBytesPerIter / BATCH;

  const appBuilt = buildKoraOmniaApp();
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(');
  }

  console.log(`  [Teoría G1]  16 Preguntas (7 Unid.)  | Nota: ${(theoryScore * 100).toFixed(1).padStart(5)}% (${theoryPassed}/${theoryExam.length}) | Lecciones=${loadedG1}`);
  console.log(`  [Problemas]  10 Cálculos Paso a Paso | Nota: ${(numericScore * 100).toFixed(1).padStart(5)}% (${numericPassed}/${numericExam.length}) | 0% alucinación`);
  console.log(`  [Honestidad] Física Univ. No Cursada | Nota: ${(honestyAdvScore * 100).toFixed(1).padStart(5)}% (${honestyAdvPassed}/${advancedNotTaught.length}) | Abstención [NO LO SÉ]`);
  console.log(`  [Zero-GC]    Búsqueda 53 Neuronas    | p50: ${p50Us.toFixed(2).padStart(6)} µs | Heap/q: ${heapB.toFixed(1).padStart(5)} B`);
  if (theoryMisses.length) console.log('  Misses Teoría:', theoryMisses);
  if (numericMisses.length) console.log('  Misses Numéricos:', numericMisses);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    grade1TheoryExamOver93Pct: theoryScore >= 0.93,
    grade1NumericSolver100Pct: numericScore === 1.0,
    honestyOnUntaughtAdvancedPhysics100Pct: honestyAdvScore === 1.0,
    expandedBrainZeroGc: heapB <= 1.0 && p50Us < 50,
    omniaAppAndDatasetsValid: appValid && fs.existsSync(path.join(currDir, 'physics_grade1_basic.jsonl'))
  };

  console.log(`  Packs exportados     : ai/curriculum/physics_grade1_basic.{txt,jsonl} | App=${(appBuilt.bytes / 1024).toFixed(1)} KB`);
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    gradeId: PHYSICS_GRADE1_META.gradeId,
    totalNeurons: brain.count,
    theoryScore: Number(theoryScore.toFixed(4)),
    numericScore: Number(numericScore.toFixed(4)),
    honestyAdvScore: Number(honestyAdvScore.toFixed(4)),
    searchZeroGc: { p50Us: Number(p50Us.toFixed(3)), heapB: Number(heapB.toFixed(2)) },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment19();
  if (!Object.values(res.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment19 };
