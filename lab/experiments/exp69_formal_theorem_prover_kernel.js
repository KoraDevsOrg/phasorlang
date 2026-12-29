'use strict';

// ============================================================================
// EXP 69: NÚCLEO DEMOSTRADOR FORMAL DE TEOREMAS + KERNEL VERIFICADOR INDEPENDIENTE
//         1. Lógica Proposicional (Resolución de Robinson + Contraejemplos)
//         2. Inducción Matemática Formal (∀n ∈ ℕ — Infinitos Casos)
//         3. Identidades Algebraicas Universales (∀x ∈ ℝ)
//         4. Cero Falsos Positivos: refuta falacias y fórmulas falsas con contraejemplo
// ============================================================================

const { performance } = require('perf_hooks');
const { PhasorFormalProverKernelZeroGC } = require('../../compiler/phasor_theorem_prover');

function runExperiment69() {
  console.log('\n==============================================================================================');
  console.log('  EXP 69: NÚCLEO DEMOSTRADOR FORMAL DE TEOREMAS (RESOLUCIÓN + INDUCCIÓN ∀n + ÁLGEBRA ∀x)      ');
  console.log('==============================================================================================');

  const prover = new PhasorFormalProverKernelZeroGC();
  const t0 = performance.now();

  // 5 Teoremas VERDADEROS (deben ser PROVED + kernelVerified=true)
  const trueTheorems = [
    ['Ley de Peirce (Lógica Clásica)', '((A -> B) -> A) -> A'],
    ['Ley de De Morgan', '~(A & B) |- (~A | ~B)'],
    ['Inducción Suma Cuadrados ∀n∈ℕ', 'sum(k=1..n, k^2) = n*(n+1)*(2*n+1)/6'],
    ['Teorema de Nicómaco (Cubos ∀n∈ℕ)', 'sum(k=1..n, k^3) = (n*(n+1)/2)^2'],
    ['Identidad Cúbica ∀x∈ℝ', '(x - 1)*(x^2 + x + 1) = x^3 - 1']
  ];

  // 3 Afirmaciones FALSAS / Falacias (deben ser REFUTED con contraejemplo exacto!)
  const falseClaims = [
    ['Falacia Afirmación Consecuente', '(A -> B) & B |- A'],
    ['Inducción Falsa (sum k = n^2)', 'sum(k=1..n, k) = n^2'],
    ['Identidad Falsa ((x+1)^2=x^2+1)', '(x + 1)^2 = x^2 + 1']
  ];

  let provedPass = 0;
  for (const [label, stmt] of trueTheorems) {
    const r = prover.prove(stmt);
    const ok = Boolean(r && r.status === 'PROVED' && r.kernelVerified);
    if (ok) provedPass++;
    console.log(`  [Q.E.D.  ]  ${label.padEnd(34)} | status=${r ? r.status : 'null'} | verified=${r ? r.kernelVerified : false}`);
  }

  let refutedPass = 0;
  for (const [label, stmt] of falseClaims) {
    const r = prover.prove(stmt);
    const ok = Boolean(r && r.status === 'REFUTED' && r.kernelVerified && r.counterexample);
    if (ok) refutedPass++;
    console.log(`  [REFUTADO]  ${label.padEnd(34)} | status=${r ? r.status : 'null'} | CE=${r ? JSON.stringify(r.counterexample) : 'null'}`);
  }

  const totalMs = Number((performance.now() - t0).toFixed(2));
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    all5TrueTheoremsFormallyProvedAndVerified: provedPass === trueTheorems.length,
    all3FalseClaimsRefutedWithCounterexample: refutedPass === falseClaims.length,
    zeroFalsePositivesInSoundKernel: provedPass === 5 && refutedPass === 3,
    fastFormalVerificationSub25Ms: totalMs < 25
  };
  console.log(`  Tiempo total 8 pruebas: ${totalMs} ms | Gates: ${JSON.stringify(gates)}`);

  return {
    id: 'exp69_formal_theorem_prover_kernel',
    title: 'Exp 69: Núcleo Demostrador Formal de Teoremas (Resolución + Inducción ∀n + Álgebra ∀x)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      provedPass,
      refutedPass,
      totalMs
    },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment69();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment69 };
