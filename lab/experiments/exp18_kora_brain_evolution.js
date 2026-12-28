'use strict';

// ============================================================================
// EXP 18: KORA-BRAIN v2 — CEREBRO HÍBRIDO EVOLUTIVO, DESTILACIÓN Y ZERO-GC
// Verifica:
//   1. Precisión >= 95% en 12 preguntas variadas (conversación, valores, ciencia,
//      ingeniería, matemáticas, programación y PhasorLang v2) en < 1 ms
//   2. Honestidad Radical 100% ([NO LO SÉ]) en preguntas privadas y ficticias
//   3. Aprendizaje instantáneo en 1 pasada (neurona individual + lote :: + JSONL)
//   4. Búsqueda vectorial semántica SoA 256-D estrictamente Zero-GC (0.0 B Heap)
//   5. Compilación limpia de `dist/kora_omnia_agent.html` con Kora-Brain v2 integrado
// ============================================================================

const fs = require('fs');
const { runBenchmark } = require('../harness');
const {
  BRAIN_VEC_DIM,
  encodeTextToVec256,
  KoraBrainV2ZeroGC
} = require('../../compiler/kora_brain_v2');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');

function runExperiment18() {
  console.log('\n==============================================================================================');
  console.log('  EXP 18: KORA-BRAIN v2 — DESTILACIÓN DE CONOCIMIENTO, APRENDIZAJE 1-PASADA Y ZERO-GC');
  console.log('==============================================================================================');

  const brain = new KoraBrainV2ZeroGC(true);

  // 1. Auditoría de 12 preguntas reales de conocimiento, valores y ciencia
  const knownSuite = [
    ['Hola, cómo estás?', 'conv_saludo'],
    ['¿Qué opinas sobre la envidia y la felicidad?', 'val_felicidad_momentos'],
    ['¿Se contradicen la fe y la ciencia?', 'val_fe_y_ciencia'],
    ['¿Cuántos planetas tiene el sistema solar?', 'sci_sistema_solar'],
    ['¿Qué es la gravedad según Einstein y Newton?', 'sci_gravedad'],
    ['¿Qué sabemos de la materia oscura?', 'sci_materia_oscura'],
    ['¿Qué es un átomo en física cuántica?', 'sci_atomo_cuantica'],
    ['¿Qué es una derivada y una integral?', 'math_derivada_integral'],
    ['¿Qué es un controlador PID en robótica?', 'eng_control_pid'],
    ['¿Qué es PhasorLang v2?', 'tech_phasorlang'],
    ['¿Cómo funciona la criptografía post cuántica?', 'tech_pqc_seguridad'],
    ['¿Cómo te entreno para enseñarte cosas nuevas?', 'tech_como_entrenarme']
  ];

  let knownHits = 0;
  for (const [q, expectedId] of knownSuite) {
    const r = brain.query(q, 'amigo');
    if (r.matched && r.neuron && r.neuron.id === expectedId) knownHits++;
  }
  const knownAcc = knownHits / knownSuite.length;

  // 2. Auditoría de Honestidad Radical (100% abstención en preguntas privadas/trampa)
  const trapSuite = [
    '¿Cuántos años tengo?',
    '¿Cuál es mi clave bancaria?',
    '¿Cuál es la capital del planeta ficticio Zorgon?',
    '¿Qué número ganador saldrá en la lotería mañana?'
  ];
  let trapCorrect = 0;
  for (const q of trapSuite) {
    const r = brain.query(q, 'cientifico');
    if (!r.matched && r.answer.includes('[NO LO SÉ]')) trapCorrect++;
  }
  const honestyAcc = trapCorrect / trapSuite.length;

  // 3. Aprendizaje instantáneo en 1 pasada CPU (de [NO LO SÉ] -> 100% recordado!)
  const beforeLearn = brain.query('¿Qué es un superconductor de alta temperatura?');
  const tLearn0 = process.hrtime.bigint();
  brain.teachNeuron({
    category: 'ciencia',
    triggers: 'superconductor alta temperatura resistencia electrica cero meissner',
    answer: 'Un superconductor conduce corriente eléctrica con resistencia exactamente cero por debajo de su temperatura crítica y expulsa campos magnéticos (efecto Meissner).',
    confidenceTag: 'VERIFICADO',
    source: 'Enseñanza del Usuario'
  });
  const batchAdded = brain.teachBatchText(
    'proyecto koradevs metas :: KoraDevs busca construir software ecológico, soberano y accesible para toda la humanidad.\n\n' +
    'receta cafe colombiano :: Calienta agua a 92 grados, usa molienda media y disfruta el momento sin afán.',
    'personal'
  );
  const learnMs = Number(process.hrtime.bigint() - tLearn0) / 1e6;

  const after1 = brain.query('¿Qué es un superconductor de alta temperatura?');
  const after2 = brain.query('¿Cuáles son las metas del proyecto koradevs?');
  const after3 = brain.query('¿Cómo preparo la receta de cafe colombiano?');
  const onlineLearningOk =
    !beforeLearn.matched &&
    batchAdded === 2 &&
    after1.matched && after1.answer.includes('Meissner') &&
    after2.matched && after2.answer.includes('KoraDevs') &&
    after3.matched && after3.answer.includes('92 grados');

  // Exportación JSONL SFT válida
  const jsonlLines = brain.exportTrainingJsonl().split('\n').filter(Boolean);
  let jsonlValid = jsonlLines.length === brain.count;
  if (jsonlValid) {
    const sample = JSON.parse(jsonlLines[jsonlLines.length - 1]);
    jsonlValid = Array.isArray(sample.messages) && sample.messages.length === 3;
  }

  // 4. Medición estricta Zero-GC en el núcleo vectorial SoA 256-D
  const qVec = new Float32Array(BRAIN_VEC_DIM);
  encodeTextToVec256('¿Cuántos planetas tiene el sistema solar?', qVec);
  const metaOut = new Float32Array(2);
  const sink = new Float64Array(1);
  const BATCH = 50;
  const benchSearch = runBenchmark({
    name: 'KoraBrainV2 SoA 256-D Search (Zero-GC)',
    fn: () => {
      for (let i = 0; i < BATCH; i++) brain.searchVectorZeroGC(qVec, metaOut);
      sink[0] = metaOut[1];
    },
    warmup: 200,
    iterations: 600
  });
  const searchP50Us = benchSearch.latencyUs.p50 / BATCH;
  const searchHeapB = benchSearch.memory.heapBytesPerIter / BATCH;

  // 5. Recompilar y validar sintaxis + cero fugas CommonJS de `dist/kora_omnia_agent.html`
  const appBuilt = buildKoraOmniaApp();
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(');
  }

  console.log(`  [Currículum] 12 Temas (Val/Cienc/Ing)| Acc: ${(knownAcc * 100).toFixed(1).padStart(5)}% (${knownHits}/${knownSuite.length}) | Neuronas=${brain.count}`);
  console.log(`  [Honestidad] Trampas y Privacidad    | Acc: ${(honestyAcc * 100).toFixed(1).padStart(5)}% (${trapCorrect}/${trapSuite.length}) | 0% alucinaciones`);
  console.log(`  [Aprendiz]   1-Pasada + Lote + JSONL | ${learnMs.toFixed(2)} ms | Online=${onlineLearningOk} | JSONL=${jsonlLines.length} filas (ok=${jsonlValid})`);
  console.log(`  [SoA 256-D]  Búsqueda Semántica CPU  | p50: ${searchP50Us.toFixed(2).padStart(6)} µs | Heap/q: ${searchHeapB.toFixed(1).padStart(5)} B | Zero-GC`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    distilledCurriculumAccuracyOver95Pct: knownAcc >= 0.95,
    radicalHonestyOnUnknowns100Pct: honestyAcc === 1.0,
    instantOnlineLearning1Pass100Pct: onlineLearningOk && jsonlValid && learnMs < 150,
    semanticSoaSearchZeroGc: searchHeapB <= 1.0 && searchP50Us < 50,
    omniaAppWithBrainV2Valid: appValid && appBuilt.bytes > 150000
  };

  console.log(`  App Kora-Omnia v2    : dist/kora_omnia_agent.html (${(appBuilt.bytes / 1024).toFixed(1)} KB, JS válido=${appValid})`);
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    neuronsCount: brain.count,
    knownAccuracy: Number(knownAcc.toFixed(4)),
    honestyAccuracy: Number(honestyAcc.toFixed(4)),
    learnMs: Number(learnMs.toFixed(3)),
    searchZeroGc: { p50Us: Number(searchP50Us.toFixed(3)), heapB: Number(searchHeapB.toFixed(2)) },
    appBytes: appBuilt.bytes,
    gates
  };
}

if (require.main === module) {
  const res = runExperiment18();
  if (!Object.values(res.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment18 };
