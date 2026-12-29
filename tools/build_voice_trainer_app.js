'use strict';

// ============================================================================
// TOOLS/BUILD_VOICE_TRAINER_APP.JS — "Escuela de Voz Phasor (.PHV)" (Fase 12)
// Genera dist/phasor_voice_trainer.html (1 solo archivo offline + micrófono en localhost)
//
// Enseña a Kora a hablar como a un niño:
//   - Kora te propone sílabas/palabras del español (o tú escribes cualquiera).
//   - Hablas al micrófono (o subes .wav/.mp3): Kora recorta el silencio, analiza
//     tu onda + tono F0 + espectro de fasores en vivo a 60 FPS, la comprime a
//     ADPCM-4 (~2 KB/sílaba) y la repite al instante.
//   - Prueba frases nuevas con los 5 roles (Amigo, Hermano, Hija, Turista, Científico)
//     usando TD-PSOLA sobre tu propia voz humana aprendida.
//   - Guarda en IndexedDB automático y exporta tu archivo portable `mi_voz.phv`.
// ============================================================================

const fs = require('fs');
const path = require('path');

function buildVoiceTrainerApp(outputPath) {
  const voiceSrc = fs.readFileSync(path.join(__dirname, '../compiler/phasor_voice_engine.js'), 'utf8')
    .replace(/'use strict';/, '')
    .replace(/module\.exports\s*=\s*\{[\s\S]*?\};/, '');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kora-Voz · Escuela de Voz Phasor (.PHV) — Enseña a Hablar Como a un Niño</title>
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
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%;
      background: var(--bg); color: var(--text);
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .app { display: grid; grid-template-columns: 350px 1fr; width: 100%; height: 100vh; overflow: hidden; }
    .sidebar {
      background: var(--panel); border-right: 1px solid var(--border);
      padding: 13px; display: flex; flex-direction: column; gap: 10px; overflow-y: auto; height: 100vh;
    }
    .main {
      padding: 16px 20px; display: flex; flex-direction: column; gap: 12px; overflow-y: auto; height: 100vh; min-width: 0;
    }
    h1 { margin: 0; font-size: 15px; color: var(--cyan); }
    .pill {
      display: inline-block; font-size: 10px; padding: 3px 9px; border-radius: 999px; font-weight: 700;
      border: 1px solid #235334; background: #0e2217; color: var(--green); margin-top: 4px;
    }
    .pill.warn { border-color: #6b4e16; background: #261c08; color: var(--amber); }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 12px; }
    .title { font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700; margin-bottom: 8px; }
    input, select, textarea {
      width: 100%; background: #070b11; color: var(--text); border: 1px solid #2b3c54;
      border-radius: 7px; padding: 8px 10px; font-family: inherit; font-size: 13px; outline: none;
    }
    input:focus, select:focus, textarea:focus { border-color: var(--cyan); }
    .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    button {
      background: #172233; color: var(--text); border: 1px solid #2b3c54;
      border-radius: 8px; padding: 8px 12px; font-family: inherit; font-size: 12px; cursor: pointer;
      white-space: nowrap; transition: background 0.15s, border-color 0.15s, transform 0.08s;
    }
    button:hover { background: #22344f; border-color: var(--cyan); }
    button:active { transform: scale(0.98); }
    button.primary { background: #1f6feb; border-color: #388bfd; color: #fff; font-weight: 600; }
    button.ok { background: #144023; border-color: var(--green); color: #b7f7c9; font-weight: 600; }
    button.rec { background: #6e1a24; border-color: var(--red); color: #fff; font-weight: 700; font-size: 14px; padding: 12px 18px; }
    button.rec.recording { background: #da3633; box-shadow: 0 0 18px rgba(248, 81, 73, 0.55); animation: pulse 1s infinite; }
    @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.78; } }
    .target-box {
      display: flex; flex-direction: column; align-items: center; text-align: center;
      background: radial-gradient(circle at top, #132238 0%, #0b111b 70%);
      border: 1px solid #294162; border-radius: 12px; padding: 16px;
    }
    .target-word { font-size: 46px; font-weight: 800; color: #fff; letter-spacing: 1px; margin: 4px 0; }
    .target-hint { font-size: 13px; color: var(--muted); margin-bottom: 12px; }
    canvas#waveCanvas {
      width: 100%; height: 150px; background: #060910; border: 1px solid var(--border); border-radius: 8px; display: block;
    }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .stat { background: #070b11; border: 1px solid #1b2738; border-radius: 7px; padding: 8px; }
    .stat .k { font-size: 9px; color: var(--muted); text-transform: uppercase; font-weight: 700; }
    .stat .v { font-size: 13px; font-weight: 700; margin-top: 2px; font-family: ui-monospace, Consolas, monospace; }
    .bar-bg { width: 100%; height: 7px; background: #070b11; border: 1px solid #223044; border-radius: 99px; overflow: hidden; }
    .bar-fill { height: 100%; width: 0%; background: linear-gradient(90deg, var(--cyan), var(--green)); transition: width 0.25s; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; max-height: 200px; overflow-y: auto; }
    .chip {
      display: inline-flex; align-items: center; gap: 6px;
      background: #122033; border: 1px solid #263f61; border-radius: 999px; padding: 4px 10px;
      font-size: 12px; cursor: pointer;
    }
    .chip:hover { border-color: var(--cyan); background: #1a2e4a; }
    .chip .del { color: var(--muted); font-weight: 700; margin-left: 2px; }
    .chip .del:hover { color: var(--red); }
    .plan-box { font-size: 12px; color: var(--cyan); font-family: ui-monospace, Consolas, monospace; margin-top: 6px; min-height: 18px; }
    @media (max-width: 820px) {
      .app { grid-template-columns: 1fr; grid-template-rows: auto 1fr; height: auto; overflow: visible; }
      .sidebar, .main { height: auto; }
      .stats { grid-template-columns: 1fr 1fr; }
    }
  </style>
</head>
<body>
<div class="app">
  <aside class="sidebar">
    <div>
      <h1>🎙️ KORA-VOZ · ESCUELA PHASOR (.PHV)</h1>
      <span id="micPill" class="pill warn">⏳ Verificando acceso al micrófono...</span>
    </div>

    <div class="card">
      <div class="title">Progreso de Aprendizaje (Como a un Niño)</div>
      <div class="row" style="justify-content:space-between;font-size:12px;margin-bottom:5px;">
        <span id="progLabel">0 / 48 base aprendidas</span>
        <span id="progPct" class="mono" style="color:var(--green)">0%</span>
      </div>
      <div class="bar-bg"><div id="progBar" class="bar-fill"></div></div>
      <div style="font-size:11px;color:var(--muted);margin-top:7px;line-height:1.45;">
        Empieza enseñándole las <strong>5 vocales</strong> y <strong>5 palabras</strong> (<code class="mono">hola, amigo, bien, gracias, kora</code>). ¡Con solo 10 grabaciones ya te hablará con tu propia voz!
      </div>
    </div>

    <div class="card">
      <div class="title">Base de Voz Portable (.PHV)</div>
      <div class="row">
        <button id="btnExportPhv" class="ok" style="flex:1">💾 Guardar mi_voz.phv</button>
        <button id="btnImportPhv" style="flex:1">📂 Cargar .phv</button>
        <input id="filePhv" type="file" accept=".phv" style="display:none" />
      </div>
      <div id="bankMeta" class="mono" style="font-size:11px;color:var(--muted);margin-top:6px;">
        0 unidades · 0.0 KB (ADPCM-4) · Autoguardado local activo
      </div>
    </div>

    <div class="card" style="flex:1;display:flex;flex-direction:column;">
      <div class="title">Vocabulario Aprendido por Kora (Clic para oír)</div>
      <div id="learnedChips" class="chips">
        <span style="font-size:12px;color:var(--muted)">Aún no ha aprendido palabras. ¡Graba la primera!</span>
      </div>
    </div>
  </aside>

  <main class="main">
    <section class="target-box">
      <div style="font-size:11px;color:var(--cyan);text-transform:uppercase;font-weight:700;letter-spacing:0.6px;" id="levelBadge">
        NIVEL 1 · KORA QUIERE APRENDER ESTA ONDA
      </div>
      <div id="targetWord" class="target-word">hola</div>
      <div id="targetHint" class="target-hint">Saluda natural y claro al micrófono: "hola"</div>

      <div class="row" style="justify-content:center;margin-bottom:10px;">
        <button id="btnPrev">◀ Anterior</button>
        <button id="btnRecord" class="rec">🎙️ Hablar a Kora (Grabar)</button>
        <button id="btnReplay" disabled>🔊 Repetir</button>
        <button id="btnNext">Siguiente ▶</button>
      </div>

      <div class="row" style="width:100%;max-width:620px;justify-content:center;margin-bottom:8px;">
        <input id="customWord" placeholder="Escribe 1 o varias separadas por coma (ej: mamá, papá, corazón, sí, ñ)..." style="flex:1;min-width:240px;" />
        <button id="btnSetCustom" class="primary">Fijar / Encolar</button>
        <button id="btnUploadWav" title="Enseñar desde un archivo de audio .wav/.mp3">📎 Audio</button>
        <input id="fileWav" type="file" accept="audio/*" style="display:none" />
      </div>
      <div class="row" style="justify-content:center;">
        <span style="font-size:11px;color:var(--muted);">Atajos tónicos &amp; pausas:</span>
        <button data-quick="á" style="padding:4px 8px;">á</button>
        <button data-quick="é" style="padding:4px 8px;">é</button>
        <button data-quick="í" style="padding:4px 8px;">í</button>
        <button data-quick="ó" style="padding:4px 8px;">ó</button>
        <button data-quick="ú" style="padding:4px 8px;">ú</button>
        <button data-quick="ña" style="padding:4px 8px;">ña</button>
        <button data-quick="," style="padding:4px 8px;">Pausa ( , )</button>
      </div>
      <div id="queueStatus" class="mono" style="font-size:11px;color:var(--amber);margin-top:6px;min-height:14px;"></div>
    </section>

    <section class="card">
      <div class="row" style="justify-content:space-between;margin-bottom:6px;">
        <div class="title" style="margin:0;">Osciloscopio de Onda Real &amp; Espectro de Fasores (60 FPS)</div>
        <div id="recStatus" class="mono" style="font-size:11px;color:var(--muted)">Listo para escuchar</div>
      </div>
      <canvas id="waveCanvas" width="900" height="150"></canvas>
      <div class="stats" style="margin-top:8px;">
        <div class="stat"><div class="k">Tono Fundamental F0</div><div id="stF0" class="v" style="color:var(--cyan)">— Hz</div></div>
        <div class="stat"><div class="k">Duración Recortada</div><div id="stDur" class="v" style="color:var(--green)">— ms</div></div>
        <div class="stat"><div class="k">Peso ADPCM-4</div><div id="stBytes" class="v" style="color:var(--purple)">— KB</div></div>
        <div class="stat"><div class="k">Centroide Fasor</div><div id="stCent" class="v" style="color:var(--amber)">—</div></div>
      </div>
    </section>

    <section class="card">
      <div class="title">Probar Frases Nuevas con Tu Voz Aprendida + Modulación de 5 Roles (TD-PSOLA)</div>
      <div class="row" style="margin-bottom:8px;">
        <input id="phraseInput" value="hola amigo, ¿cómo estás? mamá, gracias." placeholder="Prueba acentos (á,é,í,ó,ú), comas (,) y preguntas (¿?)..." style="flex:1;" />
        <select id="roleVoiceSelect" style="width:220px;">
          <option value="amigo">🤝 Amigo (Tu voz 1.00×)</option>
          <option value="hermano">🫂 Hermano (Grave 0.84×)</option>
          <option value="hija">💛 Hija (Aguda alegre 1.32×)</option>
          <option value="turista">🧳 Turista (Entusiasta 1.08×)</option>
          <option value="cientifico">🔬 Científico (Pausado 0.93×)</option>
        </select>
        <button id="btnSpeakPhrase" class="primary">🔊 Hacer Hablar a Kora</button>
      </div>
      <div id="planBox" class="plan-box">Descomposición fonética aparecerá aquí...</div>
    </section>
  </main>
</div>

<script>
(function() {
  'use strict';
${voiceSrc}

  const ROLE_MOD = {
    amigo:      { pitch: 1.00, rate: 1.00 },
    hermano:    { pitch: 0.84, rate: 0.94 },
    hija:       { pitch: 1.32, rate: 1.06 },
    turista:    { pitch: 1.08, rate: 1.04 },
    cientifico: { pitch: 0.93, rate: 0.94 }
  };

  const bank = new PhasorVoiceBank(16000);
  let curIdx = 0;
  let activeKey = VOICE_CURRICULUM[0].key;
  let customQueue = [];
  let audioCtx = null;
  let micStream = null;
  let isRecording = false;
  let recChunks = [];
  let recProcessor = null;
  let recSource = null;
  let liveAnalyser = null;
  let liveTimeBuf = new Float32Array(512);
  let liveFreqBuf = new Uint8Array(128);
  let lastPcm = null;
  let lastSpec16 = null;

  // ---- Persistencia Automática Local en IndexedDB (apaga el PC sin perder tu voz!) ----
  function openVoiceDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('KoraPhasorVoiceDB', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('banks');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveBankToIDB() {
    try {
      const db = await openVoiceDB();
      const ab = bank.exportPhvBuffer();
      const tx = db.transaction('banks', 'readwrite');
      tx.objectStore('banks').put(ab, 'default_phv');
    } catch (_) {}
  }

  async function loadBankFromIDB() {
    try {
      const db = await openVoiceDB();
      return await new Promise((resolve) => {
        const tx = db.transaction('banks', 'readonly');
        const req = tx.objectStore('banks').get('default_phv');
        req.onsuccess = () => {
          if (req.result && req.result.byteLength > 16) {
            bank.importPhvBuffer(req.result);
            resolve(true);
          } else resolve(false);
        };
        req.onerror = () => resolve(false);
      });
    } catch (_) { return false; }
  }

  function ensureAudioCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx && AC) audioCtx = new AC();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playPcm(pcm, sampleRate = 16000) {
    if (!pcm || pcm.length < 32) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const buf = ctx.createBuffer(1, pcm.length, sampleRate);
    buf.getChannelData(0).set(pcm);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start();
  }

  // ---- Visualizador 60 FPS: Onda Real + Barras de Espectro de Fasores ----
  const canvas = document.getElementById('waveCanvas');
  const g2d = canvas.getContext('2d');

  function drawStaticAnalysis(pcm, spec16) {
    const W = canvas.width, H = canvas.height;
    g2d.fillStyle = '#060910';
    g2d.fillRect(0, 0, W, H);
    // Línea media
    g2d.strokeStyle = '#1b2738';
    g2d.beginPath(); g2d.moveTo(0, H / 2); g2d.lineTo(W, H / 2); g2d.stroke();

    // Espectro de fasores (16 bandas a la derecha)
    if (spec16 && spec16.length) {
      const specX = Math.floor(W * 0.64);
      const specW = W - specX - 12;
      const bw = specW / spec16.length;
      for (let i = 0; i < spec16.length; i++) {
        const h = Math.min(H - 20, spec16[i] * H * 6.5);
        g2d.fillStyle = 'rgba(188, 140, 255, 0.55)';
        g2d.fillRect(specX + i * bw + 2, H - 10 - h, Math.max(3, bw - 4), h);
      }
      g2d.fillStyle = '#8b949e';
      g2d.font = '11px ui-monospace, Consolas, monospace';
      g2d.fillText('Espectro de Fasores |X(f)|', specX, 16);
    }

    // Onda temporal recortada (izquierda)
    if (pcm && pcm.length > 0) {
      const waveW = Math.floor(W * 0.60);
      g2d.strokeStyle = '#3fb950';
      g2d.lineWidth = 1.6;
      g2d.beginPath();
      const step = Math.max(1, pcm.length / waveW);
      for (let x = 0; x < waveW; x++) {
        const idx = Math.min(pcm.length - 1, Math.floor(x * step));
        const y = (H / 2) - pcm[idx] * (H * 0.42);
        if (x === 0) g2d.moveTo(x + 8, y); else g2d.lineTo(x + 8, y);
      }
      g2d.stroke();
      g2d.fillStyle = '#8b949e';
      g2d.font = '11px ui-monospace, Consolas, monospace';
      g2d.fillText('Onda Aprendida (16 kHz · VAD recortado)', 10, 16);
    }
  }

  function renderLiveMicLoop() {
    if (!isRecording || !liveAnalyser) return;
    liveAnalyser.getFloatTimeDomainData(liveTimeBuf);
    liveAnalyser.getByteFrequencyData(liveFreqBuf);

    const W = canvas.width, H = canvas.height;
    g2d.fillStyle = '#060910';
    g2d.fillRect(0, 0, W, H);

    // Barras FFT en vivo
    const specX = Math.floor(W * 0.64);
    const specW = W - specX - 12;
    const bands = 24;
    const bw = specW / bands;
    for (let i = 0; i < bands; i++) {
      const val = liveFreqBuf[i * 2] / 255;
      const h = val * (H - 22);
      g2d.fillStyle = 'rgba(88, 166, 255, 0.72)';
      g2d.fillRect(specX + i * bw + 1, H - 10 - h, Math.max(3, bw - 3), h);
    }

    // Onda en vivo
    const waveW = Math.floor(W * 0.60);
    g2d.strokeStyle = '#f85149';
    g2d.lineWidth = 2;
    g2d.beginPath();
    for (let x = 0; x < waveW; x++) {
      const idx = Math.floor((x / waveW) * liveTimeBuf.length);
      const y = (H / 2) - liveTimeBuf[idx] * (H * 0.46);
      if (x === 0) g2d.moveTo(x + 8, y); else g2d.lineTo(x + 8, y);
    }
    g2d.stroke();

    requestAnimationFrame(renderLiveMicLoop);
  }

  function refreshUI() {
    const item = VOICE_CURRICULUM[curIdx];
    const isCustom = !item || item.key !== activeKey;
    document.getElementById('targetWord').textContent = activeKey;
    document.getElementById('levelBadge').textContent = isCustom
      ? 'PALABRA LIBRE · ENSEÑANZA PERSONALIZADA'
      : ('NIVEL ' + item.level + ' · KORA QUIERE APRENDER (' + (curIdx + 1) + '/' + VOICE_CURRICULUM.length + ')');
    document.getElementById('targetHint').textContent = isCustom
      ? ('Pronuncia con naturalidad: "' + activeKey + '"')
      : item.hint;

    const existing = bank.units.get(activeKey);
    document.getElementById('btnReplay').disabled = !existing;
    if (existing) {
      document.getElementById('stF0').textContent = existing.f0Hz + ' Hz';
      document.getElementById('stDur').textContent = existing.durationMs + ' ms';
      document.getElementById('stBytes').textContent = (existing.adpcmU8.length / 1024).toFixed(2) + ' KB';
      document.getElementById('stCent').textContent = existing.centroid.toFixed(3);
      lastPcm = bank.decodeUnitPcm(existing);
      lastSpec16 = existing.spectrum16;
      drawStaticAnalysis(lastPcm, lastSpec16);
    }

    // Progreso currículum
    let doneBase = 0;
    for (const c of VOICE_CURRICULUM) if (bank.units.has(c.key)) doneBase++;
    const pct = Math.round((doneBase / VOICE_CURRICULUM.length) * 100);
    document.getElementById('progLabel').textContent = doneBase + ' / ' + VOICE_CURRICULUM.length + ' base aprendidas';
    document.getElementById('progPct').textContent = pct + '%';
    document.getElementById('progBar').style.width = pct + '%';

    let totalAdpcmBytes = 0;
    for (const u of bank.units.values()) totalAdpcmBytes += u.adpcmU8.length;
    document.getElementById('bankMeta').textContent =
      bank.units.size + ' unidades · ' + (totalAdpcmBytes / 1024).toFixed(1) + ' KB (ADPCM-4) · Autoguardado IDB';

    const box = document.getElementById('learnedChips');
    box.innerHTML = '';
    if (bank.units.size === 0) {
      box.innerHTML = '<span style="font-size:12px;color:var(--muted)">Aún no ha aprendido palabras. ¡Graba la primera!</span>';
    } else {
      for (const u of bank.units.values()) {
        const chip = document.createElement('span');
        chip.className = 'chip';
        chip.innerHTML = '<span>🔊 ' + u.key + '</span><span class="mono" style="font-size:10px;color:var(--muted)">' + u.f0Hz + 'Hz</span>';
        chip.onclick = (ev) => {
          if (ev.target.classList.contains('del')) return;
          activeKey = u.key;
          refreshUI();
          playPcm(bank.decodeUnitPcm(u), bank.sampleRate);
        };
        const del = document.createElement('span');
        del.className = 'del';
        del.textContent = '×';
        del.title = 'Borrar para regrabar';
        del.onclick = () => {
          bank.units.delete(u.key);
          saveBankToIDB();
          refreshUI();
        };
        chip.appendChild(del);
        box.appendChild(chip);
      }
    }
    document.getElementById('queueStatus').textContent =
      customQueue.length > 0 ? ('Cola personalizada pendiente (' + customQueue.length + '): ' + customQueue.join(', ')) : '';
  }

  function advanceToNextUnlearned() {
    if (customQueue.length > 0) {
      activeKey = customQueue.shift();
      refreshUI();
      return;
    }
    for (let i = curIdx + 1; i < VOICE_CURRICULUM.length; i++) {
      if (!bank.units.has(VOICE_CURRICULUM[i].key)) {
        curIdx = i; activeKey = VOICE_CURRICULUM[i].key; refreshUI(); return;
      }
    }
    curIdx = (curIdx + 1) % VOICE_CURRICULUM.length;
    activeKey = VOICE_CURRICULUM[curIdx].key;
    refreshUI();
  }

  // ---- Grabación Real del Micrófono ----
  async function startRecording() {
    const ctx = ensureAudioCtx();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      document.getElementById('recStatus').textContent = '⚠ Abre en http://localhost:8767 para usar micrófono (o sube un archivo de audio 📎).';
      return;
    }
    try {
      if (!micStream) {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
        });
      }
      document.getElementById('micPill').className = 'pill';
      document.getElementById('micPill').textContent = '🎙️ Micrófono Activo (16 kHz ADPCM-4)';

      recChunks = [];
      recSource = ctx.createMediaStreamSource(micStream);
      liveAnalyser = ctx.createAnalyser();
      liveAnalyser.fftSize = 512;
      recProcessor = ctx.createScriptProcessor(2048, 1, 1);
      recProcessor.onaudioprocess = (ev) => {
        if (!isRecording) return;
        const ch = ev.inputBuffer.getChannelData(0);
        recChunks.push(new Float32Array(ch));
      };
      recSource.connect(liveAnalyser);
      liveAnalyser.connect(recProcessor);
      recProcessor.connect(ctx.destination);

      isRecording = true;
      const btn = document.getElementById('btnRecord');
      btn.classList.add('recording');
      btn.textContent = '⏹ Detener y Enseñar "' + activeKey + '"';
      document.getElementById('recStatus').textContent = '🔴 Escuchando tu voz... pronuncia "' + activeKey + '" y pulsa Detener';
      renderLiveMicLoop();
    } catch (err) {
      document.getElementById('recStatus').textContent = '❌ Micrófono denegado: ' + err.message;
    }
  }

  function stopRecordingAndLearn() {
    if (!isRecording) return;
    isRecording = false;
    const btn = document.getElementById('btnRecord');
    btn.classList.remove('recording');
    btn.textContent = '🎙️ Hablar a Kora (Grabar)';

    try { recProcessor.disconnect(); liveAnalyser.disconnect(); recSource.disconnect(); } catch (_) {}

    let totalLen = 0;
    for (const c of recChunks) totalLen += c.length;
    const merged = new Float32Array(totalLen);
    let off = 0;
    for (const c of recChunks) { merged.set(c, off); off += c.length; }

    try {
      const unit = bank.learnUnit(activeKey, merged, audioCtx.sampleRate);
      saveBankToIDB();
      refreshUI();
      document.getElementById('recStatus').textContent =
        '✅ ¡Kora aprendió "' + unit.key + '"! (F0=' + unit.f0Hz + ' Hz, ' + unit.durationMs + ' ms, ' + (unit.adpcmU8.length / 1024).toFixed(2) + ' KB) — Repitiendo...';
      // Kora repite lo que acaba de aprender como un niño!
      playPcm(bank.decodeUnitPcm(unit), bank.sampleRate);
    } catch (err) {
      document.getElementById('recStatus').textContent = '⚠ ' + err.message;
    }
  }

  document.getElementById('btnRecord').onclick = () => {
    if (isRecording) stopRecordingAndLearn(); else startRecording();
  };
  document.getElementById('btnReplay').onclick = () => {
    const u = bank.units.get(activeKey);
    if (u) playPcm(bank.decodeUnitPcm(u), bank.sampleRate);
  };
  document.getElementById('btnPrev').onclick = () => {
    curIdx = (curIdx - 1 + VOICE_CURRICULUM.length) % VOICE_CURRICULUM.length;
    activeKey = VOICE_CURRICULUM[curIdx].key;
    refreshUI();
  };
  document.getElementById('btnNext').onclick = advanceToNextUnlearned;

  document.getElementById('btnSetCustom').onclick = () => {
    const raw = document.getElementById('customWord').value.trim();
    if (!raw) return;
    // Si solo escribió ",", entrenar pausa de coma; si escribió varias separadas por coma, encolarlas!
    if (raw === ',') {
      activeKey = ',';
      document.getElementById('customWord').value = '';
      refreshUI();
      return;
    }
    const list = raw.split(',').map(s => normalizeSpanishWord(s, true)).filter(Boolean);
    if (list.length === 0) return;
    activeKey = list[0];
    if (list.length > 1) customQueue = list.slice(1).concat(customQueue);
    document.getElementById('customWord').value = '';
    refreshUI();
  };
  document.getElementById('customWord').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('btnSetCustom').click();
  });
  document.querySelectorAll('[data-quick]').forEach(btn => {
    btn.onclick = () => {
      activeKey = btn.dataset.quick;
      refreshUI();
    };
  });

  // Enseñar desde archivo .wav/.mp3 (funciona incluso en file://!)
  document.getElementById('btnUploadWav').onclick = () => document.getElementById('fileWav').click();
  document.getElementById('fileWav').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const ctx = ensureAudioCtx();
      const ab = await f.arrayBuffer();
      const decoded = await ctx.decodeAudioData(ab);
      const unit = bank.learnUnit(activeKey, decoded.getChannelData(0), decoded.sampleRate);
      saveBankToIDB();
      refreshUI();
      document.getElementById('recStatus').textContent = '✅ Aprendido "' + unit.key + '" desde archivo (' + unit.f0Hz + ' Hz, ' + unit.durationMs + ' ms)';
      playPcm(bank.decodeUnitPcm(unit), bank.sampleRate);
    } catch (err) {
      document.getElementById('recStatus').textContent = '❌ Error leyendo audio: ' + err.message;
    }
    e.target.value = '';
  };

  // Probar frases nuevas con los 5 roles (TD-PSOLA)
  document.getElementById('btnSpeakPhrase').onclick = () => {
    if (bank.units.size === 0) {
      document.getElementById('planBox').textContent = '⚠ Primero enséñale al menos algunas vocales o palabras arriba (ej: hola, amigo, a, e, i, o, u).';
      return;
    }
    const phrase = document.getElementById('phraseInput').value.trim();
    const role = document.getElementById('roleVoiceSelect').value;
    const mod = ROLE_MOD[role] || ROLE_MOD.amigo;
    const res = bank.synthesizeSentence(phrase, { pitchFactor: mod.pitch, rateFactor: mod.rate });
    if (res.pcm.length === 0) {
      document.getElementById('planBox').textContent = '⚠ No encontré unidades aprendidas para esa frase. Enséñale más vocales o sílabas.';
      return;
    }
    document.getElementById('planBox').textContent =
      '🔊 Plan fonético (' + role + ', pitch ' + mod.pitch + '×, ' + res.durationMs + ' ms): ' + res.plan.join('  ');
    drawStaticAnalysis(res.pcm, lastSpec16);
    playPcm(res.pcm, res.sampleRate);
  };

  // Exportar / Importar archivo soberano .PHV
  document.getElementById('btnExportPhv').onclick = () => {
    if (bank.units.size === 0) return;
    const ab = bank.exportPhvBuffer();
    const blob = new Blob([ab], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'mi_voz.phv'; a.click();
    URL.revokeObjectURL(url);
  };
  document.getElementById('btnImportPhv').onclick = () => document.getElementById('filePhv').click();
  document.getElementById('filePhv').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const info = bank.importPhvBuffer(await f.arrayBuffer());
      saveBankToIDB();
      refreshUI();
      document.getElementById('recStatus').textContent = '✅ Cargado "' + f.name + '" (' + info.count + ' unidades, ' + (info.bytes / 1024).toFixed(1) + ' KB)';
    } catch (err) {
      document.getElementById('recStatus').textContent = '❌ ' + err.message;
    }
    e.target.value = '';
  };

  // Verificar si estamos en contexto seguro para micrófono
  const micOk = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const pill = document.getElementById('micPill');
  if (micOk) {
    pill.className = 'pill';
    pill.textContent = '🎙️ Micrófono Listo (100% Local)';
  } else {
    pill.className = 'pill warn';
    pill.textContent = '⚠ Usa http://localhost:8767 para micrófono (o 📎 Audio)';
  }

  loadBankFromIDB().then(() => {
    // Empezar en la primera palabra/sílaba del currículum aún no aprendida
    for (let i = 0; i < VOICE_CURRICULUM.length; i++) {
      if (!bank.units.has(VOICE_CURRICULUM[i].key)) {
        curIdx = i; activeKey = VOICE_CURRICULUM[i].key; break;
      }
    }
    refreshUI();
    drawStaticAnalysis(lastPcm, lastSpec16);
  });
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
  const out = path.resolve(__dirname, '../dist/phasor_voice_trainer.html');
  const res = buildVoiceTrainerApp(out);
  console.log(`✔ Escuela de Voz Phasor (.PHV) compilada: ${res.outputPath} (${(res.byteLength / 1024).toFixed(1)} KB)`);
}

module.exports = { buildVoiceTrainerApp };
