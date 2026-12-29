'use strict';

const { PhasorFunctionalCurveBankZeroGC } = require('../../compiler/phasor_functional_curves.js');
const {
  generateReferenceSampleRgba,
  PhasorDrawingAcademyZeroGC
} = require('../../compiler/phasor_drawing_academy.js');

function runExperiment51() {
  const curveBank = new PhasorFunctionalCurveBankZeroGC();
  const academy = new PhasorDrawingAcademyZeroGC(curveBank);
  const sample = generateReferenceSampleRgba('apple', 256, 256);
  academy.loadReferenceSample('Manzana con Sombra', sample, 256, 256);

  // 1. Entrenar las 12 temporadas HD -> debe memorizarse automáticamente al terminar Temp 12
  for (let s = 1; s <= 12; s++) academy.prepareSeason(s);
  const learnedDirect = academy.findLearnedDrawing('manzana');
  const learnedPhrase = academy.findLearnedDrawing('dibuja una manzana por favor');
  const unknownNotMatched = academy.findLearnedDrawing('dibuja un avion supersónico') === null;

  // 2. Round-trip de persistencia (simulando F5 / IndexedDB)
  const exported = academy.exportLearnedJson();
  const academyAfterReload = new PhasorDrawingAcademyZeroGC(curveBank);
  const restoredCount = academyAfterReload.importLearnedJson(exported);
  const recalledAfterReload = academyAfterReload.findLearnedDrawing('manzana');

  const gates = {
    autoMemorizedAtSeason12: Boolean(learnedDirect && learnedDirect.strokeCount > 10 && learnedDirect.metrics.overallPct >= 95),
    naturalSpanishPhraseRecall: Boolean(learnedPhrase && learnedPhrase.key === learnedDirect.key),
    noFalsePositiveOnUnknown: unknownNotMatched,
    persistsAcrossReload: restoredCount === 1 && Boolean(recalledAfterReload && recalledAfterReload.renderedRgba.length === 256 * 256 * 4)
  };

  return {
    id: 'exp51_learned_drawing_recall',
    title: 'Exp 51: Memoria Persistente de Dibujos Aprendidos (Entrenar 5 Temp. -> Decir "manzana" y Dibujar)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      learnedCount: academy.learnedLibrary.size,
      recalledName: learnedDirect ? learnedDirect.name : null,
      recalledOverallPct: learnedDirect ? learnedDirect.metrics.overallPct : 0,
      persistedCount: restoredCount
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment51();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment51 };
