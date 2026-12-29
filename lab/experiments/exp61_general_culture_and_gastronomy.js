'use strict';

// ============================================================================
// EXP 61: CULTURA GENERAL OBJETIVA, HISTORIA/GEOGRAFÍA ACTUALIZADA Y
//         GASTRONOMÍA MUNDIAL (RECETAS, SABORES Y CULTURAS CULINARIAS)
//         (307 -> 347 NEURONAS 512-D + .PHB / .PHM UNIFICADO + CERO OLVIDO)
// ============================================================================

const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');
const { KoraBrainV2ZeroGC } = require('../../compiler/kora_brain_v2');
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
const { SPANISH_LIT_LESSONS } = require('../../ai/curriculum/spanish_literature_univ');
const { SOCIAL_SCIENCES_LESSONS } = require('../../ai/curriculum/social_sciences_grades_1_to_4');
const { CHEMISTRY_LESSONS } = require('../../ai/curriculum/chemistry_grades_1_to_4');
const { LOGIC_IQ_LESSONS } = require('../../ai/curriculum/logic_iq_course');
const { SCULPTURE_3D_LESSONS } = require('../../ai/curriculum/sculpture_3d_course');
const { GENERAL_CULTURE_LESSONS } = require('../../ai/curriculum/general_culture_world_2026');
const { CULINARY_GASTRONOMY_LESSONS } = require('../../ai/curriculum/culinary_gastronomy_world');
const { buildUnifiedSovereignPhm } = require('../../tools/fuse_phl_into_phm');

