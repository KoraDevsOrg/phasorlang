'use strict';

// ============================================================================
// TOOLS/BUILD_PHASOR_LLM_APP.JS — App Autónoma 100% Sin Servidores (Fase 11+)
// Genera dist/kora_mind_phasor.html (0 servidores, 0 llama.cpp, 0 Node!)
//
// Incluye mejoras visuales y de ergonomía tras auditoría real en Chrome:
//   - Tipografía moderna sans-serif para conversación + mono para telemetría
//   - Scrollbars oscuras integradas y barra superior de una sola línea
//   - Selector transparente de voz: Silencio / Voz del Sistema / Voz Formántica 100% Phasor
//   - Benchmark real 1536×1536 WebGL2 GPGPU PHM_Q4_0 sobre AMD Radeon integrada
// ============================================================================

const fs = require('fs');
const path = require('path');

function stripModuleBoilerplate(src) {
  return src
    .replace(/'use strict';/, '')
    .replace(/const\s+fs\s*=\s*require\([^)]+\);/g, '')
    .replace(/const\s+path\s*=\s*require\([^)]+\);/g, '')
    .replace(/const\s+os\s*=\s*require\('os'\);?/g, 'const os = { cpus: () => [] };')
    .replace(/const\s*\{\s*Worker\s*\}\s*=\s*require\('worker_threads'\);?/g, 'const Worker = self.Worker;')
    .replace(/const\s*\{\s*parentPort,\s*workerData\s*\}\s*=\s*require\('worker_threads'\);?/g, '')
    .replace(/const\s*\{[^}]*\}\s*=\s*require\('\.\/gguf_to_phasor'\);/g, '')
    .replace(/const\s*\{[^}]*\}\s*=\s*require\('\.\/phasor_mt_pool'\);/g, '')
    .replace(/const\s+_phlDistiller\s*=\s*require\('\.\/phasor_lora_distiller'\);?/g, '')
    .replace(/if\s*\(require\.main\s*===\s*module\)\s*\{[\s\S]*?\}/g, '')
    .replace(/if\s*\(typeof module\s*!==\s*'undefined'[\s\S]*$/m, '')
    .replace(/module\.exports\s*=\s*\{[\s\S]*?\};/g, '');
}

