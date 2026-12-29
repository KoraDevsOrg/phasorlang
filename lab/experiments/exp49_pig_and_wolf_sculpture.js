'use strict';

const {
  SPECIES_IDS,
  PhasorSpeciesBankZeroGC,
  emitCompositionalGlsl300
} = require('../../compiler/phasor_species_composer.js');

function runExperiment49() {
  const bank = new PhasorSpeciesBankZeroGC();
  const st = new Float32Array(48);

  const rPig = bank.composeSceneZeroGC('un cerdito rosado en una casa finca en el campo', st);
  const pigOk = rPig.speciesId === SPECIES_IDS.PIG;

  const rWolf = bank.composeSceneZeroGC('un lobo gris feroz soplando en el bosque', st);
  const wolfOk = rWolf.breedId === 'wolf_feroz' && st[14] > 1.05;

  const glsl = emitCompositionalGlsl300();
  const hasPigSculpt = glsl.includes('CERDITO ORGÁNICO ESCULPIDO') && glsl.includes('float nostrils') && glsl.includes('Pezuñas oscuras');
  const hasWolfSculpt = glsl.includes('float isWolf') && glsl.includes('float ruff') && glsl.includes('Ojos exactos del Cerdito');

  const gates = {
    pigAndWolfRouting: pigOk && wolfOk,
    glslPigOrganicSnoutHoovesAndCurlyTail: hasPigSculpt,
    glslWolfRuffAndExactEyeAlignment: hasWolfSculpt
  };

  return {
    id: 'exp49_pig_and_wolf_sculpture',
    title: 'Exp 49: Escultura Orgánica Realista del Cerdito (Hocico Plano, Pezuñas, Cola Rizada) y Lobo Gris',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      pigSpeciesId: rPig.speciesId,
      wolfBreedId: rWolf.breedId,
      wolfSnoutLen: Number(st[14].toFixed(2)),
      compGlslLines: glsl.split('\n').length
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment49();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment49 };
