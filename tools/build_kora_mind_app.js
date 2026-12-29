'use strict';

// ============================================================================
// TOOLS/BUILD_KORA_MIND_APP.JS — Estudio Local Interactivo de Kora-Mind (Fase 9/10+)
// Genera dist/kora_mind_studio.html (1 solo archivo offline + conexión automática
// al servidor neuronal local ai/kora_server.js con Qwen2.5-1.5B GGUF).
//
// Capacidades:
//   1. Conversación fluida multi-turno en 5 roles cotidianos (Amigo, Hermano,
//      Hija, Turista, Científico) con motor GGUF local cuando kora_server.js corre,
//      y fallback 100% offline con Corteza Matemática Chebyshev + Calibrador KAN.
//   2. Carga instantánea de Archivos (.txt, .md, .csv, .json, .html, .ph) y
//      URLs (con autorización explícita de red) en memoria RAG local.
//   3. Voz automática multi-tono por rol + Barge-In (interrupción instantánea).
//   4. Entrenamiento reanudable por bloques (KAN) + Checkpoints JSON + Export JSONL.
// ============================================================================

const fs = require('fs');
const path = require('path');

function buildKoraMindStudio(outputPath) {
  const contSrc = fs.readFileSync(path.join(__dirname, '../compiler/continuous_engine.js'), 'utf8')
    .replace(/'use strict';/, '')
    .replace(/module\.exports\s*=\s*\{[\s\S]*?\};/, '');

  const aiSrc = fs.readFileSync(path.join(__dirname, '../compiler/green_ai.js'), 'utf8')
    .replace(/'use strict';/, '')
    .replace(/module\.exports\s*=\s*\{[\s\S]*?\};/, '');

  const pqcSrc = fs.readFileSync(path.join(__dirname, '../compiler/pqc_core.js'), 'utf8')
    .replace(/'use strict';/, '')
    .replace(/module\.exports\s*=\s*\{[\s\S]*?\};/, '');

  const mindSrc = fs.readFileSync(path.join(__dirname, '../ai/kora_mind_engine.js'), 'utf8')
    .replace(/'use strict';/, '')
    .replace(/const\s+fs\s*=\s*require\([^)]+\);/, '')
    .replace(/const\s+path\s*=\s*require\([^)]+\);/, '')
    .replace(/const\s*\{[\s\S]*?\}\s*=\s*require\('\.\.\/compiler\/continuous_engine'\);/, '')
    .replace(/const\s*\{[^}]*\}\s*=\s*require\('\.\.\/compiler\/green_ai'\);/, '')
    .replace(/const\s*\{[^}]*\}\s*=\s*require\('\.\.\/compiler\/pqc_core'\);/, '')
    .replace(/module\.exports\s*=\s*\{[\s\S]*?\};/, '');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kora-Mind Vivo — Conversación Local Fluida, Archivos/URLs y Voces por Rol</title>
  <style>
    :root {
      --bg: #080c13; --panel: #101724; --card: #0c121b; --border: #223044;
      --text: #e6edf3; --muted: #8b949e;
      --cyan: #58a6ff; --green: #3fb950; --purple: #bc8cff; --amber: #f5b841; --red: #f85149;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%;
      background: var(--bg); color: var(--text);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }
    .app { display: grid; grid-template-columns: 370px 1fr; width: 100%; height: 100vh; }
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
    input, textarea, select {
      width: 100%; background: #070b11; color: var(--text); border: 1px solid #2b3c54;
      border-radius: 6px; padding: 7px 8px; font-family: inherit; font-size: 11px; outline: none; margin-bottom: 6px;
    }
    input:focus, textarea:focus, select:focus { border-color: var(--cyan); }
    .row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    button {
      background: #172233; color: var(--text); border: 1px solid #2b3c54;
      border-radius: 6px; padding: 6px 9px; font-family: inherit; font-size: 11px; cursor: pointer;
    }
    button:hover { background: #22344f; border-color: var(--cyan); }
    button:disabled { opacity: 0.5; cursor: wait; }
    button.primary { background: #1f6feb; border-color: #388bfd; color: #fff; font-weight: 700; }
    button.ok { background: #12331f; border-color: var(--green); color: #9df3b3; font-weight: 700; }
    button.danger { background: #3b1419; border-color: var(--red); color: #ffb3b0; font-weight: 700; }
    .stats { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .stat { background: #080c13; border: 1px solid #1b2738; border-radius: 6px; padding: 6px; }
    .stat .k { font-size: 9px; color: var(--muted); text-transform: uppercase; }
    .stat .v { font-size: 11px; font-weight: 700; margin-top: 2px; word-break: break-word; }
    .doc-list { max-height: 110px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; margin-top: 6px; }
    .doc-item {
      display: flex; justify-content: space-between; align-items: center; gap: 6px;
      background: #080c13; border: 1px solid #1b2738; border-radius: 5px; padding: 4px 6px; font-size: 10px;
    }
    .doc-item span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .chat-col { display: grid; grid-template-rows: auto 1fr auto; height: 100vh; }
    .topbar {
      background: var(--panel); border-bottom: 1px solid var(--border); padding: 8px 16px;
      display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 11px;
    }
    .messages { padding: 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
    .msg { max-width: 820px; padding: 10px 13px; border-radius: 10px; font-size: 13px; line-height: 1.55; white-space: pre-wrap; }
    .msg.user { align-self: flex-end; background: #162b4a; border: 1px solid #284b7e; }
    .msg.bot { align-self: flex-start; background: #111926; border: 1px solid var(--border); }
    .msg .meta { font-size: 10px; color: var(--muted); margin-top: 6px; }
    .tag-v { color: var(--green); font-weight: 700; }
    .tag-h { color: var(--cyan); font-weight: 700; }
    .tag-u { color: var(--amber); font-weight: 700; }
    .composer {
      border-top: 1px solid var(--border); background: var(--panel); padding: 12px;
      display: flex; flex-direction: column; gap: 8px;
    }
    .composer-row { display: flex; gap: 8px; }
    .composer-row input { margin-bottom: 0; flex: 1; font-size: 13px; padding: 9px 10px; }
    label.chk { display: flex; align-items: center; gap: 6px; font-size: 11px; cursor: pointer; user-select: none; }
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
      <h1>🕊️🔬 KORA-MIND VIVO</h1>
      <span id="enginePill" class="pill warn">⏳ Detectando cerebro neuronal local...</span>
    </div>

    <div class="card">
      <div class="title">Rol Conversacional &amp; Tono de Voz</div>
      <select id="roleSelect">
        <option value="[ROL: AMIGO]">🤝 Amigo (cercano, sereno y práctico)</option>
        <option value="[ROL: HERMANO]">🫂 Hermano (familiar, sincero y de apoyo)</option>
        <option value="[ROL: HIJA]">💛 Hija (tierno, curioso y agradecido)</option>
        <option value="[ROL: TURISTA]">🧳 Turista / Compañero de Viaje</option>
        <option value="[ROL: CIENTIFICO]">🔬 Científico (rigor y PhasorLang)</option>
      </select>
      <div class="row" style="justify-content:space-between;">
        <label class="chk"><input id="chkVoice" type="checkbox" /> 🔊 Hablar con voz del rol</label>
        <button id="btnStopVoice" class="danger" style="padding:4px 8px;">✋ Callar</button>
      </div>
    </div>

    <div class="card">
      <div class="title">📚 Archivos y URLs (Aprender al Instante)</div>
      <div class="row" style="margin-bottom:6px;">
        <button id="btnUploadDoc" class="ok" style="flex:1">📄 Subir Archivo (.txt, .md, .json, .html)</button>
        <input id="fileDoc" type="file" accept=".txt,.md,.csv,.json,.html,.htm,.ph,.js,.py" style="display:none" />
      </div>
      <input id="urlInput" placeholder="https://ejemplo.com/articulo (requiere tu permiso)" />
      <button id="btnReadUrl" class="primary" style="width:100%">🌐 Autorizar Red y Leer URL</button>
      <div id="docList" class="doc-list"></div>
    </div>

    <div class="card">
      <div class="title">Enseñar Nuevo Dato o Recuerdo</div>
      <input id="learnTopic" placeholder="Tema (ej: mi receta de café, mi viaje)" />
      <textarea id="learnContent" rows="2" placeholder="Hecho comprobado, historia o gusto personal..."></textarea>
      <select id="learnStatus">
        <option value="[VERIFICADO]">[VERIFICADO] (Comprobado / Fuente real)</option>
        <option value="[HIPÓTESIS / CIENCIA EN EVOLUCIÓN]">[HIPÓTESIS / CIENCIA EN EVOLUCIÓN]</option>
      </select>
      <button id="btnLearn" class="ok" style="width:100%">+ Guardar en Memoria Evolutiva</button>
    </div>

    <div class="card">
      <div class="title">Estado &amp; Entrenamiento por Bloques (KAN)</div>
      <div class="stats" style="margin-bottom:8px;">
        <div class="stat"><div class="k">Motor Activo</div><div id="sEngine" class="v" style="color:var(--cyan)">Offline</div></div>
        <div class="stat"><div class="k">Docs / Fragmentos</div><div id="sDocs" class="v" style="color:var(--purple)">0 / 0</div></div>
        <div class="stat"><div class="k">Bloques KAN</div><div id="sBlocks" class="v" style="color:var(--green)">0</div></div>
        <div class="stat"><div class="k">MSE Calibrador</div><div id="sMse" class="v" style="color:var(--amber)">—</div></div>
      </div>
      <div class="row">
        <button id="btnTrainBlock" style="flex:1">▶ +1 Bloque KAN</button>
        <button id="btnSaveCkpt">💾 Guardar</button>
        <button id="btnLoadCkpt">📂 Cargar</button>
        <button id="btnExportJsonl">⬇ JSONL</button>
        <input id="fileCkpt" type="file" accept=".json" style="display:none" />
      </div>
    </div>
  </aside>

  <main class="chat-col">
    <div class="topbar">
      <div id="topStatus">Conversación multi-turno local · Privacidad 100% en tu PC</div>
      <div class="row">
        <button id="btnResetChat">🧹 Nueva Conversación</button>
      </div>
    </div>
    <div id="chatLog" class="messages"></div>
    <div class="composer">
      <div class="row">
        <button data-q="Hola, hoy tuve un día largo. ¿Cómo estás?">💬 Charla Casual</button>
        <button data-q="integral de exp(-x^2) de -2 a 2">📐 Integral Gaussiana</button>
        <button data-q="Me siento tentado a compararme con lo material de otros, ¿qué me aconsejas?">🕊️ Buen Vivir</button>
        <button data-q="¿Cuál será el número ganador de la lotería de mañana?">🚫 Trampa Anti-Alucinación</button>
      </div>
      <div class="composer-row">
        <input id="qInput" placeholder="Escribe con naturalidad (ej: 'hola', 'bien y tú?', 'calcula 25*48' o pregunta sobre tus archivos)..." />
        <button id="btnAsk" class="primary">Enviar</button>
      </div>
    </div>
  </main>
</div>

<script>
(function() {
  'use strict';
${contSrc}
${aiSrc}
${pqcSrc}
${mindSrc}

  const mind = new KoraMindEngine();
  mind.trainCalibratorBlock(50);

  const sessionId = 'ses_' + Date.now().toString(36);
  const API_BASE = (location.protocol === 'http:' || location.protocol === 'https:') ? '' : 'http://127.0.0.1:8765';
  let serverOnline = false;
  let llamaReady = false;
  let activeModelName = '';
  let isBusy = false;

  // Perfiles de voz multi-tono por rol (paso previo al motor neuronal Piper/Kokoro)
  const ROLE_VOICE_PROFILE = {
    '[ROL: AMIGO]':      { pitch: 1.00, rate: 1.02 },
    '[ROL: HERMANO]':    { pitch: 0.80, rate: 0.96 },
    '[ROL: HIJA]':       { pitch: 1.34, rate: 1.08 },
    '[ROL: TURISTA]':    { pitch: 1.10, rate: 1.05 },
    '[ROL: CIENTIFICO]': { pitch: 0.92, rate: 0.95 }
  };

  function speakRole(text, roleKey) {
    if (!document.getElementById('chkVoice').checked) return;
    if (typeof speechSynthesis === 'undefined') return;
    try {
      speechSynthesis.cancel();
      const clean = String(text || '').replace(/\[[^\]]+\]\s*/g, '').trim();
      if (!clean) return;
      const utt = new SpeechSynthesisUtterance(clean);
      const prof = ROLE_VOICE_PROFILE[roleKey] || { pitch: 1.0, rate: 1.0 };
      utt.lang = 'es-ES';
      utt.pitch = prof.pitch;
      utt.rate = prof.rate;
      const voices = speechSynthesis.getVoices() || [];
      const esVoices = voices.filter(v => /^es/i.test(v.lang));
      if (esVoices.length > 0) {
        if (roleKey === '[ROL: HIJA]') {
          utt.voice = esVoices.find(v => /helena|sabina|laura|paloma|female|mujer|monica|paulina/i.test(v.name)) || esVoices[0];
        } else if (roleKey === '[ROL: HERMANO]') {
          utt.voice = esVoices.find(v => /pablo|raul|jorge|diego|male|hombre|alonso/i.test(v.name)) || esVoices[0];
        } else {
          utt.voice = esVoices[0];
        }
      }
      speechSynthesis.speak(utt);
    } catch (_) {}
  }

  document.getElementById('btnStopVoice').onclick = () => {
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  };

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function refreshStats(docsCount, chunksCount) {
    document.getElementById('sBlocks').textContent = mind.trainedBlocks;
    document.getElementById('sMse').textContent = mind.lastBlockMse.toFixed(5);
    if (docsCount !== undefined) {
      document.getElementById('sDocs').textContent = docsCount + ' / ' + chunksCount;
    } else {
      document.getElementById('sDocs').textContent = mind.memories.length + ' mem';
    }
  }

  function appendMsg(kind, text, meta) {
    const log = document.getElementById('chatLog');
    const div = document.createElement('div');
    div.className = 'msg ' + kind;
    const body = document.createElement('div');
    if (text.startsWith('[VERIFICADO]')) {
      body.innerHTML = '<span class="tag-v">[VERIFICADO]</span>' + escapeHtml(text.slice(12));
    } else if (text.startsWith('[HIPÓTESIS / CIENCIA EN EVOLUCIÓN]')) {
      body.innerHTML = '<span class="tag-h">[HIPÓTESIS / CIENCIA EN EVOLUCIÓN]</span>' + escapeHtml(text.slice(34));
    } else if (text.startsWith('[NO LO SÉ]')) {
      body.innerHTML = '<span class="tag-u">[NO LO SÉ]</span>' + escapeHtml(text.slice(10));
    } else {
      body.textContent = text;
    }
    div.appendChild(body);
    if (meta) {
      const m = document.createElement('div');
      m.className = 'meta';
      m.textContent = meta;
      div.appendChild(m);
    }
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }

  async function pollServerStatus() {
    try {
      const r = await fetch(API_BASE + '/api/status', { signal: AbortSignal.timeout(2500) });
      if (!r.ok) throw new Error('offline');
      const j = await r.json();
      serverOnline = true;
      llamaReady = !!j.llamaReady;
      activeModelName = j.modelName || '';
      const pill = document.getElementById('enginePill');
      if (llamaReady) {
        pill.className = 'pill';
        pill.textContent = '🧠 CEREBRO NEURONAL ACTIVO · ' + activeModelName;
        document.getElementById('sEngine').textContent = 'GGUF CPU';
        document.getElementById('topStatus').textContent = 'Conversación fluida multi-turno activa (' + activeModelName + ') · 100% Local en tu CPU';
      } else {
        pill.className = 'pill warn';
        pill.textContent = j.llamaError ? ('⚠ ' + j.llamaError) : '⏳ Cargando modelo neuronal GGUF...';
        document.getElementById('sEngine').textContent = 'Cargando...';
      }
      refreshStats(j.docsCount, j.chunksCount);
      await refreshKnowledgeList();
    } catch (_) {
      serverOnline = false;
      llamaReady = false;
      const pill = document.getElementById('enginePill');
      pill.className = 'pill warn';
      pill.textContent = '⚡ Modo Offline Ligero (abre INICIAR_KORA_MIND.bat para chat neuronal)';
      document.getElementById('sEngine').textContent = 'Offline KAN';
      refreshStats();
    }
  }

  async function refreshKnowledgeList() {
    if (!serverOnline) return;
    try {
      const r = await fetch(API_BASE + '/api/knowledge');
      const j = await r.json();
      const box = document.getElementById('docList');
      box.innerHTML = '';
      (j.docs || []).forEach(d => {
        const item = document.createElement('div');
        item.className = 'doc-item';
        const icon = d.type === 'url' ? '🌐' : (d.type === 'lesson' ? '💡' : '📄');
        item.innerHTML = '<span title="' + escapeHtml(d.source) + '">' + icon + ' ' + escapeHtml(d.title) + ' (' + d.chunks + ' frag.)</span>';
        const del = document.createElement('button');
        del.textContent = '✕';
        del.style.padding = '2px 5px';
        del.onclick = async () => {
          await fetch(API_BASE + '/api/knowledge/' + encodeURIComponent(d.id), { method: 'DELETE' });
          pollServerStatus();
        };
        item.appendChild(del);
        box.appendChild(item);
      });
    } catch (_) {}
  }

  async function handleAsk(q) {
    if (isBusy) return;
    const raw = (q || document.getElementById('qInput').value).trim();
    if (!raw) return;
    const role = document.getElementById('roleSelect').value;
    document.getElementById('qInput').value = '';
    appendMsg('user', raw, role);

    if (serverOnline) {
      isBusy = true;
      document.getElementById('btnAsk').disabled = true;
      const thinking = appendMsg('bot', 'Pensando...', role + ' · Generando en CPU local...');
      try {
        const r = await fetch(API_BASE + '/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: raw, role, sessionId })
        });
        const j = await r.json();
        thinking.remove();
        if (!r.ok) {
          appendMsg('bot', '[NO LO SÉ] Error: ' + (j.error || 'No se pudo responder'), 'Servidor Local');
        } else {
          const speed = j.tokensPerSec ? (' · ' + j.tokensPerSec + ' tok/s') : '';
          appendMsg('bot', j.answer, role + ' · ' + j.source + speed);
          speakRole(j.answer, role);
        }
      } catch (err) {
        thinking.remove();
        appendMsg('bot', '[NO LO SÉ] Se perdió la conexión con el servidor local: ' + err.message, 'Modo Offline');
      } finally {
        isBusy = false;
        document.getElementById('btnAsk').disabled = false;
      }
      return;
    }

    // Modo Offline 100% puro (sin servidor Node): Corteza Matemática + Memoria KAN
    const res = mind.ask(raw);
    const cleanBody = res.answer.replace(/^\[[^\]]+\]\s*/, '');
    const isCasualGreeting = res.source && (res.source.includes('Compañía Cercana') || res.source.includes('Compañero de Viaje'));
    const finalAns = isCasualGreeting ? cleanBody : (res.status + ' ' + cleanBody);
    appendMsg('bot', finalAns, role + ' · Fuente: ' + res.source + ' · Confianza KAN: ' + (res.confidence !== undefined ? res.confidence : 1.0));
    speakRole(finalAns, role);
  }

  document.getElementById('btnAsk').onclick = () => handleAsk();
  document.getElementById('qInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAsk(); });
  document.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => handleAsk(b.dataset.q); });

  document.getElementById('btnResetChat').onclick = async () => {
    document.getElementById('chatLog').innerHTML = '';
    if (serverOnline) {
      await fetch(API_BASE + '/api/reset', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId })
      }).catch(() => {});
    }
    appendMsg('bot', 'Conversación reiniciada. Elige cualquier rol a la izquierda y conversemos con naturalidad.', 'Kora-Mind listo');
  };

  // Subir archivo local (.txt, .md, .csv, .json, .html, .ph...)
  document.getElementById('btnUploadDoc').onclick = () => document.getElementById('fileDoc').click();
  document.getElementById('fileDoc').onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const rd = new FileReader();
    rd.onload = async () => {
      const content = String(rd.result || '');
      if (serverOnline) {
        const r = await fetch(API_BASE + '/api/ingest-file', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, content })
        });
        const j = await r.json();
        if (r.ok) {
          appendMsg('bot', '[VERIFICADO] Leí tu archivo "' + j.doc.title + '" (' + j.doc.chunks + ' fragmentos guardados en memoria local). ¡Ya puedes preguntarme o conversar sobre él!', 'Ingesta de Archivo Local');
          pollServerStatus();
        } else {
          appendMsg('bot', '[NO LO SÉ] No pude procesar ese archivo: ' + j.error, 'Error de ingesta');
        }
      } else {
        mind.learnFact(file.name + ' ' + content.slice(0, 120), content.slice(0, 600), '[VERIFICADO]', 'Archivo: ' + file.name);
        refreshStats();
        appendMsg('bot', '[VERIFICADO] Archivo "' + file.name + '" cargado en la memoria offline.', 'Ingesta Offline');
      }
      e.target.value = '';
    };
    rd.readAsText(file);
  };

  // Leer URL bajo autorización explícita del usuario
  document.getElementById('btnReadUrl').onclick = async () => {
    const url = document.getElementById('urlInput').value.trim();
    if (!url) return;
    if (!serverOnline) {
      appendMsg('bot', '[NO LO SÉ] Para leer URLs externas primero inicia Kora-Mind con INICIAR_KORA_MIND.bat (por seguridad, el archivo offline no abre red por sí solo).', 'Política de Red');
      return;
    }
    document.getElementById('btnReadUrl').disabled = true;
    const note = appendMsg('bot', 'Leyendo URL autorizada: ' + url + ' ...', 'Permiso de red concedido por el usuario');
    try {
      const r = await fetch(API_BASE + '/api/ingest-url', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, userAuthorized: true })
      });
      const j = await r.json();
      note.remove();
      if (r.ok) {
        document.getElementById('urlInput').value = '';
        appendMsg('bot', '[VERIFICADO] Leí la página "' + j.doc.title + '" (' + j.doc.chunks + ' fragmentos). Ahora podemos conversar sobre lo que dice esa web.', 'Ingesta Web Autorizada');
        pollServerStatus();
      } else {
        appendMsg('bot', '[NO LO SÉ] No pude leer esa URL: ' + j.error, 'Ingesta Web');
      }
    } catch (err) {
      note.remove();
      appendMsg('bot', '[NO LO SÉ] Error leyendo URL: ' + err.message, 'Ingesta Web');
    } finally {
      document.getElementById('btnReadUrl').disabled = false;
    }
  };

  document.getElementById('btnTrainBlock').onclick = () => {
    const r = mind.trainCalibratorBlock(40);
    refreshStats();
    appendMsg('bot', '[VERIFICADO] Bloque #' + r.blockNumber + ' entrenado (' + r.totalTrainSteps + ' pasos, MSE=' + r.mse + ').', 'Calibrador KAN');
  };

  document.getElementById('btnLearn').onclick = async () => {
    const topic = document.getElementById('learnTopic').value.trim();
    const content = document.getElementById('learnContent').value.trim();
    const status = document.getElementById('learnStatus').value;
    if (!topic || !content) return;
    const entry = mind.learnFact(topic, content, status, 'Enseñanza del Usuario');
    if (serverOnline) {
      await fetch(API_BASE + '/api/teach', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, content, status })
      }).catch(() => {});
      pollServerStatus();
    }
    document.getElementById('learnTopic').value = '';
    document.getElementById('learnContent').value = '';
    refreshStats();
    appendMsg('bot', '[VERIFICADO] Guardé tu enseñanza ("' + topic + '") en la memoria viva y en tu archivo de entrenamiento JSONL (#' + entry.hashHex + ').', 'Aprendizaje Continuo');
  };

  document.getElementById('btnSaveCkpt').onclick = () => {
    const blob = new Blob([JSON.stringify(mind.exportCheckpointObj(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'kora_mind_checkpoint.json'; a.click();
    URL.revokeObjectURL(url);
  };

  document.getElementById('btnLoadCkpt').onclick = () => document.getElementById('fileCkpt').click();
  document.getElementById('fileCkpt').onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        mind.importCheckpointObj(JSON.parse(rd.result));
        refreshStats();
        appendMsg('bot', '[VERIFICADO] Checkpoint cargado: ' + mind.trainedBlocks + ' bloques y ' + mind.memories.length + ' memorias.', 'Reanudación por Bloques');
      } catch (err) {
        appendMsg('bot', '[NO LO SÉ] Checkpoint inválido: ' + err.message, 'Error');
      }
    };
    rd.readAsText(file);
  };

  document.getElementById('btnExportJsonl').onclick = () => {
    const lines = mind.memories.map(m => JSON.stringify({
      category: 'user_lesson',
      prompt: 'Explícame sobre: ' + m.topic,
      chosen: m.status + ' ' + m.content,
      rejected: 'Voy a suponer una respuesta sin verificar fuentes.'
    }));
    const blob = new Blob([lines.join('\\n') + '\\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'user_lessons.jsonl'; a.click();
    URL.revokeObjectURL(url);
  };

  refreshStats();
  pollServerStatus();
  setInterval(() => { if (!llamaReady) pollServerStatus(); }, 3500);
  appendMsg('bot', '¡Hola! Soy Kora-Mind. Puedes elegir un rol (Amigo, Hermano, Hija, Turista o Científico), subir tus archivos o pegar una URL para conversar sobre ellos, y activar la voz automática por rol. ¿De qué te gustaría hablar hoy?', 'Kora-Mind Vivo');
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
  const out = path.resolve(__dirname, '../dist/kora_mind_studio.html');
  const res = buildKoraMindStudio(out);
  console.log(`✔ Kora-Mind Studio compilado: ${res.outputPath} (${(res.byteLength / 1024).toFixed(1)} KB offline)`);
}

module.exports = { buildKoraMindStudio };
