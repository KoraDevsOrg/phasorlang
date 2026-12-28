'use strict';

// ============================================================================
// EXP 33: FACULTADES DE MATEMÁTICAS (G1–G4) Y CIENCIAS DE LA VIDA (G1–G4)
//         EN BLOQUE · 241 NEURONAS 512-D · PESOS .PHB + RE-UNIFICACIÓN 1.5B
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
const { UI_UX_DESIGN_LESSONS } = require('../../ai/curriculum/ui_ux_design_univ');
const { TERMINAL_GIT_LESSONS } = require('../../ai/curriculum/terminal_git_ops_univ');
const { ALL_MATH_GRADES_LESSONS } = require('../../ai/curriculum/math_grades_1_to_4');
const { ALL_LIFE_SCIENCES_LESSONS } = require('../../ai/curriculum/life_sciences_grades_1_to_4');
const { buildUnifiedSovereignPhm } = require('../../tools/fuse_phl_into_phm');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function runExperiment33() {
  console.log('\n==============================================================================================');
  console.log('  EXP 33: MATEMÁTICAS (G1–G4) + CIENCIAS DE LA VIDA (G1–G4) EN BLOQUE (241 n. 512-D)        ');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const modelsDir = path.join(rootDir, 'ai', 'models');
  const currDir = path.join(rootDir, 'ai', 'curriculum');
  const dsDir = path.join(rootDir, 'ai', 'datasets');

  // 1. Entrenar todas las facultades juntas en pesos reales 512-D (241 neuronas)
  const brain = new KoraBrainV2ZeroGC(true);
  brain.loadCurriculumPack(PHYSICS_GRADE1_LESSONS, 'Academia Física Grado 1', false);
  brain.loadCurriculumPack(PHYSICS_GRADE2_LESSONS, 'Academia Física Grado 2', false);
  brain.loadCurriculumPack(PHYSICS_GRADE3_LESSONS, 'Academia Física Grado 3', false);
  brain.loadCurriculumPack(PHYSICS_GRADE4_LESSONS, 'Academia Física Grado 4', false);
  brain.loadCurriculumPack(SOFTWARE_ARCH_LESSONS, 'Academia Arquitectura de Software', false);
  brain.loadCurriculumPack(SOFTWARE_DESIGN_LESSONS, 'Academia Diseño de Software', false);
  brain.loadCurriculumPack(PHASORLANG_MASTERY_LESSONS, 'Academia PhasorLang v2', false);
  brain.loadCurriculumPack(UI_UX_DESIGN_LESSONS, 'Academia Diseño UI/UX', false);
  brain.loadCurriculumPack(TERMINAL_GIT_LESSONS, 'Academia Consola y Git', false);
  brain.loadCurriculumPack(ALL_MATH_GRADES_LESSONS, 'Academia Matemáticas G1-G4', false);
  brain.loadCurriculumPack(ALL_LIFE_SCIENCES_LESSONS, 'Academia Ciencias de la Vida G1-G4', true);
  const tm = brain.trainingMetrics;

  const phbPath = path.join(modelsDir, 'kora_brain_weights.phb');
  const phbBin = brain.exportPhbWeightsBinary();
  fs.writeFileSync(phbPath, phbBin);

  // Exportar packs .txt/.jsonl + dataset maestro SFT
  const toTxt = arr => arr.map(l => `${l.triggers} :: ${l.answer}`).join('\n\n');
  const toJsonl = (arr, sysRole) => arr.map(l => JSON.stringify({
    messages: [
      { role: 'system', content: sysRole },
      { role: 'user', content: l.triggers.split(' ').slice(0, 12).join(' ') },
      { role: 'assistant', content: `[VERIFICADO] ${l.answer}` }
    ],
    unit: l.category
  })).join('\n');

  fs.writeFileSync(path.join(currDir, 'math_grades_1_to_4.txt'), toTxt(ALL_MATH_GRADES_LESSONS), 'utf8');
  fs.writeFileSync(path.join(currDir, 'math_grades_1_to_4.jsonl'), toJsonl(ALL_MATH_GRADES_LESSONS, 'Eres Kora-Omnia, profesora rigurosa de Matemáticas (Grados 1 a 4).'), 'utf8');
  fs.writeFileSync(path.join(currDir, 'life_sciences_grades_1_to_4.txt'), toTxt(ALL_LIFE_SCIENCES_LESSONS), 'utf8');
  fs.writeFileSync(path.join(currDir, 'life_sciences_grades_1_to_4.jsonl'), toJsonl(ALL_LIFE_SCIENCES_LESSONS, 'Eres Kora-Omnia, científica experta en Ciencias de la Vida y de la Tierra (Grados 1 a 4).'), 'utf8');
  fs.writeFileSync(path.join(dsDir, 'kora_master_sft.jsonl'), brain.exportTrainingJsonl(), 'utf8');

  // Re-unificar modelo único 1.5B con las 241 neuronas .PHB embebidas
  const base15B = path.join(modelsDir, 'kora_mind_1.5b_es.phm');
  const unified15B = path.join(modelsDir, 'kora_sovereign_1.5b_unified.phm');
  let unifiedOk = true;
  if (fs.existsSync(base15B)) {
    const uInfo = buildUnifiedSovereignPhm(base15B, phbPath, unified15B, null);
    unifiedOk = uInfo.embeddedPhbBytes === phbBin.length && fs.existsSync(unified15B);
  }

  // Recargar bit-exacto desde disco
  const reloadedBrain = new KoraBrainV2ZeroGC(false);
  reloadedBrain.importPhbWeightsBinary(new Uint8Array(fs.readFileSync(phbPath)));
  let maxWeightDiff = 0;
  for (let i = 0; i < brain.count * BRAIN_VEC_DIM; i++) {
    const d = Math.abs(brain.weights[i] - reloadedBrain.weights[i]);
    if (d > maxWeightDiff) maxWeightDiff = d;
  }

  // 2. Examen Facultad de Matemáticas G1–G4 (16 preguntas, 4 por grado)
  const mathExam = [
    ['Explícame el orden de operaciones PEMDAS con paréntesis, potencias y multiplicación', 'mat1_u1_operaciones_pemdas'],
    ['¿Cómo funciona la regla de tres simple en proporcionalidad directa e inversa?', 'mat1_u2_regla_de_tres'],
    ['Explícame el Teorema de Pitágoras en un triángulo rectángulo y la distancia euclidiana', 'mat1_u3_pitagoras'],
    ['¿Qué diferencia la media, la mediana, la moda y la desviación estándar en estadística básica?', 'mat1_u4_estadistica_basica'],
    ['¿Cómo se resuelve una ecuación cuadrática con la fórmula general y el discriminante?', 'mat2_u2_cuadratica_discriminante'],
    ['Explícame seno, coseno, tangente y la identidad pitagórica sen2 + cos2 = 1', 'mat2_u3_trigonometria_identidades'],
    ['Explícame la probabilidad clásica de Laplace, permutaciones y combinaciones', 'mat2_u4_probabilidad_combinatoria'],
    ['¿Qué son los números complejos, la fórmula de Euler y los fasores?', 'mat2_u4_complejos_fasores'],
    ['Explícame qué es una derivada, la regla de la cadena y cómo halla máximos y mínimos', 'mat3_u1_derivadas_optimizacion'],
    ['Explícame los polinomios de Chebyshev y las series de Taylor en cálculo continuo', 'mat3_u2_taylor_chebyshev'],
    ['¿Qué son los eigenvalores y eigenvectores y cómo se usan en PCA?', 'mat3_u3_eigenvalores_pca'],
    ['Explícame el Teorema de Bayes en probabilidad condicional', 'mat3_u4_bayes_condicional'],
    ['¿Cómo descompone señales la Transformada de Fourier entre dominio del tiempo y frecuencia?', 'mat4_u1_transformada_fourier'],
    ['Explícame el cálculo multivariable: gradiente, divergencia y rotacional', 'mat4_u2_multivariable_gradiente'],
    ['¿Por qué la criptografía post-cuántica sobre retículos ML-KEM resiste el algoritmo de Shor?', 'mat4_u3_criptografia_reticulos_pqc'],
    ['Explícame el descenso por gradiente SGD, AdamW y el sobreajuste overfitting', 'mat4_u4_optimizacion_sgd_adamw']
  ];
  let mathPass = 0;
  const mathMisses = [];
  for (const [q, expectedId] of mathExam) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (r.matched && r.neuron && r.neuron.id === expectedId) mathPass++;
    else mathMisses.push({ q: q.slice(0, 48), got: r.neuron ? r.neuron.id : 'NONE' });
  }
  const mathScore = mathPass / mathExam.length;

  // 3. Examen Facultad de Ciencias de la Vida G1–G4 (16 preguntas, 4 por grado)
  const lifeExam = [
    ['¿Qué diferencia una célula procariota de una eucariota y qué hacen las mitocondrias?', 'bio1_u1_celula_organulos'],
    ['Explícame la fotosíntesis en las plantas y la respiración celular', 'bio1_u2_fotosintesis_respiracion'],
    ['¿Cómo funcionan los sistemas circulatorio, respiratorio y digestivo del cuerpo humano?', 'bio1_u3_sistemas_cuerpo_humano'],
    ['¿Cuáles son los pasos del método científico, hipótesis falsable y grupo control?', 'bio1_u4_metodo_cientifico'],
    ['Explícame la estructura de doble hélice del ADN, ARN y pares de bases A-T y C-G', 'bio2_u1_adn_arn_replicacion'],
    ['¿Cuál es la diferencia entre mitosis y meiosis en la división celular?', 'bio2_u1_mitosis_meiosis'],
    ['¿En qué se diferencian bacterias y virus y por qué los antibióticos no sirven contra virus?', 'bio2_u3_bacterias_virus_hongos'],
    ['Explícame cómo funcionan las placas tectónicas, volcanes y terremotos', 'bio2_u4_tectonica_geologia'],
    ['Explícame el dogma central de la biología molecular: transcripción, traducción y proteínas', 'bio3_u1_dogma_central_proteinas'],
    ['¿Cómo produce ATP el metabolismo mediante glucólisis y ciclo de Krebs?', 'bio3_u2_metabolismo_atp_krebs'],
    ['¿Qué es la neuroplasticidad del cerebro y cómo consolida memoria el hipocampo?', 'bio3_u3_plasticidad_memoria'],
    ['Explícame cómo funciona la edición genética CRISPR-Cas9 y la PCR', 'bio3_u3_biotecnologia_crispr'],
    ['¿Qué es el microbioma humano y cómo se conecta por el eje intestino-cerebro?', 'bio4_u1_microbioma_simbiosis'],
    ['Explícame la astrobiología, los extremófilos y la búsqueda de biofirmas en exoplanetas', 'bio4_u2_origen_vida_astrobiologia'],
    ['¿Por qué el cerebro humano consume solo 20 Watts en neurobiología computacional?', 'bio4_u3_neurobiologia_vs_ia'],
    ['¿Cuáles son los 4 principios de la bioética y el respeto a la dignidad humana?', 'bio4_u4_bioetica_dignidad']
  ];
  let lifePass = 0;
  const lifeMisses = [];
  for (const [q, expectedId] of lifeExam) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (r.matched && r.neuron && r.neuron.id === expectedId) lifePass++;
    else lifeMisses.push({ q: q.slice(0, 48), got: r.neuron ? r.neuron.id : 'NONE' });
  }
  const lifeScore = lifePass / lifeExam.length;

  // 4. Retención 100% de todas las facultades previas
  const retTests = [
    ['¿Cómo funciona el permiso Default-Deny, el token de un solo uso y el Auto-Relock?', 'cli_u6_token_permiso_auto_relock'],
    ['¿Por qué un botón debe ir en un lugar mejor que en otro (acción primaria vs destructiva)?', 'ux_u2_ubicacion_botones'],
    ['Explícame Clean Architecture y la Arquitectura Hexagonal de puertos y adaptadores', 'arq_u3_clean_hexagonal'],
    ['Explícame el cuanto de Planck y el efecto fotoeléctrico en paneles solares', 'phy4_u2_planck_fotoelectrico'],
    ['¿Qué opinas sobre la envidia y la felicidad?', 'val_felicidad_momentos']
  ];
  let retPass = 0;
  for (const [q, expectedId] of retTests) {
    const r = reloadedBrain.query(q, 'amigo');
    if (r.matched && r.neuron && r.neuron.id === expectedId) retPass++;
  }
  const retScore = retPass / retTests.length;

  // 5. Router Jerárquico 2N Zero-GC sobre 241 neuronas 512-D
  const qVec = new Float32Array(BRAIN_VEC_DIM);
  encodeTextToVec512('Explícame la Transformada de Fourier y la fotosíntesis', qVec);
  const metaOut = new Float32Array(3);
  const sink = new Int32Array(1);
  const BATCH = 50;
  const benchHier = runBenchmark({
    name: 'KoraBrainV2 Router 2N 512-D (241 neuronas Zero-GC)',
    fn: () => {
      for (let i = 0; i < BATCH; i++) sink[0] = reloadedBrain.searchHierarchicalZeroGC(qVec, metaOut, 4);
    },
    warmup: 400,
    iterations: 1000
  });
  const p50Us = benchHier.latencyUs.p50 / BATCH;
  const heapB = benchHier.memory.heapBytesPerIter / BATCH;

  // 6. Recompilar Kora-Omnia + Hub v2 y validar 5 facultades + 0 fugas CJS
  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(') &&
      html.includes('value="matematicas"') && html.includes('value="vida"') && html.includes('academyFacultySel');
  }

  console.log(`  [Pesos 512D] kora_brain_weights.phb  | ${(phbBin.length / 1024).toFixed(1)} KB (${reloadedBrain.count} n., ${reloadedBrain.catCount} cat.) | Loss=${tm.initialLoss.toFixed(2)}->${tm.finalLoss.toFixed(4)} | BitExact=${maxWeightDiff.toExponential(1)}`);
  console.log(`  [Matemát. ]  Examen G1–G4 (16 preg.) | Nota: ${(mathScore * 100).toFixed(1)}% (${mathPass}/16) | 1.5B Unif=${unifiedOk}`);
  console.log(`  [C. Vida  ]  Examen G1–G4 (16 preg.) | Nota: ${(lifeScore * 100).toFixed(1)}% (${lifePass}/16) | Retención Previos=${(retScore * 100).toFixed(0)}%`);
  console.log(`  [Router 2N]  Inferencia 512-D ZeroGC | p50=${p50Us.toFixed(2)} µs | Heap/q=${heapB.toFixed(1)} B | Eval=${metaOut[2]}/${reloadedBrain.count}`);
  if (mathMisses.length) console.log('  Misses Math:', mathMisses);
  if (lifeMisses.length) console.log('  Misses Life:', lifeMisses);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    phb512Weights241BitExact: BRAIN_VEC_DIM === 512 && maxWeightDiff === 0 && tm.finalLoss < 0.25 && reloadedBrain.count >= 240,
    mathGrades1To4ExamOver93Pct: mathScore >= 0.93,
    lifeSciencesGrades1To4ExamOver93Pct: lifeScore >= 0.93,
    retentionAndZeroGcUnifiedAppValid: retScore === 1.0 && unifiedOk && heapB <= 1.0 && p50Us < 100 && appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    neuronCount: reloadedBrain.count,
    mathScore: Number(mathScore.toFixed(4)),
    lifeScore: Number(lifeScore.toFixed(4)),
    retScore: Number(retScore.toFixed(4)),
    routerP50Us: Number(p50Us.toFixed(3)),
    routerHeapB: Number(heapB.toFixed(2)),
    gates
  };
}

if (require.main === module) {
  const r = runExperiment33();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment33 };
