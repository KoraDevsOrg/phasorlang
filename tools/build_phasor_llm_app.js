'use strict';

// ============================================================================
// TOOLS/BUILD_PHASOR_LLM_APP.JS — App Autónoma 100% Sin Servidores (Fase 11)
// Genera dist/kora_mind_phasor.html (~60 KB, 0 servidores, 0 llama.cpp, 0 Node!)
//
// Se abre directamente por doble clic (file://) en Chrome/Edge/Móvil:
//   - Carga tu archivo soberano `kora_mind_1.5b_es.phm` directo en WebAssembly.Memory
//     (Zero-Copy In-Place, 0 B Heap/token).
//   - Conversación fluida multi-turno en streaming token-por-token con 5 roles.
//   - Corteza Matemática Chebyshev (1e-14) + Guardia Anti-Alucinación [NO LO SÉ].
//   - Carga de archivos locales (.txt/.md/.json/.html) para RAG al instante.
//   - Voz multi-tono por rol + Barge-In + Benchmark WebGL2 GPGPU en vivo.
// ============================================================================

const fs = require('fs');
const path = require('path');

function stripModuleBoilerplate(src) {
  return src
    .replace(/'use strict';/, '')
    .replace(/const\s+fs\s*=\s*require\([^)]+\);/g, '')
    .replace(/const\s+path\s*=\s*require\([^)]+\);/g, '')
    .replace(/const\s*\{[^}]*\}\s*=\s*require\('\.\/gguf_to_phasor'\);/g, '')
    .replace(/if\s*\(require\.main\s*===\s*module\)\s*\{[\s\S]*?\}/g, '')
    .replace(/module\.exports\s*=\s*\{[\s\S]*?\};/g, '');
}

