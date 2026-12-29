'use strict';

// ============================================================================
// EXP 66: INVESTIGACIÓN CIENTÍFICA PROFUNDA (FÓRMULAS REALES + ESCALA DE PLANCK)
//         + ELIMINACIÓN DEL LÍMITE ARTIFICIAL DE 160 TOKENS EN .PHM LOCAL
// ============================================================================

const fs = require('fs');
const path = require('path');
const { PhasorGlobalWorkspaceZeroGC, PhasorWorkingMemoryZeroGC } = require('../../compiler/phasor_global_workspace');

function runExperiment66() {
  console.log('\n==============================================================================================');
  console.log('  EXP 66: INVESTIGACIÓN CIENTÍFICA PROFUNDA (RELATIVIDAD + CUÁNTICA) Y .PHM SIN CORTE 160 TOK ');
  console.log('==============================================================================================');

  const wm = new PhasorWorkingMemoryZeroGC();
  const gw = new PhasorGlobalWorkspaceZeroGC();

  // 1. Verificar "cambio de tema -- <pregunta>" (caso exacto de captura del usuario)
  const rawPrompt = 'cambio de tema -- intenta resolver la teoria del todo por que no se puede o posibles soluciones a integrar la mecanica cuantica con la relatividad, desde mi punto de vista serían forma diferentes de ver lo mismo algo nos falta';
  const sw = wm.handleTopicCommand(rawPrompt);
  const switchDashOk = Boolean(sw && sw.handled && sw.action === 'switch_topic' && sw.trailingQuestion.startsWith('intenta resolver'));

  // 2. Verificar motor de investigación científica profunda con cálculos reales
  const res = gw.investigateScientificFrontier(sw.trailingQuestion);
  const formulasOk = Boolean(
    res && res.solved && res.verified &&
    res.answer.includes('G_μν') &&
    res.answer.includes('iħ') &&
    res.answer.includes('ER = EPR') &&
    res.metrics && res.metrics.checkErr < 1e-45 &&
    res.answer.length > 1800
  );

  // 3. Verificar que controller.js eliminó el límite de 160 tokens y "Responde breve"
  const ctrlSrc = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'omnia_ui', 'controller.js'), 'utf8');
  const phmUnboundedOk = !ctrlSrc.includes('maxNewTokens: 160') &&
    !ctrlSrc.includes('Responde breve en español') &&
    ctrlSrc.includes('useConsciousS2 ? 640 : 420');

  console.log(`  [Cambio--]  "cambio de tema -- ..."   | OK=${switchDashOk}`);
  console.log(`  [Física  ]  ToE Einstein + Planck     | OK=${formulasOk} | len=${res ? res.answer.length : 0} chars | err=${res ? res.metrics.checkErr.toExponential(1) : 'n/a'}`);
  console.log(`  [.PHM    ]  Sin corte 160 tok + RAG   | OK=${phmUnboundedOk}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    switchTopicWithDoubleDashParsed: switchDashOk,
    frontierPhysicsFormulasAndPlanckVerified: formulasOk,
    phmArtificial160TokenCapRemoved: phmUnboundedOk
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp66_deep_reasoning_and_unbounded_phm',
    title: 'Exp 66: Investigación Científica Profunda con Fórmulas Reales y .PHM Sin Corte 160 Tokens',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      answerChars: res ? res.answer.length : 0,
      planckCheckErr: res ? res.metrics.checkErr : 1,
      phmUnboundedOk
    },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment66();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment66 };
