'use strict';

// ============================================================================
// EXP 75: DRAGÓN 3D (ALAS BATIENTES, CUERNOS, COLA) + LLAMARADA DE FUEGO 3D
//         + ALDEA EN LAS MONTAÑAS CON NUBES (CINE EN TIEMPO REAL + IMAGINA)
// ============================================================================

const {
  SPECIES_IDS,
  ENV_IDS,
  PHS_STATE_LEN,
  PhasorSpeciesBankZeroGC,
  emitCompositionalGlsl300,
  emitDragonFlightGlsl300
} = require('../../compiler/phasor_species_composer');

function runExperiment75() {
  console.log('\n==============================================================================================');
  console.log('  EXP 75: DRAGÓN 3D + FUEGO 3D + ALDEA EN LAS MONTAÑAS CON NUBES (CINE ZERO-STORAGE)          ');
  console.log('==============================================================================================');

  const bank = new PhasorSpeciesBankZeroGC(true);
  const st = new Float32Array(PHS_STATE_LEN);
  const prompt = 'habia una vez un dragón que salió de las nuves echando fuego sobre las casas de una aldea en las montañas';
  const info = bank.composeSceneZeroGC(prompt, st);

  const st3 = new Float32Array(PHS_STATE_LEN);
  const info3 = bank.composeSceneZeroGC('ahora 3 dragones al tiempo volando y lanzando fuego', st3);
  const threeDragonsOk = info3.speciesId === SPECIES_IDS.DRAGON && info3.dragonCount === 3 && st3[47] === 3 && st3[34] === 5 && st3[46] === 2;

  const stCirc = new Float32Array(PHS_STATE_LEN);
  const infoCirc = bank.composeSceneZeroGC('3 dragones en vuelo tipo gallinazo en giros horario y antihorario con fuego aleatorio', stCirc);
  const circlingOk = infoCirc.dragonFlightMode === 1 && stCirc[3] === 1 && stCirc[34] === 5 && infoCirc.dragonCount === 3;

  const stDive = new Float32Array(PHS_STATE_LEN);
  const infoDive = bank.composeSceneZeroGC('3 dragones volando donde algun dragon baja en picada y luego sube con fuego aleatorio', stDive);
  const diveOk = infoDive.dragonFlightMode === 2 && stDive[3] === 2 && stDive[34] === 5;

  const stMix = new Float32Array(PHS_STATE_LEN);
  const infoMix = bank.composeSceneZeroGC('3 dragones en giros tipo gallinazo horario y antihorario donde alguno baja y luego sube tirando fuego aleatorio', stMix);
  const mixedOk = infoMix.dragonFlightMode === 3 && stMix[3] === 3 && stMix[34] === 5;

  const glsl = emitCompositionalGlsl300();
  const glslLines = glsl.split('\n').length;
  const dGlsl = emitDragonFlightGlsl300();
  const dGlslLines = dGlsl.split('\n').length;

  const dragonOk = info.speciesId === SPECIES_IDS.DRAGON && info.breedId === 'dragon_fuego';
  const fireAndVillageOk = info.fxActionId === 5 && info.propId === 3 && info.weatherId === 1 && info.envId === ENV_IDS.MOUNTAINS;
  const shaderOk = dGlsl.includes('dragonFireBurst') && dGlsl.includes('sdDragonSculpt') && dGlsl.includes('tailSpade') && dGlsl.includes('microLod') && dGlslLines <= 280 && glslLines <= 850;

  console.log(`  [Escena 1]  ${info.breedName} | EnvId=${info.envId} | FireMode=${info.fxActionId} (ALEATORIO) | Casas=${info.propId}`);
  console.log(`  [Escena 3]  ${info3.breedName} | Dragones=${info3.dragonCount} | FireMode=${info3.fxActionId} | Cam=${info3.camMode}`);
  console.log(`  [Gallinaz]  ${infoCirc.breedName} | FlightMode=${infoCirc.dragonFlightMode} | FireMode=${stCirc[34]}`);
  console.log(`  [Picada  ]  ${infoDive.breedName} | FlightMode=${infoDive.dragonFlightMode} | Mixto=${infoMix.dragonFlightMode}`);
  console.log(`  [Shader  ]  DragonGLSL=${dGlslLines} líneas (<=280) | CompGLSL=${glslLines} (<=850) | OK=${shaderOk}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    dragonSpeciesAndFireBreathComposed: dragonOk && fireAndVillageOk,
    threeSimultaneousDragonsFireComposed: threeDragonsOk,
    vultureCirclingClockwiseAndCCW: circlingOk,
    randomDiveAndClimbFlight: diveOk && mixedOk,
    dragonAndFireShaderCompactAndValid: shaderOk
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp75_dragon_fire_mountain_village_3d',
    title: 'Exp 75: Dragón 3D con Alas Batientes, Llamarada de Fuego 3D y Aldea en las Montañas',
    pass: Object.values(gates).every(Boolean),
    metrics: { glslLines, breedName: info.breedName, fxActionId: info.fxActionId },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment75();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment75 };