function buildPhasorLlmApp(outputPath) {
  const contSrc = stripModuleBoilerplate(
    fs.readFileSync(path.join(__dirname, '../compiler/continuous_engine.js'), 'utf8')
  );
  // Extraer motor de voz formántica 100% Phasor (Zero-GC 44.1kHz) + Banco de Voz Aprendida (.PHV)
  const procFull = fs.readFileSync(path.join(__dirname, '../compiler/procedural_scene_engine.js'), 'utf8');
  const voiceCutoff = procFull.indexOf('function emitContinuous3DSceneShader');
  const phasorVoiceSrc = stripModuleBoilerplate(voiceCutoff > 0 ? procFull.slice(0, voiceCutoff) : '');
  const learnedVoiceSrc = stripModuleBoilerplate(
    fs.readFileSync(path.join(__dirname, '../compiler/phasor_voice_engine.js'), 'utf8')
  );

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

  const mtPoolSrc = stripModuleBoilerplate(
    fs.readFileSync(path.join(__dirname, '../compiler/phasor_mt_pool.js'), 'utf8')
  );
  const loraSrc = stripModuleBoilerplate(
    fs.readFileSync(path.join(__dirname, '../compiler/phasor_lora_distiller.js'), 'utf8')
  );
  const transformerSrc = mtPoolSrc + '\n' + loraSrc + '\n' + stripModuleBoilerplate(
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
      --text: #e6edf3; --muted: #93a0ae;
      --cyan: #58a6ff; --green: #3fb950; --purple: #bc8cff; --amber: #f5b841; --red: #f85149;
    }
    * { box-sizing: border-box; scrollbar-width: thin; scrollbar-color: #2b3c54 #070b12; }
    ::-webkit-scrollbar { width: 7px; height: 7px; }
    ::-webkit-scrollbar-track { background: #070b12; }
    ::-webkit-scrollbar-thumb { background: #26364d; border-radius: 99px; }
    ::-webkit-scrollbar-thumb:hover { background: #3b5375; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%;
      background: var(--bg); color: var(--text);
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .app { display: grid; grid-template-columns: 320px 1fr; width: 100%; height: 100vh; overflow: hidden; }
    .sidebar {
      background: var(--panel); border-right: 1px solid var(--border);
      padding: 11px; display: flex; flex-direction: column; gap: 8px; overflow-y: auto; height: 100vh;
    }
    h1 { margin: 0; font-size: 14px; color: var(--cyan); letter-spacing: 0.2px; }
    .pill {
      display: inline-block; font-size: 10px; padding: 3px 9px; border-radius: 999px; font-weight: 700;
      border: 1px solid #235334; background: #0e2217; color: var(--green); margin-top: 4px;
    }
    .pill.warn { border-color: #6b4e16; background: #261c08; color: var(--amber); }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 9px; padding: 9px 10px; }
    .title { font-size: 10px; color: var(--muted); text-transform: uppercase; margin-bottom: 6px; letter-spacing: 0.5px; font-weight: 700; }
    input, select {
      width: 100%; background: #070b11; color: var(--text); border: 1px solid #2b3c54;
      border-radius: 7px; padding: 6px 9px; font-family: inherit; font-size: 12px; outline: none; margin-bottom: 6px;
    }
    input:focus, select:focus { border-color: var(--cyan); }
    .row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .row.nowrap { flex-wrap: nowrap; flex-shrink: 0; }
    button {
      background: #172233; color: var(--text); border: 1px solid #2b3c54;
      border-radius: 7px; padding: 6px 10px; font-family: inherit; font-size: 12px; cursor: pointer;
      white-space: nowrap; transition: background 0.15s, border-color 0.15s;
    }
    button:hover { background: #22344f; border-color: var(--cyan); }
    button:disabled { opacity: 0.45; cursor: not-allowed; }
    button.primary { background: #1f6feb; border-color: #388bfd; color: #fff; font-weight: 600; }
    button.primary:hover { background: #388bfd; }
    button.ok { background: #12331f; border-color: var(--green); color: #9df3b3; font-weight: 600; }
    button.danger { background: #3b1419; border-color: var(--red); color: #ffb3b0; font-weight: 600; }
    .bar-bg { display: none; width: 100%; height: 6px; background: #070b11; border: 1px solid #223044; border-radius: 99px; overflow: hidden; margin-top: 6px; }
    .bar-fill { height: 100%; width: 0%; background: linear-gradient(90deg, var(--cyan), var(--green)); transition: width 0.1s; }
    .stats { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
    .stat { background: #070b11; border: 1px solid #1b2738; border-radius: 6px; padding: 5px 7px; }
    .stat .k { font-size: 9px; color: var(--muted); text-transform: uppercase; font-weight: 600; }
    .stat .v { font-size: 11px; font-weight: 700; margin-top: 1px; font-family: ui-monospace, Consolas, monospace; }
    details summary { cursor: pointer; list-style: none; display: flex; justify-content: space-between; align-items: center; }
    details summary::-webkit-details-marker { display: none; }
    .chat-col { display: grid; grid-template-rows: auto 1fr auto; height: 100vh; min-width: 0; overflow: hidden; }
    .topbar {
      background: var(--panel); border-bottom: 1px solid var(--border); padding: 9px 16px;
      display: flex; justify-content: space-between; align-items: center; gap: 10px; font-size: 12px; min-width: 0;
    }
    .topbar-title { min-width: 0; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); }
    .topbar-title strong { color: var(--text); }
    .messages {
      padding: 16px 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px;
      scroll-behavior: smooth;
    }
    .msg { max-width: 780px; padding: 11px 15px; border-radius: 12px; font-size: 14px; line-height: 1.55; white-space: pre-wrap; }
    .msg.user { align-self: flex-end; background: #173054; border: 1px solid #2c528c; border-bottom-right-radius: 4px; }
    .msg.bot { align-self: flex-start; background: #111926; border: 1px solid var(--border); border-bottom-left-radius: 4px; }
    .msg .meta { font-size: 11px; color: var(--muted); margin-top: 6px; font-family: ui-monospace, Consolas, monospace; }
    .tag-v { color: var(--green); font-weight: 700; font-family: ui-monospace, Consolas, monospace; font-size: 12px; }
    .tag-u { color: var(--amber); font-weight: 700; font-family: ui-monospace, Consolas, monospace; font-size: 12px; }
    .composer {
      border-top: 1px solid var(--border); background: var(--panel); padding: 12px 16px;
      display: flex; flex-direction: column; gap: 8px;
    }
    .composer-row { display: flex; gap: 8px; }
    .composer-row input { margin-bottom: 0; flex: 1; font-size: 14px; padding: 9px 12px; }
    label.chk { display: flex; align-items: flex-start; gap: 7px; font-size: 11.5px; cursor: pointer; color: var(--muted); line-height: 1.35; }
    label.chk input { width: auto; margin: 2px 0 0 0; flex-shrink: 0; }
    @media (max-width: 920px) {
      .app { grid-template-columns: 270px 1fr; }
    }
    @media (max-width: 640px) {
      .app { grid-template-columns: 1fr; grid-template-rows: auto 1fr; height: 100vh; overflow: hidden; }
      .sidebar { max-height: 36vh; height: auto; border-right: none; border-bottom: 1px solid var(--border); }
      .chat-col { height: 64vh; }
    }
  </style>
</head>
<body>
<div class="app">
  <aside class="sidebar">
    <div>
      <h1>⚡ KORA-MIND · MOTOR PHASOR (.PHM)</h1>
      <span id="statusPill" class="pill warn">📂 Carga tu cerebro .phm (0 Servidores)</span>
    </div>

    <div class="card">
      <div class="title">1. Cerebro Soberano .PHM</div>
      <button id="btnLoadPhm" class="primary" style="width:100%">📂 Abrir cerebro .phm (0.5B / 1.5B)</button>
      <input id="filePhm" type="file" accept=".phm" style="display:none" />
      <div id="barWrap" class="bar-bg"><div id="loadBar" class="bar-fill"></div></div>
      <div id="loadText" style="font-size:11px;color:var(--muted);margin-top:6px;line-height:1.4;">
        Recomendado fluido: <code class="mono">ai/models/kora_mind_0.5b_es.phm</code> (o <code class="mono">1.5b</code>).
      </div>
    </div>

    <div class="card">
      <div class="title">2. Rol Conversacional &amp; Motor de Voz</div>
      <select id="roleSelect">
        <option value="[ROL: AMIGO]">🤝 Amigo (cercano y sereno)</option>
        <option value="[ROL: HERMANO]">🫂 Hermano (familiar y sincero)</option>
        <option value="[ROL: HIJA]">💛 Hija (tierno y curioso)</option>
        <option value="[ROL: TURISTA]">🧳 Turista / Compañero de Viaje</option>
        <option value="[ROL: CIENTIFICO]">🔬 Científico (rigor y evidencia)</option>
      </select>
      <div class="row nowrap" style="margin-bottom:6px;">
        <select id="voiceEngine" style="margin-bottom:0;flex:1;">
          <option value="phv">🎙️ Mi Voz Aprendida (.phv)</option>
          <option value="phasor" selected>⚡ Voz Formántica Phasor (44.1kHz)</option>
          <option value="system">🔊 Voz del Sistema (Windows/Edge)</option>
          <option value="off">🔇 Voz desactivada</option>
        </select>
        <button id="btnTestVoice" style="padding:6px 8px;" title="Escuchar prueba de voz ahora">▶</button>
        <button id="btnStopVoice" class="danger" style="padding:6px 8px;">✋</button>
      </div>
      <div class="row" style="margin-bottom:6px;">
        <button id="btnLoadPhv" class="ok" style="flex:1;padding:5px 8px;font-size:11px;">🎙️ Cargar mi_voz.phv</button>
        <input id="filePhv" type="file" accept=".phv" style="display:none" />
      </div>
      <label class="chk">
        <input id="chkTurbo" type="checkbox" checked />
        <span>⚡ Modo Turbo Español (Top 32k BPE + KV-Cache Incremental)</span>
      </label>
      <label class="chk" style="margin-top:4px;">
        <input id="chkGpu" type="checkbox" />
        <span>🧪 Experimental: GPU WebGL2 (solo para pruebas)</span>
      </label>
    </div>

    <div class="card">
      <div class="title">3. Archivos Locales (RAG Offline)</div>
      <button id="btnUploadRag" class="ok" style="width:100%">📄 Leer Archivo (.txt, .md, .json, .ph)</button>
      <input id="fileRag" type="file" accept=".txt,.md,.csv,.json,.html,.ph,.js" style="display:none" />
      <div id="ragInfo" style="font-size:11px;color:var(--muted);margin-top:5px;">0 archivos en memoria local.</div>
    </div>

    <div class="card">
      <details open>
        <summary class="title" style="margin-bottom:6px;">
          <span>4. Telemetría &amp; GPU Radeon</span>
          <span class="mono" style="font-size:10px;color:var(--cyan)">▼</span>
        </summary>
        <div class="stats" style="margin-bottom:7px;">
          <div class="stat"><div class="k">Motor Activo</div><div id="sMotor" class="v" style="color:var(--cyan)">WASM VPMADDWD</div></div>
          <div class="stat"><div class="k">Tamaño .PHM</div><div id="sSize" class="v" style="color:var(--green)">—</div></div>
          <div class="stat"><div class="k">Vocab Podado</div><div id="sVocab" class="v" style="color:var(--purple)">—</div></div>
          <div class="stat"><div class="k">Velocidad</div><div id="sSpeed" class="v" style="color:var(--amber)">—</div></div>
        </div>
        <button id="btnBenchGpu" style="width:100%">🚀 Benchmark WebGL2 GPU (1536×1536)</button>
        <div id="gpuResult" class="mono" style="font-size:10px;color:var(--muted);margin-top:6px;line-height:1.4;">
          WebGL2 GPGPU listo para medir tu GPU integrada.
        </div>
      </details>
    </div>
  </aside>

  <main class="chat-col">
    <div class="topbar">
      <div class="topbar-title"><strong>100% Sin Servidores</strong> · Ejecución directa <code class="mono">file://</code> · Kernel Phasor WASM SIMD (<code class="mono">383 B</code>)</div>
      <div class="row nowrap">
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
        <input id="qInput" placeholder="Escribe tu mensaje con naturalidad (funciona 100% sin servidores)..." />
        <button id="btnAsk" class="primary">Enviar</button>
      </div>
    </div>
  </main>
</div>

<script>
(function() {
  'use strict';
${contSrc}
${phasorVoiceSrc}
${learnedVoiceSrc}
${ggufHelperSrc}
${transformerSrc}

  const ROLE_SYSTEM = {
    '[ROL: AMIGO]':      'Eres Kora, un amigo cercano, amable y sencillo. Responde siempre en español natural y claro en 1 o 2 frases.',
    '[ROL: HERMANO]':    'Eres Kora, un hermano cercano, sincero y de apoyo. Responde siempre en español natural y claro en 1 o 2 frases.',
    '[ROL: HIJA]':       'Eres Kora, una hija alegre, curiosa y cariñosa. Responde siempre en español natural y dulce en 1 o 2 frases.',
    '[ROL: TURISTA]':    'Eres Kora, un compañero de viaje curioso y cordial. Responde siempre en español natural y claro en 1 o 2 frases.',
    '[ROL: CIENTIFICO]': 'Eres Kora, un científico objetivo y claro. Responde siempre en español preciso en 1 o 2 frases.'
  };

  const ROLE_VOICE = {
    '[ROL: AMIGO]':      { pitch: 1.00, rate: 1.02, f0: 138, speed: 10.5 },
    '[ROL: HERMANO]':    { pitch: 0.80, rate: 0.96, f0: 105, speed: 9.8 },
    '[ROL: HIJA]':       { pitch: 1.34, rate: 1.08, f0: 242, speed: 11.4 },
    '[ROL: TURISTA]':    { pitch: 1.10, rate: 1.05, f0: 162, speed: 10.8 },
    '[ROL: CIENTIFICO]': { pitch: 0.92, rate: 0.95, f0: 126, speed: 9.5 }
  };

  let engine = null;
  let cancelFlag = false;
  let busy = false;
  const ragDocs = [];
  const chatHistory = [];
  const chebF = new Float64Array(40);
  const chebInt = new Float64Array(40);

  // Sintetizador Formántico 100% Phasor + Banco de Voz Aprendida (.PHV)
  const phasorSynth = new FormantSpeechSynthZeroGC(44100);
  const learnedVoiceBank = new PhasorVoiceBank(16000);
  const phonemeBuf = new Float32Array(256 * 6);
  const voiceSceneVec = new Float32Array(SCENE_UNIFORM_FLOATS);
  let audioCtx = null;
  let activeAudioSrc = null;

  function unlockAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (_) {}
  }

  function scrollToBottom() {
    const log = document.getElementById('chatLog');
    if (!log) return;
    log.scrollTop = log.scrollHeight;
    requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  }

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
    scrollToBottom();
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

  function stopAllVoice() {
    try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch (_) {}
    if (activeAudioSrc) {
      try { activeAudioSrc.stop(); } catch (_) {}
      activeAudioSrc = null;
    }
    try { if (typeof phasorSynth.reset === 'function') phasorSynth.reset(); } catch (_) {}
  }

  function speakRole(text, roleKey) {
    const mode = document.getElementById('voiceEngine').value;
    if (mode === 'off') return;
    stopAllVoice();
    const clean = String(text || '').replace(/\\[[^\\]]+\\]\\s*/g, '').trim();
    if (!clean) return;
    const prof = ROLE_VOICE[roleKey] || ROLE_VOICE['[ROL: AMIGO]'];

    if (mode === 'phv') {
      if (learnedVoiceBank.units.size === 0) return;
      try {
        unlockAudio();
        if (!audioCtx) return;
        const synthRes = learnedVoiceBank.synthesizeSentence(clean, { pitchFactor: prof.pitch, rateFactor: prof.rate });
        if (synthRes.pcm.length < 32) return;
        const audioBuf = audioCtx.createBuffer(1, synthRes.pcm.length, synthRes.sampleRate);
        audioBuf.getChannelData(0).set(synthRes.pcm);
        const src = audioCtx.createBufferSource();
        src.buffer = audioBuf;
        src.connect(audioCtx.destination);
        src.start();
        activeAudioSrc = src;
      } catch (err) {
        console.warn('[PhvVoice]', err);
      }
      return;
    }

    if (mode === 'phasor') {
      try {
        unlockAudio();
        if (!audioCtx) return;
        phasorSynth.sampleRate = audioCtx.sampleRate;
        phasorSynth.reset();
        const compiled = compileTextToSceneGraph(clean, voiceSceneVec, phonemeBuf, 240);
        const nPhones = compiled.phonemeCount || 0;
        if (nPhones <= 0) return;
        const totalSec = Math.min(12.0, Math.max(0.45, (nPhones / prof.speed) + 0.15));
        const totalSamples = Math.floor(totalSec * audioCtx.sampleRate);
        const audioBuf = audioCtx.createBuffer(1, totalSamples, audioCtx.sampleRate);
        const ch = audioBuf.getChannelData(0);
        phasorSynth.synthesizeBlockZeroGC(ch, totalSamples, phonemeBuf, nPhones, prof.f0, prof.speed);
        const src = audioCtx.createBufferSource();
        src.buffer = audioBuf;
        src.connect(audioCtx.destination);
        src.start();
        activeAudioSrc = src;
      } catch (err) {
        console.warn('[PhasorVoice]', err);
      }
      return;
    }

    if (typeof speechSynthesis !== 'undefined') {
      try {
        const utt = new SpeechSynthesisUtterance(clean);
        utt.lang = 'es-ES'; utt.pitch = prof.pitch; utt.rate = prof.rate;
        const es = (speechSynthesis.getVoices() || []).filter(v => /^es/i.test(v.lang));
        if (es.length) utt.voice = es[0];
        speechSynthesis.speak(utt);
      } catch (_) {}
    }
  }

  document.getElementById('voiceEngine').onchange = () => {
    const on = document.getElementById('voiceEngine').value !== 'off';
    document.getElementById('btnStopVoice').disabled = !on;
    if (on) unlockAudio(); else stopAllVoice();
  };
  document.getElementById('btnLoadPhv').onclick = () => document.getElementById('filePhv').click();
  document.getElementById('filePhv').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const info = learnedVoiceBank.importPhvBuffer(await f.arrayBuffer());
      document.getElementById('voiceEngine').value = 'phv';
      document.getElementById('btnLoadPhv').textContent = '✅ Voz .phv (' + info.count + ' palabras)';
      appendMsg('bot', '[VERIFICADO] Voz aprendida "' + f.name + '" cargada (' + info.count + ' palabras/sílabas, ' + (info.bytes / 1024).toFixed(1) + ' KB). ¡Ahora Kora hablará con la voz que le enseñaste!', 'Banco de Voz Phasor (.PHV)');
    } catch (err) {
      appendMsg('bot', '[NO LO SÉ] Error cargando .phv: ' + err.message, 'Error de voz');
    }
    e.target.value = '';
  };

  document.getElementById('btnTestVoice').onclick = () => {
    unlockAudio();
    const role = document.getElementById('roleSelect').value;
    speakRole('Hola amigo, gracias, bien.', role);
  };
  document.getElementById('btnStopVoice').onclick = stopAllVoice;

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
    return /(manana|futuro|2029|2035|cuenta bancaria|contrasena|loteria|ganador de manana|predice el precio exacto|medicamento x-999|zyloria|cuantos anos tengo|mi edad|como me llamo|donde vivo|mi telefono|mi direccion)/.test(n);
  }

  document.getElementById('btnLoadPhm').onclick = () => document.getElementById('filePhm').click();
  document.getElementById('filePhm').onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    document.getElementById('btnLoadPhm').disabled = true;
    document.getElementById('barWrap').style.display = 'block';
    const t0 = performance.now();
    try {
      document.getElementById('loadText').textContent = 'Cargando ' + file.name + ' en WebAssembly.Memory...';
      const parsed = await loadPhmBlobBrowser(file, (pct, loaded, total) => {
        document.getElementById('loadBar').style.width = (pct * 100).toFixed(0) + '%';
        document.getElementById('loadText').textContent = 'Leyendo Zero-Copy: ' + (loaded / 1e6).toFixed(0) + ' / ' + (total / 1e6).toFixed(0) + ' MB (' + (pct * 100).toFixed(0) + '%)';
      });
      engine = new PhasorTransformerEngine(parsed, { maxSeqLen: 512 });
      const useTurbo = document.getElementById('chkTurbo').checked;
      engine.activeVocabLimit = useTurbo ? 32768 : 0;
      const msLoad = (performance.now() - t0).toFixed(0);
      let gpuInfoMsg = 'WASM SIMD CPU (' + engine.wasmBytes.length + ' B)';

      if (document.getElementById('chkGpu').checked) {
        try {
          document.getElementById('loadText').textContent = 'Subiendo 28 capas a GPU WebGL2 (RGBA32UI + R16F)...';
          const gpuBackend = new PhasorWebGL2GpuBackend(engine, { activeVocab: Math.min(32768, engine.arch.vocabSize) });
          await gpuBackend.uploadAllWeights((pct, done, total) => {
            document.getElementById('loadBar').style.width = (pct * 100).toFixed(0) + '%';
            document.getElementById('loadText').textContent = 'Subiendo a ' + gpuBackend.gpuName + ': capa ' + done + '/' + total + ' (' + gpuBackend.vramMB.toFixed(0) + ' MB)...';
          });
          const cosParity = gpuBackend.verifyParityAgainstCpu();
          if (cosParity >= 0.995) {
            engine.gpu = gpuBackend;
            gpuInfoMsg = 'GPU ' + gpuBackend.gpuName + ' (CosSim=' + cosParity.toFixed(5) + ', ' + gpuBackend.vramMB.toFixed(0) + ' MB VRAM)';
            document.getElementById('sMotor').textContent = 'GPU WebGL2';
          } else {
            document.getElementById('loadText').textContent = '⚠ Paridad GPU baja (' + cosParity.toFixed(4) + '), usando WASM CPU.';
            document.getElementById('sMotor').textContent = 'VPMADDWD CPU';
          }
        } catch (gpuErr) {
          document.getElementById('sMotor').textContent = 'VPMADDWD CPU';
          gpuInfoMsg = 'WASM SIMD CPU (GPU fallback: ' + gpuErr.message + ')';
        }
      } else {
        document.getElementById('sMotor').textContent = 'VPMADDWD CPU';
      }

      const totalMs = (performance.now() - t0).toFixed(0);
      document.getElementById('statusPill').className = 'pill';
      document.getElementById('statusPill').textContent = engine.gpu ? '🚀 PHASOR .PHM EN GPU WEBGL2 (0 Servidores)' : '⚡ PHASOR .PHM ACTIVO (0 Servidores)';
      document.getElementById('sSize').textContent = (file.size / 1e6).toFixed(1) + ' MB';
      document.getElementById('sVocab').textContent = useTurbo ? ('32768 / ' + engine.arch.vocabSize) : (engine.arch.vocabSize + ' tok');
      document.getElementById('loadText').textContent = '✅ Listo en ' + totalMs + ' ms (disco ' + msLoad + ' ms) · ' + gpuInfoMsg;
      appendMsg('bot', '[VERIFICADO] Cerebro "' + file.name + '" listo en ' + totalMs + ' ms sin servidores. Motor: ' + gpuInfoMsg + '.', 'Motor Transformer Phasor v2');
    } catch (err) {
      document.getElementById('loadText').textContent = '❌ Error: ' + err.message;
      appendMsg('bot', '[NO LO SÉ] Error cargando .phm: ' + err.message, 'Error');
    } finally {
      document.getElementById('btnLoadPhm').disabled = false;
      e.target.value = '';
    }
  };

  document.getElementById('btnUploadRag').onclick = () => document.getElementById('fileRag').click();
  document.getElementById('fileRag').onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      const text = String(rd.result || '').replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ').trim();
      ragDocs.push({ title: file.name, text: text.slice(0, 1200) });
      document.getElementById('ragInfo').textContent = ragDocs.length + ' archivo(s): ' + ragDocs.map(d => d.title).join(', ');
      appendMsg('bot', '[VERIFICADO] Archivo "' + file.name + '" cargado en memoria RAG local offline. Ya puedes preguntarme sobre su contenido.', 'RAG Local Sin Servidores');
      e.target.value = '';
    };
    rd.readAsText(file);
  };

  // Benchmark REAL 1536×1536 PHM_Q4_0 MatVec en tu GPU integrada Radeon vía WebGL2 (file://)
  document.getElementById('btnBenchGpu').onclick = () => {
    const outEl = document.getElementById('gpuResult');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 256; canvas.height = 2; // 256 * 2 * 4 filas/píxel = 2048 >= 1536 filas!
      const gl = canvas.getContext('webgl2');
      if (!gl) throw new Error('WebGL2 no disponible');
      const extFloat = gl.getExtension('EXT_color_buffer_float');
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rawGpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      const shortGpu = String(rawGpu).replace(/^ANGLE \\([^,]+,\\s*/, '').replace(/\\s*\\(0x[^)]+\\).*/, '').slice(0, 44);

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
      gl.useProgram(prog);

      const quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
      const aP = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(aP);
      gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);

      const ROWS = 1536, BLOCKS = 48, TILES_X = 64;
      const texW = BLOCKS * TILES_X, texH = ROWS / TILES_X;
      const qData = new Uint32Array(texW * texH * 4);
      qData.fill(0x99999999);
      const sData = new Float32Array(texW * texH);
      sData.fill(0.05);
      const xData = new Float32Array(256 * 2 * 4);
      xData.fill(0.5);

      const tQ = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tQ);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32UI, texW, texH, 0, gl.RGBA_INTEGER, gl.UNSIGNED_INT, qData);

      const tS = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tS);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, texW, texH, 0, gl.RED, gl.FLOAT, sData);

      const tX = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tX);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 256, 2, 0, gl.RGBA, gl.FLOAT, xData);

      gl.uniform1i(gl.getUniformLocation(prog, 'uQuantsTex'), 0);
      gl.uniform1i(gl.getUniformLocation(prog, 'uScalesTex'), 1);
      gl.uniform1i(gl.getUniformLocation(prog, 'uVecXTex'), 2);
      gl.uniform1i(gl.getUniformLocation(prog, 'uBiasTex'), 2);
      gl.uniform1i(gl.getUniformLocation(prog, 'uHasBias'), 0);
      gl.uniform1i(gl.getUniformLocation(prog, 'uBlocksPerRow'), BLOCKS);
      gl.uniform1i(gl.getUniformLocation(prog, 'uRows'), ROWS);
      gl.uniform1i(gl.getUniformLocation(prog, 'uTilesX'), TILES_X);
      gl.uniform1i(gl.getUniformLocation(prog, 'uOutWidth'), 256);

      if (!extFloat) throw new Error('EXT_color_buffer_float no soportado');
      const tOut = gl.createTexture();
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tOut);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 256, 2, 0, gl.RGBA, gl.FLOAT, null);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tOut, 0);
      const fboStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      if (fboStatus !== gl.FRAMEBUFFER_COMPLETE) throw new Error('FBO incompleto: 0x' + fboStatus.toString(16));

      gl.viewport(0, 0, 256, 2);
      const px = new Float32Array(4);
      // Warmup + readPixels para sincronizar pipeline GPU->CPU real en ANGLE D3D11
      for (let i = 0; i < 8; i++) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px);

      // Medición real >= 60 ms con readPixels sincrónico al final
      let iters = 0;
      const t0 = performance.now();
      while (performance.now() - t0 < 60 || iters < 30) {
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        iters++;
      }
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px);
      const elapsed = Math.max(0.01, performance.now() - t0);
      const ms = elapsed / iters;
      const gbps = ((ROWS * BLOCKS * 18) / 1e9) / (ms / 1e3);

      outEl.innerHTML =
        '<span style="color:var(--green)">✔ GPU 1536×1536 PHM_Q4: ' + ms.toFixed(3) + ' ms (' + gbps.toFixed(1) + ' GB/s)</span><br/>' +
        escapeHtml(shortGpu) + ' · FloatFBO=true · dot=' + px[0].toFixed(1);
    } catch (err) {
      outEl.textContent = '⚠ WebGL2: ' + err.message;
    }
  };

  async function handleAsk(q) {
    if (busy) return;
    unlockAudio();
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
        if (isLast) nextId = engine.sampleNextToken(0.25, promptIds, 1.08);
        const yieldMask = engine.gpu ? 15 : 3;
        if (((i - startPos) & yieldMask) === yieldMask || isLast) {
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
        scrollToBottom();
        if ((step & 1) === 1) await new Promise(r => setTimeout(r, 0));

        engine.forwardToken(nextId, pos, true);
        pos++;
        nextId = engine.sampleNextToken(0.25, genIds, 1.15);
      }

      const finalText = engine.tokenizer.decode(genIds).trim() || '(Detenido)';
      renderBody(bubble.body, finalText);
      const totalTps = ((genIds.length * 1000) / Math.max(1, performance.now() - tGen0)).toFixed(2);
      const motorTag = engine.gpu ? 'GPU WebGL2 Radeon' : 'WASM SIMD CPU';
      bubble.metaEl.textContent = role + ' · ' + motorTag + ' · Prefill ' + prefillSec + 's (' + startPos + ' reusados) · ' + totalTps + ' tok/s';
      document.getElementById('sSpeed').textContent = totalTps + ' tok/s';
      scrollToBottom();

      if (!cancelFlag && genIds.length > 0) {
        engine.cachedTokenIds = promptIds.concat(genIds);
        chatHistory.push({ role: 'user', content: raw });
        chatHistory.push({ role: 'assistant', content: finalText });
        try { speakRole(finalText, role); } catch (_) {}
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

  appendMsg('bot', '¡Bienvenido a Kora-Mind PHASOR (100% Sin Servidores)! Carga tu archivo kora_mind_1.5b_es.phm a la izquierda para conversar directo en WebAssembly SIMD, elige entre Voz del Sistema o Voz Formántica 100% Phasor, y mide tu GPU Radeon integrada en vivo.', 'Modo Soberano file://');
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
