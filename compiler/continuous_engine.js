'use strict';

// ============================================================================
// COMPILER/CONTINUOUS_ENGINE.JS — Motor de Cálculo Continuo y Espectral Zero-GC
// PhasorLang v2 / Kora-IR (Zero External Dependencies)
//
// Capacidades:
//   1. Diferenciación e Integración Simbólica (AST) para formas cerradas.
//   2. Proyección Espectral Chebyshev Adaptativa (N=8..32) con truncamiento
//      automático por tolerancia (precisión de máquina ~1e-12 a 1e-15).
//   3. Antiderivada Analítica O(N) y Derivada Analítica O(N) en memoria plana
//      Float64Array (0 allocations en runtime).
//   4. Evaluación Clenshaw O(N) Zero-GC para cualquier x en [a, b].
//   5. Emisor Automático de Shaders Continuos WGSL (WebGPU) y GLSL (WebGL2)
//      con antialiasing analítico por gradiente (resolución infinita, 0 bucles CPU).
// ============================================================================

const MAX_DEGREE = 32;

// Buffers de trabajo reutilizables para ajuste sin presión GC
const SCRATCH_NODES = new Float64Array(MAX_DEGREE + 2);
const SCRATCH_COS = new Float64Array((MAX_DEGREE + 2) * (MAX_DEGREE + 2));
let cosTableDegree = -1;

function ensureCosTable(N) {
  if (cosTableDegree === N) return;
  const factor = Math.PI / N;
  for (let k = 0; k < N; k++) {
    const row = k * N;
    for (let j = 0; j < N; j++) {
      SCRATCH_COS[row + j] = Math.cos(factor * k * (j + 0.5));
    }
  }
  cosTableDegree = N;
}

/**
 * Ajusta coeficientes de Chebyshev c[0..N-1] para f(x) en [a, b]
 * usando nodos de Chebyshev-Gauss y tabla coseno cacheada (0 allocations).
 * Retorna { degree, evalCount, tailError }.
 */
function fitChebyshevFixed(fn, a, b, N, outCoeffs) {
  ensureCosTable(N);
  const halfSpan = 0.5 * (b - a);
  const mid = 0.5 * (a + b);
  const factor = Math.PI / N;

  for (let j = 0; j < N; j++) {
    const u = Math.cos(factor * (j + 0.5));
    SCRATCH_NODES[j] = fn(mid + halfSpan * u);
  }

  const invN2 = 2.0 / N;
  for (let k = 0; k < N; k++) {
    let sum = 0.0;
    const row = k * N;
    for (let j = 0; j < N; j++) {
      sum += SCRATCH_NODES[j] * SCRATCH_COS[row + j];
    }
    outCoeffs[k] = invN2 * sum;
  }

  const tailError = Math.abs(outCoeffs[N - 1]) + (N >= 2 ? Math.abs(outCoeffs[N - 2]) : 0);
  return { degree: N - 1, evalCount: N, tailError };
}

/**
 * Ajuste adaptativo: prueba N = 8, 16, 24, 32 hasta lograr |cola| < tol.
 * Recorta coeficientes despreciables para minimizar memoria y uniforms GPU.
 */
function fitChebyshevAdaptive(fn, a, b, outCoeffs, tol = 1e-10) {
  const candidates = [8, 16, 24, 32];
  let totalEvals = 0;
  let res = null;

  for (let idx = 0; idx < candidates.length; idx++) {
    const N = candidates[idx];
    res = fitChebyshevFixed(fn, a, b, N, outCoeffs);
    totalEvals += res.evalCount;
    if (res.tailError <= tol) break;
  }

  // Truncar coeficientes finales insignificantes
  let effDeg = res.degree;
  while (effDeg > 2 && Math.abs(outCoeffs[effDeg]) < tol * 0.1) {
    outCoeffs[effDeg] = 0.0;
    effDeg--;
  }

  return {
    a,
    b,
    degree: effDeg,
    evalCount: totalEvals,
    tailError: res.tailError,
    bytesF32: (effDeg + 1) * 4,
    bytesF64: (effDeg + 1) * 8
  };
}

/**
 * Antiderivada Analítica Chebyshev O(N):
 * Dada serie c[0..deg] de f(x) en [a,b], escribe en outInt[0..deg+1] la serie exacta de
 * F(x) = ∫_a^x f(u) du (con F(a) = 0).
 * Cero asignaciones en Heap.
 */
