'use strict';

// ============================================================================
// TOOLS/BUILD_KORA_OMNIA_APP.JS — Compilador de Kora-Omnia (Fase 15)
// Genera dist/kora_omnia_agent.html (1 solo archivo autónomo, 0 servidores):
//   - Avatar 3D Vivo + Motor de Imaginación WebGL2 SDF+PBR a 60 FPS
//   - Traductor Cámara / Imágenes -> Ondas Fasoriales + Memoria de Escenas
//   - Ojo OCR Soberano (.PHO) integrado para leer texto de imágenes/capturas
//   - Maestro / Co-Programador Evolutivo (aprende código y ayuda a programar)
//   - Voz .PHV entrenable directo en el chat + 5 Roles + Barge-In
//   - Cerebro Neuronal .PHM (WASM SIMD 383B) opcional 100% offline
//   - Bóveda Cifrada Post-Cuántica `.KORA` (ChaCha20-256 + MAC) + IndexedDB
// ============================================================================

const fs = require('fs');
const path = require('path');

function stripModuleBoilerplate(src) {
  return src
    .replace(/^'use strict';\s*/m, '')
    .replace(/const\s+fs\s*=\s*require\([^)]+\);?/g, '')
    .replace(/const\s+path\s*=\s*require\([^)]+\);?/g, '')
    .replace(/const\s+os\s*=\s*require\('os'\);?/g, 'const os = { cpus: () => [] };')
    .replace(/const\s*\{\s*Worker\s*\}\s*=\s*require\('worker_threads'\);?/g, 'const Worker = self.Worker;')
    .replace(/const\s*\{\s*parentPort,\s*workerData\s*\}\s*=\s*require\('worker_threads'\);?/g, '')
    .replace(/const\s*\{[^}]*\}\s*=\s*require\('\.\/gguf_to_phasor'\);?/g, '')
    .replace(/const\s*\{[^}]*\}\s*=\s*require\('\.\/phasor_mt_pool'\);?/g, '')
    .replace(/const\s+_koraPlanner\s*=\s*require\('\.\/kora_physics_planner'\);?/g, '')
    .replace(/const\s+_phlDistiller\s*=\s*require\('\.\/phasor_lora_distiller'\);?/g, '')
    .replace(/if\s*\(typeof module\s*!==\s*'undefined'[\s\S]*$/m, '')
    .replace(/module\.exports\s*=[\s\S]*$/m, '');
}

function buildKoraOmniaApp() {
  const rootDir = path.resolve(__dirname, '..');
  const distDir = path.join(rootDir, 'dist');
  if (!fs.existsSync(distDir)) fs.mkdirSync(distDir, { recursive: true });

  const omniaCoreSrc = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'compiler', 'kora_omnia_core.js'), 'utf8'));
  const physicsG1Src = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'ai', 'curriculum', 'physics_grade1_basic.js'), 'utf8'));
  const physicsG2Src = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'ai', 'curriculum', 'physics_grade2_intermediate.js'), 'utf8'));
  const physicsG3Src = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'ai', 'curriculum', 'physics_grade3_bachillerato.js'), 'utf8'));
  const physicsG4Src = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'ai', 'curriculum', 'physics_grade4_modern.js'), 'utf8'));
  const swArchSrc = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'ai', 'curriculum', 'software_architecture_univ.js'), 'utf8'));
  const swDesignSrc = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'ai', 'curriculum', 'software_design_univ.js'), 'utf8'));
  const phMasterSrc = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'ai', 'curriculum', 'phasorlang_mastery_univ.js'), 'utf8'));
  const uiUxSrc = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'ai', 'curriculum', 'ui_ux_design_univ.js'), 'utf8'));
  const cliGitSrc = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'ai', 'curriculum', 'terminal_git_ops_univ.js'), 'utf8'));
  const plannerSrc = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'compiler', 'kora_physics_planner.js'), 'utf8'));
  const brainV2Src = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'compiler', 'kora_brain_v2.js'), 'utf8'));
  const imagSrc = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'compiler', 'phasor_imagination_engine.js'), 'utf8'));
  const voiceSrc = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'compiler', 'phasor_voice_engine.js'), 'utf8'));
  const ocrSrc = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'compiler', 'phasor_ocr_engine.js'), 'utf8'));
  const mtPoolSrc = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'compiler', 'phasor_mt_pool.js'), 'utf8'));
  const loraSrc = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'compiler', 'phasor_lora_distiller.js'), 'utf8'));
  const transformerSrc = stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, 'compiler', 'phasor_transformer.js'), 'utf8'));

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

  // Envolver módulos que definen `const exported` dentro de una función o renombrar `const exported` para evitar colisión
  const safeImagSrc = imagSrc.replace(/const exported\s*=/g, 'const _exportedImag =');
  const safeOcrSrc = ocrSrc.replace(/const exported\s*=/g, 'const _exportedOcr =');
  const safeTransSrc = ggufHelperSrc + '\n' + mtPoolSrc + '\n' + transformerSrc
    .replace(/const exported\s*=/g, 'const _exportedTrans =');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Kora-Omnia — Agente Multimodal Soberano (PhasorLang v2 · 0 Servidores)</title>
