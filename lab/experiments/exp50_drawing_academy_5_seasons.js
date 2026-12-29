'use strict';

const { PhasorFunctionalCurveBankZeroGC } = require('../../compiler/phasor_functional_curves.js');
const {
  generateReferenceSampleRgba,
  PhasorDrawingAcademyZeroGC
} = require('../../compiler/phasor_drawing_academy.js');

function runExperiment50() {
  const curveBank = new PhasorFunctionalCurveBankZeroGC();
  const academy = new PhasorDrawingAcademyZeroGC(curveBank);
  const sample = generateReferenceSampleRgba('apple', 256, 256);
  academy.loadReferenceSample('Manzana con Sombra', sample, 256, 256);

  const seasons = [];
  for (let s = 1; s <= 12; s++) {
    const rep = academy.prepareSeason(s);
    seasons.push({
      season: s,
      name: rep.seasonName,
      strokes: rep.strokeCount,
      ...rep.metrics
    });
  }

  const s1 = seasons[0], s4 = seasons[3], s6 = seasons[5], s8 = seasons[7], s12 = seasons[11];
  const strongProgression = s1.overallPct < s4.overallPct && s4.overallPct < s6.overallPct && s6.overallPct < s8.overallPct && s8.overallPct < s12.overallPct;
  const bigLinesGain = s12.linesPct > s1.linesPct + 30.0;
  const bigShadowGain = s6.shadowsPct > s4.shadowsPct + 20.0;
  const hdMastery = s12.overallPct >= 95.0 && s12.psnrDb >= 32.0;

  const gates = {
    twelveSeasonsProgression: strongProgression,
    linesImproveWithBezierTechnique: bigLinesGain,
    shadowsJumpInSeasons5And6Chiaroscuro: bigShadowGain,
    hdMasteryAtSeason12: hdMastery
  };

  return {
    id: 'exp50_drawing_academy_5_seasons',
    title: 'Exp 50: Academia de Dibujo HD (12 Temporadas 256x256 con Mano/Lápiz + Validación vs Muestra)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      t1OverallPct: s1.overallPct,
      t6ShadowsPct: s6.shadowsPct,
      t5OverallPct: s12.overallPct,
      t1PsnrDb: s1.psnrDb,
      t12PsnrDb: s12.psnrDb,
      t12LinesPct: s12.linesPct,
      totalSeasons: seasons.length
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment50();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment50 };