function integrateChebyshev(inCoeffs, deg, a, b, outInt) {
  const scale = 0.5 * (b - a);
  for (let k = 1; k <= deg; k++) {
    const cPrev = (k === 1) ? inCoeffs[0] : inCoeffs[k - 1];
    const cNext = (k + 1 <= deg) ? inCoeffs[k + 1] : 0.0;
    outInt[k] = (scale / (2.0 * k)) * (cPrev - cNext);
  }
  outInt[deg + 1] = (scale / (2.0 * (deg + 1))) * inCoeffs[deg];

  // Constante de integración C_0 para F(a) = 0 (u = -1 -> T_k(-1) = (-1)^k)
  let atA = 0.0;
  for (let k = 1; k <= deg + 1; k++) {
    atA += ((k & 1) === 0 ? 1.0 : -1.0) * outInt[k];
  }
  outInt[0] = -2.0 * atA;

  // Valor exacto de la integral definida ∫_a^b f(u) du = F(b) (en u = +1 -> T_k(1) = 1)
  let definiteVal = 0.5 * outInt[0];
  for (let k = 1; k <= deg + 1; k++) {
    definiteVal += outInt[k];
  }
  return { degree: deg + 1, definiteIntegral: definiteVal };
}

/**
 * Derivada Analítica Chebyshev O(N) en memoria plana (0 allocations).
 */
function deriveChebyshev(inCoeffs, deg, a, b, outDeriv) {
  const invScale = 2.0 / (b - a);
  const dN = deg > 0 ? deg - 1 : 0;
  outDeriv[deg] = 0.0;
  outDeriv[dN] = deg > 0 ? 2.0 * deg * inCoeffs[deg] : 0.0;
  for (let k = dN - 1; k >= 0; k--) {
    outDeriv[k] = outDeriv[k + 2] + 2.0 * (k + 1) * inCoeffs[k + 1];
  }
  for (let j = 0; j <= dN; j++) {
    outDeriv[j] *= invScale;
  }
  return { degree: dN };
}

/**
 * Evaluación Clenshaw O(N) Zero-GC de cualquier serie Chebyshev en x ∈ [a, b].
 */
function evalChebyshev(coeffs, deg, a, b, x) {
  const u = ((2.0 * x) - (a + b)) / (b - a);
  let b1 = 0.0, b2 = 0.0;
  for (let k = deg; k >= 1; k--) {
    const b0 = (2.0 * u * b1) - b2 + coeffs[k];
    b2 = b1;
    b1 = b0;
  }
  return (u * b1) - b2 + (0.5 * coeffs[0]);
}

/**
 * Evaluación simultánea de F(x) y F'(x) para antialiasing analítico por gradiente.
 */
function evalChebyshevWithSlope(coeffsF, degF, coeffsDf, degDf, a, b, x, outPair) {
  const u = ((2.0 * x) - (a + b)) / (b - a);
  let b1 = 0.0, b2 = 0.0;
  for (let k = degF; k >= 1; k--) {
    const b0 = (2.0 * u * b1) - b2 + coeffsF[k];
    b2 = b1; b1 = b0;
  }
  outPair[0] = (u * b1) - b2 + (0.5 * coeffsF[0]);

  b1 = 0.0; b2 = 0.0;
  for (let k = degDf; k >= 1; k--) {
    const b0 = (2.0 * u * b1) - b2 + coeffsDf[k];
    b2 = b1; b1 = b0;
  }
  outPair[1] = (u * b1) - b2 + (0.5 * coeffsDf[0]);
}

// ============================================================================
// MOTOR SIMBÓLICO AST (Derivación e Integración Analítica Exacta en Compilación)
// Nodos: { op: 'const', v } | { op: 'var' } | { op: 'add'|'sub'|'mul', l, r }
//        | { op: 'pow', base, exp } | { op: 'sin'|'cos'|'exp', arg }
// ============================================================================
function symConst(v) { return { op: 'const', v }; }
function symVar() { return { op: 'var' }; }

