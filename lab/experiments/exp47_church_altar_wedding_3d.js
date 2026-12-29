'use strict';

const {
  ENV_IDS,
  PhasorSpeciesBankZeroGC,
  emitInteractionGlsl300
} = require('../../compiler/phasor_species_composer.js');

function runExperiment47() {
  const bank = new PhasorSpeciesBankZeroGC();
  const st = new Float32Array(48);

  const rChurch = bank.composeSceneZeroGC('dos novios casándose en una iglesia frente al cura sosteniendo la biblia en el altar', st);
  const churchOk = rChurch.envId === ENV_IDS.CHURCH && rChurch.interactionMode === 3 && rChurch.camMode === 2;

  const glsl = emitInteractionGlsl300();
  const hasChurch3d = glsl.includes('IGLESIA / CATEDRAL 3D')
    && glsl.includes('float altar') && glsl.includes('float crossD')
    && glsl.includes('float flowers') && glsl.includes('float candles')
    && glsl.includes('float pews') && glsl.includes('float dVeil')
    && glsl.length < 15000;

  const gates = {
    churchAltarRouting: churchOk,
    glslChurchArchitectureAndVeil: hasChurch3d
  };

  return {
    id: 'exp47_church_altar_wedding_3d',
    title: 'Exp 47: Interior de Iglesia/Catedral 3D (Altar, Alfombra Roja, Cruz Dorada, Flores, Velas, Bancas y Velo)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      churchEnvId: rChurch.envId,
      interactionMode: rChurch.interactionMode,
      glslLines: glsl.split('\n').length
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment47();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment47 };
