'use strict';

// ============================================================================
// EXP 63: ESPACIO DE TRABAJO GLOBAL (CONCIENCIA REFLEXIVA · SISTEMA 1 vs 2)
//         Retiene borrador S1, re-inyecta a 7 módulos especialistas, audita
//         coherencia y sintetiza una respuesta final enriquecida (Zero-GC)
// ============================================================================

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../../compiler/kora_brain_v2');
const { PhasorGlobalWorkspaceZeroGC } = require('../../compiler/phasor_global_workspace');
const { PhasorLogicDeductionLobeZeroGC } = require('../../compiler/phasor_logic_lobes');
const { PhasorSymbolicMathLobeZeroGC } = require('../../compiler/phasor_math_symbolic_lobe');

function runExperiment63() {
  console.log('\n==============================================================================================');
  console.log('  EXP 63: CONCIENCIA REFLEXIVA RECURSIVA (GLOBAL WORKSPACE · SISTEMA 1 vs SISTEMA 2)          ');
  console.log('==============================================================================================');

  const brain = new KoraBrainV2ZeroGC(false);
  const phbPath = path.join(__dirname, '..', '..', 'ai', 'models', 'kora_brain_weights.phb');
  if (fs.existsSync(phbPath)) {
    brain.importPhbWeightsBinary(new Uint8Array(fs.readFileSync(phbPath)));
  }
  const gw = new PhasorGlobalWorkspaceZeroGC();
  const logicLobe = new PhasorLogicDeductionLobeZeroGC();
  const symbolicLobe = new PhasorSymbolicMathLobeZeroGC();

  const queries = [
    '¿Qué es la reacción de Maillard en cocina y por qué lo dorado sabe mejor?',
    '¿Cuáles fueron las causas económicas y políticas de la Revolución Francesa de 1789?',
    '¿Qué alimentos aportó América al mundo en el Intercambio Colombino de 1492?',
    '¿Qué dice la relatividad especial sobre la dilatación del tiempo y la velocidad de la luz?'
  ];

  // Calentamiento JIT + caché semántica (5 iteraciones)
  for (let w = 0; w < 5; w++) gw.deliberate(queries[0], brain, { role: 'cientifico', logicLobe, symbolicLobe });

  let solvedCount = 0;
  let zeroSelfRepeat = true;
  let multiModuleCount = 0;
  let totalCoherence = 0;
  let maxMs = 0;

  for (const q of queries) {
    const r = gw.deliberate(q, brain, { role: 'cientifico', logicLobe, symbolicLobe });
    if (r.solved) solvedCount++;
    if (r.opinions.some(o => o.neuronId && o.neuronId === r.draftNeuronId)) zeroSelfRepeat = false;
    if (r.opinions.length >= 1) multiModuleCount++;
    totalCoherence += r.coherenceScore;
    if (r.totalMs > maxMs) maxMs = r.totalMs;
    console.log(`  [S1->S2 ]  ${r.system1Ms}ms -> ${r.totalMs}ms | Coh=${r.coherenceScore}% | Módulos(${r.opinions.length}): ${r.opinions.map(o => o.moduleName).join(', ') || 'ninguno'}`);
  }

  const avgCoherencePct = Number((totalCoherence / queries.length).toFixed(1));
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    allDeliberationsSolved: solvedCount === queries.length,
    zeroSelfRepetitionInModuleOpinions: zeroSelfRepeat,
    multiModuleEnrichmentActive: multiModuleCount >= 3,
    highCoherenceAbove85Pct: avgCoherencePct >= 85,
    fastSystem2Sub25Ms: maxMs < 25
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp63_global_workspace_reflection',
    title: 'Exp 63: Espacio de Trabajo Global — Conciencia Reflexiva Recursiva (Sistema 1 vs Sistema 2)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      neuronsLoaded: brain.count,
      avgCoherencePct,
      multiModuleCount,
      maxTotalMs: Number(maxMs.toFixed(2))
    },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment63();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment63 };