function symbolicDiff(node) {
  switch (node.op) {
    case 'const': return symConst(0);
    case 'var': return symConst(1);
    case 'add': return { op: 'add', l: symbolicDiff(node.l), r: symbolicDiff(node.r) };
    case 'sub': return { op: 'sub', l: symbolicDiff(node.l), r: symbolicDiff(node.r) };
    case 'mul':
      return {
        op: 'add',
        l: { op: 'mul', l: symbolicDiff(node.l), r: node.r },
        r: { op: 'mul', l: node.l, r: symbolicDiff(node.r) }
      };
    case 'pow':
      if (node.exp.op === 'const') {
        const n = node.exp.v;
        return {
          op: 'mul',
          l: { op: 'mul', l: symConst(n), r: { op: 'pow', base: node.base, exp: symConst(n - 1) } },
          r: symbolicDiff(node.base)
        };
      }
      return null;
    case 'sin': return { op: 'mul', l: { op: 'cos', arg: node.arg }, r: symbolicDiff(node.arg) };
    case 'cos': return { op: 'mul', l: { op: 'mul', l: symConst(-1), r: { op: 'sin', arg: node.arg } }, r: symbolicDiff(node.arg) };
    case 'exp': return { op: 'mul', l: { op: 'exp', arg: node.arg }, r: symbolicDiff(node.arg) };
    default: return null;
  }
}

function symbolicIntegrate(node) {
  switch (node.op) {
    case 'const': return { op: 'mul', l: node, r: symVar() };
    case 'var': return { op: 'mul', l: symConst(0.5), r: { op: 'pow', base: symVar(), exp: symConst(2) } };
    case 'add': {
      const il = symbolicIntegrate(node.l), ir = symbolicIntegrate(node.r);
      return (il && ir) ? { op: 'add', l: il, r: ir } : null;
    }
    case 'sub': {
      const il = symbolicIntegrate(node.l), ir = symbolicIntegrate(node.r);
      return (il && ir) ? { op: 'sub', l: il, r: ir } : null;
    }
    case 'mul':
      if (node.l.op === 'const') {
        const ir = symbolicIntegrate(node.r);
        return ir ? { op: 'mul', l: node.l, r: ir } : null;
      }
      if (node.r.op === 'const') {
        const il = symbolicIntegrate(node.l);
        return il ? { op: 'mul', l: node.r, r: il } : null;
      }
      return null; // Fallback automático a Chebyshev Espectral
    case 'pow':
      if (node.base.op === 'var' && node.exp.op === 'const' && node.exp.v !== -1) {
        const np1 = node.exp.v + 1;
        return { op: 'mul', l: symConst(1 / np1), r: { op: 'pow', base: symVar(), exp: symConst(np1) } };
      }
      return null;
    case 'sin':
      if (node.arg.op === 'var') return { op: 'mul', l: symConst(-1), r: { op: 'cos', arg: symVar() } };
      return null;
    case 'cos':
      if (node.arg.op === 'var') return { op: 'sin', arg: symVar() };
      return null;
    case 'exp':
      if (node.arg.op === 'var') return { op: 'exp', arg: symVar() };
      return null;
    default:
      return null;
  }
}

function evalSymAst(node, x) {
  switch (node.op) {
    case 'const': return node.v;
    case 'var': return x;
    case 'add': return evalSymAst(node.l, x) + evalSymAst(node.r, x);
    case 'sub': return evalSymAst(node.l, x) - evalSymAst(node.r, x);
    case 'mul': return evalSymAst(node.l, x) * evalSymAst(node.r, x);
    case 'pow': return Math.pow(evalSymAst(node.base, x), evalSymAst(node.exp, x));
    case 'sin': return Math.sin(evalSymAst(node.arg, x));
    case 'cos': return Math.cos(evalSymAst(node.arg, x));
    case 'exp': return Math.exp(evalSymAst(node.arg, x));
    default: return 0;
  }
}

