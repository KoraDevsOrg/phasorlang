'use strict';

// ============================================================================
// TOOLS/BUILD_OCR_APP.JS — Compilador de Phasor OCR Studio (.PHO)
// Genera dist/phasor_ocr_studio.html (100% standalone file://, 0 servidores).
// Permite leer imágenes/capturas/documentos con acentos y ñ, pegar con Ctrl+V,
// inspeccionar cajas + binarización Sauvola, enseñar letras nuevas en 1 clic
// y exportar modelos binarios soberanos `.pho`.
// ============================================================================

const fs = require('fs');
const path = require('path');

function buildOcrApp() {
  const rootDir = path.resolve(__dirname, '..');
  const distDir = path.join(rootDir, 'dist');
  if (!fs.existsSync(distDir)) fs.mkdirSync(distDir, { recursive: true });

  const engineSrc = fs.readFileSync(path.join(rootDir, 'compiler', 'phasor_ocr_engine.js'), 'utf8')
    .replace(/^'use strict';\s*/m, '')
    .replace(/if\s*\(typeof module\s*!==\s*'undefined'[\s\S]*$/m, '');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Phasor OCR Studio (.PHO) — Lector Local 100% Offline (Cubo 3D de Fasores)</title>
<style>
  :root {
    --bg: #0b0f17;
    --panel: #111827;
    --card: #161f32;
    --border: #25334d;
    --text: #e6edf7;
    --muted: #93a4bd;
    --accent: #38bdf8;
    --accent2: #818cf8;
    --ok: #34d399;
    --warn: #fbbf24;
    --danger: #f87171;
  }
  * { box-sizing: border-box; scrollbar-width: thin; scrollbar-color: #334155 #0b0f17; }
  ::-webkit-scrollbar { width: 7px; height: 7px; }
  ::-webkit-scrollbar-track { background: #0b0f17; }
  ::-webkit-scrollbar-thumb { background: #334155; border-radius: 6px; }
  html, body {
    margin: 0; padding: 0; height: 100%; background: var(--bg); color: var(--text);
    font-family: 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif;
  }
  .app {
    display: grid; grid-template-columns: 315px 1fr; height: 100vh; overflow: hidden;
  }
  @media (max-width: 820px) {
    .app { grid-template-columns: 1fr; height: auto; overflow: auto; }
    .sidebar { border-right: none; border-bottom: 1px solid var(--border); }
  }
  .sidebar {
    background: var(--panel); border-right: 1px solid var(--border);
    padding: 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px;
  }
  .brand { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 15px; color: var(--accent); letter-spacing: 0.3px; }
  .badge {
    display: inline-block; font-size: 11px; padding: 3px 8px; border-radius: 999px;
    background: rgba(52,211,153,0.14); color: var(--ok); border: 1px solid rgba(52,211,153,0.35);
    font-weight: 600;
  }
  .section {
    background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 11px;
    display: flex; flex-direction: column; gap: 8px;
  }
  .section h3 {
    margin: 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.7px; color: var(--muted);
  }
  .btn {
    background: #1e293b; color: var(--text); border: 1px solid #334155; border-radius: 8px;
    padding: 8px 11px; font-size: 12.5px; font-weight: 600; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    transition: background 0.15s, border-color 0.15s, transform 0.08s;
  }
  .btn:hover { background: #273449; border-color: #475569; }
  .btn:active { transform: scale(0.98); }
  .btn.primary { background: #0284c7; border-color: #38bdf8; color: #fff; }
  .btn.primary:hover { background: #0369a1; }
  .btn.ok { background: #059669; border-color: #34d399; color: #fff; }
  .btn.ok:hover { background: #047857; }
  .btn.warn { background: #b45309; border-color: #fbbf24; color: #fff; }
  .btn.sm { padding: 5px 8px; font-size: 11.5px; }
  .row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .stat {
    background: #0d1422; border: 1px solid #1e293b; border-radius: 8px; padding: 7px 8px;
  }
  .stat .lbl { font-size: 10px; color: var(--muted); text-transform: uppercase; }
  .stat .val { font-size: 14px; font-weight: 700; color: var(--accent); margin-top: 2px; }
  .stat .val.ok { color: var(--ok); }
  .main {
    display: grid; grid-template-rows: auto 1fr 225px; overflow: hidden; height: 100vh;
  }
  @media (max-width: 820px) {
    .main { height: auto; grid-template-rows: auto 380px 260px; }
  }
  .topbar {
    background: #0e1523; border-bottom: 1px solid var(--border); padding: 9px 14px;
    display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  }
  .status-line { font-size: 12.5px; color: var(--muted); }
  .status-line strong { color: var(--text); }
  .viewer-wrap {
    position: relative; background: #070b12; overflow: auto; display: flex;
    align-items: center; justify-content: center; padding: 14px;
  }
  .viewer-wrap.dragover { outline: 2px dashed var(--accent); outline-offset: -8px; background: #0c1728; }
  canvas#ocrCanvas {
    max-width: 100%; border-radius: 8px; border: 1px solid var(--border);
    box-shadow: 0 10px 30px rgba(0,0,0,0.45); cursor: crosshair; background: #fff;
  }
  .output-pane {
    background: var(--panel); border-top: 1px solid var(--border); padding: 12px 14px;
    display: flex; flex-direction: column; gap: 8px; overflow: hidden;
  }
  .output-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  textarea#outText {
    flex: 1; width: 100%; resize: none; background: #0a101c; color: var(--text);
    border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px;
    font-family: 'Segoe UI', system-ui, sans-serif; font-size: 14.5px; line-height: 1.5;
  }
  textarea#outText:focus { outline: none; border-color: var(--accent); }
  input[type="text"] {
    background: #0a101c; color: var(--text); border: 1px solid var(--border);
    border-radius: 7px; padding: 6px 9px; font-size: 13px; width: 100%;
  }
  .hint { font-size: 11.5px; color: var(--muted); line-height: 1.4; }
  label.chk { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text); cursor: pointer; }
  .teach-box {
    background: #0d1626; border: 1px solid #2b3f63; border-radius: 8px; padding: 8px;
    display: flex; flex-direction: column; gap: 6px;
  }
</style>
</head>
<body>
<div class="app">
  <aside class="sidebar">
    <div>
      <div class="brand">🔍 PHASOR OCR STUDIO (.PHO)</div>
      <div style="margin-top:6px"><span class="badge" id="engineBadge">⚡ Inicializando Cubo 3D...</span></div>
    </div>

    <div class="section">
      <h3>1. Cargar Imagen / Documento (0 Servidores)</h3>
      <button class="btn primary" id="btnUpload">🖼️ Subir Imagen (PNG / JPG / WebP)</button>
      <input type="file" id="fileImg" accept="image/*" style="display:none" />
      <div class="hint">También puedes <strong>arrastrar y soltar</strong> una imagen aquí o pegar una captura con <strong>Ctrl + V</strong>.</div>
      <div class="grid2">
        <button class="btn sm" id="btnSampleClean">📄 Español + Ñ</button>
        <button class="btn sm" id="btnSampleDark">🌙 Modo Oscuro</button>
        <button class="btn sm" id="btnSampleShadow">📷 Foto Sombra</button>
        <button class="btn sm" id="btnSampleDraw">✍️ Lienzo Libre</button>
      </div>
    </div>

    <div class="section">
      <h3>2. Visualización y Opciones</h3>
      <label class="chk"><input type="checkbox" id="chkBoxes" checked /> Mostrar cajas de confianza</label>
      <label class="chk"><input type="checkbox" id="chkBinary" /> Ver binarización adaptativa Sauvola</label>
      <label class="chk"><input type="checkbox" id="chkDrawMode" /> Modo pincel (escribir a mano)</label>
      <div class="row">
        <button class="btn ok sm" id="btnRunOcr" style="flex:1">▶ Leer Texto Ahora</button>
        <button class="btn sm" id="btnClearDraw">🧹 Limpiar</button>
      </div>
    </div>

    <div class="section">
      <h3>3. Enseñar Letra Nueva (1-Clic)</h3>
      <div class="teach-box">
        <div class="hint" id="teachInfo">Haz clic sobre cualquier caja detectada en la imagen para corregirla y enseñársela al Cubo 3D.</div>
        <div class="row">
          <input type="text" id="teachChar" maxlength="1" placeholder="Letra correcta (ej. ñ, á)" style="width:85px;text-align:center;font-weight:700;font-size:15px" />
          <button class="btn warn sm" id="btnTeach" style="flex:1" disabled>🎓 Enseñar al Cubo</button>
        </div>
      </div>
    </div>

    <div class="section">
      <h3>4. Modelo Soberano (.PHO)</h3>
      <div class="grid2">
        <button class="btn sm" id="btnExportPho">💾 Guardar .PHO</button>
        <button class="btn sm" id="btnImportPho">📂 Cargar .PHO</button>
      </div>
      <input type="file" id="filePho" accept=".pho" style="display:none" />
      <div class="hint" id="phoInfo">Auto-entrenado en CPU local en fuentes reales del sistema + vector soberano.</div>
    </div>

    <div class="section">
      <h3>5. Telemetría Científica (Zero-GC)</h3>
      <div class="grid2">
        <div class="stat"><div class="lbl">Tiempo OCR</div><div class="val ok" id="stMs">—</div></div>
        <div class="stat"><div class="lbl">Velocidad</div><div class="val" id="stUs">—</div></div>
        <div class="stat"><div class="lbl">Confianza</div><div class="val ok" id="stConf">—</div></div>
        <div class="stat"><div class="lbl">Peso .PHO</div><div class="val" id="stSize">—</div></div>
      </div>
    </div>
  </aside>

  <main class="main">
    <div class="topbar">
      <div class="status-line" id="topStatus">Motor <strong>Phasor OCR 2D-FWHT + Cubo 3D (8×4×4)</strong> · 100% Local en <code>file://</code></div>
      <div class="row">
        <button class="btn sm" id="btnSpeak">🔊 Leer Texto en Voz Alta</button>
        <button class="btn sm" id="btnCopy">📋 Copiar</button>
        <button class="btn sm" id="btnDownloadTxt">⬇️ .TXT</button>
      </div>
    </div>

    <div class="viewer-wrap" id="viewerWrap">
      <canvas id="ocrCanvas" width="760" height="300"></canvas>
    </div>

    <div class="output-pane">
      <div class="output-header">
        <strong style="font-size:13px;color:var(--accent)">📝 Texto Reconocido (Listo para Kora-Mind / Voz / Fase 14 Imagen)</strong>
        <span class="hint" id="outMeta">0 caracteres</span>
      </div>
      <textarea id="outText" placeholder="Aquí aparecerá el texto leído de tus imágenes, capturas o notas escritas..."></textarea>
    </div>
  </main>
</div>

<script>
${engineSrc}

(function() {
  const engine = new PhasorOcrEngine();
  const canvas = document.getElementById('ocrCanvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const viewerWrap = document.getElementById('viewerWrap');

  // Lienzo fuente limpio (sin cajas encima) para re-ejecutar OCR o enseñar letras
  const srcCanvas = document.createElement('canvas');
  const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  const trainCanvas = document.createElement('canvas');

  let lastResult = null;
  let lastBinary = null;
  let selectedBoxIdx = -1;
  let isDrawing = false;

  const BROWSER_FONTS = [
    '26px Arial, sans-serif',
    'bold 26px Arial, sans-serif',
    '26px "Segoe UI", system-ui, sans-serif',
    '26px Georgia, serif',
    '26px Consolas, "Courier New", monospace'
  ];

  function updatePhoSizeStat() {
    const bytes = engine.exportPhoBinary().length;
    document.getElementById('stSize').textContent = (bytes / 1024).toFixed(1) + ' KB';
    document.getElementById('phoInfo').textContent =
      engine.protoCount + ' prototipos (Cubo 3D 8×4×4 Int8) · ' + (bytes / 1024).toFixed(1) + ' KB vs ~25 MB Tesseract.';
  }

  function initEngine() {
    const t0 = performance.now();
    // 1. Auto-entrenar sobre las fuentes reales del sistema en <100 ms
    engine.trainBrowserFonts(trainCanvas, BROWSER_FONTS, OCR_CHARSET);
    // 2. Añadir la fuente vectorial soberana (para notas/trazos simples)
    engine.trainSovereignVectorBank(OCR_CHARSET);
    const ms = (performance.now() - t0).toFixed(0);
    document.getElementById('engineBadge').textContent = '✅ Cubo 3D listo (' + ms + ' ms)';
    updatePhoSizeStat();
    loadSampleClean();
  }

  function redrawDisplay() {
    const w = srcCanvas.width, h = srcCanvas.height;
    canvas.width = w; canvas.height = h;
    const showBin = document.getElementById('chkBinary').checked;
    const showBoxes = document.getElementById('chkBoxes').checked;

    if (showBin && lastBinary) {
      const img = ctx.createImageData(w, h);
      const d = img.data;
      const b = lastBinary;
      for (let i = 0, p = 0; i < w * h; i++, p += 4) {
        const v = b[i] ? 15 : 246;
        d[p] = v; d[p + 1] = v; d[p + 2] = v; d[p + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    } else {
      ctx.drawImage(srcCanvas, 0, 0);
    }

    if (showBoxes && lastResult && lastResult.boxes) {
      ctx.lineWidth = 1.4;
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      for (let i = 0; i < lastResult.boxes.length; i++) {
        const b = lastResult.boxes[i];
        const isSel = i === selectedBoxIdx;
        const color = isSel ? '#38bdf8' : (b.confidence >= 0.86 ? '#10b981' : (b.confidence >= 0.72 ? '#f59e0b' : '#ef4444'));
        ctx.strokeStyle = color;
        ctx.lineWidth = isSel ? 2.4 : 1.2;
        ctx.strokeRect(b.x0 - 1, b.y0 - 1, (b.x1 - b.x0) + 3, (b.y1 - b.y0) + 3);
        ctx.fillStyle = color;
        ctx.fillText(b.char, b.x0, Math.max(11, b.y0 - 3));
      }
    }
  }

  function runOcrNow() {
    const w = srcCanvas.width, h = srcCanvas.height;
    if (w < 4 || h < 4) return;
    const imgData = srcCtx.getImageData(0, 0, w, h);
    const res = engine.recognizeImage(imgData.data, w, h, { isGray: false, despeckle: true });
    lastResult = res;
    lastBinary = new Uint8Array(engine.preprocessor.bin.subarray(0, w * h));
    selectedBoxIdx = -1;
    document.getElementById('btnTeach').disabled = true;

    document.getElementById('outText').value = res.text;
    document.getElementById('outMeta').textContent =
      res.charCount + ' caracteres · ' + res.lines.length + ' líneas' + (res.invertedDarkMode ? ' · 🌙 Modo oscuro autodetectado' : '');
    document.getElementById('stMs').textContent = res.elapsedMs.toFixed(1) + ' ms';
    document.getElementById('stUs').textContent = res.usPerGlyph.toFixed(0) + ' µs/ch';
    document.getElementById('stConf').textContent = (res.avgConfidence * 100).toFixed(1) + '%';
    document.getElementById('topStatus').innerHTML =
      '✅ Leído en <strong>' + res.elapsedMs.toFixed(1) + ' ms</strong> (' + res.charCount + ' glifos, confianza ' + (res.avgConfidence * 100).toFixed(1) + '%)';
    redrawDisplay();
  }

  function loadSampleClean() {
    srcCanvas.width = 760; srcCanvas.height = 225;
    srcCtx.fillStyle = '#ffffff';
    srcCtx.fillRect(0, 0, 760, 225);
    srcCtx.fillStyle = '#111827';
    srcCtx.font = '26px Arial, sans-serif';
    srcCtx.fillText('Hola amigo, ¿cómo estás hoy?', 32, 62);
    srcCtx.fillText('La física cuántica y el corazón del saber.', 32, 118);
    srcCtx.fillText('PhasorLang v2: 100% local y sin servidores (2026).', 32, 174);
    runOcrNow();
  }

  function loadSampleDark() {
    srcCanvas.width = 760; srcCanvas.height = 220;
    srcCtx.fillStyle = '#0f172a';
    srcCtx.fillRect(0, 0, 760, 220);
    srcCtx.fillStyle = '#e2e8f0';
    srcCtx.font = '26px Consolas, "Courier New", monospace';
    srcCtx.fillText('Kora-Mind v2: modo oscuro nativo', 32, 64);
    srcCtx.fillText('España, mañana y energía limpia: 98%', 32, 120);
    srcCtx.fillText('Cubo 3D de Fasores (8x4x4) Zero-GC.', 32, 176);
    runOcrNow();
  }

  function loadSampleShadow() {
    srcCanvas.width = 760; srcCanvas.height = 225;
    // Fondo con sombra diagonal realista (como foto de celular)
    const grad = srcCtx.createLinearGradient(0, 0, 760, 225);
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.55, '#cbd5e1');
    grad.addColorStop(1, '#7c8ba1');
    srcCtx.fillStyle = grad;
    srcCtx.fillRect(0, 0, 760, 225);
    srcCtx.fillStyle = '#1e293b';
    srcCtx.font = '26px Georgia, serif';
    srcCtx.fillText('Documento fotografiado con sombra diagonal.', 32, 66);
    srcCtx.fillText('Binarización Sauvola limpia el fondo en O(1).', 32, 122);
    srcCtx.fillText('¿Podrá leer acentos, ñ y números 12345?', 32, 178);
    // Ruido fotográfico suave
    const id = srcCtx.getImageData(0, 0, 760, 225);
    let s = 1337;
    for (let i = 0; i < id.data.length; i += 4) {
      s = (s * 1664525 + 1013904223) | 0;
      const n = (((s >>> 0) / 4294967296) - 0.5) * 18;
      id.data[i] = Math.max(0, Math.min(255, id.data[i] + n));
      id.data[i + 1] = Math.max(0, Math.min(255, id.data[i + 1] + n));
      id.data[i + 2] = Math.max(0, Math.min(255, id.data[i + 2] + n));
    }
    srcCtx.putImageData(id, 0, 0);
    runOcrNow();
  }

  function loadBlankCanvas() {
    srcCanvas.width = 760; srcCanvas.height = 240;
    srcCtx.fillStyle = '#ffffff';
    srcCtx.fillRect(0, 0, 760, 240);
    lastResult = null; lastBinary = null;
    document.getElementById('chkDrawMode').checked = true;
    document.getElementById('outText').value = '';
    document.getElementById('topStatus').innerHTML = '✍️ Dibuja letras grandes con el mouse o dedo y pulsa <strong>▶ Leer Texto Ahora</strong>.';
    redrawDisplay();
  }

  function loadImageFromFile(file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      // Escalar inteligentemente si es gigante para mantener velocidad instantánea (<50ms)
      const maxW = 1280;
      const scale = img.width > maxW ? (maxW / img.width) : 1.0;
      srcCanvas.width = Math.max(16, Math.round(img.width * scale));
      srcCanvas.height = Math.max(16, Math.round(img.height * scale));
      srcCtx.fillStyle = '#ffffff';
      srcCtx.fillRect(0, 0, srcCanvas.width, srcCanvas.height);
      srcCtx.drawImage(img, 0, 0, srcCanvas.width, srcCanvas.height);
      URL.revokeObjectURL(url);
      document.getElementById('chkDrawMode').checked = false;
      runOcrNow();
    };
    img.src = url;
  }

  // ---- Eventos de Mouse / Dibujo / Selección de Caja ----
  function getCanvasCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
    const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height)
    };
  }

  canvas.addEventListener('pointerdown', (ev) => {
    const pt = getCanvasCoords(ev);
    if (document.getElementById('chkDrawMode').checked) {
      isDrawing = true;
      srcCtx.strokeStyle = '#111827';
      srcCtx.lineWidth = 4.5;
      srcCtx.lineCap = 'round';
      srcCtx.lineJoin = 'round';
      srcCtx.beginPath();
      srcCtx.moveTo(pt.x, pt.y);
      return;
    }
    // Si no está en modo pincel, seleccionar la caja clickeada para Enseñar Letra!
    if (lastResult && lastResult.boxes) {
      let found = -1;
      for (let i = 0; i < lastResult.boxes.length; i++) {
        const b = lastResult.boxes[i];
        if (pt.x >= b.x0 - 3 && pt.x <= b.x1 + 3 && pt.y >= b.y0 - 3 && pt.y <= b.y1 + 3) {
          found = i; break;
        }
      }
      selectedBoxIdx = found;
      if (found >= 0) {
        const b = lastResult.boxes[found];
        document.getElementById('teachInfo').innerHTML =
          'Caja seleccionada: detectó <strong>"' + b.char + '"</strong> (' + (b.confidence * 100).toFixed(0) + '%). Escribe la letra real y pulsa Enseñar:';
        document.getElementById('teachChar').value = b.char;
        document.getElementById('btnTeach').disabled = false;
      } else {
        document.getElementById('btnTeach').disabled = true;
      }
      redrawDisplay();
    }
  });

  canvas.addEventListener('pointermove', (ev) => {
    if (!isDrawing) return;
    const pt = getCanvasCoords(ev);
    srcCtx.lineTo(pt.x, pt.y);
    srcCtx.stroke();
    redrawDisplay();
  });

  window.addEventListener('pointerup', () => { isDrawing = false; });

  // ---- Pegar Captura con Ctrl+V & Drag-and-Drop ----
  window.addEventListener('paste', (ev) => {
    const items = ev.clipboardData && ev.clipboardData.items;
    if (!items) return;
    for (const it of items) {
      if (it.type && it.type.startsWith('image/')) {
        loadImageFromFile(it.getAsFile());
        ev.preventDefault();
        break;
      }
    }
  });

  viewerWrap.addEventListener('dragover', (e) => { e.preventDefault(); viewerWrap.classList.add('dragover'); });
  viewerWrap.addEventListener('dragleave', () => viewerWrap.classList.remove('dragover'));
  viewerWrap.addEventListener('drop', (e) => {
    e.preventDefault(); viewerWrap.classList.remove('dragover');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) loadImageFromFile(e.dataTransfer.files[0]);
  });

  // ---- Botones ----
  document.getElementById('btnUpload').onclick = () => document.getElementById('fileImg').click();
  document.getElementById('fileImg').onchange = (e) => loadImageFromFile(e.target.files[0]);
  document.getElementById('btnSampleClean').onclick = loadSampleClean;
  document.getElementById('btnSampleDark').onclick = loadSampleDark;
  document.getElementById('btnSampleShadow').onclick = loadSampleShadow;
  document.getElementById('btnSampleDraw').onclick = loadBlankCanvas;
  document.getElementById('btnRunOcr').onclick = runOcrNow;
  document.getElementById('btnClearDraw').onclick = loadBlankCanvas;
  document.getElementById('chkBoxes').onchange = redrawDisplay;
  document.getElementById('chkBinary').onchange = redrawDisplay;

  document.getElementById('btnTeach').onclick = () => {
    if (selectedBoxIdx < 0 || !lastResult) return;
    const ch = document.getElementById('teachChar').value;
    if (!ch) return;
    const box = lastResult.boxes[selectedBoxIdx];
    const imgData = srcCtx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
    engine.teachFromBox(ch, imgData.data, srcCanvas.width, srcCanvas.height, box, false);
    updatePhoSizeStat();
    document.getElementById('teachInfo').innerHTML = '✅ ¡Aprendido <strong>"' + ch + '"</strong> en el Cubo 3D! Re-escaneando...';
    runOcrNow();
  };

  document.getElementById('btnExportPho').onclick = () => {
    const bin = engine.exportPhoBinary();
    const blob = new Blob([bin], { type: 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'phasor_ocr_es.pho';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  document.getElementById('btnImportPho').onclick = () => document.getElementById('filePho').click();
  document.getElementById('filePho').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const buf = new Uint8Array(await f.arrayBuffer());
    try {
      const n = engine.importPhoBinary(buf);
      updatePhoSizeStat();
      document.getElementById('engineBadge').textContent = '✅ .PHO cargado (' + n + ' protos)';
      runOcrNow();
    } catch (err) {
      alert('Error al cargar .PHO: ' + err.message);
    }
  };

  document.getElementById('btnCopy').onclick = async () => {
    const txt = document.getElementById('outText').value;
    if (!txt) return;
    try { await navigator.clipboard.writeText(txt); } catch (_) {
      const el = document.getElementById('outText'); el.select(); document.execCommand('copy');
    }
    document.getElementById('topStatus').innerHTML = '📋 Texto copiado al portapapeles.';
  };

  document.getElementById('btnDownloadTxt').onclick = () => {
    const txt = document.getElementById('outText').value || '';
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'documento_phasor_ocr.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  document.getElementById('btnSpeak').onclick = () => {
    const txt = document.getElementById('outText').value.trim();
    if (!txt || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = 'es-ES';
    u.rate = 1.0;
    window.speechSynthesis.speak(u);
  };

  setTimeout(initEngine, 30);
})();
</script>
</body>
</html>`;

  const outPath = path.join(distDir, 'phasor_ocr_studio.html');
  fs.writeFileSync(outPath, html, 'utf8');
  return { outPath, bytes: Buffer.byteLength(html, 'utf8') };
}

if (require.main === module) {
  const res = buildOcrApp();
  console.log(`✔ Phasor OCR Studio (.PHO) compilado: ${res.outPath} (${(res.bytes / 1024).toFixed(1)} KB)`);
}

module.exports = { buildOcrApp };
