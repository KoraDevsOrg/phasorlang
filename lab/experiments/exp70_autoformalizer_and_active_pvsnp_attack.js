'use strict';

// ============================================================================
// EXP 70: AUTO-FORMALIZADOR ESPAÑOL -> KERNEL FORMAL + ATAQUE ACTIVO EVOLUTIVO
//         SOBRE 3-SAT (EVOLUCIÓN DE HEURÍSTICAS DE RAMIFICACIÓN + CONJETURAS)
// ============================================================================

const { performance } = require('perf_hooks');
const { PhasorFormalProverKernelZeroGC } = require('../../compiler/phasor_theorem_prover');

function runExperiment70() {
  console.log('\n==============================================================================================');
  console.log('  EXP 70: AUTO-FORMALIZADOR ESPAÑOL + ATAQUE EVOLUTIVO ACTIVO SOBRE 3-SAT (P vs NP)           ');
  console.log('==============================================================================================');

  const prover = new PhasorFormalProverKernelZeroGC();

  // 1. Teorema en español natural (sin sintaxis simbólica!) -> Auto-formalizado + Q.E.D.
  const es1 = prover.prove('si A implica B y B implica C entonces A implica C');
  const es2 = prover.prove('la suma de los primeros n cubos es (n*(n+1)/2)^2');
  const es3 = prover.prove('si A implica B y B entonces A'); // falacia en español -> REFUTED!
  const autoEsOk = Boolean(
    es1 && es1.status === 'PROVED' && es1.kernelVerified &&
    es2 && es2.status === 'PROVED' && es2.kernelVerified &&
    es3 && es3.status === 'REFUTED' && es3.counterexample
  );

  // 2. Prompt EXACTO del usuario en prosa (P = NP con "contraseña" y "ñ") -> NO crashea, SE PONE A TRABAJAR!
  const t0 = performance.now();
  const userPrompt = 'Imagina que tienes un rompecabezas gigante o una contraseña que quieres romper: Verificar si una solución propuesta es correcta es rápido (clase NP). Tu misión: demostrar si P = NP o si P ≠ NP.';
  const attack = prover.prove(userPrompt);
  const attackMs = Number((performance.now() - t0).toFixed(1));
  const activeAttackOk = Boolean(
    attack && attack.status === 'ACTIVE_RESEARCH' &&
    attack.evolvedNodes < attack.baselineNodes &&
    attack.speedup >= 1.2 &&
    attack.answer.includes('Conjetura de Colapso a 2-SAT')
  );

  console.log(`  [Español ]  Lógica + Inducción + Falacia | OK=${autoEsOk} (${es1.status}, ${es2.status}, ${es3.status})`);
  console.log(`  [3-SAT   ]  Evolución Heurísticas en ${attackMs} ms | Base=${attack.baselineNodes} -> Kora=${attack.evolvedNodes} (${attack.speedup}x) | n=24: ${attack.base24} -> ${attack.evolved24} (${attack.speedup24}x)`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    spanishAutoFormalizerProvesAndRefutes: autoEsOk,
    activePvsNPAttackEvolvesFasterHeuristic: activeAttackOk,
    zeroSyntaxCrashOnSpanishProseWithEnie: attack && attack.status !== 'PARSE_ERROR'
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp70_autoformalizer_and_active_pvsnp_attack',
    title: 'Exp 70: Auto-Formalizador Español + Ataque Activo Evolutivo sobre 3-SAT (P vs NP)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      attackMs,
      baselineNodes: attack.baselineNodes,
      evolvedNodes: attack.evolvedNodes,
      speedup: attack.speedup,
      speedup24: attack.speedup24
    },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment70();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment70 };