// ============================================================================
// EMISOR DE SHADERS CONTINUOS GPU (WGSL / WebGPU & GLSL / WebGL2)
// Renderiza F(x) = ∫ f(u) du + área sombreada en 1 solo pase con resolución
// infinita usando únicamente los coeficientes compactos C[0..N] (< 128 bytes).
// ============================================================================
function emitWGSLPlotShader(degF, degDf) {
  const nF = degF + 1;
  const nDf = degDf + 1;
  return `// Auto-generated by PhasorLang v2 Continuous Engine (WGSL WebGPU)
// Infinite-resolution analytical integral plotter — 0 CPU frame loops
struct PlotUniforms {
  domain: vec4<f32>,      // x=a, y=b, z=ymin, w=ymax
  viewport: vec4<f32>,    // x=width, y=height, z=lineWidthPx, w=time
  curveColor: vec4<f32>,
  fillColor: vec4<f32>,
  coeffF: array<vec4<f32>, ${Math.ceil(nF / 4)}>,
  coeffDf: array<vec4<f32>, ${Math.ceil(nDf / 4)}>
};
@group(0) @binding(0) var<uniform> U: PlotUniforms;

fn getC_F(idx: i32) -> f32 {
  let v = U.coeffF[idx >> 2];
  let lane = idx & 3;
  if (lane == 0) { return v.x; }
  if (lane == 1) { return v.y; }
  if (lane == 2) { return v.z; }
  return v.w;
}

fn getC_Df(idx: i32) -> f32 {
  let v = U.coeffDf[idx >> 2];
  let lane = idx & 3;
  if (lane == 0) { return v.x; }
  if (lane == 1) { return v.y; }
  if (lane == 2) { return v.z; }
  return v.w;
}

fn evalChebF(u: f32) -> f32 {
  var b1: f32 = 0.0;
  var b2: f32 = 0.0;
  for (var k: i32 = ${degF}; k >= 1; k = k - 1) {
    let b0 = 2.0 * u * b1 - b2 + getC_F(k);
    b2 = b1; b1 = b0;
  }
  return u * b1 - b2 + 0.5 * getC_F(0);
}

fn evalChebDf(u: f32) -> f32 {
  var b1: f32 = 0.0;
  var b2: f32 = 0.0;
  for (var k: i32 = ${degDf}; k >= 1; k = k - 1) {
    let b0 = 2.0 * u * b1 - b2 + getC_Df(k);
    b2 = b1; b1 = b0;
  }
  return u * b1 - b2 + 0.5 * getC_Df(0);
}

@fragment
fn fs_main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
  let uv = pos.xy / U.viewport.xy;
  let u = uv.x * 2.0 - 1.0;
  let yWorld = mix(U.domain.w, U.domain.z, uv.y);
  let yCurve = evalChebF(u);
  let slope = evalChebDf(u);

  // Distancia perpendicular analítica (sin artefactos en pendientes pronunciadas)
  let pxPerY = U.viewport.y / max(1e-5, U.domain.w - U.domain.z);
  let pxPerX = U.viewport.x / max(1e-5, U.domain.y - U.domain.x);
  let screenSlope = slope * (pxPerY / pxPerX);
  let distPx = abs(yWorld - yCurve) * pxPerY / sqrt(1.0 + screenSlope * screenSlope);

  let lineAlpha = 1.0 - smoothstep(U.viewport.z * 0.5, U.viewport.z * 0.5 + 1.5, distPx);
  let underArea = select(0.0, 1.0, (yWorld <= yCurve && yWorld >= 0.0) || (yWorld >= yCurve && yWorld <= 0.0));
  let bg = vec4<f32>(0.035, 0.051, 0.075, 1.0);
  let withFill = mix(bg, U.fillColor, underArea * U.fillColor.a);
  return mix(withFill, U.curveColor, lineAlpha);
}
`;
}

