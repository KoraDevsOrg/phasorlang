'use strict';

// ============================================================================
// EXP 60: FASE 3 — LÓBULO SIMBÓLICO-ALGEBRAICO Y CÁLCULO ZERO-GC + VALIDADOR
//         (Ecuaciones lineales/cuadráticas, Sistemas 2x2, Derivadas d/dx,
//          Integrales definidas Gauss-Legendre 5, Combinatoria, MCD/MCM)
// ============================================================================

const { performance } = require('perf_hooks');
const { PhasorSymbolicMathLobeZeroGC } = require('../../compiler/phasor_math_symbolic_lobe');

function runExperiment60() {
  console.log('\n==============================================================================================');
  console.log('  EXP 60: FASE 3 — LÓBULO SIMBÓLICO-ALGEBRAICO ZERO-GC + VALIDADOR CRUZADO (VIETA / GL-5)     ');
  console.log('==============================================================================================');

  const lobe = new PhasorSymbolicMathLobeZeroGC();
  const cases = [
    { q: 'Resuelve 3x + 7 = 22', expect: 'x = 5' },
    { q: 'Resuelve 5x - 3 = 2x + 12', expect: 'x = 5' },
    { q: 'Resuelve x^2 - 5x + 6 = 0', expect: 'x₁ = 3' },
    { q: 'Resuelve 2x^2 + 3x - 2 = 0', expect: 'x₁ = 0.5' },
    { q: 'Resuelve x^2 + 4 = 0', expect: '± 2i' },
    { q: 'Resuelve el sistema: 2x + y = 7; x - y = 2', expect: 'x = 3' },
    { q: 'Deriva 3x^3 - 2x^2 + 5x - 7', expect: '9x^2 - 4x + 5' },
    { q: 'Calcula la integral de 3x^2 + 2x de 0 a 2', expect: '12' },
    { q: 'Calcula combinaciones C(10, 3)', expect: '120' },
    { q: 'Calcula el MCD y MCM de 48 y 18', expect: 'MCD = 6' }
  ];

  let passed = 0;
  let verifiedCount = 0;
  for (const c of cases) {
    const r = lobe.solveSymbolicMath(c.q);
    const ok = Boolean(r && r.solved && r.verified && String(r.answer || '').includes(c.expect));
    if (ok) passed++;
    if (r && r.verified) verifiedCount++;
    if (!ok) {
      console.log(`  [FAIL] ${c.q} ->`, r ? r.answer : 'null');
    }
  }
  const accuracyPct = Number(((passed / cases.length) * 100).toFixed(1));

  // Benchmark velocidad (warmup + 1000 ejecuciones)
  for (let i = 0; i < 50; i++) lobe.solveSymbolicMath('Resuelve 2x^2 + 3x - 2 = 0');
  const t0 = performance.now();
  for (let i = 0; i < 1000; i++) {
    lobe.solveSymbolicMath('Resuelve 2x^2 + 3x - 2 = 0');
  }
  const avgSolveUs = Number((((performance.now() - t0) * 1000) / 1000).toFixed(2));

  console.log(`  [Simbólico]  Álgebra/Cálculo/Sist.  | ${accuracyPct}% (${passed}/${cases.length}) | Verificados=${verifiedCount}/${cases.length} | ${avgSolveUs} µs/op`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    symbolicMathAccuracy100Pct: accuracyPct === 100,
    allResultsCrossValidated: verifiedCount === cases.length,
    sub100MicrosecondExecution: avgSolveUs < 100
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp60_symbolic_math_algebra_lobe',
    title: 'Exp 60: Fase 3 — Lóbulo Simbólico-Algebraico y Cálculo Zero-GC + Validador Independiente',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      accuracyPct,
      passed,
      total: cases.length,
      avgSolveUs
    },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment60();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment60 };
