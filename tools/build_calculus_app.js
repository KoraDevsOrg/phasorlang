'use strict';

// ============================================================================
// TOOLS/BUILD_CALCULUS_APP.JS — Empaquetador Standalone del Aplicativo Fase 4
// Genera dist/phasor_continuous_calculus.html (1 solo archivo offline, 0 deps)
// Combina compiler/continuous_engine.js + Shader GLSL WebGL2 + Green Idle 0 Hz
// ============================================================================

const fs = require('fs');
const path = require('path');
const { emitGLSLPlotShader } = require('../compiler/continuous_engine');

function buildContinuousCalculusApp(outputPath) {
  const engineSrc = fs.readFileSync(path.join(__dirname, '../compiler/continuous_engine.js'), 'utf8')
    .replace(/'use strict';/, '')
    .replace(/module\.exports\s*=\s*\{[\s\S]*?\};/, '');

  const fragShader = emitGLSLPlotShader(31);
  const vertShader = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>PhasorLang v2 — Graficadora Continua GPU (Zero-GC · 0 Hz Idle)</title>
  <style>
    :root {
      --bg: #0a0e15; --panel: #111824; --border: #223044;
      --text: #e6edf3; --muted: #8b949e;
      --cyan: #58a6ff; --green: #3fb950; --purple: #bc8cff; --amber: #f5b841; --red: #f85149;
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%;
      background: var(--bg); color: var(--text);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      overflow: hidden;
    }
    .app {
      display: grid; grid-template-columns: 330px 1fr; width: 100%; height: 100%;
    }
    .sidebar {
      background: var(--panel); border-right: 1px solid var(--border);
      padding: 14px; display: flex; flex-direction: column; gap: 11px;
      overflow-y: auto; z-index: 5;
    }
    .brand { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .brand h1 { font-size: 13px; margin: 0; color: var(--cyan); letter-spacing: 0.4px; }
    .pill {
      font-size: 10px; padding: 3px 8px; border-radius: 999px;
      border: 1px solid var(--border); background: #0d131d; font-weight: 700;
      white-space: nowrap;
    }
    .pill.idle { color: var(--green); border-color: #235334; background: #0e2217; }
    .pill.active { color: var(--amber); border-color: #5e4414; background: #261b08; }
    .card {
      background: #0c121b; border: 1px solid var(--border); border-radius: 8px; padding: 10px;
    }
    .card-title { font-size: 10px; color: var(--muted); text-transform: uppercase; margin-bottom: 6px; letter-spacing: 0.6px; }
    input[type="text"] {
      width: 100%; background: #070b11; color: var(--text); border: 1px solid #2b3c54;
      border-radius: 6px; padding: 8px 9px; font-family: inherit; font-size: 13px; outline: none;
    }
    input[type="text"]:focus { border-color: var(--cyan); }
    .error-msg { color: var(--red); font-size: 11px; margin-top: 5px; min-height: 14px; }
    .presets { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
    button {
      background: #172233; color: var(--text); border: 1px solid #2b3c54;
      border-radius: 6px; padding: 5px 8px; font-family: inherit; font-size: 11px;
      cursor: pointer; transition: background 0.12s;
    }
    button:hover { background: #22344f; border-color: var(--cyan); }
    button.primary { background: #1f6feb; border-color: #388bfd; color: #fff; font-weight: 700; }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11px; margin: 4px 0; }
    input[type="range"] { flex: 1; accent-color: var(--cyan); }
    .toggles { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .toggle {
      display: flex; align-items: center; gap: 6px; font-size: 11px;
      background: #0a0f17; border: 1px solid var(--border); padding: 6px 7px; border-radius: 6px; cursor: pointer;
    }
    .dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
    .metrics { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .metric { background: #090d14; border: 1px solid #1b2738; border-radius: 6px; padding: 7px; }
    .metric .k { font-size: 9px; color: var(--muted); text-transform: uppercase; }
    .metric .v { font-size: 13px; font-weight: 700; margin-top: 2px; color: var(--text); }
    .metric .v.green { color: var(--green); }
    .metric .v.cyan { color: var(--cyan); }
    .metric .v.amber { color: var(--amber); }
    .canvas-wrap { position: relative; width: 100%; height: 100%; overflow: hidden; }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; cursor: crosshair; }
    .hud-overlay {
      position: absolute; top: 10px; right: 10px;
      background: rgba(12, 18, 27, 0.88); border: 1px solid var(--border);
      border-radius: 8px; padding: 8px 10px; font-size: 11px; pointer-events: none;
      backdrop-filter: blur(6px); min-width: 210px;
    }
    .hud-line { display: flex; justify-content: space-between; gap: 12px; margin: 2px 0; }
    .mobile-toggle { display: none; }
    @media (max-width: 768px) {
      .app { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
      .sidebar { max-height: 44vh; border-right: none; border-bottom: 1px solid var(--border); padding: 10px; gap: 8px; }
      .hud-overlay { top: 8px; right: 8px; font-size: 10px; min-width: 175px; }
    }
  </style>
</head>
<body>
<div class="app">
  <aside class="sidebar">
    <div class="brand">
      <h1>⚡ PHASOR v2 · GPU CONTINUO</h1>
      <span id="idlePill" class="pill idle">IDLE 0 Hz</span>
    </div>

    <div class="card">
      <div class="card-title">Función Continua f(x)</div>
      <input id="exprInput" type="text" value="sin(x)*cos(2*x) + 0.5*x^2" spellcheck="false" />
      <div id="errBox" class="error-msg"></div>
      <div class="presets">
        <button data-expr="sin(x)*cos(2*x) + 0.5*x^2" data-a="0" data-b="3.14159">Onda+Poli</button>
        <button data-expr="exp(-x^2)" data-a="-2.5" data-b="2.5">Gauss e^(-x²)</button>
        <button data-expr="exp(-0.4*x)*sin(4*x)" data-a="0" data-b="4.5">Fasor Amort.</button>
        <button data-expr="sin(5*x)/(1 + x^2)" data-a="-3.5" data-b="3.5">Paquete Onda</button>
        <button data-expr="x^3 - 2*x" data-a="-2" data-b="2">Cúbica</button>
        <button data-expr="1/(1 + 4*x^2)" data-a="-2.5" data-b="2.5">Runge</button>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Dominio de Integración [a, b]</div>
      <div class="row"><span>a = <strong id="valA">0.00</strong></span><input id="sliderA" type="range" min="-6" max="5" step="0.05" value="0" /></div>
      <div class="row"><span>b = <strong id="valB">3.14</strong></span><input id="sliderB" type="range" min="-5" max="6" step="0.05" value="3.14" /></div>
      <div class="row" style="margin-top:6px;">
        <button id="btnResetView" class="primary" style="flex:1">Centrar Vista</button>
        <button id="btnZoomIn">+</button>
        <button id="btnZoomOut">−</button>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Capas Analíticas (Shader GPU)</div>
      <div class="toggles">
        <label class="toggle"><input type="checkbox" id="chkF" checked /><span class="dot" style="background:var(--cyan)"></span>f(x)</label>
        <label class="toggle"><input type="checkbox" id="chkInt" checked /><span class="dot" style="background:var(--green)"></span>F(x)=∫f</label>
        <label class="toggle"><input type="checkbox" id="chkDf" checked /><span class="dot" style="background:var(--purple)"></span>f'(x)</label>
        <label class="toggle"><input type="checkbox" id="chkArea" checked /><span class="dot" style="background:#388bfd"></span>Área ∫</label>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Telemetría Científica en Vivo (Zero-GC)</div>
      <div class="metrics">
        <div class="metric"><div class="k">Integral ∫[a,b]</div><div id="mDefInt" class="v green">0.000000</div></div>
        <div class="metric"><div class="k">Payload GPU</div><div id="mGpuBytes" class="v cyan">0 B</div></div>
        <div class="metric"><div class="k">Evals f(x)</div><div id="mEvals" class="v amber">0</div></div>
        <div class="metric"><div class="k">vs Frames (1s)</div><div id="mSaved" class="v green">0x↓</div></div>
        <div class="metric"><div class="k">Renders GPU</div><div id="mRenders" class="v">0</div></div>
        <div class="metric"><div class="k">Backend</div><div id="mBackend" class="v cyan">WebGL2</div></div>
      </div>
    </div>

    <div style="font-size:10px; color:var(--muted); line-height:1.45;">
      Arrastra para mover (Pan) · Rueda/Pellizco para Zoom infinito.<br/>
      En reposo el motor entra en <strong>0 Hz Green Idle</strong> (0% CPU/GPU).
    </div>
  </aside>

  <main class="canvas-wrap">
    <canvas id="gpuCanvas"></canvas>
    <div class="hud-overlay">
      <div class="hud-line"><span style="color:var(--muted)">x</span><strong id="hxVal">—</strong></div>
      <div class="hud-line"><span style="color:var(--cyan)">f(x)</span><strong id="hfVal">—</strong></div>
      <div class="hud-line"><span style="color:var(--green)">∫[a,x] f(u)du</span><strong id="hintVal">—</strong></div>
      <div class="hud-line"><span style="color:var(--purple)">f'(x)</span><strong id="hdfVal">—</strong></div>
    </div>
  </main>
</div>

<script>
(function() {
  'use strict';

  // === MOTOR DE CÁLCULO CONTINUO PHASORLANG v2 EMBEBIDO (ZERO DEPENDENCIES) ===
${engineSrc}

  const VERT_SRC = ${JSON.stringify(vertShader)};
  const FRAG_SRC = ${JSON.stringify(fragShader)};

  // Buffers planos Zero-GC preasignados una sola vez
  const coeffsF = new Float64Array(40);
  const coeffsInt = new Float64Array(40);
  const coeffsDf = new Float64Array(40);
  const uCF = new Float32Array(32);
  const uCInt = new Float32Array(32);
  const uCDf = new Float32Array(32);

  const state = {
    a: 0.0, b: Math.PI,
    xmin: -0.6, xmax: 3.8, ymin: -2.2, ymax: 6.2,
    degF: 16, degInt: 17, degDf: 15,
    hoverX: 1.5,
    showMask: 15,
    renders: 0,
    dirty: true,
    rafPending: false,
    idleTimer: 0,
    dragging: false,
    dragStartX: 0, dragStartY: 0,
    viewStart: { xmin: 0, xmax: 0, ymin: 0, ymax: 0 }
  };

  const canvas = document.getElementById('gpuCanvas');
  const exprInput = document.getElementById('exprInput');
  const errBox = document.getElementById('errBox');
  const sliderA = document.getElementById('sliderA');
  const sliderB = document.getElementById('sliderB');
  const valA = document.getElementById('valA');
  const valB = document.getElementById('valB');
  const idlePill = document.getElementById('idlePill');
  const mDefInt = document.getElementById('mDefInt');
  const mGpuBytes = document.getElementById('mGpuBytes');
  const mEvals = document.getElementById('mEvals');
  const mSaved = document.getElementById('mSaved');
  const mRenders = document.getElementById('mRenders');
  const mBackend = document.getElementById('mBackend');
  const hxVal = document.getElementById('hxVal');
  const hfVal = document.getElementById('hfVal');
  const hintVal = document.getElementById('hintVal');
  const hdfVal = document.getElementById('hdfVal');

  // Inicializar WebGL2 GPU Shader (con fallback automático Canvas 2D)
  let gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  let prog = null, locs = null, ctx2d = null;

  function initWebGL2() {
    if (!gl) return false;
    function compileSh(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('Shader error:', gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    }
    const vs = compileSh(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileSh(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return false;
    prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    locs = {
      u_view: gl.getUniformLocation(prog, 'u_view'),
      u_fitDomain: gl.getUniformLocation(prog, 'u_fitDomain'),
      u_res: gl.getUniformLocation(prog, 'u_res'),
      u_degs: gl.getUniformLocation(prog, 'u_degs'),
      u_cF: gl.getUniformLocation(prog, 'u_cF'),
      u_cInt: gl.getUniformLocation(prog, 'u_cInt'),
      u_cDf: gl.getUniformLocation(prog, 'u_cDf')
    };
    return true;
  }

  const useGPU = initWebGL2();
  if (!useGPU) {
    gl = null;
    ctx2d = canvas.getContext('2d', { alpha: false });
    mBackend.textContent = 'Canvas2D';
  } else {
    mBackend.textContent = 'WebGL2 GPU';
  }

  function recomputeCurve(autoFrame) {
    try {
      const compiled = compileMathExpr(exprInput.value);
      errBox.textContent = '';
      if (state.b <= state.a + 0.1) state.b = state.a + 0.1;

      const fit = fitChebyshevAdaptive(compiled.eval, state.a, state.b, coeffsF, 1e-10);
      const integ = integrateChebyshev(coeffsF, fit.degree, state.a, state.b, coeffsInt);
      const deriv = deriveChebyshev(coeffsF, fit.degree, state.a, state.b, coeffsDf);

      state.degF = Math.min(31, fit.degree);
      state.degInt = Math.min(31, integ.degree);
      state.degDf = Math.min(31, deriv.degree);

      uCF.fill(0); uCInt.fill(0); uCDf.fill(0);
      for (let k = 0; k <= state.degF; k++) uCF[k] = coeffsF[k];
      for (let k = 0; k <= state.degInt; k++) uCInt[k] = coeffsInt[k];
      for (let k = 0; k <= state.degDf; k++) uCDf[k] = coeffsDf[k];

      const activePayloadBytes = (state.degF + 1 + state.degInt + 1 + state.degDf + 1) * 4;
      mDefInt.textContent = integ.definiteIntegral.toFixed(6);
      mGpuBytes.textContent = activePayloadBytes + ' B';
      mEvals.textContent = String(fit.evalCount);
      mSaved.textContent = Math.round(2460000 / Math.max(1, fit.evalCount)).toLocaleString() + 'x↓';

      if (autoFrame) {
        let minY = 0, maxY = 0;
        for (let i = 0; i <= 40; i++) {
          const x = state.a + ((state.b - state.a) * i) / 40;
          const yf = evalChebyshev(coeffsF, state.degF, state.a, state.b, x);
          const yi = evalChebyshev(coeffsInt, state.degInt, state.a, state.b, x);
          if (yf < minY) minY = yf; if (yf > maxY) maxY = yf;
          if (yi < minY) minY = yi; if (yi > maxY) maxY = yi;
        }
        const padX = (state.b - state.a) * 0.18;
        const padY = Math.max(0.8, (maxY - minY) * 0.25);
        state.xmin = state.a - padX;
        state.xmax = state.b + padX;
        state.ymin = minY - padY;
        state.ymax = maxY + padY;
      }
      updateHoverReadout();
      markDirty();
    } catch (e) {
      errBox.textContent = e.message;
    }
  }

  function updateHoverReadout() {
    const x = state.hoverX;
    if (x >= state.a && x <= state.b) {
      hxVal.textContent = x.toFixed(4);
      hfVal.textContent = evalChebyshev(coeffsF, state.degF, state.a, state.b, x).toFixed(5);
      hintVal.textContent = evalChebyshev(coeffsInt, state.degInt, state.a, state.b, x).toFixed(5);
      hdfVal.textContent = evalChebyshev(coeffsDf, state.degDf, state.a, state.b, x).toFixed(5);
    } else {
      hxVal.textContent = x.toFixed(4) + ' (fuera [a,b])';
      hfVal.textContent = '—'; hintVal.textContent = '—'; hdfVal.textContent = '—';
    }
  }

  function renderFrame() {
    state.rafPending = false;
    if (!state.dirty) return;
    state.dirty = false;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
    }

    if (useGPU && gl && prog) {
      gl.viewport(0, 0, w, h);
      gl.useProgram(prog);
      gl.uniform4f(locs.u_view, state.xmin, state.xmax, state.ymin, state.ymax);
      gl.uniform4f(locs.u_fitDomain, state.a, state.b, state.hoverX, state.showMask);
      gl.uniform2f(locs.u_res, w, h);
      gl.uniform3i(locs.u_degs, state.degF, state.degInt, state.degDf);
      gl.uniform1fv(locs.u_cF, uCF);
      gl.uniform1fv(locs.u_cInt, uCInt);
      gl.uniform1fv(locs.u_cDf, uCDf);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else if (ctx2d) {
      renderCanvas2DFallback(ctx2d, w, h);
    }

    state.renders++;
    mRenders.textContent = String(state.renders);
    idlePill.textContent = '⚡ GPU DIRTY';
    idlePill.className = 'pill active';
    clearTimeout(state.idleTimer);
    state.idleTimer = setTimeout(() => {
      idlePill.textContent = 'IDLE 0 Hz';
      idlePill.className = 'pill idle';
    }, 180);
  }

  function renderCanvas2DFallback(ctx, w, h) {
    ctx.fillStyle = '#0a0e15'; ctx.fillRect(0, 0, w, h);
    const toSx = (x) => ((x - state.xmin) / (state.xmax - state.xmin)) * w;
    const toSy = (y) => h - ((y - state.ymin) / (state.ymax - state.ymin)) * h;
    ctx.strokeStyle = '#334861'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, toSy(0)); ctx.lineTo(w, toSy(0)); ctx.moveTo(toSx(0), 0); ctx.lineTo(toSx(0), h); ctx.stroke();
    const drawCurve = (c, deg, col, lw) => {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
      for (let i = 0; i <= 300; i++) {
        const x = state.a + ((state.b - state.a) * i) / 300;
        const y = evalChebyshev(c, deg, state.a, state.b, x);
        const sx = toSx(x), sy = toSy(y);
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    };
    if (state.showMask & 4) drawCurve(coeffsDf, state.degDf, '#bc8cff', 1.5);
    if (state.showMask & 1) drawCurve(coeffsF, state.degF, '#58a6ff', 2.2);
    if (state.showMask & 2) drawCurve(coeffsInt, state.degInt, '#3fb950', 2.8);
  }

  // Green Reactive Scheduler: ZERO rAF loop cuando no hay eventos sucios!
  function markDirty() {
    state.dirty = true;
    if (!state.rafPending) {
      state.rafPending = true;
      requestAnimationFrame(renderFrame);
    }
  }

  // Eventos interactivos (Mouse + Touch + Zoom + Sliders)
  exprInput.addEventListener('input', () => recomputeCurve(false));
  sliderA.addEventListener('input', () => {
    state.a = parseFloat(sliderA.value);
    if (state.a >= state.b - 0.1) { state.b = state.a + 0.2; sliderB.value = state.b; }
    valA.textContent = state.a.toFixed(2); valB.textContent = state.b.toFixed(2);
    recomputeCurve(false);
  });
  sliderB.addEventListener('input', () => {
    state.b = parseFloat(sliderB.value);
    if (state.b <= state.a + 0.1) { state.a = state.b - 0.2; sliderA.value = state.a; }
    valA.textContent = state.a.toFixed(2); valB.textContent = state.b.toFixed(2);
    recomputeCurve(false);
  });

  document.querySelectorAll('.presets button').forEach(btn => {
    btn.addEventListener('click', () => {
      exprInput.value = btn.dataset.expr;
      state.a = parseFloat(btn.dataset.a);
      state.b = parseFloat(btn.dataset.b);
      sliderA.value = state.a; sliderB.value = state.b;
      valA.textContent = state.a.toFixed(2); valB.textContent = state.b.toFixed(2);
      recomputeCurve(true);
    });
  });

  const updateMask = () => {
    state.showMask =
      (document.getElementById('chkF').checked ? 1 : 0) |
      (document.getElementById('chkInt').checked ? 2 : 0) |
      (document.getElementById('chkDf').checked ? 4 : 0) |
      (document.getElementById('chkArea').checked ? 8 : 0);
    markDirty();
  };
  ['chkF', 'chkInt', 'chkDf', 'chkArea'].forEach(id => document.getElementById(id).addEventListener('change', updateMask));

  function zoomBy(factor, cxFrac = 0.5, cyFrac = 0.5) {
    const cx = state.xmin + (state.xmax - state.xmin) * cxFrac;
    const cy = state.ymin + (state.ymax - state.ymin) * cyFrac;
    const nw = (state.xmax - state.xmin) * factor;
    const nh = (state.ymax - state.ymin) * factor;
    state.xmin = cx - nw * cxFrac; state.xmax = state.xmin + nw;
    state.ymin = cy - nh * cyFrac; state.ymax = state.ymin + nh;
    markDirty();
  }

  document.getElementById('btnResetView').addEventListener('click', () => recomputeCurve(true));
  document.getElementById('btnZoomIn').addEventListener('click', () => zoomBy(0.75));
  document.getElementById('btnZoomOut').addEventListener('click', () => zoomBy(1.33));

  canvas.addEventListener('pointerdown', (e) => {
    state.dragging = true;
    state.dragStartX = e.clientX; state.dragStartY = e.clientY;
    state.viewStart = { xmin: state.xmin, xmax: state.xmax, ymin: state.ymin, ymax: state.ymax };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const fx = (e.clientX - rect.left) / Math.max(1, rect.width);
    if (state.dragging) {
      const dxFrac = (e.clientX - state.dragStartX) / Math.max(1, rect.width);
      const dyFrac = (e.clientY - state.dragStartY) / Math.max(1, rect.height);
      const spanX = state.viewStart.xmax - state.viewStart.xmin;
      const spanY = state.viewStart.ymax - state.viewStart.ymin;
      state.xmin = state.viewStart.xmin - dxFrac * spanX;
      state.xmax = state.viewStart.xmax - dxFrac * spanX;
      state.ymin = state.viewStart.ymin + dyFrac * spanY;
      state.ymax = state.viewStart.ymax + dyFrac * spanY;
    }
    state.hoverX = state.xmin + (state.xmax - state.xmin) * fx;
    updateHoverReadout();
    markDirty();
  });
  canvas.addEventListener('pointerup', () => { state.dragging = false; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const fx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const fy = 1.0 - (e.clientY - rect.top) / Math.max(1, rect.height);
    zoomBy(e.deltaY > 0 ? 1.15 : 0.87, fx, fy);
  }, { passive: false });

  window.addEventListener('resize', markDirty);
  window.__phasorCalculusApp = { state, recomputeCurve, zoomBy };

  recomputeCurve(true);
})();
</script>
</body>
</html>`;

  const outDir = path.dirname(outputPath);
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outputPath, html, 'utf8');
  return { outputPath, byteLength: Buffer.byteLength(html, 'utf8') };
}

if (require.main === module) {
  const out = path.resolve(__dirname, '../dist/phasor_continuous_calculus.html');
  const res = buildContinuousCalculusApp(out);
  console.log(`✔ Aplicativo GPU Continuo compilado: ${res.outputPath} (${(res.byteLength / 1024).toFixed(1)} KB standalone offline)`);
}

module.exports = { buildContinuousCalculusApp };