// ============================================================================
// COMPILADOR SEGURO DE EXPRESIONES MATEMÁTICAS (Sin eval(), Pratt Parser -> AST)
// Soporta: +, -, *, /, ^, paréntesis, x, pi, e, sin, cos, tan, exp, log, sqrt, abs, tanh
// ============================================================================
function parseMathExpression(exprStr) {
  const s = String(exprStr || 'sin(x)').trim();
  const toks = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] || ''))) {
      let num = '';
      while (i < s.length && /[0-9.eE]/.test(s[i])) num += s[i++];
      toks.push({ t: 'num', v: parseFloat(num) });
      continue;
    }
    if (/[a-zA-Z_]/.test(c)) {
      let id = '';
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) id += s[i++];
      toks.push({ t: 'id', v: id.toLowerCase() });
      continue;
    }
    if ('+-*/^()'.includes(c)) {
      toks.push({ t: 'op', v: c });
      i++;
      continue;
    }
    throw new Error(`Carácter no soportado '${c}' en expresión matemática`);
  }

  let p = 0;
  const pk = () => toks[p] || null;
  const nx = () => toks[p++] || null;

  function parseAdd() {
    let l = parseMul();
    while (pk() && (pk().v === '+' || pk().v === '-')) {
      const op = nx().v === '+' ? 'add' : 'sub';
      l = { op, l, r: parseMul() };
    }
    return l;
  }

  function parseMul() {
    let l = parseUnary();
    while (pk() && (pk().v === '*' || pk().v === '/')) {
      const op = nx().v === '*' ? 'mul' : 'div';
      l = { op, l, r: parseUnary() };
    }
    return l;
  }

  function parseUnary() {
    if (pk() && pk().v === '-') {
      nx();
      return { op: 'mul', l: symConst(-1), r: parseUnary() };
    }
    if (pk() && pk().v === '+') {
      nx();
      return parseUnary();
    }
    return parsePow();
  }

  function parsePow() {
    let base = parsePrimary();
    if (pk() && pk().v === '^') {
      nx();
      return { op: 'pow', base, exp: parseUnary() };
    }
    return base;
  }

  function parsePrimary() {
    const tk = pk();
    if (!tk) throw new Error('Expresión incompleta');
    if (tk.v === '(') {
      nx();
      const inner = parseAdd();
      if (!pk() || pk().v !== ')') throw new Error('Falta paréntesis de cierre )');
      nx();
      return inner;
    }
    if (tk.t === 'num') { nx(); return symConst(tk.v); }
    if (tk.t === 'id') {
      const id = nx().v;
      if (id === 'x' || id === 't') return symVar();
      if (id === 'pi') return symConst(Math.PI);
      if (id === 'e') return symConst(Math.E);
      if (pk() && pk().v === '(') {
        nx();
        const arg = parseAdd();
        if (!pk() || pk().v !== ')') throw new Error(`Falta ) en llamada ${id}()`);
        nx();
        if (['sin', 'cos', 'tan', 'exp', 'log', 'sqrt', 'abs', 'tanh'].includes(id)) {
          return { op: id, arg };
        }
        throw new Error(`Función matemática desconocida: ${id}`);
      }
      throw new Error(`Identificador desconocido: ${id}`);
    }
    throw new Error(`Token inesperado: ${tk.v}`);
  }

  const ast = parseAdd();
  if (p < toks.length) throw new Error(`Token sobrante inesperado: ${toks[p].v}`);
  return ast;
}

function evalMathAst(node, x) {
  switch (node.op) {
    case 'const': return node.v;
    case 'var': return x;
    case 'add': return evalMathAst(node.l, x) + evalMathAst(node.r, x);
    case 'sub': return evalMathAst(node.l, x) - evalMathAst(node.r, x);
    case 'mul': return evalMathAst(node.l, x) * evalMathAst(node.r, x);
    case 'div': {
      const d = evalMathAst(node.r, x);
      return Math.abs(d) < 1e-12 ? 0 : evalMathAst(node.l, x) / d;
    }
    case 'pow': return Math.pow(evalMathAst(node.base, x), evalMathAst(node.exp, x));
    case 'sin': return Math.sin(evalMathAst(node.arg, x));
    case 'cos': return Math.cos(evalMathAst(node.arg, x));
    case 'tan': return Math.tan(evalMathAst(node.arg, x));
    case 'exp': return Math.exp(evalMathAst(node.arg, x));
    case 'log': {
      const v = evalMathAst(node.arg, x);
      return v > 1e-12 ? Math.log(v) : 0;
    }
    case 'sqrt': return Math.sqrt(Math.max(0, evalMathAst(node.arg, x)));
    case 'abs': return Math.abs(evalMathAst(node.arg, x));
    case 'tanh': return Math.tanh(evalMathAst(node.arg, x));
    default: return 0;
  }
}

function compileMathExpr(exprStr) {
  const ast = parseMathExpression(exprStr);
  return {
    ast,
    eval: (x) => evalMathAst(ast, x)
  };
}

/**
 * Empaqueta coeficientes f(x), F(x)=∫f, f'(x) en un único buffer Float32Array Zero-GC
 * listo para subir a GPU (uniform array float[32] por curva).
 */