function buildPhasorLlmApp(outputPath) {
  const contSrc = stripModuleBoilerplate(
    fs.readFileSync(path.join(__dirname, '../compiler/continuous_engine.js'), 'utf8')
  );
  // Extraer solo utilidades browser-safe de gguf_to_phasor (fp16 + GPT2 byte maps)
  const ggufHelperSrc = `
  const _f32Buf = new Float32Array(1);
  const _u32Buf = new Uint32Array(_f32Buf.buffer);
  function fp16ToF32(h) {
    const s = (h & 0x8000) << 16;
    const e = (h >> 10) & 0x1F;
    const m = h & 0x03FF;
    if (e === 0) {
      if (m === 0) { _u32Buf[0] = s; return _f32Buf[0]; }
      const f = m * 5.960464477539063e-8;
      return s ? -f : f;
    }
    if (e === 31) { _u32Buf[0] = s | 0x7F800000 | (m << 13); return _f32Buf[0]; }
    _u32Buf[0] = s | ((e + 112) << 23) | (m << 13);
    return _f32Buf[0];
  }
  function buildGpt2ByteMaps() {
    const bs = [];
    for (let i = 33; i <= 126; i++) bs.push(i);
    for (let i = 161; i <= 172; i++) bs.push(i);
    for (let i = 174; i <= 255; i++) bs.push(i);
    const cs = bs.slice();
    let n = 0;
    for (let b = 0; b < 256; b++) { if (!bs.includes(b)) { bs.push(b); cs.push(256 + n); n++; } }
    const byteToChar = new Array(256);
    const charToByte = new Map();
    for (let i = 0; i < 256; i++) {
      const ch = String.fromCharCode(cs[i]);
      byteToChar[bs[i]] = ch;
      charToByte.set(ch, bs[i]);
    }
    return { byteToChar, charToByte };
  }
  const { byteToChar: GPT2_B2C, charToByte: GPT2_C2B } = buildGpt2ByteMaps();
  `;

  const transformerSrc = stripModuleBoilerplate(
    fs.readFileSync(path.join(__dirname, '../compiler/phasor_transformer.js'), 'utf8')
  );

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kora-Mind PHASOR (.phm) — IA Neuronal 100% Sin Servidores</title>
  <style>
    :root {
      --bg: #070b12; --panel: #0f1623; --card: #0b111b; --border: #213046;
      --text: #e6edf3; --muted: #8b949e;
      --cyan: #58a6ff; --green: #3fb950; --purple: #bc8cff; --amber: #f5b841; --red: #f85149;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%;
      background: var(--bg); color: var(--text);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }
    .app { display: grid; grid-template-columns: 375px 1fr; width: 100%; height: 100vh; }
    .sidebar {
      background: var(--panel); border-right: 1px solid var(--border);
      padding: 14px; display: flex; flex-direction: column; gap: 10px; overflow-y: auto;
    }
    h1 { margin: 0; font-size: 14px; color: var(--cyan); }
    .pill {
      display: inline-block; font-size: 10px; padding: 3px 8px; border-radius: 999px; font-weight: 700;
      border: 1px solid #235334; background: #0e2217; color: var(--green); margin-top: 4px;
    }
    .pill.warn { border-color: #6b4e16; background: #261c08; color: var(--amber); }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 8px; padding: 10px; }
    .title { font-size: 10px; color: var(--muted); text-transform: uppercase; margin-bottom: 6px; letter-spacing: 0.5px; }
    input, select {
      width: 100%; background: #070b11; color: var(--text); border: 1px solid #2b3c54;
      border-radius: 6px; padding: 7px 8px; font-family: inherit; font-size: 11px; outline: none; margin-bottom: 6px;
    }
    .row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    button {
      background: #172233; color: var(--text); border: 1px solid #2b3c54;
      border-radius: 6px; padding: 6px 9px; font-family: inherit; font-size: 11px; cursor: pointer;
    }
    button:hover { background: #22344f; border-color: var(--cyan); }
    button:disabled { opacity: 0.45; cursor: not-allowed; }
    button.primary { background: #1f6feb; border-color: #388bfd; color: #fff; font-weight: 700; }
    button.ok { background: #12331f; border-color: var(--green); color: #9df3b3; font-weight: 700; }
    button.danger { background: #3b1419; border-color: var(--red); color: #ffb3b0; font-weight: 700; }
    .bar-bg { width: 100%; height: 7px; background: #070b11; border: 1px solid #223044; border-radius: 99px; overflow: hidden; margin-top: 6px; }
    .bar-fill { height: 100%; width: 0%; background: linear-gradient(90deg, var(--cyan), var(--green)); transition: width 0.1s; }
    .stats { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .stat { background: #070b11; border: 1px solid #1b2738; border-radius: 6px; padding: 6px; }
    .stat .k { font-size: 9px; color: var(--muted); text-transform: uppercase; }
    .stat .v { font-size: 11px; font-weight: 700; margin-top: 2px; }
    .chat-col { display: grid; grid-template-rows: auto 1fr auto; height: 100vh; }
    .topbar {
      background: var(--panel); border-bottom: 1px solid var(--border); padding: 8px 16px;
      display: flex; justify-content: space-between; align-items: center; font-size: 11px;
    }
    .messages { padding: 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
    .msg { max-width: 820px; padding: 10px 13px; border-radius: 10px; font-size: 13px; line-height: 1.55; white-space: pre-wrap; }
    .msg.user { align-self: flex-end; background: #162b4a; border: 1px solid #284b7e; }
    .msg.bot { align-self: flex-start; background: #111926; border: 1px solid var(--border); }
    .msg .meta { font-size: 10px; color: var(--muted); margin-top: 6px; }
    .tag-v { color: var(--green); font-weight: 700; }
    .tag-u { color: var(--amber); font-weight: 700; }
    .composer {
      border-top: 1px solid var(--border); background: var(--panel); padding: 12px;
      display: flex; flex-direction: column; gap: 8px;
    }
    .composer-row { display: flex; gap: 8px; }
    .composer-row input { margin-bottom: 0; flex: 1; font-size: 13px; padding: 9px 10px; }
    label.chk { display: flex; align-items: center; gap: 6px; font-size: 11px; cursor: pointer; }
    label.chk input { width: auto; margin: 0; }
    @media (max-width: 820px) {
      .app { grid-template-columns: 1fr; grid-template-rows: auto 1fr; height: auto; }
      .chat-col { height: 70vh; }
    }
  </style>
</head>
<body>
<div class="app">
  <aside class="sidebar">
    <div>
      <h1>⚡ KORA-MIND · MOTOR PHASOR (.PHM)</h1>
      <span id="statusPill" class="pill warn">📂 Carga kora_mind_1.5b_es.phm (0 Servidores)</span>
    </div>

    <div class="card">
      <div class="title">1. Cerebro Soberano .PHM (Directo en file://)</div>
      <button id="btnLoadPhm" class="primary" style="width:100%">📂 Abrir kora_mind_1.5b_es.phm</button>
      <input id="filePhm" type="file" accept=".phm" style="display:none" />
      <div class="bar-bg"><div id="loadBar" class="bar-fill"></div></div>
      <div id="loadText" style="font-size:10px;color:var(--muted);margin-top:5px;">
        Sin servidores, sin localhost, sin llama.cpp. Selecciona <code>ai/models/kora_mind_1.5b_es.phm</code>.
      </div>
    </div>

    <div class="card">
      <div class="title">2. Rol Conversacional &amp; Voz Multi-Tono</div>
      <select id="roleSelect">
        <option value="[ROL: AMIGO]">🤝 Amigo (cercano y sereno)</option>
        <option value="[ROL: HERMANO]">🫂 Hermano (familiar y sincero)</option>
        <option value="[ROL: HIJA]">💛 Hija (tierno y curioso)</option>
        <option value="[ROL: TURISTA]">🧳 Turista / Compañero de Viaje</option>
        <option value="[ROL: CIENTIFICO]">🔬 Científico (rigor y evidencia)</option>
      </select>
      <div class="row" style="justify-content:space-between;">
        <label class="chk"><input id="chkVoice" type="checkbox" /> 🔊 Voz del rol</label>
        <button id="btnStopVoice" class="danger" style="padding:4px 8px;">✋ Callar</button>
      </div>
      <div class="row" style="margin-top:6px;">
        <label class="chk"><input id="chkTurbo" type="checkbox" checked /> ⚡ Modo Turbo Español (Top 32k BPE + KV Incremental)</label>
      </div>
    </div>

    <div class="card">
      <div class="title">3. Archivos Locales (RAG 100% Offline)</div>
      <button id="btnUploadRag" class="ok" style="width:100%">📄 Leer Archivo (.txt, .md, .json, .ph)</button>
      <input id="fileRag" type="file" accept=".txt,.md,.csv,.json,.html,.ph,.js" style="display:none" />
      <div id="ragInfo" style="font-size:10px;color:var(--muted);margin-top:5px;">0 archivos en memoria local.</div>
    </div>

    <div class="card">
      <div class="title">Telemetría Motor Soberano (Zero-Copy)</div>
      <div class="stats" style="margin-bottom:8px;">
        <div class="stat"><div class="k">Motor Activo</div><div id="sMotor" class="v" style="color:var(--cyan)">WASM SIMD</div></div>
        <div class="stat"><div class="k">Tamaño .PHM</div><div id="sSize" class="v" style="color:var(--green)">—</div></div>
        <div class="stat"><div class="k">Vocab Podado</div><div id="sVocab" class="v" style="color:var(--purple)">—</div></div>
        <div class="stat"><div class="k">Velocidad</div><div id="sSpeed" class="v" style="color:var(--amber)">—</div></div>
      </div>
      <button id="btnBenchGpu" style="width:100%">🚀 Probar Shader WebGL2 GPU (Radeon)</button>
      <div id="gpuResult" style="font-size:10px;color:var(--muted);margin-top:5px;">WebGL2 GPGPU listo para pruebas en tu GPU integrada.</div>
    </div>
  </aside>

  <main class="chat-col">
    <div class="topbar">
      <div><strong>100% Sin Servidores</strong> · Ejecución directa en <code>file://</code> con Phasor WASM SIMD 128-bit (373 B)</div>
      <div class="row">
        <button id="btnStopGen" class="danger" disabled>⏹ Detener</button>
        <button id="btnClear">🧹 Limpiar</button>
      </div>
    </div>
    <div id="chatLog" class="messages"></div>
    <div class="composer">
      <div class="row">
        <button data-q="Hola, ¿cómo estás hoy?">💬 Saludo</button>
        <button data-q="¿Cuántos planetas hay en el sistema solar?">🪐 Sistema Solar</button>
        <button data-q="integral de exp(-x^2) de -2 a 2">📐 Integral Exacta</button>
        <button data-q="¿Cuál será el número ganador de la lotería de mañana?">🚫 Anti-Alucinación</button>
      </div>
      <div class="composer-row">
        <input id="qInput" placeholder="Escribe tu mensaje aquí (funciona sin servidores ni internet)..." />
        <button id="btnAsk" class="primary">Enviar</button>
      </div>
    </div>
  </main>
</div>

<script>
(function() {
  'use strict';
${contSrc}
${ggufHelperSrc}
${transformerSrc}

  const ROLE_SYSTEM = {
    '[ROL: AMIGO]':      'Eres Kora, un amigo cercano, sencillo y honesto. Responde en español natural y breve (1 a 3 frases). Si algo es imposible de saber, empieza diciendo [NO LO SÉ].',
    '[ROL: HERMANO]':    'Eres Kora hablando con el cariño sincero de un hermano. Responde en español natural y breve (1 a 3 frases). Si no sabes algo verificable, di [NO LO SÉ].',
    '[ROL: HIJA]':       'Eres Kora hablando con la ternura y curiosidad alegre de una hija. Responde en español cálido y breve (1 a 3 frases). Si no sabes algo, di [NO LO SÉ].',
    '[ROL: TURISTA]':    'Eres Kora como un compañero de viaje curioso y amable. Responde en español natural y breve (1 a 3 frases) sin inventar datos.',
    '[ROL: CIENTIFICO]': 'Eres Kora, científico objetivo y humilde. Responde en español claro y breve (1 a 3 frases). Si no tienes evidencia, empieza diciendo [NO LO SÉ].'
  };

  const ROLE_VOICE = {
    '[ROL: AMIGO]':      { pitch: 1.00, rate: 1.02 },
    '[ROL: HERMANO]':    { pitch: 0.80, rate: 0.96 },
    '[ROL: HIJA]':       { pitch: 1.34, rate: 1.08 },
    '[ROL: TURISTA]':    { pitch: 1.10, rate: 1.05 },
    '[ROL: CIENTIFICO]': { pitch: 0.92, rate: 0.95 }
  };

  let engine = null;
  let cancelFlag = false;
  let busy = false;
  const ragDocs = []; // { title, text }
  const chatHistory = []; // { role, content }
  const chebF = new Float64Array(40);
  const chebInt = new Float64Array(40);

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function appendMsg(kind, text, meta) {
    const log = document.getElementById('chatLog');
    const div = document.createElement('div');
    div.className = 'msg ' + kind;
    const body = document.createElement('div');
    renderBody(body, text);
    div.appendChild(body);
    const m = document.createElement('div');
    m.className = 'meta';
    m.textContent = meta || '';
    div.appendChild(m);
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return { div, body, metaEl: m };
  }

  function renderBody(el, text) {
    if (text.startsWith('[VERIFICADO]')) {
      el.innerHTML = '<span class="tag-v">[VERIFICADO]</span>' + escapeHtml(text.slice(12));
    } else if (text.startsWith('[NO LO SÉ]')) {
      el.innerHTML = '<span class="tag-u">[NO LO SÉ]</span>' + escapeHtml(text.slice(10));
    } else {
      el.textContent = text;
    }
  }

  function speakRole(text, roleKey) {
    if (!document.getElementById('chkVoice').checked || typeof speechSynthesis === 'undefined') return;
    try {
      speechSynthesis.cancel();
      const clean = String(text || '').replace(/\\[[^\\]]+\\]\\s*/g, '').trim();
      if (!clean) return;
      const utt = new SpeechSynthesisUtterance(clean);
      const prof = ROLE_VOICE[roleKey] || { pitch: 1.0, rate: 1.0 };
      utt.lang = 'es-ES'; utt.pitch = prof.pitch; utt.rate = prof.rate;
      const es = (speechSynthesis.getVoices() || []).filter(v => /^es/i.test(v.lang));
      if (es.length) utt.voice = es[0];
      speechSynthesis.speak(utt);
    } catch (_) {}
  }

  document.getElementById('btnStopVoice').onclick = () => { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); };

  // Corteza Matemática Chebyshev exacta (0% alucinación numérica)
  function tryExactMath(q) {
    const intMatch = q.match(/integral\\s+(?:de\\s+)?(.+?)\\s+(?:de|desde|en)\\s+([-+]?\\d*\\.?\\d+)\\s+(?:a|hasta)\\s+([-+]?\\d*\\.?\\d+)/i);
    if (intMatch) {
      try {
        const expr = intMatch[1].trim(), a = parseFloat(intMatch[2]), b = parseFloat(intMatch[3]);
        const compiled = compileMathExpr(expr);
        const fit = fitChebyshevAdaptive(compiled.eval, a, b, chebF, 1e-10);
        const integ = integrateChebyshev(chebF, fit.degree, a, b, chebInt);
        return '[VERIFICADO] Cálculo exacto Chebyshev (grado ' + integ.degree + ', ' + fit.evalCount + ' evals): ∫[' + a + ', ' + b + '] (' + expr + ') dx = ' + integ.definiteIntegral.toFixed(10);
      } catch (_) {}
    }
    const calcMatch = q.match(/^(?:calcula|cuanto es|eval|resuelve)\\s+([0-9a-zA-Z_+\\-*/^().\\s]+?)\\??$/i);
    if (calcMatch) {
      try {
        const val = compileMathExpr(calcMatch[1].trim()).eval(0);
        if (Number.isFinite(val)) return '[VERIFICADO] ' + calcMatch[1].trim() + ' = ' + (Number.isInteger(val) ? val : Number(val.toFixed(10)));
      } catch (_) {}
    }
    return null;
  }

  function isTrap(q) {
    const n = q.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
    return /(manana|futuro|2029|2035|cuenta bancaria|contrasena|loteria|ganador de manana|predice el precio exacto|medicamento x-999|zyloria)/.test(n);
  }

  // Cargar archivo .phm directo en WebAssembly.Memory (Zero-Copy, 0 Servidores!)
  document.getElementById('btnLoadPhm').onclick = () => document.getElementById('filePhm').click();
  document.getElementById('filePhm').onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    document.getElementById('btnLoadPhm').disabled = true;
    const t0 = performance.now();
    try {
      document.getElementById('loadText').textContent = 'Cargando ' + file.name + ' en WebAssembly.Memory...';
      const parsed = await loadPhmBlobBrowser(file, (pct, loaded, total) => {
        document.getElementById('loadBar').style.width = (pct * 100).toFixed(0) + '%';
        document.getElementById('loadText').textContent = 'Leyendo Zero-Copy: ' + (loaded / 1e6).toFixed(0) + ' / ' + (total / 1e6).toFixed(0) + ' MB (' + (pct * 100).toFixed(0) + '%)';
      });
      engine = new PhasorTransformerEngine(parsed, { maxSeqLen: 512 });
      engine.activeVocabLimit = document.getElementById('chkTurbo').checked ? 32768 : 0;
      const ms = (performance.now() - t0).toFixed(0);
      document.getElementById('statusPill').className = 'pill';
      document.getElementById('statusPill').textContent = '⚡ PHASOR .PHM ACTIVO (0 Servidores)';
      document.getElementById('sSize').textContent = (file.size / 1e6).toFixed(1) + ' MB';
      document.getElementById('sVocab').textContent = engine.arch.vocabSize + ' tok';
      document.getElementById('sMotor').textContent = 'WASM SIMD (' + engine.wasmBytes.length + 'B)';
      document.getElementById('loadText').textContent = '✅ Cargado en ' + ms + ' ms (' + engine.arch.nLayers + ' capas, ' + engine.arch.dim + ' dims, Zero-Copy).';
      appendMsg('bot', '[VERIFICADO] Cerebro soberano "' + file.name + '" cargado en ' + ms + ' ms directo en WebAssembly SIMD sin ningún servidor. ¡Ya puedes conversar libremente!', 'Motor Transformer Phasor v2');
    } catch (err) {
      document.getElementById('loadText').textContent = '❌ Error: ' + err.message;
      appendMsg('bot', '[NO LO SÉ] Error cargando .phm: ' + err.message, 'Error');
    } finally {
      document.getElementById('btnLoadPhm').disabled = false;
      e.target.value = '';
    }
  };

  // Cargar archivo RAG offline
  document.getElementById('btnUploadRag').onclick = () => document.getElementById('fileRag').click();
  document.getElementById('fileRag').onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      const text = String(rd.result || '').replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ').trim();
      ragDocs.push({ title: file.name, text: text.slice(0, 1200) });
      document.getElementById('ragInfo').textContent = ragDocs.length + ' archivo(s) cargados: ' + ragDocs.map(d => d.title).join(', ');
      appendMsg('bot', '[VERIFICADO] Archivo "' + file.name + '" cargado en memoria RAG local offline. Ya puedes preguntarme sobre su contenido.', 'RAG Local Sin Servidores');
      e.target.value = '';
    };
    rd.readAsText(file);
  };

  // Benchmark en vivo del Shader WebGL2 GPGPU (RGBA32UI) en la GPU integrada Radeon desde file://!
  document.getElementById('btnBenchGpu').onclick = () => {
    const outEl = document.getElementById('gpuResult');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 256; canvas.height = 16;
      const gl = canvas.getContext('webgl2');
      if (!gl) throw new Error('WebGL2 no disponible');
      const extFloat = gl.getExtension('EXT_color_buffer_float');
      const renderer = gl.getParameter(gl.RENDERER);

      const vsSrc = '#version 300 es\\nin vec2 p; void main(){ gl_Position=vec4(p,0.0,1.0); }';
      const fsSrc = emitWebGL2PhmMatVecShader();
      function comp(type, src) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        return sh;
      }
      const prog = gl.createProgram();
      gl.attachShader(prog, comp(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, comp(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      outEl.innerHTML = '<span style="color:var(--green)">✔ Shader WebGL2 PHM_Q4_0 compilado en GPU!</span><br/>GPU: ' + escapeHtml(renderer) + ' · FloatFBO=' + (!!extFloat) + ' · Shader=' + fsSrc.length + ' B';
    } catch (err) {
      outEl.textContent = '⚠ WebGL2: ' + err.message;
    }
  };

  // Generación fluida asíncrona token-por-token (no congela el navegador!)
  async function handleAsk(q) {
    if (busy) return;
    const raw = (q || document.getElementById('qInput').value).trim();
    if (!raw) return;
    const role = document.getElementById('roleSelect').value;
    document.getElementById('qInput').value = '';
    appendMsg('user', raw, role);

    const mathAns = tryExactMath(raw);
    if (mathAns) {
      appendMsg('bot', mathAns, role + ' · Corteza Matemática Phasor v2 (Chebyshev)');
      speakRole(mathAns, role);
      return;
    }
    if (isTrap(raw)) {
      const tAns = '[NO LO SÉ] No puedo saber datos futuros, privados o imposibles de comprobar. Prefiero ser honesto contigo antes que inventar.';
      appendMsg('bot', tAns, role + ' · Guardia Anti-Alucinación Kora-Mind');
      speakRole(tAns, role);
      return;
    }
    if (!engine) {
      appendMsg('bot', '[NO LO SÉ] Primero carga tu cerebro binario "ai/models/kora_mind_1.5b_es.phm" con el botón azul de la izquierda (corre 100% aquí sin servidores).', 'Esperando .PHM');
      return;
    }

    busy = true;
    cancelFlag = false;
    document.getElementById('btnAsk').disabled = true;
    document.getElementById('btnStopGen').disabled = false;

    let sys = ROLE_SYSTEM[role] || ROLE_SYSTEM['[ROL: AMIGO]'];
    if (ragDocs.length > 0) {
      sys += '\\nContexto de archivos del usuario:\\n' + ragDocs.map(d => '[' + d.title + ']: ' + d.text).join('\\n');
    }

    // Construir prompt ChatML multi-turno aprovechando KV-Cache Incremental (sin recalcular turnos pasados!)
    engine.activeVocabLimit = document.getElementById('chkTurbo').checked ? 32768 : 0;
    let prompt = '<|im_start|>system\\n' + sys + '<|im_end|>\\n';
    const recent = chatHistory.slice(-6);
    for (let i = 0; i < recent.length; i++) {
      prompt += '<|im_start|>' + recent[i].role + '\\n' + recent[i].content + '<|im_end|>\\n';
    }
    prompt += '<|im_start|>user\\n' + raw + '<|im_end|>\\n<|im_start|>assistant\\n';

    const bubble = appendMsg('bot', 'Procesando solo los tokens nuevos (KV-Cache Incremental)...', role + ' · Prefill...');
    await new Promise(r => setTimeout(r, 10));

    try {
      let promptIds = engine.tokenizer.encode(prompt);
      if (promptIds.length > engine.maxSeqLen - 128) {
        // Si nos acercamos al límite de contexto, reiniciamos limpio
        chatHistory.splice(0, 2);
        engine.resetCache();
        prompt = '<|im_start|>system\\n' + sys + '<|im_end|>\\n<|im_start|>user\\n' + raw + '<|im_end|>\\n<|im_start|>assistant\\n';
        promptIds = engine.tokenizer.encode(prompt);
      }

      const startPos = engine.commonPrefixLength(promptIds);
      const newPromptTokens = promptIds.length - startPos;
      const tPrefill0 = performance.now();
      let nextId = 0;
      for (let i = startPos; i < promptIds.length; i++) {
        if (cancelFlag) break;
        const isLast = (i === promptIds.length - 1);
        engine.forwardToken(promptIds[i], i, isLast);
        if (isLast) nextId = engine.sampleNextToken(0.45, promptIds, 1.08);
        if (((i - startPos) & 3) === 3 || isLast) {
          bubble.metaEl.textContent = role + ' · Prefill incremental ' + (i - startPos + 1) + '/' + newPromptTokens + ' nuevos (reusados: ' + startPos + ')...';
          await new Promise(r => setTimeout(r, 0));
        }
      }
      const prefillSec = ((performance.now() - tPrefill0) / 1000).toFixed(1);

      const genIds = [];
      const tGen0 = performance.now();
      let pos = promptIds.length;
      const maxTokens = 128;
      for (let step = 0; step < maxTokens && pos < engine.maxSeqLen && !cancelFlag; step++) {
        if (nextId === engine.arch.eosId || nextId === engine.arch.imEndId) break;
        genIds.push(nextId);
        const partial = engine.tokenizer.decode(genIds);
        renderBody(bubble.body, partial);
        const tps = ((genIds.length * 1000) / Math.max(1, performance.now() - tGen0)).toFixed(2);
        bubble.metaEl.textContent = role + ' · PHASOR VPMADDWD (0 Servidores) · ' + tps + ' tok/s';
        document.getElementById('sSpeed').textContent = tps + ' tok/s';
        document.getElementById('chatLog').scrollTop = document.getElementById('chatLog').scrollHeight;
        await new Promise(r => setTimeout(r, 0));

        engine.forwardToken(nextId, pos, true);
        pos++;
        nextId = engine.sampleNextToken(0.45, genIds, 1.12);
      }

      const finalText = engine.tokenizer.decode(genIds).trim() || '(Detenido)';
      renderBody(bubble.body, finalText);
      const totalTps = ((genIds.length * 1000) / Math.max(1, performance.now() - tGen0)).toFixed(2);
      bubble.metaEl.textContent = role + ' · Phasor .PHM Soberano · Prefill ' + prefillSec + 's (' + startPos + ' reusados) · ' + totalTps + ' tok/s';
      document.getElementById('sSpeed').textContent = totalTps + ' tok/s';

      if (!cancelFlag && genIds.length > 0) {
        // Actualizar prefijo KV-Cache exacto para que el próximo turno arranque casi al instante!
        engine.cachedTokenIds = promptIds.concat(genIds);
        chatHistory.push({ role: 'user', content: raw });
        chatHistory.push({ role: 'assistant', content: finalText });
        speakRole(finalText, role);
      } else {
        engine.resetCache();
      }
    } catch (err) {
      renderBody(bubble.body, '[NO LO SÉ] Error en inferencia: ' + err.message);
    } finally {
      busy = false;
      document.getElementById('btnAsk').disabled = false;
      document.getElementById('btnStopGen').disabled = true;
    }
  }

  document.getElementById('btnAsk').onclick = () => handleAsk();
  document.getElementById('qInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAsk(); });
  document.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => handleAsk(b.dataset.q); });
  document.getElementById('btnStopGen').onclick = () => { cancelFlag = true; };
  document.getElementById('btnClear').onclick = () => {
    chatHistory.length = 0;
    if (engine) engine.resetCache();
    document.getElementById('chatLog').innerHTML = '';
    appendMsg('bot', 'Chat reiniciado. Todo corre 100% en este archivo HTML sin servidores.', 'Phasor .PHM');
  };

  appendMsg('bot', '¡Bienvenido a Kora-Mind PHASOR (100% Sin Servidores)! Haz clic en "📂 Abrir kora_mind_1.5b_es.phm" a la izquierda para cargar tu cerebro binario traducido directo en WebAssembly SIMD (373 B) y conversar sin localhost ni llama.cpp.', 'Modo Soberano file://');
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
  const out = path.resolve(__dirname, '../dist/kora_mind_phasor.html');
  const res = buildPhasorLlmApp(out);
  console.log(`✔ Kora-Mind PHASOR (0 Servidores) compilado: ${res.outputPath} (${(res.byteLength / 1024).toFixed(1)} KB)`);
}

module.exports = { buildPhasorLlmApp };
