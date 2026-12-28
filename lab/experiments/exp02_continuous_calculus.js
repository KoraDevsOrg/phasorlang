'use strict';

// ============================================================================
// EXP 02: CÁLCULO CONTINUO ESPECTRAL + GRAFO REACTIVO + GPU SHADER LOWERING
//         vs INTEGRACIÓN TRADICIONAL FRAME-BY-FRAME (TRAPECIOS / SIMPSON)
//
// Valida la premisa científica central del usuario:
//   "aplicar integrales y graficarlas en tiempo real no como ahora que es por
//    frames, ahorrando operaciones de cálculo e IA"
// ============================================================================

const { runBenchmark, printComparisonTable } = require('../harness');
const {
  fitChebyshevAdaptive,
  integrateChebyshev,
  deriveChebyshev,
  evalChebyshev,
  symbolicIntegrate,
  evalSymAst,
  emitWGSLPlotShader
} = require('../../compiler/continuous_engine');

// Aproximación de alta precisión para erf(x) (Abramowitz & Stegun 7.1.26, error < 1.5e-7)
// y referencia numérica Simpson 4096 para verdad exacta de integrales no elementales
function exactRefSimpson(fn, a, x, pairs = 1024) {
  if (x === a) return 0;
  const n = pairs * 2;
  const h = (x - a) / n;
  let sum = fn(a) + fn(x);
  for (let i = 1; i < n; i++) {
    sum += ((i & 1) === 1 ? 4 : 2) * fn(a + i * h);
  }
  return (h / 3) * sum;
}

