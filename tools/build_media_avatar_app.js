'use strict';

// ============================================================================
// TOOLS/BUILD_MEDIA_AVATAR_APP.JS — Empaquetador Standalone Fase 6
// Genera dist/phasor_text_to_video_avatar.html (1 solo archivo offline, 0 deps)
// Texto -> Escena 3D PBR Raymarching (WebGL2) + Avatar + Voz Formántica + Barge-In
// ============================================================================

const fs = require('fs');
const path = require('path');
const { emitContinuous3DSceneShader } = require('../compiler/procedural_scene_engine');

function buildMediaAvatarApp(outputPath) {
  const engineSrc = fs.readFileSync(path.join(__dirname, '../compiler/procedural_scene_engine.js'), 'utf8')
    .replace(/'use strict';/, '')
    .replace(/module\.exports\s*=\s*\{[\s\S]*?\};/, '');

  const fragShader = emitContinuous3DSceneShader();
  const vertShader = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>PhasorLang v2 — Texto a Video 3D PBR &amp; Avatar Formántico (Zero-Storage)</title>
  <style>
    :root {
      --bg: #090d14; --panel: #111824; --card: #0c121b; --border: #223044;
      --text: #e6edf3; --muted: #8b949e;
      --cyan: #58a6ff; --green: #3fb950; --purple: #bc8cff; --amber: #f5b841; --red: #f85149;
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; scrollbar-width: thin; scrollbar-color: #2b3c54 #090d14; }
    ::-webkit-scrollbar { width: 7px; height: 7px; }
    ::-webkit-scrollbar-track { background: #090d14; }
    ::-webkit-scrollbar-thumb { background: #26364d; border-radius: 99px; }
    ::-webkit-scrollbar-thumb:hover { background: #3b5375; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%;
      background: var(--bg); color: var(--text);
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      overflow: hidden;
    }
    .app { display: grid; grid-template-columns: 345px 1fr; width: 100%; height: 100%; }
    .sidebar {
      background: var(--panel); border-right: 1px solid var(--border);
      padding: 12px; display: flex; flex-direction: column; gap: 8px; overflow-y: auto;
    }
    .brand { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .brand h1 { font-size: 13px; margin: 0; color: var(--cyan); white-space: nowrap; }
    .pill {
      font-size: 10px; padding: 3px 8px; border-radius: 999px; font-weight: 700; white-space: nowrap; flex-shrink: 0;
      border: 1px solid #235334; background: #0e2217; color: var(--green);
    }
    .pill.paused { border-color: #5e4414; background: #261b08; color: var(--amber); }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 9px; padding: 9px; }
    .card-title { font-size: 10px; color: var(--muted); text-transform: uppercase; margin-bottom: 5px; letter-spacing: 0.5px; font-weight: 700; }
    textarea {
      width: 100%; min-height: 54px; resize: vertical; background: #070b11; color: var(--text);
      border: 1px solid #2b3c54; border-radius: 6px; padding: 7px 8px; font-family: inherit; font-size: 12px; outline: none;
    }
    textarea:focus { border-color: var(--cyan); }
    .row { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
    button {
      background: #172233; color: var(--text); border: 1px solid #2b3c54;
      border-radius: 6px; padding: 5px 8px; font-family: inherit; font-size: 11px; cursor: pointer; white-space: nowrap;
    }
    button:hover { background: #22344f; border-color: var(--cyan); }
    button.primary { background: #1f6feb; border-color: #388bfd; color: #fff; font-weight: 600; }
    button.danger { background: #3b171b; border-color: var(--red); color: #ffb4b4; font-weight: 600; }
    .metrics { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
    .metric { background: #090d14; border: 1px solid #1b2738; border-radius: 6px; padding: 6px; }
    .metric .k { font-size: 9px; color: var(--muted); text-transform: uppercase; }
    .metric .v { font-size: 12px; font-weight: 700; margin-top: 2px; font-family: ui-monospace, Consolas, monospace; }
    .stage { position: relative; width: 100%; height: 100%; overflow: hidden; }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; cursor: grab; }
    canvas:active { cursor: grabbing; }
    .hud {
      position: absolute; bottom: 12px; right: 12px;
      background: rgba(12, 18, 27, 0.86); border: 1px solid var(--border);
      border-radius: 8px; padding: 7px 10px; font-size: 11px; pointer-events: none;
      font-family: ui-monospace, Consolas, monospace; backdrop-filter: blur(6px);
    }
    @media (max-width: 768px) {
      .app { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
      .sidebar { max-height: 44vh; border-right: none; border-bottom: 1px solid var(--border); padding: 10px; }
    }
  </style>
</head>
<body>
<div class="app">
  <aside class="sidebar">
    <div class="brand">
      <h1>🎬 PHASOR v2 · 3D SDF &amp; AVATAR</h1>
      <span id="statusPill" class="pill">GPU 3D VIVO</span>
    </div>

    <div class="card">
      <div class="card-title">Guion de Texto → Escena 3D Continua + Voz</div>
      <textarea id="promptBox">Avatar futurista hablando con calma sobre física cuántica y energía limpia</textarea>
      <div class="row">
        <button id="btnCompile" class="primary" style="flex:1">▶ Compilar + Hablar</button>
        <button id="btnBargeIn" class="danger">✋ Barge-In</button>
      </div>
      <div class="row">
        <button data-p="Avatar futurista hablando con calma sobre física cuántica y energía limpia">🤖 Avatar Cuántico</button>
        <button data-p="Avatar feliz saludando a la comunidad de desarrolladores">😊 Avatar Feliz</button>
        <button data-p="Atardecer dorado sobre el océano con olas suaves y bruma">🌊 Océano PBR</button>
        <button data-p="Montañas con nieve al amanecer y niebla en el valle">🏔️ Montañas FBM</button>
        <button data-p="Noche en el espacio con planeta y anillos luminosos">🪐 Planeta Cósmico</button>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Control de Energía y Cámara</div>
      <div class="row">
        <button id="btnPause" style="flex:1">⏸ Pausar (0 Hz Idle)</button>
        <button id="btnResetCam">Centrar Cámara</button>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Telemetría Zero-Storage (Video Continuo)</div>
      <div class="metrics">
        <div class="metric"><div class="k">Estado Escena</div><div id="mSceneBytes" class="v" style="color:var(--green)">128 B</div></div>
        <div class="metric"><div class="k">vs H.264 (10s)</div><div id="mRatio" class="v" style="color:var(--cyan)">—</div></div>
        <div class="metric"><div class="k">FPS GPU</div><div id="mFps" class="v" style="color:var(--amber)">—</div></div>
        <div class="metric"><div class="k">Fonemas Voz</div><div id="mPhones" class="v">—</div></div>
        <div class="metric"><div class="k">Modo Escena</div><div id="mMode" class="v" style="color:var(--purple)">Avatar 3D</div></div>
        <div class="metric"><div class="k">Voz Formántica</div><div id="mVoiceState" class="v" style="color:var(--green)">Lista</div></div>
      </div>
    </div>

    <div style="font-size:10px;color:var(--muted);line-height:1.45;">
      Arrastra en el lienzo 3D para orbitar cámara · Rueda para zoom.<br/>
      Sin mallas ni archivos MP4: cada píxel es matemática SDF+PBR continua en GPU.
    </div>
  </aside>

  <main class="stage">
    <canvas id="glCanvas"></canvas>
    <div class="hud">
      <div>Energía Voz: <strong id="hEnergy">0.00</strong> · Boca: <strong id="hOpen">0.00</strong></div>
      <div style="color:var(--muted);font-size:10px;margin-top:2px;">Motor WebGL2 Raymarching SDF + Audio Formántico 44.1kHz</div>
    </div>
  </main>
</div>

<script>
(function() {
  'use strict';
${engineSrc}

  const VERT_SRC = ${JSON.stringify(vertShader)};
  const FRAG_SRC = ${JSON.stringify(fragShader)};
  const MODE_NAMES = ['Océano PBR', 'Montañas FBM', 'Planeta Cósmico', 'Avatar 3D'];

  const sceneVec = new Float32Array(SCENE_UNIFORM_FLOATS);
  const phonemeBuf = new Float32Array(256 * 6);
  const pcmBlock = new Float32Array(1024);
  let phonemeCount = 0;

  const synth = new FormantSpeechSynthZeroGC(44100);
  let audioCtx = null;
  let audioNode = null;

  const canvas = document.getElementById('glCanvas');
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) {
    document.getElementById('statusPill').textContent = 'SIN WEBGL2';
    return;
  }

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
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs);
  gl.linkProgram(prog);

  const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const locs = {
    u_res: gl.getUniformLocation(prog, 'u_res'),
    u_time: gl.getUniformLocation(prog, 'u_time'),
    u_sceneA: gl.getUniformLocation(prog, 'u_sceneA'),
    u_sceneB: gl.getUniformLocation(prog, 'u_sceneB'),
    u_voice: gl.getUniformLocation(prog, 'u_voice'),
    u_cam: gl.getUniformLocation(prog, 'u_cam')
  };

  const state = {
    paused: false,
    time: 0.0,
    lastMs: performance.now(),
    fpsFrames: 0,
    fpsLastMs: performance.now(),
    yaw: 0.0,
    pitch: 0.08,
    zoom: 1.0,
    dragging: false,
    dragX: 0, dragY: 0,
    rafId: 0
  };

  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      synth.sampleRate = audioCtx.sampleRate;
      audioNode = audioCtx.createScriptProcessor(1024, 0, 1);
      audioNode.onaudioprocess = (ev) => {
        const out = ev.outputBuffer.getChannelData(0);
        synth.synthesizeBlockZeroGC(out, out.length, phonemeBuf, phonemeCount, sceneVec[6] || 148, sceneVec[7] || 9.2);
      };
      audioNode.connect(audioCtx.destination);
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }

  function applyPrompt(speakNow) {
    const txt = document.getElementById('promptBox').value;
    const res = compileTextToSceneGraph(txt, sceneVec, phonemeBuf, 256);
    phonemeCount = res.phonemeCount;

    const h264TenSecBytes = 18750000; // 15 Mbps * 10s / 8 = 18.75 MB
    const totalB = SCENE_UNIFORM_BYTES + txt.length;
    document.getElementById('mSceneBytes').textContent = totalB + ' B';
    document.getElementById('mRatio').textContent = Math.round(h264TenSecBytes / Math.max(1, totalB)).toLocaleString() + 'x↓';
    document.getElementById('mPhones').textContent = String(phonemeCount);
    document.getElementById('mMode').textContent = MODE_NAMES[Math.round(res.sceneMode)] || 'Avatar 3D';

    if (speakNow) {
      ensureAudio();
      synth.reset();
      document.getElementById('mVoiceState').textContent = 'Hablando';
    }
    if (state.paused) renderOnce();
  }

  function renderOnce() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }

    // Si no hay WebAudio activo pero el usuario está viendo el avatar, mantener leve respiración
    if (!audioCtx && synth.active) {
      synth.synthesizeBlockZeroGC(pcmBlock, 512, phonemeBuf, phonemeCount, sceneVec[6] || 148, sceneVec[7] || 9.2);
    }

    gl.viewport(0, 0, w, h);
    gl.useProgram(prog);
    gl.uniform2f(locs.u_res, w, h);
    gl.uniform1f(locs.u_time, state.time);
    gl.uniform4f(locs.u_sceneA, sceneVec[0], sceneVec[1], sceneVec[2], sceneVec[3]);
    gl.uniform4f(locs.u_sceneB, sceneVec[4], sceneVec[5], sceneVec[9], sceneVec[10]);
    gl.uniform4f(locs.u_voice, synth.curViseme[0], synth.curViseme[1], synth.curViseme[2], state.yaw);
    gl.uniform2f(locs.u_cam, state.pitch, state.zoom);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    document.getElementById('hEnergy').textContent = synth.curViseme[0].toFixed(2);
    document.getElementById('hOpen').textContent = synth.curViseme[1].toFixed(2);
    if (!synth.active) document.getElementById('mVoiceState').textContent = 'Silencio';
  }

  function loop(now) {
    state.rafId = 0;
    if (state.paused) return;
    const dt = Math.min(0.05, (now - state.lastMs) / 1000);
    state.lastMs = now;
    state.time += dt;
    renderOnce();

    state.fpsFrames++;
    if (now - state.fpsLastMs >= 500) {
      const fps = Math.round((state.fpsFrames * 1000) / (now - state.fpsLastMs));
      document.getElementById('mFps').textContent = fps + ' FPS';
      state.fpsFrames = 0;
      state.fpsLastMs = now;
    }
    state.rafId = requestAnimationFrame(loop);
  }

  document.getElementById('btnCompile').onclick = () => applyPrompt(true);
  document.getElementById('btnBargeIn').onclick = () => {
    synth.bargeInStop();
    document.getElementById('mVoiceState').textContent = 'Barge-In (0ms)';
    if (state.paused) renderOnce();
  };
  document.querySelectorAll('[data-p]').forEach(b => {
    b.onclick = () => {
      document.getElementById('promptBox').value = b.dataset.p;
      applyPrompt(true);
    };
  });
  document.getElementById('btnPause').onclick = () => {
    state.paused = !state.paused;
    const pill = document.getElementById('statusPill');
    const btn = document.getElementById('btnPause');
    if (state.paused) {
      pill.textContent = 'IDLE 0 Hz'; pill.className = 'pill paused';
      btn.textContent = '▶ Reanudar 3D';
      document.getElementById('mFps').textContent = '0 FPS';
    } else {
      pill.textContent = 'GPU 3D VIVO'; pill.className = 'pill';
      btn.textContent = '⏸ Pausar (0 Hz Idle)';
      state.lastMs = performance.now();
      if (!state.rafId) state.rafId = requestAnimationFrame(loop);
    }
  };
  document.getElementById('btnResetCam').onclick = () => {
    state.yaw = 0; state.pitch = 0.08; state.zoom = 1.0;
    if (state.paused) renderOnce();
  };

  canvas.addEventListener('pointerdown', (e) => {
    state.dragging = true; state.dragX = e.clientX; state.dragY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!state.dragging) return;
    state.yaw += (e.clientX - state.dragX) * 0.008;
    state.pitch = Math.max(-0.5, Math.min(0.5, state.pitch + (e.clientY - state.dragY) * 0.006));
    state.dragX = e.clientX; state.dragY = e.clientY;
    if (state.paused) renderOnce();
  });
  canvas.addEventListener('pointerup', () => { state.dragging = false; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    state.zoom = Math.max(0.55, Math.min(2.1, state.zoom * (e.deltaY > 0 ? 1.08 : 0.92)));
    if (state.paused) renderOnce();
  }, { passive: false });

  applyPrompt(false);
  state.rafId = requestAnimationFrame(loop);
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
  const out = path.resolve(__dirname, '../dist/phasor_text_to_video_avatar.html');
  const res = buildMediaAvatarApp(out);
  console.log(`✔ Aplicativo 3D SDF & Avatar compilado: ${res.outputPath} (${(res.byteLength / 1024).toFixed(1)} KB offline)`);
}

module.exports = { buildMediaAvatarApp };
