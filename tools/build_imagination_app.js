'use strict';

// ============================================================================
// TOOLS/BUILD_IMAGINATION_APP.JS — Compilador de Phasor Imagination Studio (.PHI)
// Genera dist/phasor_imagination_studio.html (100% standalone file://, 0 servidores).
// Convierte cualquier texto, guión o documento OCR en escenas 3D continuas PBR
// a 60 FPS en GPU, con narración sincronizada (.phv / voz), fotos 1080p PNG,
// grabación WebM y exportación soberana `.phi` (~1 KB).
// ============================================================================

const fs = require('fs');
const path = require('path');

function buildImaginationApp() {
  const rootDir = path.resolve(__dirname, '..');
  const distDir = path.join(rootDir, 'dist');
  if (!fs.existsSync(distDir)) fs.mkdirSync(distDir, { recursive: true });

  const imagSrc = fs.readFileSync(path.join(rootDir, 'compiler', 'phasor_imagination_engine.js'), 'utf8')
    .replace(/^'use strict';\s*/m, '')
    .replace(/if\s*\(typeof module\s*!==\s*'undefined'[\s\S]*$/m, '')
    .replace(/module\.exports\s*=[\s\S]*$/m, '');

  const voiceSrc = fs.readFileSync(path.join(rootDir, 'compiler', 'phasor_voice_engine.js'), 'utf8')
    .replace(/^'use strict';\s*/m, '')
    .replace(/if\s*\(typeof module\s*!==\s*'undefined'[\s\S]*$/m, '')
    .replace(/module\.exports\s*=[\s\S]*$/m, '');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Phasor Imaginación (.PHI) — Texto a Imagen HD y Video 3D Continuo en GPU</title>
<style>
  :root {
    --bg: #080c14;
    --panel: #101724;
    --card: #151f30;
    --border: #25344d;
    --text: #e8eef8;
    --muted: #93a4be;
    --accent: #38bdf8;
    --accent2: #a78bfa;
    --ok: #34d399;
    --warn: #fbbf24;
    --danger: #f87171;
  }
  * { box-sizing: border-box; scrollbar-width: thin; scrollbar-color: #334155 #080c14; }
  ::-webkit-scrollbar { width: 7px; height: 7px; }
  ::-webkit-scrollbar-track { background: #080c14; }
  ::-webkit-scrollbar-thumb { background: #334155; border-radius: 6px; }
  html, body {
    margin: 0; padding: 0; height: 100%; background: var(--bg); color: var(--text);
    font-family: 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif;
  }
  .app { display: grid; grid-template-columns: 350px 1fr; height: 100vh; overflow: hidden; }
  @media (max-width: 860px) {
    .app { grid-template-columns: 1fr; height: auto; overflow: auto; }
    .sidebar { border-right: none; border-bottom: 1px solid var(--border); }
  }
  .sidebar {
    background: var(--panel); border-right: 1px solid var(--border);
    padding: 13px; overflow-y: auto; display: flex; flex-direction: column; gap: 11px;
  }
  .brand { font-size: 15px; font-weight: 800; color: var(--accent); letter-spacing: 0.3px; }
  .badge {
    display: inline-block; margin-top: 5px; font-size: 11px; padding: 3px 9px; border-radius: 999px;
    background: rgba(52,211,153,0.14); color: var(--ok); border: 1px solid rgba(52,211,153,0.35); font-weight: 600;
  }
  .section {
    background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 10px;
    display: flex; flex-direction: column; gap: 7px;
  }
  .section h3 { margin: 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.7px; color: var(--muted); }
  textarea#storyInput {
    width: 100%; min-height: 122px; resize: vertical; background: #0a101b; color: var(--text);
    border: 1px solid var(--border); border-radius: 8px; padding: 9px;
    font-family: 'Segoe UI', system-ui, sans-serif; font-size: 13px; line-height: 1.45;
  }
  textarea#storyInput:focus { outline: none; border-color: var(--accent); }
  select {
    width: 100%; background: #0a101b; color: var(--text); border: 1px solid var(--border);
    border-radius: 7px; padding: 7px 8px; font-size: 12.5px;
  }
  .btn {
    background: #1e293b; color: var(--text); border: 1px solid #334155; border-radius: 8px;
    padding: 8px 10px; font-size: 12px; font-weight: 600; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    transition: background 0.15s, border-color 0.15s;
  }
  .btn:hover { background: #29364d; border-color: #475569; }
  .btn.primary { background: #0284c7; border-color: #38bdf8; color: #fff; }
  .btn.primary:hover { background: #0369a1; }
  .btn.ok { background: #059669; border-color: #34d399; color: #fff; }
  .btn.ok:hover { background: #047857; }
  .btn.purple { background: #6d28d9; border-color: #a78bfa; color: #fff; }
  .btn.danger { background: #991b1b; border-color: #f87171; color: #fff; }
  .btn.sm { padding: 5px 8px; font-size: 11.5px; }
  .row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .hint { font-size: 11.5px; color: var(--muted); line-height: 1.38; }
  .stat { background: #0b111e; border: 1px solid #1e293b; border-radius: 8px; padding: 6px 8px; }
  .stat .lbl { font-size: 10px; color: var(--muted); text-transform: uppercase; }
  .stat .val { font-size: 13.5px; font-weight: 700; color: var(--accent); margin-top: 2px; font-family: ui-monospace, Consolas, monospace; }
  .stat .val.ok { color: var(--ok); }

  .stage {
    display: grid; grid-template-rows: auto 1fr auto; height: 100vh; min-width: 0; overflow: hidden; background: #04070d;
  }
  @media (max-width: 860px) {
    .stage { height: auto; grid-template-rows: auto 420px auto; }
  }
  .topbar {
    background: #0d1421; border-bottom: 1px solid var(--border); padding: 8px 14px;
    display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  }
  .canvas-box { position: relative; width: 100%; height: 100%; min-width: 0; overflow: hidden; background: #000; }
  canvas#glCanvas { width: 100%; height: 100%; display: block; cursor: grab; }
  canvas#glCanvas:active { cursor: grabbing; }
  .subtitle-overlay {
    position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%);
    max-width: min(92%, 720px); background: rgba(7, 11, 19, 0.68);
    backdrop-filter: blur(6px); border: 1px solid rgba(56, 189, 248, 0.30);
    border-radius: 10px; padding: 6px 13px; text-align: center; pointer-events: none;
  }
  .subtitle-text { font-size: 13.5px; font-weight: 600; color: #f8fafc; line-height: 1.32; }
  .subtitle-tags { margin-top: 3px; font-size: 10.5px; color: var(--accent); font-family: ui-monospace, Consolas, monospace; }
  .hud-corner {
    position: absolute; top: 12px; right: 12px; background: rgba(7, 11, 19, 0.72);
    border: 1px solid rgba(255,255,255,0.12); border-radius: 8px; padding: 6px 10px;
    font-size: 11px; color: var(--muted); font-family: ui-monospace, Consolas, monospace; pointer-events: none;
  }

  .timeline-bar {
    background: var(--panel); border-top: 1px solid var(--border); padding: 10px 14px;
    display: flex; flex-direction: column; gap: 8px; min-width: 0; max-width: 100%; overflow: hidden;
  }
  .scrubber-row { display: flex; align-items: center; gap: 10px; }
  input[type="range"] { flex: 1; accent-color: var(--accent); cursor: pointer; }
  .scenes-strip {
    display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px;
  }
  .scene-chip {
    flex: 0 0 auto; max-width: 210px; background: #141d2e; border: 1px solid #263550;
    border-radius: 8px; padding: 6px 9px; cursor: pointer; font-size: 11.5px;
    transition: border-color 0.15s, background 0.15s;
  }
  .scene-chip:hover { border-color: var(--accent); }
  .scene-chip.active { background: #132b46; border-color: var(--accent); box-shadow: 0 0 0 1px rgba(56,189,248,0.35); }
  .scene-chip .stitle { font-weight: 700; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .scene-chip .smeta { font-size: 10.5px; color: var(--muted); margin-top: 2px; }
</style>
</head>
<body>
<div class="app">
  <aside class="sidebar">
    <div>
      <div class="brand">✨ PHASOR IMAGINACIÓN (.PHI)</div>
      <span class="badge" id="gpuBadge">⚡ WebGL2 GPU · 128 B/frame</span>
    </div>

    <div class="section">
      <h3>1. Guión, Idea o Documento OCR</h3>
      <textarea id="storyInput">Amanecer dorado sobre las montañas con nieve y un bosque tranquilo junto a un faro cálido.

En una ciudad futurista de ciencia, un átomo cuántico gira con chispas de energía limpia.

Más allá del cielo nocturno, un planeta con anillos brilla bajo la aurora del cosmos infinito.

Hola amigo, soy tu avatar Kora y estoy feliz de imaginar y crear mundos contigo en tiempo real.</textarea>
      <div class="row">
        <button class="btn primary" id="btnImagine" style="flex:1">✨ Imaginar y Reproducir</button>
        <button class="btn sm" id="btnLoadTxt" title="Cargar archivo .txt o .md">📄 .TXT</button>
        <input type="file" id="fileTxt" accept=".txt,.md" style="display:none" />
      </div>
      <div class="grid2">
        <button class="btn sm" id="preStory">📖 Película (4 esc.)</button>
        <button class="btn sm" id="preOcean">🌅 Océano + Faro</button>
        <button class="btn sm" id="preScience">⚛️ Átomo CERN</button>
        <button class="btn sm" id="prePeace">🕊️ Templo Luz</button>
      </div>
    </div>

    <div class="section">
      <h3>2. Narración y Voz Sincronizada</h3>
      <select id="voiceMode">
        <option value="tts">🗣️ Voz del Sistema (Español fluido)</option>
        <option value="phv">🎙️ Mi Voz Aprendida (.PHV)</option>
        <option value="silent">🔇 Solo Visual 3D + Subtítulos</option>
      </select>
      <div class="row">
        <button class="btn sm" id="btnLoadPhv" style="flex:1">📂 Cargar mi_voz.phv</button>
        <button class="btn danger sm" id="btnBargeIn">✋ Callar</button>
        <input type="file" id="filePhv" accept=".phv" style="display:none" />
      </div>
      <div class="hint" id="voiceStatus">El Avatar mueve los labios y parpadea sincronizado con la narración.</div>
    </div>

    <div class="section">
      <h3>3. Exportar Imagen HD, Video y .PHI</h3>
      <div class="grid2">
        <button class="btn ok sm" id="btnSnapHd">📸 Foto 1080p PNG</button>
        <button class="btn purple sm" id="btnRecWebm">🎥 Grabar Video</button>
        <button class="btn sm" id="btnExportPhi">💾 Guardar .PHI</button>
        <button class="btn sm" id="btnImportPhi">📂 Abrir .PHI</button>
      </div>
      <input type="file" id="filePhi" accept=".phi" style="display:none" />
      <div class="hint" id="exportHint">Sin archivos MP4 pesados: toda la película en .PHI pesa ~1 KB.</div>
    </div>

    <div class="section">
      <h3>4. Telemetría Zero-Storage (GPU)</h3>
      <div class="grid2">
        <div class="stat"><div class="lbl">FPS GPU</div><div class="val ok" id="stFps">—</div></div>
        <div class="stat"><div class="lbl">Peso .PHI</div><div class="val" id="stPhi">—</div></div>
        <div class="stat"><div class="lbl">Payload GPU</div><div class="val">128 B</div></div>
        <div class="stat"><div class="lbl">vs MP4 1080p</div><div class="val ok" id="stRatio">—</div></div>
      </div>
    </div>
  </aside>

  <main class="stage">
    <div class="topbar">
      <div class="row">
        <button class="btn primary sm" id="btnPlayPause">⏸ Pausar</button>
        <button class="btn sm" id="btnRestart">⏮ Reiniciar</button>
        <button class="btn sm" id="btnResetCam">🎯 Centrar Cámara</button>
      </div>
      <div class="hint">Arrastra para orbitar el mundo 3D · Rueda para zoom · En pausa entra en <strong>0 Hz Green Idle</strong></div>
    </div>

    <div class="canvas-box">
      <canvas id="glCanvas"></canvas>
      <div class="hud-corner" id="hudCorner">Escena 1/4 · 0.0s / 24.0s</div>
      <div class="subtitle-overlay">
        <div class="subtitle-text" id="subText">Inicializando motor continuo GPU...</div>
        <div class="subtitle-tags" id="subTags">—</div>
      </div>
    </div>

    <div class="timeline-bar">
      <div class="scrubber-row">
        <span style="font-size:12px;font-family:ui-monospace,Consolas,monospace;color:var(--accent)" id="lblTime">00.0s</span>
        <input type="range" id="timeSlider" min="0" max="1000" value="0" />
        <span style="font-size:12px;font-family:ui-monospace,Consolas,monospace;color:var(--muted)" id="lblTotal">00.0s</span>
      </div>
      <div class="scenes-strip" id="scenesStrip"></div>
    </div>
  </main>
</div>

<script>
${imagSrc}
${voiceSrc}

(function() {
  const canvas = document.getElementById('glCanvas');
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  if (!gl) {
    document.getElementById('gpuBadge').textContent = '❌ WebGL2 no disponible';
    return;
  }

  // ---- Compilar Shader Composicional SDF + PBR ----
  const vsSrc = '#version 300 es\\nconst vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));void main(){gl_Position=vec4(P[gl_VertexID],0,1);}';
  const fsSrc = emitImaginationGlsl300();

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog));
  }
  gl.useProgram(prog);

  const uRes = gl.getUniformLocation(prog, 'uRes');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uOrbit = gl.getUniformLocation(prog, 'uOrbit');
  const uZoom = gl.getUniformLocation(prog, 'uZoom');
  const uVoiceAmp = gl.getUniformLocation(prog, 'uVoiceAmp');
  const uMouthOpen = gl.getUniformLocation(prog, 'uMouthOpen');
  const uState = gl.getUniformLocation(prog, 'uState[0]');
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  // ---- Estado del Director Continuo + Voz + Cámara ----
  const director = new ImaginationDirectorZeroGC();
  const voiceBank = new PhasorVoiceBank(16000);
  let audioCtx = null;
  let activeAudioSrc = null;

  let timeline = null;
  let isPlaying = true;
  let currentT = 0.0;
  let lastPerf = performance.now();
  let lastSpokenScene = -1;
  let orbitX = 0.0, orbitY = 0.06, zoom = 1.0;
  let dragging = false, lastMX = 0, lastMY = 0;
  let voiceAmp = 0.0, mouthOpen = 0.0;
  let isSpeakingNow = false;
  let userActivated = false;
  window.addEventListener('pointerdown', () => { userActivated = true; }, { once: true });
  window.addEventListener('keydown', () => { userActivated = true; }, { once: true });
  let rafId = 0;
  let fpsCount = 0, fpsLast = performance.now();

  // ---- Grabador de Video WebM Nativo ----
  let mediaRecorder = null;
  let recChunks = [];
  let isRecording = false;

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(320, Math.floor(rect.width * dpr));
    const h = Math.max(200, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
    }
  }
  window.addEventListener('resize', () => { resizeCanvas(); renderSingleFrame(); });

  function stopVoice() {
    isSpeakingNow = false;
    voiceAmp = 0; mouthOpen = 0;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (activeAudioSrc) {
      try { activeAudioSrc.stop(); } catch (_) {}
      activeAudioSrc = null;
    }
  }

  function speakSceneText(text) {
    stopVoice();
    const mode = document.getElementById('voiceMode').value;
    if (mode === 'silent' || !text || !userActivated) return;

    if (mode === 'phv' && voiceBank.units.size > 0) {
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const synth = voiceBank.synthesizeSentence(text, 'amigo');
        const buf = audioCtx.createBuffer(1, synth.pcm.length, voiceBank.sampleRate);
        buf.getChannelData(0).set(synth.pcm);
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        src.connect(audioCtx.destination);
        activeAudioSrc = src;
        isSpeakingNow = true;
        src.onended = () => { isSpeakingNow = false; activeAudioSrc = null; };
        src.start();
        return;
      } catch (e) {
        document.getElementById('voiceStatus').textContent = '⚠️ Error .PHV: ' + e.message;
      }
    }

    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'es-ES';
      u.rate = 1.02;
      u.onstart = () => { isSpeakingNow = true; };
      u.onend = () => { isSpeakingNow = false; };
      u.onerror = () => { isSpeakingNow = false; };
      isSpeakingNow = true;
      window.speechSynthesis.speak(u);
    }
  }

  function rebuildStoryboardUI() {
    const strip = document.getElementById('scenesStrip');
    strip.innerHTML = '';
    timeline.scenes.forEach((sc, i) => {
      const el = document.createElement('div');
      el.className = 'scene-chip' + (i === director.activeSceneIdx ? ' active' : '');
      el.innerHTML =
        '<div class="stitle">#' + (i + 1) + ' · ' + sc.tags.subject + '</div>' +
        '<div class="smeta">' + sc.tags.terrain + ' · ' + sc.tags.timeOfDay + ' (' + sc.durationSec.toFixed(1) + 's)</div>';
      el.onclick = () => {
        currentT = sc.startSec + 0.02;
        lastSpokenScene = -1;
        updateTimelineAndSpeak(true);
        renderSingleFrame();
      };
      strip.appendChild(el);
    });

    const phiBin = exportPhiBinary(timeline);
    const mp4EstBytes = Math.round(timeline.totalDurationSec * 1.5 * 1024 * 1024); // ~12 Mbps 1080p60
    const ratio = Math.round(mp4EstBytes / Math.max(1, phiBin.length));
    document.getElementById('stPhi').textContent = (phiBin.length / 1024).toFixed(2) + ' KB';
    document.getElementById('stRatio').textContent = ratio.toLocaleString('es-ES') + 'x↓';
    document.getElementById('lblTotal').textContent = timeline.totalDurationSec.toFixed(1) + 's';
  }

  function updateTimelineAndSpeak(allowSpeak) {
    const idx = director.evaluateAtTimeZeroGC(currentT);
    const sc = timeline.scenes[idx];
    document.getElementById('subText').textContent = sc.text;
    document.getElementById('subTags').textContent =
      sc.tags.terrain + ' · ' + sc.tags.subject + ' · ' + sc.tags.timeOfDay + ' · ' + sc.tags.weather + ' · ' + sc.tags.emotion;
    document.getElementById('hudCorner').textContent =
      'Escena ' + (idx + 1) + '/' + timeline.scenes.length + ' · ' + currentT.toFixed(1) + 's / ' + timeline.totalDurationSec.toFixed(1) + 's';
    document.getElementById('lblTime').textContent = currentT.toFixed(1) + 's';
    document.getElementById('timeSlider').value = Math.round((currentT / director.totalDuration) * 1000);

    const chips = document.getElementById('scenesStrip').children;
    for (let i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('active', i === idx);
    }

    if (allowSpeak && idx !== lastSpokenScene) {
      lastSpokenScene = idx;
      speakSceneText(sc.text);
    }
  }

  function renderSingleFrame() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, currentT);
    gl.uniform2f(uOrbit, orbitX, orbitY);
    gl.uniform1f(uZoom, zoom);
    gl.uniform1f(uVoiceAmp, voiceAmp);
    gl.uniform1f(uMouthOpen, mouthOpen);
    gl.uniform1fv(uState, director.currentState);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.0, (now - lastPerf) / 1000.0));
    lastPerf = now;

    if (isPlaying) {
      currentT += dt;
      if (currentT >= director.totalDuration) {
        currentT = 0.0;
        lastSpokenScene = -1;
      }
      updateTimelineAndSpeak(true);
    }

    // Envolvente labial suave cuando está narrando
    if (isSpeakingNow) {
      const target = 0.35 + 0.55 * Math.abs(Math.sin(now * 0.015) * Math.cos(now * 0.009));
      voiceAmp = voiceAmp * 0.72 + target * 0.28;
      mouthOpen = mouthOpen * 0.65 + target * 0.35;
    } else {
      voiceAmp *= 0.82;
      mouthOpen *= 0.80;
    }

    renderSingleFrame();

    fpsCount++;
    if (now - fpsLast >= 600) {
      const fps = Math.round((fpsCount * 1000) / (now - fpsLast));
      document.getElementById('stFps').textContent = fps + ' FPS';
      fpsCount = 0; fpsLast = now;
    }

    if (isPlaying || dragging || isSpeakingNow) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
      document.getElementById('stFps').textContent = '0 Hz Idle';
    }
  }

  function wakeLoop() {
    if (!rafId) {
      lastPerf = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function compileAndStart(autoPlay = true, speakNow = false) {
    const raw = document.getElementById('storyInput').value;
    timeline = compileStoryToTimeline(raw, 'Película Phasor');
    director.loadTimeline(timeline);
    currentT = 0.0;
    lastSpokenScene = -1;
    rebuildStoryboardUI();
    updateTimelineAndSpeak(speakNow);
    isPlaying = autoPlay;
    document.getElementById('btnPlayPause').textContent = isPlaying ? '⏸ Pausar' : '▶ Reproducir';
    wakeLoop();
  }

  // ---- Controles de Interacción 3D (Órbita + Zoom) ----
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; wakeLoop(); });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    orbitX += (e.clientX - lastMX) * 0.007;
    orbitY = Math.max(-0.55, Math.min(0.65, orbitY + (e.clientY - lastMY) * 0.005));
    lastMX = e.clientX; lastMY = e.clientY;
    if (!isPlaying) renderSingleFrame();
  });
  window.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoom = Math.max(0.55, Math.min(1.9, zoom + e.deltaY * 0.0008));
    if (!isPlaying) renderSingleFrame();
  }, { passive: false });

  // ---- Botones Principales ----
  document.getElementById('btnImagine').onclick = () => compileAndStart(true, true);
  document.getElementById('btnPlayPause').onclick = () => {
    isPlaying = !isPlaying;
    document.getElementById('btnPlayPause').textContent = isPlaying ? '⏸ Pausar' : '▶ Reproducir';
    if (!isPlaying) stopVoice();
    else wakeLoop();
  };
  document.getElementById('btnRestart').onclick = () => {
    currentT = 0.0; lastSpokenScene = -1; isPlaying = true;
    document.getElementById('btnPlayPause').textContent = '⏸ Pausar';
    updateTimelineAndSpeak(true); wakeLoop();
  };
  document.getElementById('btnResetCam').onclick = () => { orbitX = 0; orbitY = 0.06; zoom = 1.0; renderSingleFrame(); };
  document.getElementById('btnBargeIn').onclick = stopVoice;

  document.getElementById('timeSlider').oninput = (e) => {
    currentT = (Number(e.target.value) / 1000.0) * director.totalDuration;
    lastSpokenScene = -1;
    updateTimelineAndSpeak(false);
    renderSingleFrame();
  };

  // ---- Presets Rápidos ----
  document.getElementById('preStory').onclick = () => {
    document.getElementById('storyInput').value =
      'Amanecer dorado sobre las montañas con nieve y un bosque tranquilo junto a un faro cálido.\\n\\n' +
      'En una ciudad futurista de ciencia, un átomo cuántico gira con chispas de energía limpia.\\n\\n' +
      'Más allá del cielo nocturno, un planeta con anillos brilla bajo la aurora del cosmos infinito.\\n\\n' +
      'Hola amigo, soy tu avatar Kora y estoy feliz de imaginar y crear mundos contigo en tiempo real.';
    compileAndStart(true, true);
  };
  document.getElementById('preOcean').onclick = () => {
    document.getElementById('storyInput').value =
      'Atardecer dorado sobre el océano sereno con un faro cálido iluminando las olas bajo lluvia suave.';
    compileAndStart(true, true);
  };
  document.getElementById('preScience').onclick = () => {
    document.getElementById('storyInput').value =
      'Átomo cuántico brillante girando con energía limpia y chispas de fasores en una ciudad futurista de ciencia nocturna.';
    compileAndStart(true, true);
  };
  document.getElementById('prePeace').onclick = () => {
    document.getElementById('storyInput').value =
      'Un templo de cristal luminoso lleno de paz y esperanza en un desierto dorado al amanecer.';
    compileAndStart(true, true);
  };

  // ---- Cargar .TXT / .PHV / .PHI ----
  document.getElementById('btnLoadTxt').onclick = () => document.getElementById('fileTxt').click();
  document.getElementById('fileTxt').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    document.getElementById('storyInput').value = await f.text();
    compileAndStart(true, false);
  };

  document.getElementById('btnLoadPhv').onclick = () => document.getElementById('filePhv').click();
  document.getElementById('filePhv').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const u8 = new Uint8Array(await f.arrayBuffer());
      const info = voiceBank.importPhvBinary(u8);
      document.getElementById('voiceMode').value = 'phv';
      document.getElementById('voiceStatus').textContent = '✅ Voz .PHV cargada (' + info.count + ' palabras/sílabas).';
    } catch (err) {
      alert('Error al cargar .PHV: ' + err.message);
    }
  };

  document.getElementById('btnExportPhi').onclick = () => {
    const bin = exportPhiBinary(timeline);
    const blob = new Blob([bin], { type: 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pelicula_phasor.phi';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    document.getElementById('exportHint').textContent = '✅ Exportado pelicula_phasor.phi (' + (bin.length / 1024).toFixed(2) + ' KB).';
  };

  document.getElementById('btnImportPhi').onclick = () => document.getElementById('filePhi').click();
  document.getElementById('filePhi').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const u8 = new Uint8Array(await f.arrayBuffer());
      timeline = importPhiBinary(u8);
      document.getElementById('storyInput').value = timeline.scenes.map(s => s.text).join('\\n\\n');
      director.loadTimeline(timeline);
      currentT = 0.0; lastSpokenScene = -1;
      rebuildStoryboardUI(); updateTimelineAndSpeak(false);
      isPlaying = true; wakeLoop();
    } catch (err) {
      alert('Error al abrir .PHI: ' + err.message);
    }
  };

  // ---- Exportar Imagen 1920x1080 HD PNG en 1 solo frame de GPU ----
  document.getElementById('btnSnapHd').onclick = () => {
    const prevW = canvas.width, prevH = canvas.height;
    canvas.width = 1920; canvas.height = 1080;
    renderSingleFrame();
    const url = canvas.toDataURL('image/png');
    canvas.width = prevW; canvas.height = prevH;
    renderSingleFrame();
    const a = document.createElement('a');
    a.href = url;
    a.download = 'phasor_imaginacion_1080p.png';
    a.click();
    document.getElementById('exportHint').textContent = '📸 Foto HD 1920×1080 PNG guardada en 1 frame GPU.';
  };

  // ---- Grabación Real de Video WebM desde GPU ----
  document.getElementById('btnRecWebm').onclick = () => {
    const btn = document.getElementById('btnRecWebm');
    if (isRecording && mediaRecorder) {
      mediaRecorder.stop();
      return;
    }
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
      alert('Tu navegador no soporta grabación directa MediaRecorder.');
      return;
    }
    recChunks = [];
    const stream = canvas.captureStream(30);
    mediaRecorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' });
    mediaRecorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) recChunks.push(ev.data); };
    mediaRecorder.onstop = () => {
      isRecording = false;
      btn.textContent = '🎥 Grabar Video';
      btn.className = 'btn purple sm';
      const blob = new Blob(recChunks, { type: 'video/webm' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'phasor_video_3d.webm';
      a.click();
      document.getElementById('exportHint').textContent = '🎥 Video WebM descargado (' + (blob.size / 1024).toFixed(0) + ' KB).';
    };
    mediaRecorder.start();
    isRecording = true;
    btn.textContent = '⏹ Detener Grabación';
    btn.className = 'btn danger sm';
    if (!isPlaying) { isPlaying = true; wakeLoop(); }
  };

  resizeCanvas();
  compileAndStart(true, false);
})();
</script>
</body>
</html>`;

  const outPath = path.join(distDir, 'phasor_imagination_studio.html');
  fs.writeFileSync(outPath, html, 'utf8');
  return { outPath, bytes: Buffer.byteLength(html, 'utf8') };
}

if (require.main === module) {
  const res = buildImaginationApp();
  console.log(`✔ Phasor Imagination Studio (.PHI) compilado: ${res.outPath} (${(res.bytes / 1024).toFixed(1)} KB)`);
}

module.exports = { buildImaginationApp };