function normSimple(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function evalSuite(brain, cases) {
  let pass = 0;
  for (const c of cases) {
    const r = brain.query(c.q, 'cientifico');
    const txt = normSimple(r.answer || '');
    const ok = Boolean(r.matched && c.expectAny.some(k => txt.includes(k)));
    if (ok) pass++;
    else console.log(`  [MISS] ${c.q} -> matched=${r.matched} score=${r.score} id=${r.neuron ? r.neuron.id : null}`);
  }
  return { pass, total: cases.length, pct: Number(((pass / cases.length) * 100).toFixed(1)) };
}

function runExperiment61() {
  console.log('\n==============================================================================================');
  console.log('  EXP 61: CULTURA GENERAL, HISTORIA/GEOGRAFÍA ACTUALIZADA Y GASTRONOMÍA MUNDIAL (347 n.)      ');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const modelsDir = path.join(rootDir, 'ai', 'models');

  const t0 = performance.now();
  const brain = new KoraBrainV2ZeroGC(true);
  // 16 currículos previos (307 neuronas)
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
  brain.loadCurriculumPack(ALL_LIFE_SCIENCES_LESSONS, 'Academia Ciencias de la Vida G1-G4', false);
  brain.loadCurriculumPack(SPANISH_LIT_LESSONS, 'Academia Español y Literatura', false);
  brain.loadCurriculumPack(SOCIAL_SCIENCES_LESSONS, 'Academia Ciencias Sociales G1-G4', false);
  brain.loadCurriculumPack(CHEMISTRY_LESSONS, 'Academia Química G1-G4', false);
  brain.loadCurriculumPack(LOGIC_IQ_LESSONS, 'Academia Lógica e IQ', false);
  brain.loadCurriculumPack(SCULPTURE_3D_LESSONS, 'Academia Escultura 3D', false);

  // 2 nuevos currículos (+40 neuronas -> 347 neuronas 512-D)
  brain.loadCurriculumPack(GENERAL_CULTURE_LESSONS, 'Academia Cultura General y Mundo', false);
  brain.loadCurriculumPack(CULINARY_GASTRONOMY_LESSONS, 'Academia Gastronomía Mundial', false);

  // Entrenamiento profundo 512-D (44 épocas, lr=0.68) para 347 clases sin olvido
  brain.trainNeuralWeights(44, 0.68);
  const trainMs = Number((performance.now() - t0).toFixed(1));

  const phbPath = path.join(modelsDir, 'kora_brain_weights.phb');
  const phbBin = brain.exportPhbWeightsBinary();
  fs.writeFileSync(phbPath, phbBin);

  const base15B = path.join(modelsDir, 'kora_mind_1.5b_es.phm');
  const unified15B = path.join(modelsDir, 'kora_sovereign_1.5b_unified.phm');
  let unifiedOk = true;
  if (fs.existsSync(base15B)) {
    const uInfo = buildUnifiedSovereignPhm(base15B, phbPath, unified15B, null);
    unifiedOk = uInfo.embeddedPhbBytes === phbBin.length && fs.existsSync(unified15B);
  }

  // Examen 1: Cultura General, Historia y Geografía Actualizada (6 preguntas)
  const cultureExam = evalSuite(brain, [
    { q: '¿Qué océanos conectan el Canal de Panamá y el Canal de Suez?', expectAny: ['panama', 'suez', 'atlantico', 'mediterraneo'] },
    { q: '¿Qué alimentos aportó América al mundo en el Intercambio Colombino de 1492?', expectAny: ['papa', 'maiz', 'tomate', 'cacao'] },
    { q: '¿Cuáles son las 7 Maravillas del Mundo Moderno?', expectAny: ['machu picchu', 'coliseo', 'petra', 'taj mahal'] },
    { q: '¿Por qué existen las estaciones del año y cómo funcionan los husos horarios?', expectAny: ['23.4', 'greenwich', 'inclinacion', 'husos'] },
    { q: '¿Qué hitos marcaron la carrera espacial desde el Apolo 11 hasta el telescopio James Webb?', expectAny: ['apolo 11', 'james webb', 'artemis', '1969'] },
    { q: '¿Cómo distinguir información objetiva y verificar fuentes frente a noticias falsas?', expectAny: ['fuentes', 'evidencia', 'sesgo', 'objetiva'] }
  ]);

  // Examen 2: Gastronomía Mundial, Recetas y Combinaciones de Sabores (6 preguntas)
  const gastroExam = evalSuite(brain, [
    { q: '¿Cuáles son los 5 sabores básicos y cómo equilibrar un plato en cocina?', expectAny: ['umami', 'acido', 'salado', 'equilibra'] },
    { q: '¿Qué es la reacción de Maillard en cocina y por qué lo dorado sabe mejor?', expectAny: ['maillard', 'aminoacidos', '140', 'dorados'] },
    { q: '¿Qué combinaciones de especias y hierbas aromáticas funcionan mejor en cocina?', expectAny: ['albahaca', 'cilantro', 'comino', 'jengibre'] },
    { q: '¿Qué ingredientes lleva el ajiaco santafereño y la bandeja paisa de la cocina colombiana?', expectAny: ['ajiaco', 'guascas', 'bandeja paisa', 'hogao'] },
    { q: '¿Cómo se prepara un ceviche peruano y qué hace el limón al pescado?', expectAny: ['ceviche', 'limon', 'desnaturaliza', 'aji'] },
    { q: '¿Cuál es el secreto del caldo dashi japonés y el tueste tadka de especias en la cocina india?', expectAny: ['dashi', 'kombu', 'tadka', 'especias'] }
  ]);

  // Examen 3: Retención Cero Olvido de facultades previas (6 preguntas)
  const retentionExam = evalSuite(brain, [
    { q: '¿Cuáles fueron las causas económicas y políticas de la Revolución Francesa de 1789?', expectAny: ['impuestos', 'monarquia', '1789'] },
    { q: 'En química cuántica, ¿por qué el orbital 4s se llena antes que el 3d en el potasio pero se ioniza primero?', expectAny: ['penetracion', 'apantallamiento', '3d'] },
    { q: 'Explica la segunda ley de Newton F = m * a', expectAny: ['fuerza', 'masa', 'aceleracion'] },
    { q: '¿Qué es una derivada y para qué sirve en cálculo?', expectAny: ['derivada', 'tasa', 'cambio', 'pendiente'] },
    { q: '¿Qué son los principios SOLID en diseño de software?', expectAny: ['solid', 'responsabilidad', 'inversion'] },
    { q: '¿Qué es CRISPR-Cas9 en biología molecular?', expectAny: ['crispr', 'adn', 'edicion'] }
  ]);

  // Latencia Zero-GC (warmup + 500 consultas)
  for (let i = 0; i < 30; i++) brain.query('¿Qué es la reacción de Maillard en cocina?', 'cientifico');
  const tQ0 = performance.now();
  for (let i = 0; i < 500; i++) brain.query('¿Qué es la reacción de Maillard en cocina?', 'cientifico');
  const avgQueryUs = Number((((performance.now() - tQ0) * 1000) / 500).toFixed(1));

  console.log(`  [Entreno ]   347 neuronas 512-D      | N=${brain.count} | ${trainMs} ms | .PHB=${(phbBin.length / 1024).toFixed(1)} KB | 1.5B Unif=${unifiedOk}`);
  console.log(`  [Cultura ]   Hist./Geog./Obj. 2026   | ${cultureExam.pct}% (${cultureExam.pass}/${cultureExam.total})`);
  console.log(`  [Cocina  ]   Recetas/Sabores/Cult.   | ${gastroExam.pct}% (${gastroExam.pass}/${gastroExam.total})`);
  console.log(`  [Retenc. ]   Cero Olvido Previo      | ${retentionExam.pct}% (${retentionExam.pass}/${retentionExam.total}) | Latencia=${avgQueryUs} µs`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    neuronsExpandedTo347: brain.count >= 347,
    phbAndUnified15BExported: phbBin.length > 700000 && unifiedOk,
    generalCultureMastery100Pct: cultureExam.pct === 100,
    gastronomyMastery100Pct: gastroExam.pct === 100,
    zeroCatastrophicForgetting: retentionExam.pct === 100,
    ultraLowLatencySub2500Us: avgQueryUs < 2500
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp61_general_culture_and_gastronomy',
    title: 'Exp 61: Cultura General Objetiva, Historia/Geografía y Gastronomía Mundial (347 neuronas)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      neuronCount: brain.count,
      trainMs,
      phbBytes: phbBin.length,
      avgQueryUs,
      culturePct: cultureExam.pct,
      gastroPct: gastroExam.pct,
      retentionPct: retentionExam.pct
    },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment61();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment61 };
