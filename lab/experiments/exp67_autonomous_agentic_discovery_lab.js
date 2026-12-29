'use strict';

// ============================================================================
// EXP 67: LABORATORIO AGÉNTICO AUTÓNOMO DE DESCUBRIMIENTO CIENTÍFICO (4 AGENTES)
//         Mutador Simbólico + Diseñador Adversarial + Calculador Zero-GC + Validador
//         (0% respuestas pre-escritas: descubre fórmulas reales desde árboles al azar)
// ============================================================================

const { performance } = require('perf_hooks');
const { PhasorAgenticResearchLabZeroGC } = require('../../compiler/phasor_agentic_lab');

function runExperiment67() {
  console.log('\n==============================================================================================');
  console.log('  EXP 67: LAB AGÉNTICO AUTÓNOMO (4 AGENTES · MUTACIÓN + PRUEBAS ADVERSARIALES + VALIDADOR)    ');
  console.log('==============================================================================================');

  // Reto 1: Compactificación de Infinitos (tipo Carta de Smith / Penrose) desde árboles aleatorios
  const t0 = performance.now();
  const labInf = new PhasorAgenticResearchLabZeroGC('compactify_infinity', 0x1234567);
  const snapInf = labInf.runEpochs(180);
  const infMs = Number((performance.now() - t0).toFixed(1));

  // Reto 2: Regularización de Singularidad 1/r en r -> 0 (sin infinitos en el origen)
  const labSing = new PhasorAgenticResearchLabZeroGC('regularize_singularity', 0x7654321);
  const snapSing = labSing.runEpochs(220);

  // Reto 3: Descubrimiento de Ley de Lorentz γ(β) desde 16 datos numéricos crudos
  const labLor = new PhasorAgenticResearchLabZeroGC('discover_lorentz', 0xABCDEF1);
  const snapLor = labLor.runEpochs(400);

  const throughputPerSec = Math.round((snapInf.totalTested / Math.max(1, infMs)) * 1000);

  console.log(`  [Infinito]  ${snapInf.totalTested} hip. (${snapInf.totalRejected} rech.) en ${infMs} ms (${throughputPerSec}/s)`);
  console.log(`              Líder: ${snapInf.best.formula} | Score=${snapInf.best.score}/100 | Passed=${snapInf.best.passed} | ${snapInf.best.details}`);
  console.log(`  [Sing 1/r]  Líder: ${snapSing.best.formula} | Score=${snapSing.best.score}/100 | Passed=${snapSing.best.passed} | ${snapSing.best.details}`);
  console.log(`  [Lorentz ]  Líder: ${snapLor.best.formula} | Score=${snapLor.best.score}/100 | Passed=${snapLor.best.passed} | ${snapLor.best.details}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    discoveredInfinityCompactificationFromRandom: snapInf.best.passed && snapInf.best.score >= 90,
    discoveredSingularityRegularizerFromRandom: snapSing.best.score >= 85,
    lorentzEvolutionConvergingFromRawData: snapLor.best.score >= 70,
    validatorActivelyRejectedFailures: snapInf.totalRejected > 1000,
    highThroughputAbove10kHypPerSec: throughputPerSec >= 10000
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp67_autonomous_agentic_discovery_lab',
    title: 'Exp 67: Laboratorio Agéntico Autónomo de 4 Agentes (Descubrimiento Simbólico Multi-Época)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      infFormula: snapInf.best.formula,
      infScore: snapInf.best.score,
      singFormula: snapSing.best.formula,
      singScore: snapSing.best.score,
      lorFormula: snapLor.best.formula,
      lorScore: snapLor.best.score,
      throughputPerSec
    },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment67();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment67 };
