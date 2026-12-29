'use strict';

// ============================================================================
// EXP 59: FASE 2 — ENTRENAMIENTO REAL 512-D DE CIENCIAS SOCIALES (G1-G4),
//         QUÍMICA GENERAL/CUÁNTICA/BIOQUÍMICA (G1-G4), LÓGICA/IQ Y ESCULTURA 3D
//         (253 -> 307 NEURONAS + RE-UNIFICACIÓN .PHB / .PHM + RETENCIÓN 100%)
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
const { buildUnifiedSovereignPhm } = require('../../tools/fuse_phl_into_phm');

function normalizeSimple(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function evalSuite(brain, cases) {
  let pass = 0;
  const details = [];
  for (const c of cases) {
    const r = brain.query(c.q, 'cientifico');
    const txt = normalizeSimple(r.answer || '');
    const ok = r.matched && c.expectAny.some(k => txt.includes(k));
    if (ok) pass++;
    details.push({ q: c.q.slice(0, 56), ok, score: Number((r.score || 0).toFixed(3)), id: r.neuron ? r.neuron.id : null });
  }
  return { pass, total: cases.length, pct: Number(((pass / cases.length) * 100).toFixed(1)), details };
}

function runExperiment59() {
  console.log('\n==============================================================================================');
  console.log('  EXP 59: FASE 2 — CEREBRO 512-D 307 NEURONAS (SOCIALES + QUÍMICA + LÓGICA/IQ + ESCULTURA 3D) ');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const modelsDir = path.join(rootDir, 'ai', 'models');

  const tTrain0 = performance.now();
  const brain = new KoraBrainV2ZeroGC(true);
  // 12 currículos previos (253 neuronas) — cero olvido catastrófico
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

  // 4 nuevos currículos Fase 1-2 (+54 neuronas -> 307 neuronas 512-D)
  brain.loadCurriculumPack(SOCIAL_SCIENCES_LESSONS, 'Academia Ciencias Sociales G1-G4', false);
  brain.loadCurriculumPack(CHEMISTRY_LESSONS, 'Academia Química G1-G4', false);
  brain.loadCurriculumPack(LOGIC_IQ_LESSONS, 'Academia Lógica e IQ', false);
  brain.loadCurriculumPack(SCULPTURE_3D_LESSONS, 'Academia Escultura 3D', false);
  // Entrenamiento profundo 512-D para 307 clases (40 épocas, lr=0.65 -> margen alto sin olvido)
  brain.trainNeuralWeights(40, 0.65);
  const trainMs = Number((performance.now() - tTrain0).toFixed(1));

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

  // Examen 1: Ciencias Sociales (6 preguntas)
  const socialExam = evalSuite(brain, [
    { q: '¿Cuáles fueron las causas económicas y políticas de la Revolución Francesa de 1789?', expectAny: ['impuestos', 'monarquia', 'burguesia', '1789'] },
    { q: '¿Qué establece la división de poderes de Montesquieu?', expectAny: ['ejecutivo', 'legislativo', 'judicial'] },
    { q: '¿Qué ríos forman la cuenca del Río de la Plata en Sudamérica?', expectAny: ['parana', 'uruguay'] },
    { q: '¿Cuál es la diferencia entre inflación de demanda e inflación de costos en macroeconomía?', expectAny: ['demanda', 'costos', 'precios', 'oferta'] },
    { q: '¿Cuál fue el papel de la imprenta de Gutenberg en el Renacimiento?', expectAny: ['imprenta', 'gutenberg', 'renacimiento'] },
    { q: '¿Por qué se fundó la ONU en 1945 y qué adoptó en 1948?', expectAny: ['onu', '1945', 'derechos', 'paz'] }
  ]);

  // Examen 2: Química General, Cuántica y Bioquímica (6 preguntas)
  const chemExam = evalSuite(brain, [
    { q: 'En química cuántica, ¿por qué el orbital 4s se llena antes que el 3d en el potasio pero se ioniza primero?', expectAny: ['penetracion', 'apantallamiento', '3d', '4s'] },
    { q: '¿Cuál es el mecanismo exacto de la fosforilación oxidativa en el complejo V (ATP sintasa)?', expectAny: ['gradiente', 'protones', 'rotacion', 'quimiosmosis'] },
    { q: '¿Cuál es la diferencia entre enlace iónico, covalente y metálico?', expectAny: ['ionico', 'covalente', 'metalico', 'electrones'] },
    { q: '¿Qué expresa la energía libre de Gibbs ΔG = ΔH - TΔS?', expectAny: ['gibbs', 'entalpia', 'entropia', 'espontanea'] },
    { q: '¿Cómo funciona la escala de pH y una disolución tampón o buffer?', expectAny: ['ph', 'acido', 'base', 'buffer'] },
    { q: '¿Qué estudia la química verde y la economía atómica?', expectAny: ['verde', 'atomica', 'catalisis', 'residuos'] }
  ]);

  // Examen 3: Retención de currículos previos (Física, Mate, Vida, Español, Arquitectura, Lógica/Escultura)
  const retentionExam = evalSuite(brain, [
    { q: 'Explica la segunda ley de Newton F = m * a', expectAny: ['fuerza', 'masa', 'aceleracion'] },
    { q: '¿Qué es CRISPR-Cas9 en biología molecular?', expectAny: ['crispr', 'adn', 'edicion'] },
    { q: '¿Qué son los principios SOLID en diseño de software?', expectAny: ['solid', 'responsabilidad', 'inversion'] },
    { q: '¿Cómo evitar pausas de Garbage Collector usando arquitectura SoA Zero-GC en Phasor?', expectAny: ['soa', 'zero-gc', 'buffer'] },
    { q: 'Explícame la estructura Sujeto, Verbo y Objeto en español', expectAny: ['sujeto', 'verbo', 'objeto'] },
    { q: '¿Cómo funciona el método de diferencias finitas para secuencias numéricas?', expectAny: ['diferencias', 'finitas', 'polinomio'] }
  ]);

  // Benchmark de latencia Zero-GC (warmup + 500 consultas)
  for (let i = 0; i < 30; i++) brain.query('¿Qué establece la división de poderes de Montesquieu?', 'cientifico');
  const tQ0 = performance.now();
  for (let i = 0; i < 500; i++) {
    brain.query('¿Qué establece la división de poderes de Montesquieu?', 'cientifico');
  }
  const avgQueryUs = Number((((performance.now() - tQ0) * 1000) / 500).toFixed(1));

  console.log(`  [Entreno ]   307 neuronas 512-D      | N=${brain.count} | ${trainMs} ms | .PHB=${(phbBin.length / 1024).toFixed(1)} KB | 1.5B Unif=${unifiedOk}`);
  console.log(`  [Sociales]   Examen G1-G4            | ${socialExam.pct}% (${socialExam.pass}/${socialExam.total})`);
  console.log(`  [Química ]   Examen G1-G4 + Cuántica | ${chemExam.pct}% (${chemExam.pass}/${chemExam.total})`);
  console.log(`  [Retenc. ]   Cero Olvido Previo      | ${retentionExam.pct}% (${retentionExam.pass}/${retentionExam.total}) | Latencia=${avgQueryUs} µs`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    neuronsExpandedTo307: brain.count >= 307,
    phbAndUnified15BExported: phbBin.length > 50000 && unifiedOk,
    socialSciencesMastery100Pct: socialExam.pct === 100,
    chemistryMastery100Pct: chemExam.pct === 100,
    zeroCatastrophicForgetting: retentionExam.pct === 100,
    ultraLowLatencySub2Ms: avgQueryUs < 2000
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp59_social_chemistry_brain_training',
    title: 'Exp 59: Fase 2 — Entrenamiento 512-D Ciencias Sociales + Química + Lógica + Escultura (307 neuronas)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      neuronCount: brain.count,
      trainMs,
      phbBytes: phbBin.length,
      avgQueryUs,
      socialPct: socialExam.pct,
      chemPct: chemExam.pct,
      retentionPct: retentionExam.pct
    },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment59();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment59 };