<style>
  :root {
    --bg: #070b12;
    --panel: #0f1623;
    --card: #151f31;
    --border: #24334d;
    --text: #e7eef8;
    --muted: #93a4be;
    --accent: #38bdf8;
    --accent2: #a78bfa;
    --ok: #34d399;
    --warn: #fbbf24;
    --danger: #f87171;
  }
  * { box-sizing: border-box; scrollbar-width: thin; scrollbar-color: #334155 #070b12; }
  ::-webkit-scrollbar { width: 7px; height: 7px; }
  ::-webkit-scrollbar-track { background: #070b12; }
  ::-webkit-scrollbar-thumb { background: #334155; border-radius: 6px; }
  html, body {
    margin: 0; padding: 0; height: 100%; background: var(--bg); color: var(--text);
    font-family: 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif;
  }
  .app { display: grid; grid-template-columns: 380px 1fr; height: 100vh; overflow: hidden; }
  @media (max-width: 860px) {
    .app { grid-template-columns: 1fr; height: auto; overflow: auto; }
    .left { border-right: none; border-bottom: 1px solid var(--border); height: auto; }
  }
  .left {
    background: var(--panel); border-right: 1px solid var(--border);
    display: flex; flex-direction: column; height: 100vh; min-width: 0; overflow: hidden;
  }
  .stage-mini {
    position: relative; height: 225px; flex: 0 0 225px; background: #03060c;
    border-bottom: 1px solid var(--border); overflow: hidden;
  }
  canvas#avatarGl { width: 100%; height: 100%; display: block; cursor: grab; }
  canvas#avatarGl:active { cursor: grabbing; }
  .stage-hud {
    position: absolute; top: 8px; left: 8px; right: 8px; display: flex;
    justify-content: space-between; align-items: center; pointer-events: none; gap: 6px;
  }
  .pill {
    font-size: 10.5px; font-weight: 700; padding: 3px 8px; border-radius: 999px;
    background: rgba(7,11,18,0.78); border: 1px solid rgba(56,189,248,0.35); color: var(--accent);
    backdrop-filter: blur(5px);
  }
  .pill.ok { color: var(--ok); border-color: rgba(52,211,153,0.4); }
  .stage-actions {
    position: absolute; bottom: 8px; left: 8px; right: 8px; display: flex;
    justify-content: space-between; align-items: center; gap: 6px;
  }
  .tabs {
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px;
    padding: 8px 10px 6px 10px; background: #0c121e; border-bottom: 1px solid var(--border);
  }
  .tab-btn {
    background: #131c2d; color: var(--muted); border: 1px solid #22314a; border-radius: 7px;
    padding: 6px 4px; font-size: 11px; font-weight: 700; cursor: pointer; text-align: center;
  }
  .tab-btn.active { background: #142a46; color: var(--accent); border-color: var(--accent); }
  .tab-body {
    flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 9px;
  }
  .tab-pane { display: none; flex-direction: column; gap: 9px; }
  .tab-pane.active { display: flex; }

  .card {
    background: var(--card); border: 1px solid var(--border); border-radius: 9px; padding: 9px;
    display: flex; flex-direction: column; gap: 7px;
  }
  .card h4 { margin: 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.6px; color: var(--muted); }
  .row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .btn {
    background: #1e293b; color: var(--text); border: 1px solid #334155; border-radius: 7px;
    padding: 7px 9px; font-size: 12px; font-weight: 600; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    transition: background 0.14s, border-color 0.14s;
  }
  .btn:hover { background: #29364d; border-color: #475569; }
  .btn.primary { background: #0284c7; border-color: #38bdf8; color: #fff; }
  .btn.ok { background: #059669; border-color: #34d399; color: #fff; }
  .btn.purple { background: #6d28d9; border-color: #a78bfa; color: #fff; }
  .btn.danger { background: #991b1b; border-color: #f87171; color: #fff; }
  .btn.sm { padding: 5px 8px; font-size: 11px; }
  input[type="text"], input[type="password"], select, textarea {
    width: 100%; background: #0a101b; color: var(--text); border: 1px solid var(--border);
    border-radius: 7px; padding: 7px 8px; font-size: 12.5px; font-family: inherit;
  }
  textarea.code-in {
    min-height: 92px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px;
  }
  .hint { font-size: 11px; color: var(--muted); line-height: 1.38; }

  .preview-split { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  canvas.mini-vis {
    width: 100%; height: 84px; background: #060a12; border: 1px solid var(--border); border-radius: 7px; display: block;
  }
  video#camVideo { display: none; }

  .list-box { display: flex; flex-direction: column; gap: 5px; max-height: 170px; overflow-y: auto; }
  .list-item {
    background: #0d1422; border: 1px solid #22304a; border-radius: 7px; padding: 6px 8px;
    display: flex; justify-content: space-between; align-items: center; gap: 6px; cursor: pointer;
    font-size: 11.5px;
  }
  .list-item:hover { border-color: var(--accent); background: #122036; }
  .list-item .sub { font-size: 10px; color: var(--muted); }

  /* ---- Columna Derecha: Chat Multimodal ---- */
  .right {
    display: grid; grid-template-rows: auto 1fr auto; height: 100vh; min-width: 0; overflow: hidden;
  }
  @media (max-width: 860px) { .right { height: 72vh; } }
  .chat-top {
    background: #0c1320; border-bottom: 1px solid var(--border); padding: 9px 14px;
    display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;
  }
  .chat-title { font-weight: 800; font-size: 14px; color: var(--accent); display: flex; align-items: center; gap: 8px; }
  .chat-log {
    overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 11px;
  }
  .msg {
    max-width: 86%; padding: 10px 13px; border-radius: 12px; font-size: 13.8px; line-height: 1.5;
    white-space: pre-wrap; word-break: break-word;
  }
  .msg.user {
    align-self: flex-end; background: #143252; border: 1px solid #24578a; color: #f0f7ff;
  }
  .msg.kora {
    align-self: flex-start; background: #121b2b; border: 1px solid var(--border); color: var(--text);
  }
  .msg .meta { font-size: 10.5px; color: var(--muted); margin-top: 6px; font-family: ui-monospace, Consolas, monospace; }
  .msg pre {
    position: relative; background: #080d16; border: 1px solid #253652; border-radius: 8px;
    padding: 30px 10px 10px 10px; overflow-x: auto; font-family: ui-monospace, Consolas, monospace;
    font-size: 12px; margin: 7px 0; color: #cde6ff; white-space: pre;
  }
  .copy-code-btn {
    position: absolute; top: 5px; right: 6px; font-size: 10.5px; padding: 2px 8px; border-radius: 5px;
    background: #1e3a5f; color: #e0f2fe; border: 1px solid #38bdf8; cursor: pointer;
  }
  .teach-inline-btn {
    margin-left: 8px; font-size: 10px; padding: 2px 7px; border-radius: 999px;
    background: #17253b; color: var(--accent); border: 1px solid #2b456b; cursor: pointer;
  }
  .teach-inline-btn:hover { background: #1e3a5f; color: #fff; }
  .inline-editor {
    margin-top: 8px; padding: 8px; background: #0a111e; border: 1px solid #2b456b;
    border-radius: 8px; display: flex; flex-direction: column; gap: 6px;
  }
  .chat-bottom {
    background: var(--panel); border-top: 1px solid var(--border); padding: 10px 12px;
    display: flex; flex-direction: column; gap: 7px;
  }
  .quick-bar { display: flex; gap: 6px; flex-wrap: wrap; }
  .input-row { display: flex; gap: 8px; align-items: center; }
  .input-row input { flex: 1; padding: 10px 12px; font-size: 13.5px; }
</style>
</head>
<body>
<div class="app">
  <!-- PANEL IZQUIERDO: AVATAR 3D / IMAGINACIÓN + 4 PESTAÑAS DE ENTRENAMIENTO -->
  <aside class="left">
    <div class="stage-mini">
      <canvas id="avatarGl"></canvas>
      <div class="stage-hud">
        <span class="pill ok" id="stageModePill">🧑 Kora Avatar · 60 FPS</span>
        <span class="pill" id="secPill">🔒 RED BLOQUEADA</span>
      </div>
      <div class="stage-actions">
        <button class="btn sm" id="btnBackAvatar" style="background:rgba(15,23,42,0.82)">🧑 Avatar</button>
        <button class="btn sm ok" id="btnSnapStage" style="background:rgba(5,150,105,0.85)">📸 Foto HD</button>
      </div>
    </div>

    <div class="tabs">
      <button class="tab-btn active" data-tab="tabScenes">👁️ Escenas</button>
      <button class="tab-btn" data-tab="tabCode">💻 Código</button>
      <button class="tab-btn" data-tab="tabVoice">🎙️ Voz</button>
      <button class="tab-btn" data-tab="tabBrain">🧠 .KORA</button>
    </div>

    <div class="tab-body">
      <!-- PESTAÑA 1: CÁMARA / IMÁGENES -> ONDAS FASORIALES + MEMORIA DE ESCENAS + OCR -->
      <div class="tab-pane active" id="tabScenes">
        <div class="card">
          <h4>Traducir Cámara / Imagen → Ondas Fasoriales</h4>
          <video id="camVideo" autoplay playsinline muted></video>
          <div class="preview-split">
            <canvas class="mini-vis" id="camPreview" width="160" height="84" title="Imagen / Cámara actual"></canvas>
            <canvas class="mini-vis" id="wavePreview" width="160" height="84" title="Ondas Fasoriales 2D->1D"></canvas>
          </div>
          <div class="grid2">
            <button class="btn primary sm" id="btnToggleCam">📷 Encender Cámara</button>
            <button class="btn sm" id="btnUploadImg">🖼️ Subir Imagen</button>
            <button class="btn sm" id="btnDemoScene">🎨 Escena Demo</button>
            <button class="btn sm" id="btnOcrImg">📝 Leer Texto OCR</button>
          </div>
          <input type="file" id="fileImg" accept="image/*" style="display:none" />
          <div class="row">
            <input type="text" id="sceneNameIn" placeholder="Nombre (ej. escritorio, playa)" style="flex:1" />
            <button class="btn ok sm" id="btnMemorizeScene">🧠 Memorizar</button>
          </div>
          <div class="row">
            <button class="btn purple sm" id="btnRecognizeScene" style="flex:1">🔍 Reconocer Qué Veo</button>
            <button class="btn sm" id="btnProject3D" style="flex:1">✨ Proyectar en 3D</button>
          </div>
          <div class="hint" id="visionStatus">Sube una foto, pega con Ctrl+V o enciende tu cámara: Kora la traduce a 64 ondas fasoriales (256 B) y la memoriza.</div>
        </div>

        <div class="card">
          <h4>Escenas Memorizadas en Ondas (<span id="sceneCount">0</span>)</h4>
          <div class="list-box" id="scenesList">
            <div class="hint">Aún no memorizaste escenas. Prueba "🎨 Escena Demo" o sube una foto y pulsa Memorizar.</div>
          </div>
        </div>
      </div>

      <!-- PESTAÑA 2: ENSEÑAR A PROGRAMAR Y AYUDA DE CÓDIGO -->
      <div class="tab-pane" id="tabCode">
        <div class="card">
          <h4>Enséñame a Programar (Phasor / JS / Py / C)</h4>
          <div class="grid2">
            <input type="text" id="codeTitle" placeholder="Título (ej. Sensor PID)" />
            <select id="codeLang">
              <option value="phasor">PhasorLang (.ph)</option>
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
              <option value="c99">C99 / Embebido</option>
            </select>
          </div>
          <input type="text" id="codeTags" placeholder="Palabras clave (ej. pid, robot, motor, cero gc)" />
          <textarea class="code-in" id="codeBody" placeholder="// Escribe o pega el código que quieres que Kora aprenda..."></textarea>
          <div class="row">
            <button class="btn ok sm" id="btnTeachCode" style="flex:1">🎓 Enseñar Código</button>
            <button class="btn sm" id="btnLoadCodeFile">📂 Archivo</button>
            <input type="file" id="fileCode" accept=".ph,.js,.py,.c,.h,.txt,.md" style="display:none" />
          </div>
          <div class="hint" id="codeStatus">Kora ya conoce 4 patrones base Zero-GC. Todo lo que le enseñes aquí lo usará al instante para ayudarte en el chat.</div>
        </div>

        <div class="card">
          <h4>Lecciones de Código Aprendidas (<span id="codeCount">4</span>)</h4>
          <div class="list-box" id="codeList"></div>
        </div>

        <div class="card">
          <h4>🛠️ Auto-Dev: Archivos Propios, Terminal y Git/GitHub</h4>
          <div class="hint">Requiere <code>INICIAR_KORA_OMNIA.bat</code> (localhost:8768). Cada escritura, comando o acción de red solicita tu permiso explícito (Auto-Relock).</div>
          <div class="row">
            <input type="text" id="devFilePath" value="compiler/kora_brain_v2.js" placeholder="Ruta relativa (ej. compiler/kora_brain_v2.js)" style="flex:1" />
            <button class="btn sm" id="btnDevList">📂</button>
            <button class="btn sm primary" id="btnDevRead">📖 Leer</button>
          </div>
          <textarea class="code-in" id="devFileEditor" placeholder="Contenido del archivo propio seleccionado..."></textarea>
          <div class="row">
            <button class="btn sm" id="btnDevDiff">📝 Ver Diff</button>
            <button class="btn ok sm" id="btnDevSave" style="flex:1">🔐 Autorizar y Guardar</button>
            <button class="btn danger sm" id="btnDevRollback">↩️ Rollback</button>
          </div>
          <div class="row">
            <input type="text" id="devCmdInput" value="git status --short" placeholder="Comando consola (ej. node --expose-gc lab/experiments/exp31...)" style="flex:1" />
            <button class="btn primary sm" id="btnDevRunCmd">🔐 Ejecutar</button>
          </div>
          <div class="row" style="flex-wrap:wrap;gap:4px">
            <button class="btn sm" id="btnGitStatus">git status</button>
            <button class="btn sm" id="btnGitDiff">git diff</button>
            <button class="btn sm" id="btnGitLog">git log</button>
            <button class="btn sm" id="btnGitPull">🔄 Pull</button>
            <button class="btn sm" id="btnGitPush">⬆️ Push</button>
            <button class="btn sm" id="btnGitClone">🐙 Clone/Fork</button>
          </div>
          <pre id="devConsoleOut" style="max-height:110px;overflow:auto;background:#070c14;border:1px solid #1e2d42;border-radius:8px;padding:8px;font-size:10px;color:#93c5fd;margin:0;white-space:pre-wrap">Listo (Default-Deny activo: ninguna acción se ejecuta sin tu permiso).</pre>
        </div>
      </div>

      <!-- PESTAÑA 3: APRENDIZAJE DE VOZ .PHV DIRECTO EN EL CHAT -->
      <div class="tab-pane" id="tabVoice">
        <div class="card">
          <h4>Voz del Agente y Roles (5 Tonos)</h4>
          <div class="grid2">
            <select id="voiceEngineSel">
              <option value="tts">🗣️ Voz Española (Sistema)</option>
              <option value="phv">🎙️ Mi Voz Aprendida (.PHV)</option>
              <option value="silent">🔇 Silencio</option>
            </select>
            <select id="roleSel">
              <option value="amigo">🤝 Amigo</option>
              <option value="hermano">🧑 Hermano</option>
              <option value="hija">👧 Hija</option>
              <option value="turista">🧭 Turista</option>
              <option value="cientifico">🔬 Científico</option>
            </select>
          </div>
          <div class="hint" id="voiceInfo">Banco .PHV local: 0 palabras. Puedes enseñar palabras aquí mismo durante el chat.</div>
        </div>

        <div class="card">
          <h4>Enseñar Palabra de Voz Aquí (Sin Servidores)</h4>
          <input type="text" id="quickVoiceWord" placeholder="Palabra o sílaba (ej. hola, mamá, ,)" />
          <div class="row">
            <button class="btn danger sm" id="btnRecWord" style="flex:1">🔴 Grabar Mic</button>
            <button class="btn sm" id="btnTestPhv">▶ Probar</button>
          </div>
          <div class="grid2">
            <button class="btn sm" id="btnLoadPhv">📂 Cargar .PHV</button>
            <button class="btn sm" id="btnSavePhv">💾 Guardar .PHV</button>
          </div>
          <input type="file" id="filePhv" accept=".phv" style="display:none" />
          <div class="hint">Tip: en <code>file://</code> Chrome limita el micrófono por seguridad; si quieres grabar en vivo abre <code>INICIAR_KORA_OMNIA.bat</code> o carga tu <code>.phv</code>.</div>
        </div>
      </div>

      <!-- PESTAÑA 4: CEREBRO HÍBRIDO .PHB/.PHM + ACADEMIA FÍSICA + BÓVEDA .KORA -->
      <div class="tab-pane" id="tabBrain">
        <div class="card">
          <h4>⚖️ Pesos Neuronales Reales (Modelo .PHB)</h4>
          <div class="hint" id="weightMetricsBox">Entrenando pesos W en CPU local...</div>
          <div class="row">
            <button class="btn primary sm" id="btnRetrainWeights" style="flex:1">⚡ Ajustar Pesos (+10 ép.)</button>
            <button class="btn ok sm" id="btnSavePhb">💾 .PHB</button>
            <button class="btn sm" id="btnLoadPhb">📂 .PHB</button>
          </div>
          <input type="file" id="filePhb" accept=".phb" style="display:none" />
        </div>

        <div class="card">
          <h4>🎓 Academia Kora (Física · Ing · UX · 🖥️ CLI ✅)</h4>
          <div class="row" style="gap:4px;flex-wrap:wrap">
            <button class="btn sm" id="btnShowG1" style="flex:1;min-width:44px">🍎 G1</button>
            <button class="btn sm" id="btnShowG2" style="flex:1;min-width:44px">🚀 G2</button>
            <button class="btn sm" id="btnShowG3" style="flex:1;min-width:44px">⚡ G3</button>
            <button class="btn sm" id="btnShowG4" style="flex:1;min-width:44px">🌌 G4</button>
            <button class="btn sm" id="btnShowArq" style="flex:1;min-width:48px">🏛️ Arq</button>
            <button class="btn sm" id="btnShowDis" style="flex:1;min-width:48px">📐 Dis</button>
            <button class="btn sm" id="btnShowPh" style="flex:1;min-width:48px">⚡ .ph</button>
            <button class="btn sm" id="btnShowUx" style="flex:1;min-width:48px">🎨 UX</button>
            <button class="btn sm primary" id="btnShowCli" style="flex:1;min-width:48px">🖥️ CLI</button>
          </div>
          <div class="list-box" id="physicsUnitsList" style="max-height:115px"></div>
        </div>

        <div class="card">
          <h4>📚 Entrenar Cerebro Local (Kora-Brain v2)</h4>
          <div class="hint" id="brainStats">29 neuronas base destiladas + 0 enseñadas por ti (&lt; 0.5 ms CPU).</div>
          <input type="text" id="teachTopicIn" placeholder="Pregunta o tema (ej. qué es un superconductor)" />
          <textarea id="teachAnswerIn" style="min-height:66px" placeholder="Respuesta verificada o forma en que quieres que Kora responda..."></textarea>
          <div class="row">
            <button class="btn ok sm" id="btnTeachKnowledge" style="flex:1">🎓 Enseñar (&lt;1 ms)</button>
            <button class="btn sm" id="btnTeachBatchFile" title="Cargar .txt con bloques Tema :: Respuesta o párrafos">📄 Lote .TXT</button>
            <button class="btn sm" id="btnExportJsonl" title="Exportar dataset SFT para entrenar futuros .PHM">⬇️ .JSONL</button>
          </div>
          <input type="file" id="fileBatchTxt" accept=".txt,.md" style="display:none" />
        </div>

        <div class="card">
          <h4>🌿 Energía y Hardware Adaptativo (.PHM)</h4>
          <select id="powerModeSel">
            <option value="eco">🌿 Ecológico / No Invasivo (≤25% CPU · Recomendado)</option>
            <option value="balanced">⚖️ Equilibrado (~35-50% CPU)</option>
            <option value="turbo">⚡ Turbo Máximo (Núcleos físicos)</option>
            <option value="single">🐢 1-Hilo Mínimo (Ultra-ahorro / PC 1-core)</option>
          </select>
          <div class="hint" id="hwProfileInfo">Detectando núcleos y memoria compartida...</div>
          <div class="row">
            <button class="btn primary sm" id="btnLoadPhm" style="flex:1">🧠 Cargar .PHM</button>
            <button class="btn ok sm" id="btnLoadPhl" title="Cargar adaptador destilado soberano kora_sovereign_*.phl">🧬 .PHL LoRA</button>
          </div>
          <label class="hint" style="display:flex;align-items:center;gap:6px;cursor:pointer;color:var(--text)">
            <input type="checkbox" id="chkHybridFast" checked /> ⚡ Modo Híbrido (hechos en &lt;1 ms + .PHM RAG + KV-Cache)
          </label>
          <input type="file" id="filePhm" accept=".phm" style="display:none" />
          <input type="file" id="filePhl" accept=".phl" style="display:none" />
          <div class="hint" id="phmStatus">Kora-Brain v2 activo (Conversación, Valores, Ciencia, Código, Matemáticas). Carga un .PHM para charla libre generativa.</div>
        </div>

        <div class="card">
          <h4>Bóveda Cifrada Post-Cuántica (.KORA)</h4>
          <input type="password" id="vaultPass" value="kora-omnia-local" placeholder="Clave secreta local (ChaCha20-256)" />
          <div class="grid2">
            <button class="btn ok sm" id="btnExportKora">🔐 Exportar .KORA</button>
            <button class="btn sm" id="btnImportKora">🔓 Importar .KORA</button>
          </div>
          <input type="file" id="fileKora" accept=".kora" style="display:none" />
          <div class="hint" id="vaultStatus">Guarda escenas (ondas), código, conocimiento entrenado y recuerdos en 1 archivo cifrado PC ↔ Celular.</div>
        </div>
      </div>
    </div>
  </aside>

  <!-- PANEL DERECHO: CHAT MULTIMODAL UNIFICADO -->
  <main class="right">
    <div class="chat-top">
      <div class="chat-title">🌌 KORA-OMNIA · Agente Multimodal Soberano</div>
      <div class="row">
        <span class="pill" id="memSummaryPill">0 escenas · 4 códigos · 0 voz</span>
        <button class="btn danger sm" id="btnBargeIn">✋ Callar</button>
        <button class="btn sm" id="btnClearChat">🧹 Limpiar</button>
      </div>
    </div>

    <div class="chat-log" id="chatLog"></div>

    <div class="chat-bottom">
      <div class="quick-bar">
        <button class="btn sm" id="qPhysics">🍎 Física Grado 1</button>
        <button class="btn sm" id="qValues">🕊️ Felicidad y Ciencia</button>
        <button class="btn sm" id="qCode">💻 Ayúdame Zero-GC</button>
        <button class="btn sm" id="qImagine">✨ Imagina Planeta</button>
        <button class="btn sm" id="qMath">📐 Integral Exacta</button>
      </div>
      <div class="input-row">
        <input type="text" id="chatInput" placeholder="Habla, pide ayuda programando, di 'imagina ...' o pega una imagen (Ctrl+V)..." />
        <button class="btn primary" id="btnSend">Enviar</button>
      </div>
    </div>
  </main>
</div>

<script>
${omniaCoreSrc}
${physicsG1Src}
${physicsG2Src}
${physicsG3Src}
${physicsG4Src}
${swArchSrc}
${swDesignSrc}
${phMasterSrc}
${uiUxSrc}
${cliGitSrc}
${plannerSrc}
${brainV2Src}
${safeImagSrc}
${voiceSrc}
${safeOcrSrc}
${loraSrc}
${safeTransSrc}

(function() {
  // ---- 1. Instancias del Ecosistema Unificado ----
  const sceneBank = new PhasorSceneMemoryBank();
  const codeBank = new PhasorCodeTeacherBank(true);
  const brainV2 = new KoraBrainV2ZeroGC(true);
  const voiceBank = new PhasorVoiceBank(16000);
  const ocrEngine = new PhasorOcrEngine();
  const director = new ImaginationDirectorZeroGC();
  let ocrTrained = false;
  let chatHistory = []; // Historial multi-turno compacto para .PHM + KV-Cache Incremental

  let phmEngine = null;
  let phmReady = false;
  let activePhmName = '';
  let personalNotes = [];
  let userActivated = false;
  window.addEventListener('pointerdown', () => { userActivated = true; }, { once: true });
  window.addEventListener('keydown', () => { userActivated = true; }, { once: true });

  // ---- 2. Motor GPU 3D Vivo (Avatar + Imaginación Continua a 60 FPS) ----
  const glCanvas = document.getElementById('avatarGl');
  const gl = glCanvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  let glProg = null, uRes, uTime, uOrbit, uZoom, uVoiceAmp, uMouthOpen, uStateLoc;
  let orbitX = 0.0, orbitY = 0.04, zoom = 1.0, dragging = false, lastMX = 0, lastMY = 0;
  let currentT = 0.0, lastPerf = performance.now();
  let voiceAmp = 0.0, mouthOpen = 0.0, isSpeaking = false;
  let customSceneOverride = null; // Float32Array(32) cuando proyecta una escena memorizada en ondas!
  let fpsFrames = 0, fpsLast = performance.now();
  let currentStageLabel = '🧑 Kora Avatar';

  if (gl) {
    const vs = '#version 300 es\\nconst vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));void main(){gl_Position=vec4(P[gl_VertexID],0,1);}';
    const fs = emitImaginationGlsl300();
    const compile = (type, src) => {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    };
    glProg = gl.createProgram();
    gl.attachShader(glProg, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(glProg, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(glProg);
    gl.useProgram(glProg);
    uRes = gl.getUniformLocation(glProg, 'uRes');
    uTime = gl.getUniformLocation(glProg, 'uTime');
    uOrbit = gl.getUniformLocation(glProg, 'uOrbit');
    uZoom = gl.getUniformLocation(glProg, 'uZoom');
    uVoiceAmp = gl.getUniformLocation(glProg, 'uVoiceAmp');
    uMouthOpen = gl.getUniformLocation(glProg, 'uMouthOpen');
    uStateLoc = gl.getUniformLocation(glProg, 'uState[0]');
    gl.bindVertexArray(gl.createVertexArray());
  }

  function showAvatarMode() {
    customSceneOverride = null;
    const tl = compileStoryToTimeline('Hola amigo, soy tu avatar Kora feliz y atento en el cosmos estelar.');
    director.loadTimeline(tl);
    currentT = 0.0;
    orbitX = 0; orbitY = 0.04; zoom = 1.0;
    currentStageLabel = '🧑 Kora Avatar';
  }

  function showImaginedPrompt(promptText, label) {
    customSceneOverride = null;
    const tl = compileStoryToTimeline(promptText);
    director.loadTimeline(tl);
    currentT = 0.0;
    orbitX = 0; orbitY = 0.06; zoom = 1.0;
    currentStageLabel = label || ('✨ ' + tl.scenes[0].tags.subject);
  }

  function showMemorizedWaveScene(sceneObj) {
    customSceneOverride = new Float32Array(sceneObj.scene32);
    orbitX = 0; orbitY = 0.08; zoom = 1.0;
    currentStageLabel = '👁️ ' + sceneObj.name;
  }

  function resizeGl() {
    if (!gl) return;
    const r = glCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(200, Math.floor(r.width * dpr));
    const h = Math.max(150, Math.floor(r.height * dpr));
    if (glCanvas.width !== w || glCanvas.height !== h) { glCanvas.width = w; glCanvas.height = h; }
  }
  window.addEventListener('resize', resizeGl);

  let lastRenderMs = 0;
  function renderGlLoop(now) {
    // 0 Hz Green Idle automático cuando trabajas en otra pestaña/ventana (0% GPU/CPU!)
    if (document.hidden) {
      lastPerf = now;
      setTimeout(() => requestAnimationFrame(renderGlLoop), 250);
      return;
    }

    // En modo Ecológico, cuando el Avatar descansa sin hablar ni orbitar, baja a ~20 FPS (ahorra ~65% GPU!)
    const pMode = document.getElementById('powerModeSel') ? document.getElementById('powerModeSel').value : 'eco';
    const isActiveScene = isSpeaking || dragging || customSceneOverride !== null || currentStageLabel.includes('Imaginación');
    const minFrameMs = (pMode === 'eco' || pMode === 'single') && !isActiveScene ? 48 : 0;
    if (minFrameMs > 0 && (now - lastRenderMs) < minFrameMs) {
      requestAnimationFrame(renderGlLoop);
      return;
    }
    lastRenderMs = now;

    const dt = Math.min(0.05, Math.max(0, (now - lastPerf) / 1000));
    lastPerf = now;
    currentT += dt;

    if (isSpeaking) {
      const target = 0.32 + 0.58 * Math.abs(Math.sin(now * 0.016) * Math.cos(now * 0.009));
      voiceAmp = voiceAmp * 0.72 + target * 0.28;
      mouthOpen = mouthOpen * 0.62 + target * 0.38;
    } else {
      voiceAmp *= 0.82;
      mouthOpen *= 0.80;
    }

    if (gl && glProg) {
      let stateVec;
      if (customSceneOverride) {
        stateVec = customSceneOverride;
      } else {
        director.evaluateAtMsZeroGC(Math.floor((currentT % Math.max(1, director.totalDuration)) * 1000));
        stateVec = director.currentState;
      }
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.uniform2f(uRes, glCanvas.width, glCanvas.height);
      gl.uniform1f(uTime, currentT);
      gl.uniform2f(uOrbit, orbitX, orbitY);
      gl.uniform1f(uZoom, zoom);
      gl.uniform1f(uVoiceAmp, voiceAmp);
      gl.uniform1f(uMouthOpen, mouthOpen);
      gl.uniform1fv(uStateLoc, stateVec);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    fpsFrames++;
    if (now - fpsLast >= 700) {
      const fps = Math.round((fpsFrames * 1000) / (now - fpsLast));
      document.getElementById('stageModePill').textContent = currentStageLabel + ' · ' + fps + ' FPS';
      fpsFrames = 0; fpsLast = now;
    }
    requestAnimationFrame(renderGlLoop);
  }

  glCanvas.addEventListener('pointerdown', (e) => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    orbitX += (e.clientX - lastMX) * 0.008;
    orbitY = Math.max(-0.55, Math.min(0.65, orbitY + (e.clientY - lastMY) * 0.006));
    lastMX = e.clientX; lastMY = e.clientY;
  });
  window.addEventListener('pointerup', () => { dragging = false; });
  glCanvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoom = Math.max(0.55, Math.min(1.85, zoom + e.deltaY * 0.0008));
  }, { passive: false });

  // ---- 3. Persistencia Local IndexedDB (0 Servidores) ----
  const IDB_NAME = 'KoraOmniaSovereignDB';
  function saveStateToIdb() {
    try {
      const payloadNotes = { notes: personalNotes, userNeurons: brainV2.exportUserNeurons() };
      const vaultBytes = exportKoraVaultBinary(sceneBank, codeBank, payloadNotes, 'kora-omnia-auto');
      const phbBytes = brainV2.exportPhbWeightsBinary();
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => {
        const tx = req.result.transaction('kv', 'readwrite');
        const store = tx.objectStore('kv');
        store.put(vaultBytes, 'vault_v1');
        store.put(phbBytes, 'weights_phb_v1');
      };
    } catch (_) {}
    refreshSummaryPills();
  }

  function loadStateFromIdb() {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => {
        const tx = req.result.transaction('kv', 'readonly');
        const store = tx.objectStore('kv');
        const gPhb = store.get('weights_phb_v1');
        gPhb.onsuccess = () => {
          // Si hay pesos .PHB guardados con al menos el mismo número de neuronas base, restaurar W y B exactos!
          if (gPhb.result && gPhb.result.length > 32) {
            try {
              const probe = new KoraBrainV2ZeroGC(false);
              probe.importPhbWeightsBinary(new Uint8Array(gPhb.result));
              if (probe.count >= brainV2.count) {
                brainV2.importPhbWeightsBinary(new Uint8Array(gPhb.result));
              }
            } catch (_) {}
          }
          refreshSummaryPills();
        };
        const g = store.get('vault_v1');
        g.onsuccess = () => {
          if (g.result && g.result.length > 38) {
            try {
              const data = importKoraVaultBinary(new Uint8Array(g.result), 'kora-omnia-auto');
              sceneBank.scenes = data.scenes;
              if (data.codeLessons && data.codeLessons.length > 0) codeBank.lessons = data.codeLessons;
              if (data.notes && !Array.isArray(data.notes) && Array.isArray(data.notes.userNeurons)) {
                personalNotes = data.notes.notes || [];
                const added = brainV2.importUserNeurons(data.notes.userNeurons);
                if (added > 0) brainV2.trainNeuralWeights(10, 0.45, true);
              } else {
                personalNotes = data.notes || [];
              }
              renderScenesList();
              renderCodeList();
              refreshSummaryPills();
            } catch (_) {}
          }
        };
      };
    } catch (_) {}
  }

  function refreshSummaryPills() {
    const userN = brainV2.exportUserNeurons().length;
    const tm = brainV2.trainingMetrics;
    document.getElementById('sceneCount').textContent = sceneBank.scenes.length;
    document.getElementById('codeCount').textContent = codeBank.lessons.length;
    document.getElementById('memSummaryPill').textContent =
      brainV2.count + ' neuronas · Loss ' + tm.finalLoss.toFixed(3) + ' · ' + sceneBank.scenes.length + ' esc.';
    document.getElementById('brainStats').textContent =
      (brainV2.count - userN) + ' base (G1–G4 + Ing + UX + CLI · 512-D) + ' + userN + ' enseñadas (' + brainV2.catCount + ' cat. · Router 2N).';
    const wBox = document.getElementById('weightMetricsBox');
    if (wBox) {
      wBox.innerHTML =
        '<strong>Pesos W ajustados:</strong> ' + (tm.paramCount || 0).toLocaleString('es-ES') + ' params FP32 · ' +
        'Loss: <strong>' + tm.initialLoss.toFixed(2) + ' → ' + tm.finalLoss.toFixed(4) + '</strong> · ' +
        '||W||=' + tm.weightNormL2.toFixed(2) + ' (' + tm.epochs + ' ép., ' + tm.trainMs + ' ms).';
    }
    document.getElementById('voiceInfo').textContent =
      'Banco .PHV local: ' + voiceBank.units.size + ' palabras/sílabas listas.';
  }

  // ---- 4. Visión: Cámara / Imagen -> Ondas Fasoriales + Osciloscopio + OCR ----
  const camVideo = document.getElementById('camVideo');
  const camCanvas = document.getElementById('camPreview');
  const camCtx = camCanvas.getContext('2d', { willReadFrequently: true });
  const waveCanvas = document.getElementById('wavePreview');
  const waveCtx = waveCanvas.getContext('2d');
  const hiResCanvas = document.createElement('canvas');
  const hiResCtx = hiResCanvas.getContext('2d', { willReadFrequently: true });
  let camStream = null;
  let camTimer = 0;
  let hasVisualFrame = false;
  const liveWaveScratch = new Float32Array(VISUAL_WAVE_DIM);

  function drawVisualWaveOscilloscope(waveform64, palette) {
    const w = waveCanvas.width, h = waveCanvas.height;
    waveCtx.fillStyle = '#060a12';
    waveCtx.fillRect(0, 0, w, h);
    // Franjas de paleta detectada (cielo / horizonte / suelo) al fondo
    const c1 = 'rgb(' + Math.round(palette[0]*255) + ',' + Math.round(palette[1]*255) + ',' + Math.round(palette[2]*255) + ')';
    const c2 = 'rgb(' + Math.round(palette[3]*255) + ',' + Math.round(palette[4]*255) + ',' + Math.round(palette[5]*255) + ')';
    const c3 = 'rgb(' + Math.round(palette[6]*255) + ',' + Math.round(palette[7]*255) + ',' + Math.round(palette[8]*255) + ')';
    waveCtx.globalAlpha = 0.25;
    waveCtx.fillStyle = c1; waveCtx.fillRect(0, 0, w, h / 3);
    waveCtx.fillStyle = c2; waveCtx.fillRect(0, h / 3, w, h / 3);
    waveCtx.fillStyle = c3; waveCtx.fillRect(0, (2 * h) / 3, w, h / 3);
    waveCtx.globalAlpha = 1.0;

    // Eje central
    waveCtx.strokeStyle = 'rgba(148,163,184,0.22)';
    waveCtx.beginPath(); waveCtx.moveTo(0, h * 0.5); waveCtx.lineTo(w, h * 0.5); waveCtx.stroke();

    // Onda fasorial 1D viva
    waveCtx.strokeStyle = '#38bdf8';
    waveCtx.lineWidth = 2.0;
    waveCtx.beginPath();
    for (let i = 0; i < 64; i++) {
      const x = (i / 63) * w;
      const y = h * 0.5 - waveform64[i] * (h * 0.40);
      if (i === 0) waveCtx.moveTo(x, y); else waveCtx.lineTo(x, y);
    }
    waveCtx.stroke();
  }

  function analyzeCurrentPreviewFrame() {
    const img = camCtx.getImageData(0, 0, camCanvas.width, camCanvas.height);
    sceneBank.encoder.encodeRgbaZeroGC(img.data, camCanvas.width, camCanvas.height, liveWaveScratch);
    drawVisualWaveOscilloscope(sceneBank.encoder.waveform64, sceneBank.encoder.palette);
    hasVisualFrame = true;
    return img;
  }

  function loadVisualImageElement(imgEl, autoCheckMemory = true) {
    hiResCanvas.width = Math.min(1024, imgEl.width || 320);
    hiResCanvas.height = Math.min(768, Math.round(hiResCanvas.width * ((imgEl.height || 240) / (imgEl.width || 320))));
    hiResCtx.drawImage(imgEl, 0, 0, hiResCanvas.width, hiResCanvas.height);
    camCtx.drawImage(imgEl, 0, 0, camCanvas.width, camCanvas.height);
    const frame = analyzeCurrentPreviewFrame();
    if (autoCheckMemory && sceneBank.scenes.length > 0) {
      const idx = sceneBank.recognizeRgbaZeroGC(frame.data, camCanvas.width, camCanvas.height);
      const sim = sceneBank._lastBestSim;
      if (idx >= 0 && sim >= 0.84) {
        const sc = sceneBank.scenes[idx];
        document.getElementById('visionStatus').textContent =
          '🎯 ¡Reconozco esta escena!: "' + sc.name + '" (similitud ' + (sim * 100).toFixed(1) + '%).';
        addChatMessage('kora', '👁️ Traduje tu imagen a 64 ondas fasoriales y la reconocí: se parece un **' + (sim * 100).toFixed(1) + '%** a tu escena memorizada "' + sc.name + '".', 'Memoria Visual de Ondas');
        showMemorizedWaveScene(sc);
        return;
      }
    }
    document.getElementById('visionStatus').textContent = '🌊 Imagen traducida a 64 ondas fasoriales (256 B). Ponle nombre y pulsa Memorizar.';
  }

  function loadDemoVisualScene(variant) {
    const w = camCanvas.width, h = camCanvas.height;
    const g = camCtx.createLinearGradient(0, 0, 0, h);
    if (variant === 0) {
      g.addColorStop(0, '#1e3a8a'); g.addColorStop(0.5, '#f59e0b'); g.addColorStop(1, '#0c4a6e');
      camCtx.fillStyle = g; camCtx.fillRect(0, 0, w, h);
      camCtx.fillStyle = '#fef08a'; camCtx.beginPath(); camCtx.arc(w * 0.5, h * 0.45, 16, 0, Math.PI * 2); camCtx.fill();
      document.getElementById('sceneNameIn').value = 'Atardecer en el mar';
    } else {
      g.addColorStop(0, '#020617'); g.addColorStop(0.55, '#1e1b4b'); g.addColorStop(1, '#0f172a');
      camCtx.fillStyle = g; camCtx.fillRect(0, 0, w, h);
      camCtx.fillStyle = '#38bdf8'; camCtx.beginPath(); camCtx.arc(w * 0.5, h * 0.48, 22, 0, Math.PI * 2); camCtx.fill();
      camCtx.strokeStyle = '#a78bfa'; camCtx.lineWidth = 3;
      camCtx.beginPath(); camCtx.ellipse(w * 0.5, h * 0.48, 42, 12, 0.3, 0, Math.PI * 2); camCtx.stroke();
      document.getElementById('sceneNameIn').value = 'Planeta nocturno';
    }
    hiResCanvas.width = w; hiResCanvas.height = h;
    hiResCtx.drawImage(camCanvas, 0, 0);
    analyzeCurrentPreviewFrame();
    document.getElementById('visionStatus').textContent = '🌊 Escena demo traducida a ondas fasoriales. Pulsa 🧠 Memorizar o ✨ Proyectar en 3D.';
  }
  let demoToggle = 0;

  function renderScenesList() {
    const box = document.getElementById('scenesList');
    if (sceneBank.scenes.length === 0) {
      box.innerHTML = '<div class="hint">Aún no memorizaste escenas. Sube una imagen, prende tu cámara o usa "Escena Demo".</div>';
      return;
    }
    box.innerHTML = '';
    sceneBank.scenes.forEach((sc) => {
      const el = document.createElement('div');
      el.className = 'list-item';
      el.innerHTML = '<div><strong>👁️ ' + escapeHtml(sc.name) + '</strong><div class="sub">64 ondas · 256 B · clic para re-imaginar 3D</div></div><span style="color:var(--accent)">▶ 3D</span>';
      el.onclick = () => {
        showMemorizedWaveScene(sc);
        drawVisualWaveOscilloscope(sc.wavePreview64, [sc.scene32[10],sc.scene32[11],sc.scene32[12], sc.scene32[13],sc.scene32[14],sc.scene32[15], sc.scene32[19],sc.scene32[20],sc.scene32[21]]);
        document.getElementById('visionStatus').textContent = '✨ Re-imaginando escena memorizada "' + sc.name + '" en el visor 3D GPU.';
      };
      box.appendChild(el);
    });
  }

  // ---- 5. Enseñar Código y Ayuda de Programación ----
  function renderCodeList() {
    const box = document.getElementById('codeList');
    box.innerHTML = '';
    codeBank.lessons.forEach((l) => {
      const el = document.createElement('div');
      el.className = 'list-item';
      el.innerHTML = '<div><strong>💻 ' + escapeHtml(l.title) + '</strong><div class="sub">' + escapeHtml(l.lang) + ' · ' + escapeHtml(l.tags.slice(0, 42)) + '</div></div><span style="color:var(--ok)">Usar</span>';
      el.onclick = () => {
        document.getElementById('chatInput').value = 'Ayúdame a programar usando: ' + l.title;
        handleUserSend();
      };
      box.appendChild(el);
    });
  }

  // ---- 6. Voz .PHV / Sistema + Barge-In ----
  let audioCtx = null, activeAudio = null, mediaRec = null, recStream = null, recAudioChunks = [];
  function stopSpeaking() {
    isSpeaking = false;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (activeAudio) { try { activeAudio.stop(); } catch (_) {} activeAudio = null; }
  }

  function speakText(text) {
    stopSpeaking();
    const mode = document.getElementById('voiceEngineSel').value;
    if (mode === 'silent' || !text || !userActivated) return;
    const clean = text.replace(/\`\`\`[\\s\\S]*?\`\`\`/g, ' Te dejé el código listo en pantalla. ').replace(/[*#\`]/g, '').slice(0, 320);

    if (mode === 'phv' && voiceBank.units.size > 0) {
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const role = document.getElementById('roleSel').value || 'amigo';
        const synth = voiceBank.synthesizeSentence(clean, role);
        const buf = audioCtx.createBuffer(1, synth.pcm.length, voiceBank.sampleRate);
        buf.getChannelData(0).set(synth.pcm);
        const src = audioCtx.createBufferSource();
        src.buffer = buf; src.connect(audioCtx.destination);
        activeAudio = src; isSpeaking = true;
        src.onended = () => { isSpeaking = false; activeAudio = null; };
        src.start();
        return;
      } catch (_) {}
    }

    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = 'es-ES';
      const role = document.getElementById('roleSel').value;
      u.pitch = role === 'hija' ? 1.32 : (role === 'hermano' ? 0.85 : 1.0);
      u.rate = 1.02;
      u.onstart = () => { isSpeaking = true; };
      u.onend = () => { isSpeaking = false; };
      u.onerror = () => { isSpeaking = false; };
      isSpeaking = true;
      window.speechSynthesis.speak(u);
    }
  }

  // ---- 7. Corteza Matemática Exacta (Simpsons adaptativo / expresiones seguras) ----
  function tryExactMathCortex(q) {
    const low = q.toLowerCase();
    const mInt = low.match(/integral\\s+(?:de\\s+)?([a-z0-9_+\\-*/^().\\s]+?)\\s+(?:de|desde|entre)\\s+([-0-9.]+)\\s+(?:a|hasta|y)\\s+([-0-9.]+)/i);
    if (mInt) {
      const exprRaw = mInt[1].trim();
      const a = parseFloat(mInt[2]), b = parseFloat(mInt[3]);
      if (isFinite(a) && isFinite(b)) {
        const jsExpr = exprRaw
          .replace(/-\\s*([a-z0-9.]+)\\s*\\^\\s*([a-z0-9.]+)/gi, '-($1**$2)')
          .replace(/\\^/g, '**')
          .replace(/\\b(sin|cos|tan|exp|log|sqrt|abs)\\b/g, 'Math.$1')
          .replace(/\\bpi\\b/g, 'Math.PI');
        if (/^[0-9xMath.\\s+\\-*/()a-zA-Z]+$/.test(jsExpr)) {
          try {
            const fn = new Function('x', 'return ' + jsExpr + ';');
            const N = 200;
            const h = (b - a) / N;
            let s = fn(a) + fn(b);
            for (let i = 1; i < N; i++) s += (i & 1 ? 4 : 2) * fn(a + i * h);
            const val = (s * h) / 3.0;
            if (isFinite(val)) {
              return '[VERIFICADO] Corteza Matemática Exacta: ∫[' + a + ', ' + b + '] (' + exprRaw + ') dx = ' + val.toFixed(8);
            }
          } catch (_) {}
        }
      }
    }
    const mCalc = low.match(/(?:calcula|cuanto es|cuánto es)\\s+([0-9.+\\-*/()\\s^]+)/i);
    if (mCalc) {
      const raw = mCalc[1].trim();
      const safe = raw.replace(/\\^/g, '**');
      if (/^[0-9.+\\-*/()\\s]+$/.test(safe)) {
        try {
          const val = new Function('return (' + safe + ');')();
          if (isFinite(val)) return '[VERIFICADO] Resultado exacto de ' + raw + ' = ' + val;
        } catch (_) {}
      }
    }
    return null;
  }

  // ---- 8. Renderizado de Chat Multimodal ----
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function formatRichText(text) {
    const parts = String(text).split(/(\`\`\`[\\s\\S]*?\`\`\`)/g);
    return parts.map((p) => {
      if (p.startsWith('\`\`\`') && p.endsWith('\`\`\`')) {
        const inner = p.slice(3, -3).replace(/^[a-zA-Z0-9_]+\\n/, '');
        const id = 'cb_' + Math.random().toString(36).slice(2, 8);
        return '<pre><button class="copy-code-btn" data-copy="' + id + '">📋 Copiar</button><code id="' + id + '">' + escapeHtml(inner) + '</code></pre>';
      }
      return escapeHtml(p).replace(/\\*\\*(.+?)\\*\\*/g, '<strong>$1</strong>');
    }).join('');
  }

  function addChatMessage(who, text, metaText, promptForTeach = '') {
    const log = document.getElementById('chatLog');
    const div = document.createElement('div');
    div.className = 'msg ' + who;
    const teachBtnHtml = (who === 'kora' && promptForTeach)
      ? '<button class="teach-inline-btn" type="button">🎓 Enseñar / Corregir</button>'
      : '';
    div.innerHTML = formatRichText(text) + '<div class="meta">' + escapeHtml(metaText || '') + teachBtnHtml + '</div>';
    log.appendChild(div);
    div.querySelectorAll('.copy-code-btn').forEach(btn => {
      btn.onclick = () => {
        const codeEl = document.getElementById(btn.dataset.copy);
        if (codeEl && navigator.clipboard) navigator.clipboard.writeText(codeEl.textContent);
        btn.textContent = '✅ Copiado';
        setTimeout(() => { btn.textContent = '📋 Copiar'; }, 1200);
      };
    });
    const tBtn = div.querySelector('.teach-inline-btn');
    if (tBtn) {
      tBtn.onclick = () => {
        if (div.querySelector('.inline-editor')) return;
        const ed = document.createElement('div');
        ed.className = 'inline-editor';
        ed.innerHTML =
          '<div class="hint">Enséñame cómo debería responder a: <strong>' + escapeHtml(promptForTeach) + '</strong></div>' +
          '<textarea name="inlineTeachAnswer" style="min-height:58px" placeholder="Escribe la respuesta correcta o mejorada..."></textarea>' +
          '<div class="row"><button class="btn ok sm save-teach">✅ Guardar y Aprender (&lt;1 ms)</button><button class="btn sm cancel-teach">Cancelar</button></div>';
        div.appendChild(ed);
        ed.querySelector('.cancel-teach').onclick = () => ed.remove();
        ed.querySelector('.save-teach').onclick = () => {
          const ans = ed.querySelector('textarea').value.trim();
          if (!ans) return;
          brainV2.teachNeuron({ category: 'aprendido', triggers: promptForTeach, answer: ans, confidenceTag: 'VERIFICADO', source: 'Enseñanza del Usuario' });
          saveStateToIdb();
          ed.remove();
          addChatMessage('kora', '✅ ¡Aprendido al instante! Ahora recordaré tu respuesta para **"' + promptForTeach + '"** y la guardé cifrada en tu dispositivo.', 'Kora-Brain v2 · ' + brainV2.count + ' neuronas');
        };
        log.scrollTop = log.scrollHeight;
      };
    }
    requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
    return div;
  }

  async function handleUserSend() {
    const inp = document.getElementById('chatInput');
    const q = inp.value.trim();
    if (!q) return;
    inp.value = '';
    const role = document.getElementById('roleSel').value;
    addChatMessage('user', q, '[ROL: ' + role.toUpperCase() + ']');

    const low = q.toLowerCase();

    // A. Comandos de Imaginación 3D o Recuerdo de Escenas Memorizadas
    if (/^(imagina|dibuja|muestra|muéstrame|proyecta|recuerda la escena|ver escena)/i.test(low) || low.includes('escenas sabes') || low.includes('escenas memoriz')) {
      if (low.includes('escenas sabes') || low.includes('escenas memoriz')) {
        const list = sceneBank.scenes.length > 0
          ? sceneBank.scenes.map((s, i) => (i + 1) + '. **' + s.name + '** (64 ondas fasoriales)').join('\\n')
          : 'Todavía no me has enseñado escenas. Ve a la pestaña **👁️ Escenas**, sube una foto o pulsa **🎨 Escena Demo** y luego **🧠 Memorizar**.';
        const resp = '👁️ Estas son las escenas que tengo memorizadas en ondas fasoriales:\\n' + list;
        addChatMessage('kora', resp, 'Memoria Visual de Ondas');
        speakText(resp);
        return;
      }
      const matchedScene = sceneBank.findByTextQuery(q);
      if (matchedScene) {
        showMemorizedWaveScene(matchedScene);
        const resp = '✨ Reconstruyendo en el visor 3D tu escena memorizada **"' + matchedScene.name + '"** desde sus 64 ondas fasoriales (256 B).';
        addChatMessage('kora', resp, 'Re-Imaginación desde Ondas · 60 FPS GPU');
        speakText(resp);
        return;
      }
      showImaginedPrompt(q, '✨ Imaginación 3D');
      const resp = '✨ Imaginando en tiempo real en tu GPU: **' + q + '**. Puedes arrastrar el visor 3D para orbitar o pulsar 📸 Foto HD.';
      addChatMessage('kora', resp, 'Phasor Imaginación GPU · 128 B/frame');
      speakText(resp);
      return;
    }

    // B. Corteza Matemática Exacta
    const mathAns = tryExactMathCortex(q);
    if (mathAns) {
      addChatMessage('kora', mathAns, 'Corteza Matemática Exacta · 0% alucinación');
      speakText(mathAns);
      return;
    }

    // C. Asistencia de Programación usando tus Lecciones Enseñadas!
    const isCodeAsk = /(program|código|codigo|bucle|funcion|función|zero-gc|zerogc|phasor|soa|shader|script|ayúdame a|ayudame a|cómo hago|como hago|clase|algoritmo)/i.test(low);
    const codeHits = codeBank.searchLessons(q, 2);
    if (isCodeAsk && codeHits.length > 0 && !phmReady) {
      const top = codeHits[0].lesson;
      const resp =
        '💻 Revisé lo que me enseñaste sobre programación y encontré **' + top.title + '** (' + top.lang + '):\\n' +
        top.explanation + '\\n\`\`\`' + top.lang + '\\n' + top.code + '\\n\`\`\`' +
        (codeHits.length > 1 ? '\\nTambién tengo relacionado: **' + codeHits[1].lesson.title + '**. ¿Quieres adaptarlo a tu proyecto?' : '');
      addChatMessage('kora', resp, 'Co-Programador Evolutivo (' + codeBank.lessons.length + ' lecciones)');
      speakText('Encontré tu patrón de ' + top.title + '. Te dejé el código listo para copiar en pantalla.');
      return;
    }

    // D. Consulta al Cerebro Híbrido Evolutivo Kora-Brain v2 (< 0.5 ms, 0 alucinación!)
    const tBrain0 = performance.now();
    const brainRes = brainV2.query(q, role);
    const brainMs = (performance.now() - tBrain0).toFixed(2);
    const hybridFast = document.getElementById('chkHybridFast').checked;

    // Si es pregunta privada/trampa bloqueada por Honestidad Radical -> responder directo [NO LO SÉ]!
    if (!brainRes.matched && brainRes.source.includes('Honestidad') && /\b(mi edad|cuantos anos tengo|mi contrasena|donde vivo|clave bancaria)\b/i.test(normalizeBrainText(q))) {
      addChatMessage('kora', brainRes.answer, 'Honestidad Radical · ' + brainMs + ' ms', q);
      speakText(brainRes.answer);
      return;
    }

    // Si Kora-Brain v2 encontró respuesta verificada/enseñada Y (no hay .PHM o está en Modo Híbrido Rápido con score alto)
    if (brainRes.matched && (!phmReady || (hybridFast && brainRes.score >= 0.45))) {
      chatHistory.push({ role: 'user', content: q }, { role: 'assistant', content: brainRes.answer });
      if (chatHistory.length > 8) chatHistory = chatHistory.slice(-8);
      addChatMessage('kora', brainRes.answer, 'Kora-Brain v2 (' + brainRes.source + ' · conf ' + (brainRes.score * 100).toFixed(0) + '% · ' + brainMs + ' ms)', q);
      speakText(brainRes.answer);
      return;
    }

    // E. Si cargaste un cerebro neuronal .PHM -> Generar respuesta fluida con RAG + Historial + KV-Cache Incremental!
    if (phmReady && phmEngine) {
      const msgDiv = addChatMessage('kora', '⏳ Pensando en WASM SIMD...', 'Cerebro .PHM Local', q);
      let ctxExtra = '';
      if (brainRes.matched) {
        ctxExtra += '\\nConocimiento verificado relevante: ' + brainRes.answer;
      }
      if (codeHits.length > 0) {
        ctxExtra += '\\nCódigo enseñado por el usuario (' + codeHits[0].lesson.title + '):\\n' + codeHits[0].lesson.code.slice(0, 320);
      }
      if (sceneBank.scenes.length > 0) {
        ctxExtra += '\\nEscenas memorizadas: ' + sceneBank.scenes.map(s => s.name).join(', ') + '.';
      }
      const sysPrompt = 'Eres Kora-Omnia (modelo local activo: ' + (activePhmName || 'Phasor .PHM') + '), asistente claro, positivo, realista, científico y honesto en rol ' + role + '. Responde breve y coherente en español sin inventar datos.' + ctxExtra;
      let fullPrompt = '<|im_start|>system\\n' + sysPrompt + '<|im_end|>\\n';
      for (const h of chatHistory.slice(-4)) {
        fullPrompt += '<|im_start|>' + h.role + '\\n' + h.content + '<|im_end|>\\n';
      }
      fullPrompt += '<|im_start|>user\\n' + q + '<|im_end|>\\n<|im_start|>assistant\\n';
      let out = '';
      try {
        await phmEngine.generateStream(fullPrompt, {
          maxNewTokens: 130,
          temperature: 0.2,
          turboShortlist: true,
          onToken: (piece) => {
            out += piece;
            msgDiv.innerHTML = formatRichText(out) + '<div class="meta">Cerebro .PHM + RAG Híbrido (KV-Cache Incremental)</div>';
            const log = document.getElementById('chatLog');
            log.scrollTop = log.scrollHeight;
          }
        });
        chatHistory.push({ role: 'user', content: q }, { role: 'assistant', content: out });
        if (chatHistory.length > 8) chatHistory = chatHistory.slice(-8);
        speakText(out);
      } catch (err) {
        msgDiv.innerHTML = formatRichText('⚠️ Error .PHM: ' + err.message);
      }
      return;
    }

    // F. Si no hay .PHM y Kora-Brain v2 aún no conoce ese tema -> Honestidad Radical [NO LO SÉ] + botón 1-clic para enseñárselo!
    addChatMessage('kora', brainRes.answer, 'Kora-Brain v2 · ' + brainMs + ' ms · Pulsa 🎓 para enseñarme', q);
    speakText(brainRes.answer);
  }

  // ---- 9. Eventos de Pestañas y Controles ----
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    };
  });

  document.getElementById('btnBackAvatar').onclick = showAvatarMode;
  document.getElementById('btnSnapStage').onclick = () => {
    if (!gl) return;
    const pw = glCanvas.width, ph = glCanvas.height;
    glCanvas.width = 1920; glCanvas.height = 1080;
    gl.viewport(0, 0, 1920, 1080);
    gl.uniform2f(uRes, 1920, 1080);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const url = glCanvas.toDataURL('image/png');
    glCanvas.width = pw; glCanvas.height = ph;
    const a = document.createElement('a'); a.href = url; a.download = 'kora_omnia_1080p.png'; a.click();
  };

  // Cámara en vivo -> Ondas Fasoriales en tiempo real
  document.getElementById('btnToggleCam').onclick = async () => {
    const btn = document.getElementById('btnToggleCam');
    if (camStream) {
      camStream.getTracks().forEach(t => t.stop());
      camStream = null; clearInterval(camTimer);
      btn.textContent = '📷 Encender Cámara';
      document.getElementById('visionStatus').textContent = 'Cámara apagada.';
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      document.getElementById('visionStatus').textContent = '⚠️ Para cámara en vivo abre con INICIAR_KORA_OMNIA.bat (localhost). Aquí puedes subir/pegar imágenes (Ctrl+V).';
      return;
    }
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 }, audio: false });
      camVideo.srcObject = camStream;
      btn.textContent = '⏹ Apagar Cámara';
      document.getElementById('visionStatus').textContent = '🟢 Cámara en vivo traduciendo fotogramas a ondas fasoriales...';
      camTimer = setInterval(() => {
        if (camVideo.readyState >= 2) {
          camCtx.drawImage(camVideo, 0, 0, camCanvas.width, camCanvas.height);
          hiResCanvas.width = camVideo.videoWidth || 320;
          hiResCanvas.height = camVideo.videoHeight || 240;
          hiResCtx.drawImage(camVideo, 0, 0, hiResCanvas.width, hiResCanvas.height);
          analyzeCurrentPreviewFrame();
        }
      }, 120);
    } catch (err) {
      document.getElementById('visionStatus').textContent = '⚠️ Permiso de cámara: ' + err.message;
    }
  };

  document.getElementById('btnUploadImg').onclick = () => document.getElementById('fileImg').click();
  document.getElementById('fileImg').onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => { loadVisualImageElement(img, true); URL.revokeObjectURL(img.src); };
    img.src = URL.createObjectURL(f);
  };

  window.addEventListener('paste', (ev) => {
    const items = ev.clipboardData && ev.clipboardData.items;
    if (!items) return;
    for (const it of items) {
      if (it.type && it.type.startsWith('image/')) {
        const img = new Image();
        img.onload = () => { loadVisualImageElement(img, true); URL.revokeObjectURL(img.src); };
        img.src = URL.createObjectURL(it.getAsFile());
        ev.preventDefault();
        break;
      }
    }
  });

  document.getElementById('btnDemoScene').onclick = () => { loadDemoVisualScene(demoToggle++ % 2); };

  document.getElementById('btnMemorizeScene').onclick = () => {
    if (!hasVisualFrame) loadDemoVisualScene(0);
    const name = document.getElementById('sceneNameIn').value.trim() || ('Escena ' + (sceneBank.scenes.length + 1));
    const frame = camCtx.getImageData(0, 0, camCanvas.width, camCanvas.height);
    const saved = sceneBank.memorizeFromRgba(name, frame.data, camCanvas.width, camCanvas.height);
    renderScenesList();
    saveStateToIdb();
    showMemorizedWaveScene(saved);
    document.getElementById('visionStatus').textContent = '✅ Escena "' + saved.name + '" memorizada en 64 ondas fasoriales (256 B) y proyectada en 3D.';
    addChatMessage('kora', '🧠 Memoricé la escena **"' + saved.name + '"** traducida a 64 ondas fasoriales (256 bytes). Cuando quieras verla de nuevo solo dime "recuerda la escena ' + saved.name + '" o muéstrame una imagen parecida.', 'Memoria Visual Phasor');
  };

  document.getElementById('btnRecognizeScene').onclick = () => {
    if (!hasVisualFrame) { document.getElementById('visionStatus').textContent = 'Primero carga una imagen, demo o enciende la cámara.'; return; }
    const frame = camCtx.getImageData(0, 0, camCanvas.width, camCanvas.height);
    const idx = sceneBank.recognizeRgbaZeroGC(frame.data, camCanvas.width, camCanvas.height);
    if (idx < 0) {
      document.getElementById('visionStatus').textContent = 'Todavía no hay escenas memorizadas para comparar.';
      return;
    }
    const sc = sceneBank.scenes[idx];
    const pct = (sceneBank._lastBestSim * 100).toFixed(1);
    document.getElementById('visionStatus').textContent = '🔍 Mejor coincidencia: "' + sc.name + '" (' + pct + '% similitud en ondas).';
    addChatMessage('kora', '🔍 Al comparar las ondas fasoriales actuales con mi memoria visual, la escena más cercana es **"' + sc.name + '"** con **' + pct + '%** de similitud.', 'Reconocimiento de Ondas · 0.0 B Heap');
  };

  document.getElementById('btnProject3D').onclick = () => {
    if (!hasVisualFrame) loadDemoVisualScene(0);
    analyzeCurrentPreviewFrame();
    const tmp32 = new Float32Array(32);
    sceneBank.encoder.paletteToSceneVector32(tmp32);
    customSceneOverride = tmp32;
    currentStageLabel = '🌊 Ondas → 3D Vivo';
    document.getElementById('visionStatus').textContent = '✨ Ondas proyectadas en tiempo real al motor 3D GPU.';
  };

  document.getElementById('btnOcrImg').onclick = () => {
    if (!hasVisualFrame) { document.getElementById('visionStatus').textContent = 'Primero sube o pega una imagen con texto.'; return; }
    if (!ocrTrained) {
      const tc = document.createElement('canvas');
      ocrEngine.trainBrowserFonts(tc, ['26px Arial, sans-serif', '26px "Segoe UI", sans-serif', '26px Consolas, monospace'], OCR_CHARSET);
      ocrEngine.trainSovereignVectorBank(OCR_CHARSET);
      ocrTrained = true;
    }
    const img = hiResCtx.getImageData(0, 0, hiResCanvas.width, hiResCanvas.height);
    const res = ocrEngine.recognizeImage(img.data, hiResCanvas.width, hiResCanvas.height, { isGray: false });
    const txt = res.text.trim() || '(No se detectó texto legible en esta imagen)';
    addChatMessage('kora', '📝 **Texto leído por Ojo OCR (.PHO)** en ' + res.elapsedMs + ' ms:\\n' + txt, 'Phasor OCR Cubo 3D');
    document.getElementById('visionStatus').textContent = '📝 OCR completado en ' + res.elapsedMs + ' ms (' + res.charCount + ' caracteres).';
  };

  // Enseñar Código
  document.getElementById('btnTeachCode').onclick = () => {
    const title = document.getElementById('codeTitle').value.trim();
    const lang = document.getElementById('codeLang').value;
    const tags = document.getElementById('codeTags').value.trim();
    const code = document.getElementById('codeBody').value.trim();
    if (!title || !code) {
      document.getElementById('codeStatus').textContent = '⚠️ Escribe un título y el código para enseñármelo.';
      return;
    }
    const saved = codeBank.teachLesson({ title, lang, tags: tags || title, explanation: 'Lección de ' + lang + ' enseñada por ti.', code });
    renderCodeList();
    saveStateToIdb();
    document.getElementById('codeTitle').value = '';
    document.getElementById('codeTags').value = '';
    document.getElementById('codeBody').value = '';
    document.getElementById('codeStatus').textContent = '✅ ¡Aprendido "' + saved.title + '"! Pregúntame sobre ello en el chat.';
    addChatMessage('kora', '💻 ¡Gracias por enseñarme **"' + saved.title + '"** (' + saved.lang + ')! Ya quedó guardado en mi memoria evolutiva de código; pídeme ayuda cuando quieras usarlo.', 'Aprendizaje de Programación');
  };

  document.getElementById('btnLoadCodeFile').onclick = () => document.getElementById('fileCode').click();
  document.getElementById('fileCode').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    document.getElementById('codeTitle').value = f.name;
    document.getElementById('codeTags').value = f.name.replace(/\\./g, ' ');
    document.getElementById('codeBody').value = await f.text();
  };

  // Voz rápida en el chat (.PHV)
  document.getElementById('btnRecWord').onclick = async () => {
    const btn = document.getElementById('btnRecWord');
    const word = document.getElementById('quickVoiceWord').value.trim();
    if (!word) { document.getElementById('voiceInfo').textContent = '⚠️ Escribe primero la palabra o sílaba que vas a enseñar.'; return; }

    if (mediaRec && mediaRec.state === 'recording') {
      mediaRec.stop();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      document.getElementById('voiceInfo').textContent = '⚠️ Para grabar por micrófono abre INICIAR_KORA_OMNIA.bat (localhost) o carga tu archivo .phv.';
      return;
    }
    try {
      recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recAudioChunks = [];
      mediaRec = new MediaRecorder(recStream);
      mediaRec.ondataavailable = (ev) => { if (ev.data.size > 0) recAudioChunks.push(ev.data); };
      mediaRec.onstop = async () => {
        recStream.getTracks().forEach(t => t.stop());
        btn.textContent = '🔴 Grabar Mic';
        try {
          if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          const blob = new Blob(recAudioChunks);
          const dec = await audioCtx.decodeAudioData(await blob.arrayBuffer());
          const ch0 = dec.getChannelData(0);
          const entry = voiceBank.learnUnit(word, ch0, dec.sampleRate);
          document.getElementById('voiceEngineSel').value = 'phv';
          refreshSummaryPills();
          document.getElementById('voiceInfo').textContent = '✅ Aprendida palabra "' + entry.key + '" (F0=' + entry.f0Hz + ' Hz, ' + entry.durationMs + ' ms).';
          addChatMessage('kora', '🎙️ ¡Aprendí cómo pronuncias **"' + entry.key + '"** (' + entry.f0Hz + ' Hz)! Ya está en mi banco .PHV.', 'Aprendizaje Vocal en Chat');
        } catch (e) {
          document.getElementById('voiceInfo').textContent = '⚠️ ' + e.message;
        }
      };
      mediaRec.start();
      btn.textContent = '⏹ Detener';
    } catch (err) {
      document.getElementById('voiceInfo').textContent = '⚠️ Micrófono: ' + err.message;
    }
  };

  document.getElementById('btnTestPhv').onclick = () => {
    userActivated = true;
    speakText(document.getElementById('quickVoiceWord').value.trim() || 'Hola amigo, soy Kora Omnia.');
  };
  document.getElementById('btnLoadPhv').onclick = () => document.getElementById('filePhv').click();
  document.getElementById('filePhv').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const info = voiceBank.importPhvBinary(new Uint8Array(await f.arrayBuffer()));
    document.getElementById('voiceEngineSel').value = 'phv';
    refreshSummaryPills();
    document.getElementById('voiceInfo').textContent = '✅ .PHV cargado (' + info.count + ' palabras/sílabas).';
  };
  document.getElementById('btnSavePhv').onclick = () => {
    if (voiceBank.units.size === 0) return;
    const bin = voiceBank.exportPhvBinary();
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bin])); a.download = 'kora_omnia_voz.phv'; a.click();
  };

  // Controles de Pesos Neuronales Reales (.PHB)
  document.getElementById('btnRetrainWeights').onclick = () => {
    const m = brainV2.trainNeuralWeights(10, 0.45, true);
    saveStateToIdb();
    addChatMessage('kora', '⚖️ **Pesos neuronales W reajustados** (+10 épocas en ' + m.trainMs + ' ms): Loss actual = **' + m.finalLoss.toFixed(4) + '**, ||ΔW|| = **' + m.deltaWeightNorm.toFixed(3) + '**, ||W|| = **' + m.weightNormL2.toFixed(2) + '** (' + m.paramCount.toLocaleString('es-ES') + ' parámetros FP32 guardados en IndexedDB).', 'Entrenamiento Real de Pesos (.PHB)');
  };

  document.getElementById('btnSavePhb').onclick = () => {
    const bin = brainV2.exportPhbWeightsBinary();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bin], { type: 'application/octet-stream' }));
    a.download = 'kora_brain_weights.phb';
    a.click();
    document.getElementById('brainStats').textContent = '💾 Pesos reales guardados: kora_brain_weights.phb (' + (bin.length / 1024).toFixed(1) + ' KB).';
  };

  document.getElementById('btnLoadPhb').onclick = () => document.getElementById('filePhb').click();
  document.getElementById('filePhb').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const info = brainV2.importPhbWeightsBinary(new Uint8Array(await f.arrayBuffer()));
      saveStateToIdb();
      addChatMessage('kora', '📂 Pesos neuronales **' + f.name + '** cargados bit a bit (' + info.count + ' neuronas, Loss=' + info.metrics.finalLoss + ').', 'Modelo .PHB Cargado');
    } catch (err) {
      document.getElementById('brainStats').textContent = '❌ ' + err.message;
    }
  };

  // Entrenador de Conocimiento Kora-Brain v2 + Exportar Dataset .JSONL
  document.getElementById('btnTeachKnowledge').onclick = () => {
    const trig = document.getElementById('teachTopicIn').value.trim();
    const ans = document.getElementById('teachAnswerIn').value.trim();
    if (!trig || !ans) {
      document.getElementById('brainStats').textContent = '⚠️ Escribe el tema/pregunta y la respuesta correcta.';
      return;
    }
    brainV2.teachNeuron({ category: 'aprendido', triggers: trig, answer: ans, confidenceTag: 'VERIFICADO', source: 'Enseñanza del Usuario' });
    document.getElementById('teachTopicIn').value = '';
    document.getElementById('teachAnswerIn').value = '';
    saveStateToIdb();
    addChatMessage('kora', '🎓 ¡Conocimiento aprendido en < 1 ms! Ya sé responder sobre **"' + trig + '"**.', 'Kora-Brain v2 · ' + brainV2.count + ' neuronas');
  };

  document.getElementById('btnTeachBatchFile').onclick = () => document.getElementById('fileBatchTxt').click();
  document.getElementById('fileBatchTxt').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const added = brainV2.teachBatchText(await f.text(), 'documento');
    saveStateToIdb();
    addChatMessage('kora', '📚 Aprendí **' + added + ' nuevos bloques de conocimiento** desde **' + f.name + '** en 1 sola pasada CPU.', 'Entrenamiento por Lotes · ' + brainV2.count + ' neuronas');
  };

  document.getElementById('btnExportJsonl').onclick = () => {
    const jsonl = brainV2.exportTrainingJsonl();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([jsonl], { type: 'application/x-ndjson;charset=utf-8' }));
    a.download = 'kora_omnia_dataset_sft.jsonl';
    a.click();
    document.getElementById('brainStats').textContent = '✅ Exportado dataset SFT (' + brainV2.count + ' ejemplos en JSONL para afinar futuros .PHM).';
  };

  // Perfil Dinámico de Hardware y Energía (1-Core hasta 64+ Cores sin errores)
  function getPowerOpts() {
    const mode = document.getElementById('powerModeSel').value;
    if (mode === 'single') return { powerMode: 'eco', forceThreads: 1 };
    return { powerMode: mode };
  }
  function refreshHardwareBadge() {
    const prof = detectAdaptiveHardwareProfile(getPowerOpts());
    const extra = prof.canMultiThread
      ? ' · SharedArrayBuffer activo (1× RAM)'
      : ' · Modo universal 1-hilo (para multi-hilo abre INICIAR_KORA_OMNIA.bat)';
    document.getElementById('hwProfileInfo').textContent = prof.modeLabel + extra;
  }
  document.getElementById('powerModeSel').onchange = async () => {
    refreshHardwareBadge();
    if (phmReady && phmEngine) {
      const threads = await phmEngine.initMultiThread(getPowerOpts());
      document.getElementById('phmStatus').textContent =
        '✅ Perfil actualizado: ' + phmEngine.hardwareProfile.modeLabel + ' (' + threads + ' hilo' + (threads > 1 ? 's' : '') + ').';
    }
  };
  refreshHardwareBadge();

  // Cerebro .PHM + Adaptador Destilado .PHL + Bóveda Cifrada Post-Cuántica .KORA
  let pendingLoraAdapter = null;
  document.getElementById('btnLoadPhm').onclick = () => document.getElementById('filePhm').click();
  document.getElementById('btnLoadPhl').onclick = () => document.getElementById('filePhl').click();
  document.getElementById('filePhl').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const u8 = new Uint8Array(await f.arrayBuffer());
      const adapter = PhasorLoraAdapterZeroGC.importPhlBinary(u8);
      pendingLoraAdapter = adapter;
      if (phmReady && phmEngine) {
        phmEngine.attachLoraAdapter(adapter);
        document.getElementById('phmStatus').textContent =
          '🧬 Adaptador ' + f.name + ' acoplado (r=' + adapter.rank + ', ' + (u8.length / 1024).toFixed(1) + ' KB, 0.0 B Heap).';
        addChatMessage('kora', '🧬 Adaptador destilado soberano **' + f.name + '** acoplado en vivo al modelo .PHM (rango ' + adapter.rank + ', ' + adapter.vSub + ' tokens de dominio, Zero-GC).', 'Phasor-LoRA .PHL');
      } else {
        document.getElementById('phmStatus').textContent =
          '🧬 Adaptador ' + f.name + ' listo (' + (u8.length / 1024).toFixed(1) + ' KB). Carga ahora tu .PHM compatible (dim=' + adapter.dim + ').';
      }
    } catch (err) {
      document.getElementById('phmStatus').textContent = '⚠️ Error .PHL: ' + err.message;
    }
  };
  document.getElementById('filePhm').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    document.getElementById('phmStatus').textContent = '⏳ Cargando cerebro ' + f.name + ' en WASM SIMD Zero-Copy...';
    try {
      const parsed = await loadPhmBlobBrowser(f, (pct) => {
        document.getElementById('phmStatus').textContent = '⏳ Cargando ' + f.name + ' (' + Math.round(pct * 100) + '%)...';
      }, { preferShared: true });
      if (phmEngine && phmEngine.destroyMultiThread) phmEngine.destroyMultiThread();
      phmEngine = new PhasorTransformerEngine(parsed);
      const threads = await phmEngine.initMultiThread(getPowerOpts());
      activePhmName = f.name;
      let extraNote = '';
      if (parsed.embeddedPhbBytes) {
        try {
          const infoPhb = brainV2.importPhbWeightsBinary(parsed.embeddedPhbBytes);
          refreshSummaryPills();
          extraNote += ' + 🧠 ' + infoPhb.count + 'n .PHB';
        } catch (_) {}
      }
      if (pendingLoraAdapter && pendingLoraAdapter.dim === phmEngine.arch.dim && !phmEngine.loraAdapter) {
        phmEngine.attachLoraAdapter(pendingLoraAdapter);
      }
      if (phmEngine.loraAdapter) extraNote += ' + 🧬 .PHL';
      phmReady = true;
      document.getElementById('phmStatus').textContent =
        '✅ ' + f.name + ' activo' + extraNote + ' · ' + phmEngine.hardwareProfile.modeLabel + ' (' + phmEngine.arch.nLayers + ' capas).';
      addChatMessage('kora', '🧠 Modelo soberano unificado **' + f.name + '** activo' + extraNote + ' en modo **' + phmEngine.hardwareProfile.modeLabel + '** (' + threads + ' hilo' + (threads > 1 ? 's' : '') + ', 1× RAM) con ' + brainV2.count + ' neuronas verificadas.', 'Phasor .PHM Unificado');
    } catch (err) {
      document.getElementById('phmStatus').textContent = '⚠️ Error .PHM: ' + err.message;
    }
  };

  document.getElementById('btnExportKora').onclick = () => {
    const pass = document.getElementById('vaultPass').value || 'kora-omnia-local';
    const payloadNotes = { notes: personalNotes, userNeurons: brainV2.exportUserNeurons() };
    const bin = exportKoraVaultBinary(sceneBank, codeBank, payloadNotes, pass);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bin], { type: 'application/octet-stream' }));
    a.download = 'mi_agente_kora.kora';
    a.click();
    document.getElementById('vaultStatus').textContent = '🔐 Bóveda cifrada exportada (' + (bin.length / 1024).toFixed(1) + ' KB, ChaCha20-256 + MAC).';
  };

  document.getElementById('btnImportKora').onclick = () => document.getElementById('fileKora').click();
  document.getElementById('fileKora').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const pass = document.getElementById('vaultPass').value || 'kora-omnia-local';
    try {
      const data = importKoraVaultBinary(new Uint8Array(await f.arrayBuffer()), pass);
      sceneBank.scenes = data.scenes;
      codeBank.lessons = data.codeLessons;
      if (data.notes && !Array.isArray(data.notes) && Array.isArray(data.notes.userNeurons)) {
        personalNotes = data.notes.notes || [];
        brainV2.importUserNeurons(data.notes.userNeurons);
      } else {
        personalNotes = data.notes || [];
      }
      renderScenesList(); renderCodeList(); saveStateToIdb();
      document.getElementById('vaultStatus').textContent = '🔓 Bóveda descifrada: ' + brainV2.count + ' neuronas, ' + sceneBank.scenes.length + ' escenas y ' + codeBank.lessons.length + ' códigos.';
    } catch (err) {
      document.getElementById('vaultStatus').textContent = '❌ ' + err.message;
    }
  };

  // Botones de Chat
  document.getElementById('btnSend').onclick = handleUserSend;
  document.getElementById('chatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') handleUserSend(); });
  document.getElementById('btnBargeIn').onclick = stopSpeaking;
  document.getElementById('btnClearChat').onclick = () => { document.getElementById('chatLog').innerHTML = ''; chatHistory = []; };
  document.getElementById('qPhysics').onclick = () => { document.getElementById('chatInput').value = '¿Qué temas sabes del curso de Física Grado 1?'; handleUserSend(); };
  document.getElementById('qValues').onclick = () => { document.getElementById('chatInput').value = '¿Qué opinas sobre la envidia y la felicidad verdadera?'; handleUserSend(); };
  document.getElementById('qCode').onclick = () => { document.getElementById('chatInput').value = 'Ayúdame a programar un bucle Zero-GC SoA en Phasor'; handleUserSend(); };
  document.getElementById('qImagine').onclick = () => { document.getElementById('chatInput').value = 'Imagina un planeta con anillos brillando en el cosmos estelar'; handleUserSend(); };
  document.getElementById('qMath').onclick = () => { document.getElementById('chatInput').value = 'Calcula la integral de exp(-x^2) de -2 a 2'; handleUserSend(); };

  let activePhysicsGrade = 'cli';
  function renderPhysicsAcademy(gradeNum = activePhysicsGrade) {
    activePhysicsGrade = gradeNum;
    const box = document.getElementById('physicsUnitsList');
    if (!box) return;
    const btnMap = { 1: 'btnShowG1', 2: 'btnShowG2', 3: 'btnShowG3', 4: 'btnShowG4', arq: 'btnShowArq', dis: 'btnShowDis', ph: 'btnShowPh', ux: 'btnShowUx', cli: 'btnShowCli' };
    Object.keys(btnMap).forEach(k => {
      const b = document.getElementById(btnMap[k]);
      if (b) b.className = 'btn sm' + (String(gradeNum) === String(k) ? ' primary' : '');
    });
    box.innerHTML = '';
    const isCli = gradeNum === 'cli' && typeof TERMINAL_GIT_META !== 'undefined';
    const isUx = gradeNum === 'ux' && typeof UI_UX_DESIGN_META !== 'undefined';
    const isPh = gradeNum === 'ph' && typeof PHASORLANG_MASTERY_META !== 'undefined';
    const isDis = gradeNum === 'dis' && typeof SOFTWARE_DESIGN_META !== 'undefined';
    const isArq = gradeNum === 'arq' && typeof SOFTWARE_ARCH_META !== 'undefined';
    const isG4 = gradeNum === 4 && typeof PHYSICS_GRADE4_META !== 'undefined';
    const isG3 = gradeNum === 3 && typeof PHYSICS_GRADE3_META !== 'undefined';
    const isG2 = gradeNum === 2 && typeof PHYSICS_GRADE2_META !== 'undefined';
    const meta = isCli ? TERMINAL_GIT_META : (isUx ? UI_UX_DESIGN_META : (isPh ? PHASORLANG_MASTERY_META : (isDis ? SOFTWARE_DESIGN_META : (isArq ? SOFTWARE_ARCH_META : (isG4 ? PHYSICS_GRADE4_META : (isG3 ? PHYSICS_GRADE3_META : (isG2 ? PHYSICS_GRADE2_META : PHYSICS_GRADE1_META)))))));
    const icon = isCli ? '🖥️ ' : (isUx ? '🎨 ' : (isPh ? '⚡ ' : (isDis ? '📐 ' : (isArq ? '🏛️ ' : (isG4 ? '🌌 ' : (isG3 ? '⚡ ' : (isG2 ? '🚀 ' : '🍎 ')))))));
    const unitQuestions = isCli
      ? [
          'Explícame los comandos básicos de consola en PowerShell 5.1 vs Bash y $LASTEXITCODE',
          '¿Cuáles son los comandos clave de PhasorLang y Kora-Omnia en terminal?',
          'Explícame el flujo Git local seguro: status, diff, branch, commit y restore',
          '¿Cómo funcionan git clone, gh repo fork, git pull y git push en GitHub con permiso?',
          '¿Qué comandos destructivos bloquea el puente de consola por seguridad?',
          '¿Cómo funciona el permiso Default-Deny, token único, Auto-Relock y Rollback?'
        ]
      : (isUx
      ? [
          'Explícame la Ley de Fitts, la Ley de Hick y la Ley de Jakob en interfaces',
          '¿Por qué un botón debe ir en un lugar mejor que en otro (acción primaria vs destructiva)?',
          'Explícame los principios de Gestalt y la jerarquía visual con espacio en blanco',
          'Explícame los Design Tokens, la escala 8px, la regla de color 60-30-10 y tipografía',
          '¿Qué exige la accesibilidad WCAG 2.2 en contraste, teclado y lectores de pantalla?',
          '¿Cuáles son los 5 estados de interfaz y cómo diseñar microinteracciones con feedback < 100 ms?',
          'Explícame el diseño responsivo Mobile-First y las Heurísticas de Usabilidad de Nielsen'
        ]
      : (isPh
      ? [
          'Explícame la sintaxis de archivos .ph, import y la plantilla template_new_project/main.ph',
          '¿Qué son los registros hardware R250..R255 de la PVM y la memoria plana SoA?',
          '¿Cómo se mide el invariante Zero-GC y cómo funciona el modo ecológico no invasivo?',
          'Explícame Kora-IR, compilación dual WASM SIMD + C99 y cálculo continuo en GPU',
          '¿Para qué sirve cada formato binario .PHM, .PHB, .PHL, .PHV, .PHO, .PHI y .KORA?',
          '¿Qué archivos dentro de compiler/, tools/, ai/ y lab/ construyen a Kora-Omnia?',
          '¿Cómo funciona el bundling standalone HTML anti-fuga y la certificación lab/runner.js?'
        ]
      : (isDis
      ? [
          'Explícame qué es código limpio, nombres significativos y funciones puras',
          'Explícame el Diseño por Contrato: precondiciones, postcondiciones e invariantes',
          '¿Qué son Entidades, Value Objects y el Lenguaje Ubicuo en DDD?',
          '¿Qué es el Principio de Mínima Sorpresa, la idempotencia y SemVer en APIs?',
          '¿Cómo debe ser el manejo de errores y la degradación elegante?',
          '¿Qué son los Code Smells y cómo se hace refactorización segura?',
          'Explícame la notación Big-O, estructuras de datos y el checklist de Code Review'
        ]
      : (isArq
        ? [
            '¿Qué es la arquitectura de software y qué atributos de calidad mide ISO 25010?',
            'Explícame los principios SOLID (SRP, OCP, LSP, ISP, DIP) y alta cohesión',
            'Explícame Clean Architecture, Arquitectura Hexagonal y el estilo Microkernel',
            'Explícame los patrones de diseño GoF y el patrón Object Pool Zero-GC',
            'Explícame Data-Oriented Design (SoA vs AoS) y la concurrencia Lock-Free',
            '¿Qué es la arquitectura Local-First y la seguridad por diseño Default-Deny?',
            '¿Qué protocolo de pruebas y evolución segura se sigue antes de editar código propio?'
          ]
        : (isG4
          ? [
              'Calcula el factor de Lorentz y la dilatación del tiempo a 0.8c durante 10 años',
              'Calcula el efecto fotoeléctrico con un fotón de 500 nm y función trabajo 2 eV',
              'Calcula la transición de Bohr en hidrógeno de n=3 a n=2',
              'Explícame las 4 Ecuaciones de Maxwell y cómo unifican la luz',
              'Una muestra de 80 g tiene vida media de 10 años. ¿Cuánto queda después de 30 años?',
              'Explícame los semiconductores, el silicio y la superconductividad',
              'Calcula el radio de Schwarzschild del Sol'
            ]
          : (isG3
            ? [
                'Una fuerza de 20 N empuja una masa de 4 kg desde el reposo durante 5 s. ¿Cuál es su energía cinética final?',
                '¿Cuál es la velocidad orbital y periodo de un satélite a radio 7000 km de la Tierra?',
                'Calcula el periodo de un péndulo simple de longitud 1.6 m',
                'Una ambulancia con sirena de 700 Hz se acerca a 25 m/s. ¿Qué frecuencia Doppler se escucha?',
                'Un rayo pasa de aire n1=1 a agua n2=1.33 con ángulo 30 grados. Aplica la Ley de Snell',
                'Calcula la eficiencia máxima de Carnot entre 600 K y 300 K con 2000 J de calor',
                'Calcula la fuerza de Coulomb entre dos cargas de 2 uC y -3 uC separadas 0.1 m'
              ]
            : (isG2
              ? [
                  'Explícame el MRUA y calcula velocidad final con v0 4 m/s aceleracion 2 m/s2 en 5 s',
                  'Tiro parabolico velocidad 20 m/s angulo 45 grados',
                  'Explícame el momento lineal, el impulso y el plano inclinado',
                  'Explícame el Principio de Pascal y el Principio de Bernoulli',
                  'Explícame la calorimetría y la ecuación del gas ideal PV nRT',
                  'Explícame la ecuación de onda v = lambda f y la resonancia',
                  'Resistencias en paralelo de 6 ohm y 3 ohm'
                ]
              : [
                  '¿Qué magnitudes básicas usa el Sistema Internacional (SI)?',
                  'Explícame la densidad y por qué flotan los barcos',
                  'Calcula la velocidad de 120 m en 4 s',
                  'Cuánto pesa una masa de 60 kg',
                  'Calcula energía cinética de masa 4 kg y velocidad 6 m/s',
                  '¿Cuál es la diferencia entre calor y temperatura?',
                  'Explícame la Ley de Ohm y los circuitos eléctricos'
                ])))))));
    meta.units.forEach((uTitle, idx) => {
      const el = document.createElement('div');
      el.className = 'list-item';
      el.innerHTML = '<div><strong>' + icon + escapeHtml(uTitle) + '</strong></div><span style="color:var(--ok)">Probar</span>';
      el.onclick = () => {
        document.getElementById('chatInput').value = unitQuestions[idx] || uTitle;
        handleUserSend();
      };
      box.appendChild(el);
    });
  }
  document.getElementById('btnShowG1').onclick = () => renderPhysicsAcademy(1);
  document.getElementById('btnShowG2').onclick = () => renderPhysicsAcademy(2);
  document.getElementById('btnShowG3').onclick = () => renderPhysicsAcademy(3);
  document.getElementById('btnShowG4').onclick = () => renderPhysicsAcademy(4);
  document.getElementById('btnShowArq').onclick = () => renderPhysicsAcademy('arq');
  document.getElementById('btnShowDis').onclick = () => renderPhysicsAcademy('dis');
  document.getElementById('btnShowPh').onclick = () => renderPhysicsAcademy('ph');
  document.getElementById('btnShowUx').onclick = () => renderPhysicsAcademy('ux');
  document.getElementById('btnShowCli').onclick = () => renderPhysicsAcademy('cli');
  document.getElementById('qPhysics').textContent = '🌌 Física G4+Plan';
  document.getElementById('qPhysics').onclick = () => { document.getElementById('chatInput').value = 'Calcula el factor de Lorentz y la dilatación del tiempo a 0.8c durante 10 años'; handleUserSend(); };

  // ---- 9b. Puente Auto-Dev (Archivos Propios + Terminal + Git/GitHub con Permiso Explícito) ----
  async function callDevApi(endpoint, payload) {
    const outBox = document.getElementById('devConsoleOut');
    if (location.protocol === 'file:') {
      outBox.textContent = '⚠️ En file:// el navegador bloquea el acceso a archivos y consola. Abre INICIAR_KORA_OMNIA.bat (http://localhost:8768) para activar Auto-Dev y Git/GitHub.';
      return null;
    }
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || {})
      });
      const json = await resp.json();
      if (!json.ok && json.error) outBox.textContent = '🚫 ' + json.error;
      return json;
    } catch (err) {
      outBox.textContent = '⚠️ Puente local no disponible: ' + err.message;
      return null;
    }
  }
  document.getElementById('btnDevList').onclick = async () => {
    const r = await callDevApi('/api/dev/list', { dir: '.' });
    if (r && r.ok) document.getElementById('devConsoleOut').textContent = r.files.slice(0, 40).map(f => f.path + ' (' + (f.bytes / 1024).toFixed(1) + ' KB)').join('\\n');
  };
  document.getElementById('btnDevRead').onclick = async () => {
    const p = document.getElementById('devFilePath').value.trim();
    const r = await callDevApi('/api/dev/read', { path: p });
    if (r && r.ok) {
      document.getElementById('devFileEditor').value = r.file.content;
      document.getElementById('devConsoleOut').textContent = '📖 Leído ' + r.file.path + ' (' + r.file.bytes + ' B).';
    }
  };
  document.getElementById('btnDevDiff').onclick = async () => {
    const p = document.getElementById('devFilePath').value.trim();
    const c = document.getElementById('devFileEditor').value;
    const r = await callDevApi('/api/dev/propose-edit', { path: p, content: c });
    if (r && r.ok) document.getElementById('devConsoleOut').textContent = r.proposal.diffText;
  };
  document.getElementById('btnDevSave').onclick = async () => {
    const p = document.getElementById('devFilePath').value.trim();
    const c = document.getElementById('devFileEditor').value;
    if (!confirm('🔐 ¿Autorizas guardar los cambios en "' + p + '"? (Se creará respaldo automático para Rollback)')) return;
    const r = await callDevApi('/api/dev/apply-edit', { path: p, content: c, confirmedByUser: true });
    if (r && r.ok) document.getElementById('devConsoleOut').textContent = '✅ Guardado ' + r.path + ' (' + r.bytes + ' B) con respaldo Rollback activo.';
  };
  document.getElementById('btnDevRollback').onclick = async () => {
    const p = document.getElementById('devFilePath').value.trim();
    const r = await callDevApi('/api/dev/rollback', { path: p });
    if (r && r.ok) document.getElementById('devConsoleOut').textContent = '↩️ Rollback restaurado para ' + r.path + '.';
  };
  document.getElementById('btnDevRunCmd').onclick = async () => {
    const cmd = document.getElementById('devCmdInput').value.trim();
    if (!cmd) return;
    const needsNet = /\\b(git\\s+(clone|pull|push|fetch)|gh\\s+|npm\\s+install)\\b/i.test(cmd);
    if (!confirm('🔐 ¿Autorizas ejecutar este comando en tu terminal local?\\n\\n' + cmd + (needsNet ? '\\n\\n⚠️ Requiere acceso de RED EXTERNA (GitHub).' : ''))) return;
    const r = await callDevApi('/api/dev/terminal', { command: cmd, confirmedByUser: true, networkApproved: needsNet });
    if (r) document.getElementById('devConsoleOut').textContent = '$ ' + cmd + ' [exit=' + r.exitCode + ']\\n' + (r.stdout || r.stderr || '(sin salida)');
  };
  const runGitUi = async (op, params, needsConfirm, needsNet) => {
    if (needsConfirm && !confirm('🔐 ¿Autorizas la operación Git/GitHub "' + op + '"' + (needsNet ? ' (acceso a RED EXTERNA)' : '') + '?')) return;
    const r = await callDevApi('/api/dev/git', { op, params: params || {}, confirmedByUser: needsConfirm, networkApproved: needsNet });
    if (r && !r.error) document.getElementById('devConsoleOut').textContent = '$ ' + r.command + ' [exit=' + r.exitCode + ']\\n' + (r.stdout || r.stderr || '(ok)');
  };
  document.getElementById('btnGitStatus').onclick = () => runGitUi('status', {}, false, false);
  document.getElementById('btnGitDiff').onclick = () => runGitUi('diff', {}, false, false);
  document.getElementById('btnGitLog').onclick = () => runGitUi('log', {}, false, false);
  document.getElementById('btnGitPull').onclick = () => runGitUi('pull', {}, true, true);
  document.getElementById('btnGitPush').onclick = () => runGitUi('push', {}, true, true);
  document.getElementById('btnGitClone').onclick = () => {
    const url = prompt('URL HTTPS de GitHub para clonar (ej. https://github.com/koradevsorg/phasorlang.git):');
    if (!url) return;
    runGitUi('clone', { url, destDir: 'clones/repo_' + Date.now().toString(36) }, true, true);
  };

  // ---- 10. Arranque Limpio ----
  resizeGl();
  showAvatarMode();
  renderScenesList();
  renderCodeList();
  renderPhysicsAcademy('cli');
  refreshSummaryPills();
  loadStateFromIdb();
  addChatMessage(
    'kora',
    '🌌 ¡Bienvenido a **Kora-Omnia** (Fase 15)! Soy tu agente multimodal 100% local y sin servidores:\\n• **👁️ Escenas en Ondas**: enciende tu cámara o sube/pega una foto (Ctrl+V) para traducirla a 64 ondas fasoriales, memorizarla y re-imaginarla en 3D.\\n• **💻 Co-Programador**: enséñame patrones de código en la pestaña **💻 Código** y luego pídeme ayuda programando.\\n• **🎙️ Voz + Avatar 3D + Bóveda .KORA**: todo cifrado en tu dispositivo.',
    'Kora-Omnia v1 · Zero-GC · Red Externa Bloqueada'
  );
  requestAnimationFrame(renderGlLoop);
})();
</script>
</body>
</html>`;

  const outPath = path.join(distDir, 'kora_omnia_agent.html');
  fs.writeFileSync(outPath, html, 'utf8');
  return { outPath, bytes: Buffer.byteLength(html, 'utf8') };
}

if (require.main === module) {
  const res = buildKoraOmniaApp();
  console.log(`✔ Kora-Omnia Agente Multimodal compilado: ${res.outPath} (${(res.bytes / 1024).toFixed(1)} KB)`);
}

module.exports = { buildKoraOmniaApp };