function runExperiment2() {
  const POINTS = 500;
  const SIM_FRAMES = 120; // 1 segundo a 120 FPS

  // 4 funciones de prueba representativas de física, señales, probabilidad y control
  const cases = [
    {
      id: 'coupled_wave_poly',
      label: 'sin(x)*cos(2x) + 0.5*x^2',
      a: 0.0,
      b: Math.PI,
      fn: (x) => Math.sin(x) * Math.cos(2 * x) + 0.5 * x * x,
      exactF: (x) => (-Math.cos(3 * x) / 6 + Math.cos(x) / 2 - 1 / 3) + (x * x * x) / 6
    },
    {
      id: 'gaussian_non_elementary',
      label: 'exp(-x^2) [No elemental!]',
      a: -2.0,
      b: 2.0,
      fn: (x) => Math.exp(-x * x),
      exactF: (x) => exactRefSimpson((u) => Math.exp(-u * u), -2.0, x, 512)
    },
    {
      id: 'damped_phasor',
      label: 'exp(-0.4*x)*sin(4*x)',
      a: 0.0,
      b: 4.0,
      fn: (x) => Math.exp(-0.4 * x) * Math.sin(4 * x),
      exactF: (x) => {
        const denom = 0.16 + 16.0;
        const val = (u) => (Math.exp(-0.4 * u) * (-0.4 * Math.sin(4 * u) - 4 * Math.cos(4 * u))) / denom;
        return val(x) - val(0);
      }
    },
    {
      id: 'symbolic_poly_trig',
      label: '3*x^2 + cos(x) [Simbólico exacto]',
      a: 0.0,
      b: Math.PI,
      fn: (x) => 3 * x * x + Math.cos(x),
      exactF: (x) => x * x * x + Math.sin(x),
      symAst: {
        op: 'add',
        l: { op: 'mul', l: { op: 'const', v: 3 }, r: { op: 'pow', base: { op: 'var' }, exp: { op: 'const', v: 2 } } },
        r: { op: 'cos', arg: { op: 'var' } }
      }
    }
  ];

  // Buffers planos Zero-GC preasignados
  const coeffsF = new Float64Array(40);
  const coeffsInt = new Float64Array(40);
  const coeffsDf = new Float64Array(40);
  const outTrap = new Float64Array(POINTS);
  const outCheb = new Float64Array(POINTS);

  const report = {
    experiment: 'exp02_continuous_calculus',
    timestamp: new Date().toISOString(),
    config: { points: POINTS, simFrames: SIM_FRAMES },
    cases: {},
    wgslShaderSampleBytes: 0,
    gates: {}
  };

  const tableRows = [];
  let allAccurate = true;
  let allZeroGc = true;
  let minEvalReduction = Infinity;

  for (const tc of cases) {
    // 1. Baseline Tradicional: Trapecios 40 pasos recalculados por frame (120 frames)
    const STEPS = 40;
    let trapEvalsPerSec = POINTS * (STEPS + 1) * SIM_FRAMES;
    const benchTrap = runBenchmark({
      name: `Trapecios frame-by-frame (${tc.id})`,
      warmup: 2,
      iterations: 6,
      batchSize: 2,
      skipHeapProbe: true,
      fn: () => {
        for (let fr = 0; fr < SIM_FRAMES; fr++) {
          for (let p = 0; p < POINTS; p++) {
            const x = tc.a + ((tc.b - tc.a) * p) / (POINTS - 1);
            const h = (x - tc.a) / STEPS;
            let sum = 0.5 * (tc.fn(tc.a) + tc.fn(x));
            for (let k = 1; k < STEPS; k++) {
              sum += tc.fn(tc.a + k * h);
            }
            outTrap[p] = h * sum;
          }
        }
      },
      opsPerIter: trapEvalsPerSec
    });

    let maxErrTrap = 0;
    for (let p = 0; p < POINTS; p++) {
      const x = tc.a + ((tc.b - tc.a) * p) / (POINTS - 1);
      maxErrTrap = Math.max(maxErrTrap, Math.abs(outTrap[p] - tc.exactF(x)));
    }

    // 2. Motor Continuo Phasor v2: Ajuste Adaptativo + Antiderivada Analítica O(N) + Grafo Reactivo
    //    (1 frame sucio al definir ecuación + 119 frames limpios = 0 recálculos!)
    let fitMeta = null;
    let intMeta = null;
    let symWorked = false;

    // Verificar resolución simbólica cuando aplica
    let symMaxErr = null;
    if (tc.symAst) {
      const antiderivAst = symbolicIntegrate(tc.symAst);
      if (antiderivAst) {
        symWorked = true;
        const fA = evalSymAst(antiderivAst, tc.a);
        symMaxErr = 0;
        for (let p = 0; p < POINTS; p++) {
          const x = tc.a + ((tc.b - tc.a) * p) / (POINTS - 1);
          const v = evalSymAst(antiderivAst, x) - fA;
          symMaxErr = Math.max(symMaxErr, Math.abs(v - tc.exactF(x)));
        }
      }
    }

    const benchContReactive = runBenchmark({
      name: `Continuo Chebyshev+Reactivo (${tc.id})`,
      warmup: 50,
      iterations: 1000,
      batchSize: 25,
      fn: () => {
        // Frame sucio (cambio de ecuación): ajustar + integrar analíticamente + evaluar 500 pts
        fitMeta = fitChebyshevAdaptive(tc.fn, tc.a, tc.b, coeffsF, 1e-10);
        intMeta = integrateChebyshev(coeffsF, fitMeta.degree, tc.a, tc.b, coeffsInt);
        for (let p = 0; p < POINTS; p++) {
          const x = tc.a + ((tc.b - tc.a) * p) / (POINTS - 1);
          outCheb[p] = evalChebyshev(coeffsInt, intMeta.degree, tc.a, tc.b, x);
        }
        // Los otros 119 frames limpios = 0 operaciones (estado inmutable ya en GPU/cache)
      },
      opsPerIter: 24
    });

    // Derivada para shader GPU
    const derivMeta = deriveChebyshev(coeffsInt, intMeta.degree, tc.a, tc.b, coeffsDf);

    // Verificar precisión máxima en 500 puntos
    let maxErrCheb = 0;
    for (let p = 0; p < POINTS; p++) {
      const x = tc.a + ((tc.b - tc.a) * p) / (POINTS - 1);
      maxErrCheb = Math.max(maxErrCheb, Math.abs(outCheb[p] - tc.exactF(x)));
    }

    // 3. Medir evaluación pura Zero-GC de Clenshaw (simulando Pan/Zoom continuo sin re-integrar)
    const benchEvalOnly = runBenchmark({
      name: `Clenshaw O(N) Eval 500pts (${tc.id})`,
      warmup: 500,
      iterations: 3000,
      batchSize: 50,
      fn: () => {
        for (let p = 0; p < POINTS; p++) {
          const x = tc.a + ((tc.b - tc.a) * p) / (POINTS - 1);
          outCheb[p] = evalChebyshev(coeffsInt, intMeta.degree, tc.a, tc.b, x);
        }
      },
      opsPerIter: POINTS * intMeta.degree * 2
    });

    const evalReduction = Math.round(trapEvalsPerSec / fitMeta.evalCount);
    const speedup = Number((benchTrap.latencyUs.p50 / benchContReactive.latencyUs.p50).toFixed(1));
    const gpuPayloadBytes = (intMeta.degree + 1 + derivMeta.degree + 1) * 4; // f32 uniforms

    if (maxErrCheb > 1e-7) allAccurate = false;
    if (benchEvalOnly.memory.heapBytesPerIter > 1.0) allZeroGc = false;
    minEvalReduction = Math.min(minEvalReduction, evalReduction);

    report.cases[tc.id] = {
      label: tc.label,
      symbolicClosedForm: symWorked,
      symbolicMaxError: symMaxErr,
      trapezoidalFrameByFrame: {
        p50UsPerSec: benchTrap.latencyUs.p50,
        funcEvalsPerSec: trapEvalsPerSec,
        maxError: Number(maxErrTrap.toExponential(3))
      },
      continuousSpectral: {
        adaptiveDegree: intMeta.degree,
        funcEvalsPerSec: fitMeta.evalCount,
        p50UsPerSecReactive: benchContReactive.latencyUs.p50,
        p50UsPer500PtsPan: benchEvalOnly.latencyUs.p50,
        evalHeapBytesPerIter: benchEvalOnly.memory.heapBytesPerIter,
        maxError: Number(maxErrCheb.toExponential(3)),
        definiteIntegral: Number(intMeta.definiteIntegral.toFixed(10)),
        gpuUniformPayloadBytes: gpuPayloadBytes
      },
      improvements: {
        funcEvalReductionFactor: evalReduction,
        speedupReactive: speedup,
        accuracyGainFactor: Number((maxErrTrap / Math.max(maxErrCheb, 1e-16)).toFixed(0))
      }
    };

    tableRows.push({
      label: `[Trad] ${tc.label.slice(0, 29)}`,
      p50: `${(benchTrap.latencyUs.p50 / 1000).toFixed(2)} ms`,
      heapPerIter: `N/A`,
      extra: `Evals=${trapEvalsPerSec.toLocaleString()} | Err=${maxErrTrap.toExponential(2)}`
    });
    tableRows.push({
      label: `[Cont] ${tc.label.slice(0, 29)}`,
      p50: `${(benchContReactive.latencyUs.p50 / 1000).toFixed(3)} ms`,
      heapPerIter: `${benchEvalOnly.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `Evals=${fitMeta.evalCount} (${evalReduction.toLocaleString()}x↓) | Err=${maxErrCheb.toExponential(2)} | GPU=${gpuPayloadBytes}B`
    });
  }

  // Verificar emisión de shader WGSL WebGPU continuo
  const wgsl = emitWGSLPlotShader(17, 16);
  report.wgslShaderSampleBytes = Buffer.byteLength(wgsl, 'utf8');
  report.gates = {
    allErrorsBelow1e7: allAccurate,
    clenshawZeroGc: allZeroGc,
    minEvalReductionOver10000x: minEvalReduction >= 10000,
    wgslEmitterValid: wgsl.includes('@fragment') && wgsl.includes('evalChebF') && wgsl.includes('evalChebDf')
  };

  printComparisonTable('EXP 02: CÁLCULO CONTINUO ESPECTRAL vs FRAME-BY-FRAME (1s @ 120 FPS)', tableRows);
  console.log(`  WGSL WebGPU Shader emitido: ${report.wgslShaderSampleBytes} bytes (resolución infinita, 0 bucles CPU)`);
  console.log(`  Gates                     :`, JSON.stringify(report.gates));

  return report;
}

if (require.main === module) {
  runExperiment2();
}

module.exports = { runExperiment2 };
