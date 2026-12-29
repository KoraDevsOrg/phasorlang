'use strict';

// ============================================================================
// EXP 68: COMPILADOR UNIVERSAL DE RETOS PROPIOS DEL USUARIO (0 RETOS FIJOS)
//         Prueba 3 retos inventados desde cero que NO existen en el código:
//           1. Datos crudos x:y ("1:2, 2:5, 3:10, 4:17, 5:26") -> x^2 + 1
//           2. Restricciones en español: campana simétrica par positiva f(0)=1, f(inf)=0
//           3. Restricciones en español: f(0)=0, creciente, tiende a 2 en infinito
// ============================================================================

const { PhasorAgenticResearchLabZeroGC, parseCustomChallengeSpec, runRiemannMillenniumExperimentZeroGC, runPvsNPMillenniumExperimentZeroGC } = require('../../compiler/phasor_agentic_lab');

function runExperiment68() {
  console.log('\n==============================================================================================');
  console.log('  EXP 68: LAB AGÉNTICO UNIVERSAL — 3 RETOS PROPIOS INVENTADOS POR EL USUARIO (0 FIJOS)        ');
  console.log('==============================================================================================');

  // Reto Propio 1: Datos experimentales crudos (y = x^2 + 1, nunca programado)
  const lab1 = new PhasorAgenticResearchLabZeroGC('custom', 0x1122334, '1:2, 2:5, 3:10, 4:17, 5:26');
  const s1 = lab1.runEpochs(250);

  // Reto Propio 2: Reglas en español (campana simétrica par, positiva, f(0)=1, tiende a 0 en infinito)
  const lab2 = new PhasorAgenticResearchLabZeroGC('custom', 0x4455667, 'funcion simetrica par, positiva, f(0)=1, tiende a 0 en infinito');
  const s2 = lab2.runEpochs(200);

  // Reto Propio 3: Reglas en español (f(0)=0, creciente, tiende a 2 en infinito)
  const lab3 = new PhasorAgenticResearchLabZeroGC('custom', 0x778899A, 'f(0)=0, creciente, tiende a 2 en infinito');
  const s3 = lab3.runEpochs(250);

  // Prueba Anti-Engaño 4: Un texto abierto SIN restricciones NO debe inventar fallback falso; y "problema del milenio" ejecuta cálculo real de ceros de Riemann!
  const unparsed = parseCustomChallengeSpec('inventa un negocio rentable en la luna');
  const noFakeFallbackOk = unparsed.mode === 'unparsed_open_problem';
  const millSpec = parseCustomChallengeSpec('un problema del milenio matematico e intenta resolverlo');
  const riemann = runRiemannMillenniumExperimentZeroGC();
  const riemannZerosOk = millSpec.mode === 'millennium_live' &&
    riemann.foundZeros.length === 3 &&
    Math.abs(riemann.foundZeros[0].t - 14.1347) < 0.05 &&
    Math.abs(riemann.foundZeros[1].t - 21.0220) < 0.05 &&
    Math.abs(riemann.foundZeros[2].t - 25.0109) < 0.05;

  const pvsnpSpec = parseCustomChallengeSpec('Tu misión: demostrar si P = NP o si P ≠ NP');
  const pvsnpExp = runPvsNPMillenniumExperimentZeroGC({ rawText: 'P = NP ratio 4.26 hasta 22', seed: 0x5A7B1234 });
  const pvsnpExp2 = runPvsNPMillenniumExperimentZeroGC({ rawText: 'P = NP ratio 4.26 hasta 22', seed: 0x99887766 });
  const pvsnpOk = pvsnpSpec.mode === 'p_vs_np_live' &&
    pvsnpExp.rows.length === 9 &&
    pvsnpExp.dataPairs !== pvsnpExp2.dataPairs &&
    pvsnpExp.expBase > 1.05;

  console.log(`  [Datos   ]  "1:2, 2:5, 3:10, 4:17, 5:26" -> ${s1.best.formula} | ${s1.best.score}/100 | pass=${s1.best.passed} | ${s1.best.details}`);
  console.log(`  [Campana ]  "par, positiva, f(0)=1, f(∞)=0" -> ${s2.best.formula} | ${s2.best.score}/100 | pass=${s2.best.passed} | ${s2.best.details}`);
  console.log(`  [Límite 2]  "f(0)=0, creciente, f(∞)=2"    -> ${s3.best.formula} | ${s3.best.score}/100 | pass=${s3.best.passed} | ${s3.best.details}`);
  console.log(`  [Riemann ]  Ceros reales en Re(s)=1/2      -> ${riemann.foundZeros.map(z => z.t).join(', ')} | NoFakeFallback=${noFakeFallbackOk}`);
  console.log(`  [P vs NP ]  3-SAT Real (n=8..20)           -> ${pvsnpExp.dataPairs} | OK=${pvsnpOk}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    customRawDataDiscoveredLaw: s1.best.passed && s1.best.score >= 95,
    customSpanishBellCurveDiscovered: s2.best.passed && s2.best.score >= 92,
    customSpanishAsymptote2Discovered: s3.best.passed && s3.best.score >= 90,
    neverFakesFallbackOnOpenQuestion: noFakeFallbackOk,
    realRiemannCriticalLineZerosComputed: riemannZerosOk,
    realPvsNP3SATExperimentExecuted: pvsnpOk
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp68_universal_custom_agentic_lab',
    title: 'Exp 68: Compilador Universal de Retos Propios (Datos Crudos + Restricciones Libres en Español)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      dataFormula: s1.best.formula, dataScore: s1.best.score,
      bellFormula: s2.best.formula, bellScore: s2.best.score,
      lim2Formula: s3.best.formula, lim2Score: s3.best.score
    },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment68();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment68 };
