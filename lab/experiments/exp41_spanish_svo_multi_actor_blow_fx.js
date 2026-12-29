'use strict';

// ============================================================================
// EXP 41: ESPAÑOL Y LITERATURA (253 n. 512-D) + GRAMÁTICA SVO GENÉRICA
//         ("el lobo sopla al cerdito" / "el hombre sopla") + 2 PERSONAJES 3D
// ============================================================================

const fs = require('fs');
const path = require('path');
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
const {
  SPECIES_IDS,
  PHS_STATE_LEN,
  PhasorSpeciesBankZeroGC,
  emitCompositionalGlsl300
} = require('../../compiler/phasor_species_composer');
const { buildUnifiedSovereignPhm } = require('../../tools/fuse_phl_into_phm');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function runExperiment41() {
  console.log('\n==============================================================================================');
  console.log('  EXP 41: ESPAÑOL Y LITERATURA (253 n.) + VERBOS GENÉRICOS (SOPLAR) + 2 PERSONAJES 3D         ');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const modelsDir = path.join(rootDir, 'ai', 'models');

  // 1. Entrenar cerebro 512-D completo incluyendo Español y Literatura (253 neuronas)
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
  brain.loadCurriculumPack(ALL_LIFE_SCIENCES_LESSONS, 'Academia Ciencias de la Vida G1-G4', false);
  brain.loadCurriculumPack(SPANISH_LIT_LESSONS, 'Academia Español y Literatura', true);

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

  // Examen de Español y Literatura (6 preguntas representativas)
  const espExam = [
    ['Explícame la estructura Sujeto, Verbo y Objeto en una oración de acción en español', 'esp_u1_sujeto_verbo_objeto'],
    ['¿Por qué los verbos de acción como soplar o perseguir son genéricos para cualquier sujeto?', 'esp_u1_verbos_accion_genericos'],
    ['¿Cómo funcionan los tiempos verbales pretérito imperfecto y perfecto en narrativa?', 'esp_u2_tiempos_verbales'],
    ['¿Cuál es la estructura de un cuento en inicio, nudo y desenlace?', 'esp_u3_estructura_cuento'],
    ['¿Cómo interactúan protagonista y antagonista en un cuento?', 'esp_u3_personajes_interaccion'],
    ['Explícame las figuras literarias: metáfora, símil, personificación y onomatopeya', 'esp_u4_figuras_literarias']
  ];
  let espPass = 0;
  for (const [q, expId] of espExam) {
    const r = brain.query(q, 'cientifico');
    if (r.matched && r.neuron && r.neuron.id === expId) espPass++;
  }
  const espScore = espPass / espExam.length;

  // 2. Verificar Gramática SVO Genérica + Interacción de 2 Personajes en 3D
  const spBank = new PhasorSpeciesBankZeroGC(true);
  const st = new Float32Array(PHS_STATE_LEN);

  // Caso A: "el lobo sopla al cerdito en la pradera con casita de paja" -> 2 personajes + viento 3D + casa paja!
  const wolfPig = spBank.composeSceneZeroGC('el lobo sopla al cerdito en la pradera con casita de paja', st);
  const wolfBlowsPigOk = wolfPig.speciesId === SPECIES_IDS.DOG && wolfPig.breed2Id === 'farm_cerdito'
    && wolfPig.fxActionId === 1 && wolfPig.propId === 1 && st[35] === SPECIES_IDS.PIG && st[34] === 1;

  // Caso B: Mismo verbo genérico "sopla" aplicado a otro sujeto ("un hombre sopla en el parque")!
  const manBlow = spBank.composeSceneZeroGC('un hombre sopla en el parque', st);
  const genericHumanBlowOk = manBlow.speciesId === SPECIES_IDS.HUMAN && manBlow.fxActionId === 1 && st[34] === 1;

  // Caso C: 2 personajes jugando juntos ("un perro husky juega con un cerdito en la pradera")
  const playTwo = spBank.composeSceneZeroGC('un perro husky juega con un cerdito en la pradera', st);
  const twoActorsPlayOk = playTwo.breedId === 'dog_husky' && playTwo.breed2Id === 'farm_cerdito' && playTwo.fxActionId === 2;

  // 3. Validar Shader GPU (Viento 3D + 2do Actor + Humano) + App Kora-Omnia compilada
  const glsl = emitCompositionalGlsl300();
  const shaderOk = glsl.includes('sdWindGusts') && glsl.includes('sdSecondActor') && glsl.includes('HUMANO / PERSONA');
  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(')
      && html.includes('value="espanol"') && html.includes('sdWindGusts') && html.includes('sdSecondActor');
  }

  console.log(`  [Español ]   Curso Gramática/Lit.    | ${(espScore * 100).toFixed(0)}% (${espPass}/6) | ${brain.count} neuronas 512-D | 1.5B Unif=${unifiedOk}`);
  console.log(`  [SVO 2-Act]  Lobo sopla al Cerdito   | OK=${wolfBlowsPigOk} (S1=${wolfPig.breedName}, S2=${wolfPig.breed2Name}, FX=SOPLAR)`);
  console.log(`  [Genérico]   Hombre sopla en parque  | OK=${genericHumanBlowOk} | 2 Actores jugando=${twoActorsPlayOk}`);
  console.log(`  [GPU + App]  Viento+2doActor+Humano  | ShaderOK=${shaderOk} | App válida=${appValid}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    spanishLiteratureCourseAndUnified15BOk: espScore >= 0.83 && brain.count >= 250 && unifiedOk,
    genericBlowVerbWorksForWolfAndHuman: wolfBlowsPigOk && genericHumanBlowOk,
    twoActorsSimultaneousInteractionOk: twoActorsPlayOk,
    multiActorWindShaderAndOmniaAppValid: shaderOk && appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    neuronCount: brain.count,
    espScore: Number(espScore.toFixed(4)),
    wolfBlowsPigOk,
    genericHumanBlowOk,
    gates
  };
}

if (require.main === module) {
  const r = runExperiment41();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment41 };
