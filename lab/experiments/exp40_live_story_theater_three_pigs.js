'use strict';

// ============================================================================
// EXP 40: TEATRO DE CUENTOS 3D EN TIEMPO REAL ("LOS TRES CERDITOS Y EL LOBO")
//         PERSONAJES ENTRENADOS CON FOTOS CC + CASITAS 3D + NARRACIÓN ESCENA A ESCENA
// ============================================================================

const fs = require('fs');
const path = require('path');
const {
  PROP_IDS,
  STORY_THREE_LITTLE_PIGS,
  parseCustomStoryToScenes
} = require('../../compiler/phasor_story_theater');
const {
  SPECIES_IDS,
  PHS_STATE_LEN,
  PhasorSpeciesBankZeroGC,
  emitCompositionalGlsl300
} = require('../../compiler/phasor_species_composer');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function runExperiment40() {
  console.log('\n==============================================================================================');
  console.log('  EXP 40: TEATRO DE CUENTOS 3D ("LOS TRES CERDITOS") · PERSONAJES CC + CASITAS 3D + VOZ       ');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const phsPath = path.join(rootDir, 'ai', 'models', 'kora_species_breeds.phs');
  const bank = new PhasorSpeciesBankZeroGC(false);
  bank.importPhsBinary(new Uint8Array(fs.readFileSync(phsPath)));

  // 1. Validar que todas las 6 escenas de "Los Tres Cerditos" componen personaje + casita + clima correctamente
  const st = new Float32Array(PHS_STATE_LEN);
  let scenesOk = STORY_THREE_LITTLE_PIGS.scenes.length === 6;
  const compiled = [];
  for (const sc of STORY_THREE_LITTLE_PIGS.scenes) {
    const info = bank.composeSceneZeroGC(sc.prompt, st);
    compiled.push({ title: sc.title, breed: info.breedName, speciesId: info.speciesId, propId: sc.propId, weatherId: sc.weatherId });
    if (!info.breedName) scenesOk = false;
  }
  const hasPigAndWolf = compiled.some(c => c.speciesId === SPECIES_IDS.PIG) && compiled.some(c => c.speciesId === SPECIES_IDS.DOG);
  const hasAllHouses = compiled.some(c => c.propId === PROP_IDS.STRAW_HOUSE)
    && compiled.some(c => c.propId === PROP_IDS.WOOD_HOUSE)
    && compiled.some(c => c.propId === PROP_IDS.BRICK_HOUSE);

  // 2. Validar parser de cuentos personalizados escritos por el usuario
  const custom = parseCustomStoryToScenes('Había un cerdito en la pradera con una casita de paja. Luego llegó el lobo con lluvia y sopló fuerte.');
  const customParserOk = custom.length === 2 && custom[0].propId === PROP_IDS.STRAW_HOUSE && custom[1].weatherId === 1;

  // 3. Validar Shader 3D (Cerdito + Casita de Paja/Madera/Ladrillos) + App Kora-Omnia compilada
  const glsl = emitCompositionalGlsl300();
  const shaderOk = glsl.includes('sdStoryHouse') && (glsl.includes('CERDITO') || glsl.includes('sdOrganicPig'));
  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(')
      && html.includes('STORY_THREE_LITTLE_PIGS') && html.includes('playLiveStoryTheater') && html.includes('btnPlayThreePigs');
  }

  console.log(`  [Cuento 3D]  Los Tres Cerditos (6 esc.) | OK=${scenesOk} | Cerdito+Lobo=${hasPigAndWolf} | 3 Casitas=${hasAllHouses}`);
  console.log(`  [Parser]     Cuento personalizado       | Escenas=${custom.length} | OK=${customParserOk}`);
  console.log(`  [Shader+App] Cerdito + Casas 3D WebGL2  | ShaderOK=${shaderOk} | App válida=${appValid}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    threeLittlePigsSixScenesAndPropsOk: scenesOk && hasPigAndWolf && hasAllHouses,
    customStoryParserOk: customParserOk,
    pigAndHousesShaderOk: shaderOk,
    omniaStoryTheaterAppValid: appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    storyScenes: STORY_THREE_LITTLE_PIGS.scenes.length,
    customParserOk,
    gates
  };
}

if (require.main === module) {
  const r = runExperiment40();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment40 };
