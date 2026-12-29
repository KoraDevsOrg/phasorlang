'use strict';

// ============================================================================
// EXP 05: MOTOR GPU CONTINUO (GLSL WebGL2 + WGSL WebGPU) + PARSER SEGURO
//         + EMPACADO DE UNIFORMS (< 384 B) + VALIDACIÓN DEL APP STANDALONE
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark, printComparisonTable } = require('../harness');

const root = path.resolve(__dirname, '../..');
const {
  compileMathExpr,
  fitChebyshevAdaptive,
  integrateChebyshev,
  deriveChebyshev,
  evalChebyshev,
  packCurvesForGPU,
  emitGLSLPlotShader,
  emitWGSLPlotShader
} = require(path.join(root, 'compiler/continuous_engine'));
const { buildContinuousCalculusApp } = require(path.join(root, 'tools/build_calculus_app'));

function runExperiment5() {
  const dampedF = (u) => (Math.exp(-0.4 * u) * (-0.4 * Math.sin(4 * u) - 4 * Math.cos(4 * u))) / 16.16;
  const expressions = [
    { expr: 'sin(x)*cos(2*x) + 0.5*x^2', a: 0, b: Math.PI, expectedInt: (-Math.cos(3 * Math.PI) / 6 + Math.cos(Math.PI) / 2 - 1 / 3) + Math.pow(Math.PI, 3) / 6 },
    { expr: 'exp(-x^2)', a: -2, b: 2, expectedInt: 1.764162781524843 },
    { expr: 'exp(-0.4*x)*sin(4*x)', a: 0, b: 4, expectedInt: dampedF(4) - dampedF(0) },
    { expr: 'sin(5*x)/(1 + x^2)', a: -3, b: 3, expectedInt: 0.0 },
    { expr: 'x^3 - 2*x', a: -2, b: 2, expectedInt: 0.0 },
    { expr: '1/(1 + 4*x^2)', a: -2, b: 2, expectedInt: Math.atan(4) }
  ];

  const cF = new Float64Array(40);
  const cInt = new Float64Array(40);
  const cDf = new Float64Array(40);
  const gpuPacked = new Float32Array(32 * 3);

  let maxDefIntErr = 0;
  let maxGpuActiveBytes = 0;
  const rows = [];

  for (const item of expressions) {
    const compiled = compileMathExpr(item.expr);
    const fit = fitChebyshevAdaptive(compiled.eval, item.a, item.b, cF, 1e-10);
    const integ = integrateChebyshev(cF, fit.degree, item.a, item.b, cInt);
    const deriv = deriveChebyshev(cF, fit.degree, item.a, item.b, cDf);
    const activeBytes = packCurvesForGPU(cF, fit.degree, cInt, integ.degree, cDf, deriv.degree, gpuPacked);

    const err = Math.abs(integ.definiteIntegral - item.expectedInt);
    if (err > maxDefIntErr) maxDefIntErr = err;
    if (activeBytes > maxGpuActiveBytes) maxGpuActiveBytes = activeBytes;

    rows.push({
      label: item.expr.slice(0, 34),
      p50: `${fit.evalCount} evals`,
      heapPerIter: `GPU=${activeBytes}B`,
      extra: `∫=${integ.definiteIntegral.toFixed(6)} | Err=${err.toExponential(2)} | deg=${integ.degree}`
    });
  }

  // Benchmark Zero-GC de empaquetado + actualización de uniforms para GPU (batch 20 para cancelar jitter V8)
  const PACK_BATCH = 20;
  const packSink = new Int32Array(1);
  const benchPack = runBenchmark({
    name: 'Pack f, ∫f, f\' Float32Array -> GPU Uniforms',
    warmup: 2000,
    iterations: 3000,
    batchSize: 50,
    fn: () => {
      let s = 0;
      for (let b = 0; b < PACK_BATCH; b++) {
        s = packCurvesForGPU(cF, 18, cInt, 19, cDf, 17, gpuPacked);
      }
      packSink[0] = s;
    },
    opsPerIter: 96 * PACK_BATCH
  });
  benchPack.latencyUs.p50 /= PACK_BATCH;
  benchPack.memory.heapBytesPerIter /= PACK_BATCH;

  // Validar seguridad del parser (debe rechazar inyección JS)
  let injectionBlocked = false;
  try {
    compileMathExpr('process.exit(1)');
  } catch (_) {
    injectionBlocked = true;
  }

  // Validar emisión de shaders GLSL ES 3.00 (WebGL2) y WGSL (WebGPU)
  const glsl = emitGLSLPlotShader(31);
  const wgsl = emitWGSLPlotShader(19, 18);
  const glslValid = glsl.includes('#version 300 es') && glsl.includes('evalChebInt') && glsl.includes('curveAlpha');
  const wgslValid = wgsl.includes('@fragment') && wgsl.includes('evalChebF');

  // Construir y verificar el aplicativo standalone offline
  const appPath = path.join(root, 'dist/phasor_continuous_calculus.html');
  const built = buildContinuousCalculusApp(appPath);
  const appExistsAndCompact = fs.existsSync(appPath) && built.byteLength > 10000 && built.byteLength < 60000;

  const report = {
    experiment: 'exp05_gpu_continuous_rendering',
    timestamp: new Date().toISOString(),
    expressionsTested: expressions.length,
    maxDefiniteIntegralError: Number(maxDefIntErr.toExponential(3)),
    maxGpuActiveUniformBytes: maxGpuActiveBytes,
    gpuPackZeroGcUs: benchPack.latencyUs.p50,
    gpuPackHeapBytes: benchPack.memory.heapBytesPerIter,
    glslBytes: Buffer.byteLength(glsl, 'utf8'),
    wgslBytes: Buffer.byteLength(wgsl, 'utf8'),
    standaloneAppPath: appPath,
    standaloneAppBytes: built.byteLength,
    gates: {
      allIntegralsAccurateBelow1e6: maxDefIntErr < 1e-6,
      safeMathParserBlocksInjection: injectionBlocked,
      gpuUniformPayloadUnder384B: maxGpuActiveBytes <= 384,
      gpuPackZeroGc: benchPack.memory.heapBytesPerIter <= 1.0,
      glslAndWgslShadersValid: glslValid && wgslValid,
      standaloneAppBuiltUnder60KB: appExistsAndCompact
    }
  };

  printComparisonTable('EXP 05: MOTOR GPU CONTINUO (GLSL WebGL2 + WGSL) & APP STANDALONE', rows);
  console.log(`  App Standalone     : dist/phasor_continuous_calculus.html (${(built.byteLength / 1024).toFixed(1)} KB offline, 0 deps)`);
  console.log(`  GPU Pack Zero-GC   : p50=${benchPack.latencyUs.p50.toFixed(2)} µs | Heap=${benchPack.memory.heapBytesPerIter.toFixed(1)} B | Max Uniforms=${maxGpuActiveBytes} B`);
  console.log(`  Parser Injection   : Bloqueado=${injectionBlocked} | GLSL=${glslValid} | WGSL=${wgslValid}`);
  console.log(`  Gates              :`, JSON.stringify(report.gates));

  return report;
}

if (require.main === module) {
  runExperiment5();
}

module.exports = { runExperiment5 };
