'use strict';

// ============================================================================
// TOOLS/BUILD_GREEN_AI_APP.JS — Empaquetador Standalone del Estudio IA Verde
// Genera dist/phasor_green_ai_studio.html (1 solo archivo offline, 0 deps)
// Demuestra en vivo: Entrenamiento KAN 388B vs MLP, BitNet 1.58-bit i2 y Sandbox Agente
// ============================================================================

const fs = require('fs');
const path = require('path');

function buildGreenAiStudio(outputPath) {
  const aiSrc = fs.readFileSync(path.join(__dirname, '../compiler/green_ai.js'), 'utf8')
    .replace(/'use strict';/, '')
    .replace(/module\.exports\s*=\s*\{[\s\S]*?\};/, '');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PhasorLang v2 — Green AI & Sovereign Agent Studio (Zero-GC)</title>
  <style>
    :root {
      --bg: #090d14; --panel: #111824; --card: #0c121b; --border: #223044;
      --text: #e6edf3; --muted: #8b949e;
      --cyan: #58a6ff; --green: #3fb950; --purple: #bc8cff; --amber: #f5b841; --red: #f85149;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0; background: var(--bg); color: var(--text);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      padding: 16px;
    }
    header {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 10px; border-bottom: 1px solid var(--border); padding-bottom: 12px; margin-bottom: 16px;
    }
    h1 { margin: 0; font-size: 15px; color: var(--cyan); }
    .badge {
      font-size: 11px; padding: 4px 10px; border-radius: 999px;
      background: #0e2217; color: var(--green); border: 1px solid #235334; font-weight: 700;
    }
    .grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 14px;
    }
    .card {
      background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 14px;
      display: flex; flex-direction: column; gap: 10px;
    }
    .title { font-size: 12px; color: var(--cyan); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
    .sub { font-size: 11px; color: var(--muted); line-height: 1.45; }
    .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    button {
      background: #172233; color: var(--text); border: 1px solid #2b3c54;
      border-radius: 6px; padding: 7px 10px; font-family: inherit; font-size: 11px; cursor: pointer;
    }
    button:hover { background: #22344f; border-color: var(--cyan); }
    button.primary { background: #1f6feb; border-color: #388bfd; color: #fff; font-weight: 700; }
    button.danger { background: #3b171b; border-color: var(--red); color: #ffb4b4; }
    button.ok { background: #12331f; border-color: var(--green); color: #9df3b3; }
    .canvases { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .cbox { background: var(--card); border: 1px solid var(--border); border-radius: 8px; padding: 8px; text-align: center; }
    .cbox span { display: block; font-size: 10px; color: var(--muted); margin-bottom: 6px; }
    canvas { width: 100%; height: auto; border-radius: 4px; image-rendering: pixelated; display: block; }
    .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    .stat { background: var(--card); border: 1px solid #1b2738; border-radius: 6px; padding: 7px; }
    .stat .k { font-size: 9px; color: var(--muted); text-transform: uppercase; }
    .stat .v { font-size: 13px; font-weight: 700; margin-top: 2px; }
    .log {
      background: #06090f; border: 1px solid var(--border); border-radius: 6px;
      padding: 8px; font-size: 11px; height: 155px; overflow-y: auto; line-height: 1.5;
    }
    .ok-txt { color: var(--green); }
    .err-txt { color: var(--red); }
    .info-txt { color: var(--cyan); }
  </style>
</head>
<body>
  <header>
    <h1>🧠 PHASORLANG v2 · GREEN AI &amp; AGENT SANDBOX STUDIO (FASE 5)</h1>
    <span class="badge">Zero-GC · 100% Offline · Sin Dependencias</span>
  </header>

  <div class="grid">
    <!-- PANEL 1: ENTRENADOR KAN 388 BYTES EN TIEMPO REAL -->
    <section class="card">
      <div class="title">1. Entrenamiento Local KAN Espectral (388 Bytes)</div>
      <div class="sub">
        Entrena una red <strong>Kolmogorov-Arnold (97 parámetros = 388 B)</strong> en tu navegador sobre una superficie 2D no lineal y compárala contra la verdad exacta.
      </div>
      <div class="row">
        <button class="primary" id="btnTrainWave">Entrenar: sin(πx)cos(πy)+0.3x²</button>
        <button id="btnTrainGauss">Entrenar: exp(-2(x²+y²))</button>
        <button id="btnTrainSaddle">Entrenar: x² - y²</button>
      </div>
      <div class="canvases">
        <div class="cbox"><span>Verdad Exacta f(x, y)</span><canvas id="cvTrue" width="120" height="120"></canvas></div>
        <div class="cbox"><span>Predicción KAN (388 B)</span><canvas id="cvPred" width="120" height="120"></canvas></div>
      </div>
      <div class="stats">
        <div class="stat"><div class="k">Tamaño KAN</div><div id="sKanBytes" class="v" style="color:var(--green)">388 B</div></div>
        <div class="stat"><div class="k">Error MSE</div><div id="sKanMse" class="v" style="color:var(--cyan)">—</div></div>
        <div class="stat"><div class="k">Tiempo Train</div><div id="sKanTime" class="v" style="color:var(--amber)">—</div></div>
      </div>
    </section>

    <!-- PANEL 2: CUANTIZACIÓN BITNET 1.58-BIT TERNARIA (0 FMUL, 16x↓ RAM) -->
    <section class="card">
      <div class="title">2. Matriz BitNet 1.58-bit Ternaria (i2 · 0 FMUL)</div>
      <div class="sub">
        Cuantiza pesos FP32 a <strong>{-1, 0, +1}</strong> (2 bits/peso = <strong>16× menos RAM</strong>). Los píxeles oscuros (0) se saltan sin gastar energía; rojo = -1, verde = +1.
      </div>
      <div class="row">
        <button class="primary" id="btnQuant">Generar &amp; Cuantizar Capa 64×64</button>
      </div>
      <div class="cbox">
        <span>Mapa Visual de Pesos Ternarios {-1, 0, +1} (64×64 = 1 KB vs 16 KB FP32)</span>
        <canvas id="cvBitnet" width="128" height="128" style="max-width:240px;margin:0 auto;"></canvas>
      </div>
      <div class="stats">
        <div class="stat"><div class="k">Ahorro RAM</div><div id="sBnRam" class="v" style="color:var(--green)">16.0x↓</div></div>
        <div class="stat"><div class="k">Ceros Omitidos</div><div id="sBnSparsity" class="v" style="color:var(--amber)">—</div></div>
        <div class="stat"><div class="k">Similitud Cos</div><div id="sBnCos" class="v" style="color:var(--cyan)">—</div></div>
      </div>
    </section>

    <!-- PANEL 3: AGENTE LOCAL CON SANDBOX ESTRICTO DE RED -->
    <section class="card">
      <div class="title">3. Agente Autónomo con Sandbox de Permisos</div>
      <div class="sub">
        Integra cerebro KAN + memoria SSM O(1). Por seguridad estricta (<strong>GEMINI.md</strong>), toda salida a red externa está <strong>bloqueada por defecto</strong> hasta autorización explícita del usuario (1 solo uso).
      </div>
      <div class="row">
        <button class="ok" id="btnToolLocal">Herramienta Local (Cálculo)</button>
        <button class="danger" id="btnToolNet">Intentar Red Externa</button>
        <button class="primary" id="btnGrantNet">Autorizar 1 Petición Red</button>
      </div>
      <div id="agentLog" class="log"></div>
      <div class="stats">
        <div class="stat"><div class="k">Acciones OK</div><div id="sAgOk" class="v" style="color:var(--green)">0</div></div>
        <div class="stat"><div class="k">Bloqueadas</div><div id="sAgBlk" class="v" style="color:var(--red)">0</div></div>
        <div class="stat"><div class="k">RAM Contexto SSM</div><div class="v" style="color:var(--cyan)">256 B O(1)</div></div>
      </div>
    </section>
  </div>

<script>
(function() {
  'use strict';
${aiSrc}

  function heatColor(v) {
    const t = Math.max(0, Math.min(1, (v + 1.2) / 2.4));
    const r = Math.round(25 + 225 * Math.pow(t, 1.5));
    const g = Math.round(45 + 190 * Math.sin(t * Math.PI));
    const b = Math.round(230 * (1 - t) + 40);
    return [r, g, b];
  }

  function renderSurface(canvasId, fnEval) {
    const cv = document.getElementById(canvasId);
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const img = ctx.createImageData(w, h);
    let p = 0;
    for (let j = 0; j < h; j++) {
      const y = 1.0 - (2.0 * j) / (h - 1);
      for (let i = 0; i < w; i++) {
        const x = -1.0 + (2.0 * i) / (w - 1);
        const [r, g, b] = heatColor(fnEval(x, y));
        img.data[p++] = r; img.data[p++] = g; img.data[p++] = b; img.data[p++] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  let activeKan = new ChebyshevKanZeroGC(2, 6, 1, 4, 101);

  function trainSurface(fnTarget) {
    activeKan = new ChebyshevKanZeroGC(2, 6, 1, 4, 101);
    const N = 196;
    const xs = new Float32Array(N * 2), ys = new Float32Array(N);
    let idx = 0;
    for (let i = 0; i < 14; i++) {
      const x = -0.95 + (1.9 * i) / 13;
      for (let j = 0; j < 14; j++) {
        const y = -0.95 + (1.9 * j) / 13;
        xs[idx * 2] = x; xs[idx * 2 + 1] = y;
        ys[idx] = fnTarget(x, y); idx++;
      }
    }
    const inp = new Float32Array(2), tgt = new Float32Array(1);
    const t0 = performance.now();
    let mse = 0;
    for (let ep = 0; ep < 130; ep++) {
      const lr = 0.016 * (1 - ep / 155);
      mse = 0;
      for (let s = 0; s < N; s++) {
        inp[0] = xs[s * 2]; inp[1] = xs[s * 2 + 1]; tgt[0] = ys[s];
        mse += activeKan.trainStep(inp, tgt, lr);
      }
      mse /= N;
    }
    const dt = performance.now() - t0;
    document.getElementById('sKanBytes').textContent = activeKan.modelBytes + ' B';
    document.getElementById('sKanMse').textContent = mse.toFixed(5);
    document.getElementById('sKanTime').textContent = dt.toFixed(1) + ' ms';

    renderSurface('cvTrue', fnTarget);
    renderSurface('cvPred', (x, y) => { inp[0] = x; inp[1] = y; return activeKan.forward(inp); });
  }

  document.getElementById('btnTrainWave').onclick = () => trainSurface((x, y) => Math.sin(Math.PI * x) * Math.cos(Math.PI * y) + 0.3 * x * x);
  document.getElementById('btnTrainGauss').onclick = () => trainSurface((x, y) => Math.exp(-2.2 * (x * x + y * y)));
  document.getElementById('btnTrainSaddle').onclick = () => trainSurface((x, y) => x * x - y * y);

  // Panel 2: BitNet 1.58-bit
  let seedCounter = 2026;
  function runBitnetDemo() {
    const R = 64, C = 64;
    const rng = makeRng(seedCounter++);
    const fp32 = new Float32Array(R * C);
    for (let i = 0; i < fp32.length; i++) fp32[i] = (rng() + rng() + rng() - 1.5) * 0.45;
    const bn = new TernaryLinearI2ZeroGC(R, C);
    bn.quantizeFromFP32(fp32);

    const vIn = new Float32Array(C);
    for (let i = 0; i < C; i++) vIn[i] = Math.sin(i * 0.2);
    const outF = new Float32Array(R), outI = new Float32Array(R);
    for (let r = 0; r < R; r++) {
      let s = 0; for (let c = 0; c < C; c++) s += fp32[r * C + c] * vIn[c]; outF[r] = s;
    }
    bn.matvecInto(vIn, outI);
    let dot = 0, nA = 0, nB = 0;
    for (let i = 0; i < R; i++) { dot += outF[i] * outI[i]; nA += outF[i] * outF[i]; nB += outI[i] * outI[i]; }
    const cos = dot / (Math.sqrt(nA) * Math.sqrt(nB));

    document.getElementById('sBnRam').textContent = (fp32.byteLength / bn.ramBytes).toFixed(1) + 'x↓';
    document.getElementById('sBnSparsity').textContent = bn.sparsityPct + '%';
    document.getElementById('sBnCos').textContent = cos.toFixed(4);

    const cv = document.getElementById('cvBitnet');
    const ctx = cv.getContext('2d');
    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        const byte = bn.packedW[r * bn.packedCols + (c >> 2)];
        const code = (byte >>> ((c & 3) << 1)) & 3;
        ctx.fillStyle = code === 1 ? '#3fb950' : (code === 2 ? '#f85149' : '#0b1018');
        ctx.fillRect(c * 2, r * 2, 2, 2);
      }
    }
  }
  document.getElementById('btnQuant').onclick = runBitnetDemo;

  // Panel 3: Agent Sandbox
  const agent = new PhasorAgentZeroGC({ name: 'kora_studio_agent', brainKan: activeKan });
  agent.registerTool('local_calc', AGENT_CAP.LOCAL_MATH, (x) => Math.sin(x) * 42.0);
  agent.registerTool('net_sync', AGENT_CAP.NET_EXTERNAL, (x) => x * 100.0);

  const logEl = document.getElementById('agentLog');
  function logLine(cls, msg) {
    const div = document.createElement('div');
    div.className = cls;
    div.textContent = msg;
    logEl.appendChild(div);
    logEl.scrollTop = logEl.scrollHeight;
    document.getElementById('sAgOk').textContent = agent.executedActions;
    document.getElementById('sAgBlk').textContent = agent.blockedAttempts;
  }

  document.getElementById('btnToolLocal').onclick = () => {
    const score = agent.perceiveAndDecide(0.3, -0.2);
    const res = agent.invokeTool('local_calc', score);
    logLine('ok-txt', '[OK] local_calc ejecutado (0 red) -> ' + res.value.toFixed(4));
  };
  document.getElementById('btnToolNet').onclick = () => {
    const res = agent.invokeTool('net_sync', 1.0);
    if (res.code === AGENT_ERR.OK) {
      logLine('ok-txt', '[OK] Petición red autorizada ejecutada -> permiso revocado automáticamente (auto-relock).');
    } else {
      logLine('err-txt', '[BLOQUEADO] ERR_NET_PERMISSION_REQUIRED: el agente requiere autorización explícita del usuario.');
    }
  };
  document.getElementById('btnGrantNet').onclick = () => {
    agent.authorizeNetwork(true);
    logLine('info-txt', '[USUARIO] Permiso de red otorgado para 1 sola petición.');
  };

  logLine('info-txt', '[BOOT] Agente local listo. Permiso de red externa = BLOQUEADO.');
  trainSurface((x, y) => Math.sin(Math.PI * x) * Math.cos(Math.PI * y) + 0.3 * x * x);
  runBitnetDemo();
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
  const out = path.resolve(__dirname, '../dist/phasor_green_ai_studio.html');
  const res = buildGreenAiStudio(out);
  console.log(`✔ Estudio IA Verde compilado: ${res.outputPath} (${(res.byteLength / 1024).toFixed(1)} KB offline)`);
}

module.exports = { buildGreenAiStudio };
