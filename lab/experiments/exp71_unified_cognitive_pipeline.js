'use strict';

// ============================================================================
// EXP 71: PIPELINE COGNITIVO UNIFICADO DE 6 ETAPAS INTERACTUANDO
//         Auto-Formalizador -> Kernel Demostrador -> Expertos Mat/Fís ->
//         4 Agentes Evolutivos -> 7 Módulos Cerebro (347n) -> Conclusión Final
// ============================================================================

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../../compiler/kora_brain_v2');
const { PhasorFormalProverKernelZeroGC } = require('../../compiler/phasor_theorem_prover');
const { PhasorLogicDeductionLobeZeroGC } = require('../../compiler/phasor_logic_lobes');
const { PhasorSymbolicMathLobeZeroGC } = require('../../compiler/phasor_math_symbolic_lobe');
const { PhasorCreativityEngineZeroGC } = require('../../compiler/phasor_creativity_lab');
const { PhasorGlobalWorkspaceZeroGC } = require('../../compiler/phasor_global_workspace');
const {
  PhasorAgenticResearchLabZeroGC,
  parseCustomChallengeSpec,
  runPvsNPMillenniumExperimentZeroGC,
  runRiemannMillenniumExperimentZeroGC
} = require('../../compiler/phasor_agentic_lab');
const { PhasorUnifiedCognitivePipelineZeroGC } = require('../../compiler/phasor_cognitive_pipeline');

function runExperiment71() {
  console.log('\n==============================================================================================');
  console.log('  EXP 71: PIPELINE COGNITIVO UNIFICADO (6 ETAPAS CONECTADAS DE EXTREMO A EXTREMO)             ');
  console.log('==============================================================================================');

  const brain = new KoraBrainV2ZeroGC(false);
  const phbPath = path.join(__dirname, '..', '..', 'ai', 'models', 'kora_brain_weights.phb');
  if (fs.existsSync(phbPath)) brain.importPhbWeightsBinary(new Uint8Array(fs.readFileSync(phbPath)));

  const pipeline = new PhasorUnifiedCognitivePipelineZeroGC({
    brain,
    prover: new PhasorFormalProverKernelZeroGC(),
    logicLobe: new PhasorLogicDeductionLobeZeroGC(),
    symbolicLobe: new PhasorSymbolicMathLobeZeroGC(),
    creativityEngine: new PhasorCreativityEngineZeroGC(),
    globalWorkspace: new PhasorGlobalWorkspaceZeroGC(),
    AgenticLabCtor: PhasorAgenticResearchLabZeroGC,
    parseCustomSpec: parseCustomChallengeSpec,
    runPvsNPExp: runPvsNPMillenniumExperimentZeroGC,
    runRiemannExp: runRiemannMillenniumExperimentZeroGC
  });

  // Flujo 1: Teorema en español natural -> Auto-Formaliza -> Q.E.D. -> Módulos Cerebro -> Conclusión
  const r1 = pipeline.runFullPipeline('si A implica B y B implica C entonces A implica C');
  const flow1Ok = r1.stagesExecuted === 6 && r1.proofRes && r1.proofRes.status === 'PROVED';

  // Flujo 2: P = NP en prosa -> Formaliza -> Ataque 3-SAT -> DPLL 9 puntos -> 4 Agentes evolucionan T(n) -> Cerebro -> Conclusión!
  const r2 = pipeline.runFullPipeline('Imagina un rompecabezas gigante: demostrar si P = NP o P ≠ NP');
  const flow2Ok = r2.stagesExecuted === 6 &&
    r2.proofRes && r2.proofRes.status === 'ACTIVE_RESEARCH' &&
    Boolean(r2.agenticSnap && r2.agenticSnap.best && r2.agenticSnap.totalTested > 5000);

  // Flujo 3: Ecuación cuadrática -> Experto Matemático + Vieta -> Cerebro -> Conclusión
  const r3 = pipeline.runFullPipeline('Resuelve 2x^2 + 3x - 2 = 0');
  const flow3Ok = r3.stagesExecuted === 6 && r3.mathExpertRes && r3.mathExpertRes.verified;

  // Flujo 4: Ingeniería creativa (puente de pitillos) -> Experto Físico Euler -> Cerebro -> Conclusión
  const r4 = pipeline.runFullPipeline('Inventa un puente de 30 cm con 25 pitillos que soporte 3 kg');
  const flow4Ok = r4.stagesExecuted === 6 && r4.physExpertRes && r4.physExpertRes.evo && r4.physExpertRes.evo.passedTarget;

  console.log(`  [Flujo 1 ]  Teorema Español   | 6 etapas (${r1.totalMs} ms) | Prover=${r1.proofRes.status} | Coh=${r1.coherenceScore}%`);
  console.log(`  [Flujo 2 ]  P = NP Completo   | 6 etapas (${r2.totalMs} ms) | 3-SAT=${r2.proofRes.speedup}x | 4 Agentes=${r2.agenticSnap.best.formula} (${r2.agenticSnap.best.score}/100)`);
  console.log(`  [Flujo 3 ]  Álgebra Vieta     | 6 etapas (${r3.totalMs} ms) | OK=${flow3Ok}`);
  console.log(`  [Flujo 4 ]  Puente Pitillos   | 6 etapas (${r4.totalMs} ms) | Carga=${r4.physExpertRes.evo.evolvedLoadKg} kg | OK=${flow4Ok}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    flow1SpanishTheoremAll6Stages: flow1Ok,
    flow2PvsNPFullChainIncluding4Agents: flow2Ok,
    flow3SymbolicAlgebraAll6Stages: flow3Ok,
    flow4PhysicsCreativityAll6Stages: flow4Ok
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp71_unified_cognitive_pipeline',
    title: 'Exp 71: Pipeline Cognitivo Unificado de 6 Etapas Interactuando (Auto-Formal -> Kernel -> Expertos -> 4 Agentes -> Cerebro)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      pvsnpTotalMs: r2.totalMs,
      pvsnpSpeedup: r2.proofRes.speedup,
      pvsnpAgenticFormula: r2.agenticSnap.best.formula
    },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment71();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment71 };
