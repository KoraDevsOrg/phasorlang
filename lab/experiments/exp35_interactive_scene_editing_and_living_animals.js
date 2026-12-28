'use strict';

// ============================================================================
// EXP 35: EDICIÓN CONVERSACIONAL DE ESCENAS ("pinta el perro de color café")
//         + ANIMALES VIVOS QUE LADRAN Y HABLAN (LIP-SYNC + WEBAUDIO ZERO-STORAGE)
//         + ESCULTURA ANATÓMICA 3D MEJORADA (OJOS, NARIZ, MANDÍBULA, PATAS)
// ============================================================================

const fs = require('fs');
const path = require('path');
const {
  ENV_IDS,
  STYLE_IDS,
  PHS_STATE_LEN,
  PhasorSpeciesBankZeroGC,
  emitCompositionalGlsl300
} = require('../../compiler/phasor_species_composer');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function runExperiment35() {
  console.log('\n==============================================================================================');
  console.log('  EXP 35: EDICIÓN VIVA ("pinta café") + LADRIDO/VOZ ANIMAL (LIP-SYNC) + ANATOMÍA 3D REALISTA ');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const bank = new PhasorSpeciesBankZeroGC(true);
  const state = new Float32Array(PHS_STATE_LEN);

  // 1. Componer escena inicial: Montañas + Husky
  bank.composeSceneZeroGC('un perro husky en las montañas', state);

  // 2. Probar la frase exacta del usuario: "pinta el perro de color café"
  const eColor = bank.editActiveSceneZeroGC('pinta el perro de color café', state);
  const colorUpdated = eColor.edited && eColor.changes.includes('color café') && state[20] > 0.40 && state[22] < 0.20;

  // 3. Probar: "ponlo en el mar estilo manga"
  const eEnvStyle = bank.editActiveSceneZeroGC('ponlo en el mar estilo manga', state);
  const envStyleOk = eEnvStyle.edited && state[0] === ENV_IDS.OCEAN && state[2] === STYLE_IDS.MANGA;

  // 4. Probar: "haz que ladre" y "que el perro diga hola amigo soy Kora"
  const eBark = bank.editActiveSceneZeroGC('haz que ladre', state);
  const eSpeak = bank.editActiveSceneZeroGC('que el perro diga hola amigo soy Kora', state);
  const livingAnimalOk = eBark.triggerSound === 'bark' && eSpeak.speakPhrase === 'hola amigo soy Kora';

  // 5. Validar escultura 3D mejorada en Shader WebGL2 (ojos, nariz, mandíbula articulada, patas, sombra contacto)
  const glsl = emitCompositionalGlsl300();
  const anatomyUpgraded = glsl.includes('lowerJaw') && glsl.includes('dEyes') && glsl.includes('dNose')
    && glsl.includes('contactShadow') && glsl.includes('fPaw');

  // 6. Recompilar Kora-Omnia + Hub v2 y validar JS + Zero CJS Leaks + Sintetizador WebAudio
  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(')
      && html.includes('editActiveSceneZeroGC') && html.includes('playAnimalSoundZeroStorage');
  }

  console.log(`  [Pintar Vivo] "pinta el perro de color café" | OK=${colorUpdated} | RGB=(${state[20].toFixed(2)},${state[21].toFixed(2)},${state[22].toFixed(2)})`);
  console.log(`  [Env+Estilo]  "ponlo en el mar estilo manga" | OK=${envStyleOk} | env=${state[0]} style=${state[2]}`);
  console.log(`  [Animal Vivo] Ladrido + Habla Lip-Sync       | Bark=${eBark.triggerSound} | Phrase="${eSpeak.speakPhrase}"`);
  console.log(`  [Anatomía 3D] Ojos+Nariz+Mandíbula+Patas     | ShaderOK=${anatomyUpgraded} | App válida=${appValid}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    liveColorEditAndOnlinePhsUpdateOk: colorUpdated,
    liveEnvAndStyleSwapOk: envStyleOk,
    animalBarkAndTalkingLipSyncOk: livingAnimalOk,
    upgraded3DAnatomyAndOmniaAppValid: anatomyUpgraded && appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    colorUpdated,
    envStyleOk,
    livingAnimalOk,
    anatomyUpgraded,
    gates
  };
}

if (require.main === module) {
  const r = runExperiment35();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment35 };