function packCurvesForGPU(coeffsF, degF, coeffsInt, degInt, coeffsDf, degDf, outF32) {
  const STRIDE = 32;
  for (let i = 0; i < STRIDE * 3; i++) outF32[i] = 0.0;
  for (let k = 0; k <= degF && k < STRIDE; k++) outF32[k] = coeffsF[k];
  for (let k = 0; k <= degInt && k < STRIDE; k++) outF32[STRIDE + k] = coeffsInt[k];
  for (let k = 0; k <= degDf && k < STRIDE; k++) outF32[STRIDE * 2 + k] = coeffsDf[k];
  return (degF + 1 + degInt + 1 + degDf + 1) * 4;
}

// ============================================================================
// EMISOR DE SHADER CONTINUO GLSL ES 3.00 (WebGL2 — 100% Desktop & Móvil!)
// Renderiza simultáneamente f(x), F(x)=∫f(u)du, f'(x), área bajo la curva y
// cuadrícula matemática con antialiasing analítico por gradiente (0 bucles CPU)
// ============================================================================
function emitGLSLPlotShader(maxDeg = 31) {
  return `#version 300 es
precision highp float;

uniform vec4 u_view;        // x=xmin, y=xmax, z=ymin, w=ymax
uniform vec4 u_fitDomain;   // x=a, y=b, z=hoverX, w=showMask (bit0=f, bit1=F, bit2=df, bit3=area)
uniform vec2 u_res;         // width, height in px
uniform ivec3 u_degs;       // x=degF, y=degInt, z=degDf
uniform float u_cF[${maxDeg + 1}];
uniform float u_cInt[${maxDeg + 1}];
uniform float u_cDf[${maxDeg + 1}];

out vec4 outColor;

float evalChebF(float u, int deg) {
  float b1 = 0.0, b2 = 0.0;
  for (int k = ${maxDeg}; k >= 1; k--) {
    if (k <= deg) {
      float b0 = 2.0 * u * b1 - b2 + u_cF[k];
      b2 = b1; b1 = b0;
    }
  }
  return u * b1 - b2 + 0.5 * u_cF[0];
}

float evalChebInt(float u, int deg) {
  float b1 = 0.0, b2 = 0.0;
  for (int k = ${maxDeg}; k >= 1; k--) {
    if (k <= deg) {
      float b0 = 2.0 * u * b1 - b2 + u_cInt[k];
      b2 = b1; b1 = b0;
    }
  }
  return u * b1 - b2 + 0.5 * u_cInt[0];
}

float evalChebDf(float u, int deg) {
  float b1 = 0.0, b2 = 0.0;
  for (int k = ${maxDeg}; k >= 1; k--) {
    if (k <= deg) {
      float b0 = 2.0 * u * b1 - b2 + u_cDf[k];
      b2 = b1; b1 = b0;
    }
  }
  return u * b1 - b2 + 0.5 * u_cDf[0];
}

float curveAlpha(float yWorld, float yVal, float slope, float pxPerX, float pxPerY, float widthPx) {
  float screenSlope = slope * (pxPerY / max(1e-5, pxPerX));
  float distPx = abs(yWorld - yVal) * pxPerY / sqrt(1.0 + screenSlope * screenSlope);
  return 1.0 - smoothstep(widthPx * 0.5, widthPx * 0.5 + 1.35, distPx);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float xWorld = mix(u_view.x, u_view.y, uv.x);
  float yWorld = mix(u_view.z, u_view.w, uv.y);

  float pxPerX = u_res.x / max(1e-5, u_view.y - u_view.x);
  float pxPerY = u_res.y / max(1e-5, u_view.w - u_view.z);

  // Fondo espacial oscuro + cuadrícula matemática continua
  vec3 col = vec3(0.039, 0.055, 0.082);
  float gridStepX = pow(10.0, floor(log(max(1e-4, (u_view.y - u_view.x) / 6.0)) / log(10.0)));
  float gridStepY = pow(10.0, floor(log(max(1e-4, (u_view.w - u_view.z) / 5.0)) / log(10.0)));
  float gx = abs(fract(xWorld / gridStepX + 0.5) - 0.5) * gridStepX * pxPerX;
  float gy = abs(fract(yWorld / gridStepY + 0.5) - 0.5) * gridStepY * pxPerY;
  float gridLine = 1.0 - smoothstep(0.0, 1.2, min(gx, gy));
  col = mix(col, vec3(0.09, 0.13, 0.19), gridLine * 0.75);

  // Ejes principales X=0, Y=0
  float axisLine = 1.0 - smoothstep(0.0, 1.5, min(abs(xWorld) * pxPerX, abs(yWorld) * pxPerY));
  col = mix(col, vec3(0.28, 0.36, 0.46), axisLine * 0.9);

  // Dominio de integración [a, b]
  float a = u_fitDomain.x;
  float b = u_fitDomain.y;
  int mask = int(u_fitDomain.w + 0.5);

  if (xWorld >= a && xWorld <= b) {
    // Sombreado sutil de la banda de integración [a, b]
    col += vec3(0.015, 0.025, 0.045);

    float u = ((2.0 * xWorld) - (a + b)) / max(1e-5, b - a);
    float yF = evalChebF(u, u_degs.x);
    float yInt = evalChebInt(u, u_degs.y);
    float yDf = evalChebDf(u, u_degs.z);

    // Área sombreada exacta bajo f(x) (representación geométrica de ∫_a^x f(u) du)
    if ((mask & 8) != 0) {
      bool inArea = (yWorld <= yF && yWorld >= 0.0) || (yWorld >= yF && yWorld <= 0.0);
      if (inArea) {
        vec3 areaTint = (yF >= 0.0) ? vec3(0.18, 0.56, 0.96) : vec3(0.95, 0.35, 0.42);
        col = mix(col, areaTint, 0.18);
      }
    }

    // 1. Derivada f'(x) (Violeta)
    if ((mask & 4) != 0) {
      float eps = 1e-3;
      float dfSlope = (evalChebDf(min(1.0, u + eps), u_degs.z) - evalChebDf(max(-1.0, u - eps), u_degs.z)) / (2.0 * eps) * (2.0 / max(1e-5, b - a));
      float aDf = curveAlpha(yWorld, yDf, dfSlope, pxPerX, pxPerY, 1.6);
      col = mix(col, vec3(0.74, 0.55, 1.0), aDf * 0.85);
    }

    // 2. Función original f(x) (Azul Cian Neón)
    if ((mask & 1) != 0) {
      float aF = curveAlpha(yWorld, yF, yDf, pxPerX, pxPerY, 2.2);
      col = mix(col, vec3(0.35, 0.65, 1.0), aF);
    }

    // 3. Antiderivada Continua F(x) = ∫_a^x f(u) du (Verde Esmeralda Brillante)
    //    Nota: la pendiente exacta de F(x) es f(x)! Antialiasing 100% analítico!
    if ((mask & 2) != 0) {
      float aInt = curveAlpha(yWorld, yInt, yF, pxPerX, pxPerY, 2.8);
      col = mix(col, vec3(0.25, 0.86, 0.48), aInt);
    }
  }

  // Líneas verticales de límites a y b
  float boundA = 1.0 - smoothstep(0.0, 1.5, abs(xWorld - a) * pxPerX);
  float boundB = 1.0 - smoothstep(0.0, 1.5, abs(xWorld - b) * pxPerX);
  col = mix(col, vec3(0.96, 0.72, 0.25), max(boundA, boundB) * 0.6);

  // Cursor vertical interactivo (hoverX)
  float hx = u_fitDomain.z;
  if (hx >= a && hx <= b) {
    float hLine = 1.0 - smoothstep(0.0, 1.2, abs(xWorld - hx) * pxPerX);
    col = mix(col, vec3(0.95, 0.96, 0.98), hLine * 0.35);
  }

  outColor = vec4(col, 1.0);
}
`;
}

module.exports = {
  MAX_DEGREE,
  fitChebyshevFixed,
  fitChebyshevAdaptive,
  integrateChebyshev,
  deriveChebyshev,
  evalChebyshev,
  evalChebyshevWithSlope,
  symbolicDiff,
  symbolicIntegrate,
  evalSymAst,
  parseMathExpression,
  evalMathAst,
  compileMathExpr,
  packCurvesForGPU,
  emitWGSLPlotShader,
  emitGLSLPlotShader
};
