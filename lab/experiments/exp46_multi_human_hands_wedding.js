'use strict';

const {
  PhasorSpeciesBankZeroGC,
  emitInteractionGlsl300
} = require('../../compiler/phasor_species_composer.js');

function runExperiment46() {
  const bank = new PhasorSpeciesBankZeroGC();
  const st = new Float32Array(48);

  // 1. Primer plano macro: manos con 5 dedos, arrugas y anillo
  const rHands = bank.composeSceneZeroGC('primer plano de dos manos con cinco dedos y arrugas poniéndose los anillos', st);
  const handsOk = rHands.interactionMode === 1 && rHands.camMode === 1 && st[47] === 1 && st[46] === 1;

  // 2. Plano entero: dos personas dándose las manos
  const rShake = bank.composeSceneZeroGC('dos personas dándose las manos en la pradera', st);
  const shakeOk = rShake.interactionMode === 2 && rShake.camMode === 0 && st[47] === 2;

  // 3. Cámara paisaje / de lejos: 3 personajes (Novios + Cura sosteniendo la Biblia)
  const rWed = bank.composeSceneZeroGC('dos novios casándose de lejos en cámara paisaje frente al cura sosteniendo la biblia', st);
  const wedOk = rWed.interactionMode === 3 && rWed.camMode === 2 && st[47] === 3 && st[46] === 2;

  // 4. Edición viva de cámara ("acerca a primer plano" / "aléjala a cámara paisaje")
  const edClose = bank.editActiveSceneZeroGC('acerca a primer plano', st);
  const camAfterClose = st[46];
  const edWide = bank.editActiveSceneZeroGC('aléjala a cámara paisaje', st);
  const camAfterWide = st[46];

  // 5. Verificar primitivas GLSL: 5 dedos + arrugas + anillo + 3 humanos + Biblia + AO
  const glsl = emitInteractionGlsl300();
  const hasPrimitives = glsl.includes('sdHand5') && glsl.includes('float crease')
    && glsl.includes('sdTorus') && glsl.includes('sdMiniHuman')
    && glsl.includes('float dBible') && glsl.includes('float ao');

  const gates = {
    closeupHandsAndRingRouting: handsOk,
    handshakePairRouting: shakeOk,
    weddingTrioLandscapeRouting: wedOk,
    liveCameraDirectorSwitch: edClose.edited && camAfterClose === 1 && edWide.edited && camAfterWide === 2,
    glslMultiHumanHandsBibleAndAo: hasPrimitives
  };

  return {
    id: 'exp46_multi_human_hands_wedding',
    title: 'Exp 46: Interacción Multi-Humano (2-3 Personajes), Manos 5 Dedos + Arrugas + Anillo y Cámara Cinematográfica',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      handsInteractionId: rHands.interactionMode,
      handshakeInteractionId: rShake.interactionMode,
      weddingInteractionId: rWed.interactionMode,
      glslLines: glsl.split('\n').length
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment46();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment46 };
