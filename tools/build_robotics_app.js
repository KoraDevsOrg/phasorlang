'use strict';

// ============================================================================
// TOOLS/BUILD_ROBOTICS_APP.JS — Compilador Dual (WASM + C99) del Gemelo Digital
// Toma samples/robot_arm_controller.ph, lo compila con Kora-IR a:
//   1. WebAssembly binario (.wasm) embebido dentro de dist/phasor_robotics_twin.html
//   2. Firmware C99 Zero-Heap (.c) listo para descargar y flashear en ESP32/STM32
// ============================================================================

const fs = require('fs');
const path = require('path');
const { parseToKoraIR, optimizeKoraIR } = require('../compiler/kora_ir');
const { emitWasmBinary } = require('../compiler/wasm_emitter');
const { emitC99 } = require('../compiler/c99_emitter');

function buildRoboticsDigitalTwin(outputHtmlPath, outputC99Path) {
  const phPath = path.resolve(__dirname, '../samples/robot_arm_controller.ph');
  const phSource = fs.readFileSync(phPath, 'utf8');
  const ir = optimizeKoraIR(parseToKoraIR(phSource));

  const wasmOut = emitWasmBinary(ir);
  const c99Src = emitC99(ir, { heapElements: 256 }); // Apenas 2 KB de RAM estática en MCU!
  const halSrc = fs.readFileSync(path.join(__dirname, '../compiler/robotics_hal.js'), 'utf8')
    .replace(/'use strict';/, '')
    .replace(/module\.exports\s*=\s*\{[\s\S]*?\};/, '');

  const wasmB64 = Buffer.from(wasmOut.binary).toString('base64');

  if (outputC99Path) {
    const cDir = path.dirname(outputC99Path);
    if (!fs.existsSync(cDir)) fs.mkdirSync(cDir, { recursive: true });
    fs.writeFileSync(outputC99Path, c99Src, 'utf8');
  }

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>PhasorLang v2 — Gemelo Digital Robótico WASM + Firmware C99 Embebido</title>
  <style>
    :root {
      --bg: #090d14; --panel: #111824; --card: #0c121b; --border: #223044;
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
    .app { display: grid; grid-template-columns: 350px 1fr; width: 100%; height: 100%; }
    .sidebar {
      background: var(--panel); border-right: 1px solid var(--border);
      padding: 14px; display: flex; flex-direction: column; gap: 10px; overflow-y: auto;
    }
    .brand { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .brand h1 { font-size: 13px; margin: 0; color: var(--cyan); }
    .pill {
      font-size: 10px; padding: 3px 8px; border-radius: 999px; font-weight: 700;
      border: 1px solid #235334; background: #0e2217; color: var(--green);
    }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 8px; padding: 10px; }
    .card-title { font-size: 10px; color: var(--muted); text-transform: uppercase; margin-bottom: 6px; letter-spacing: 0.5px; }
    .row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    button {
      background: #172233; color: var(--text); border: 1px solid #2b3c54;
      border-radius: 6px; padding: 6px 9px; font-family: inherit; font-size: 11px; cursor: pointer;
    }
    button:hover { background: #22344f; border-color: var(--cyan); }
    button.primary { background: #1f6feb; border-color: #388bfd; color: #fff; font-weight: 700; }
    button.ok { background: #12331f; border-color: var(--green); color: #9df3b3; font-weight: 700; }
    .metrics { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .metric { background: #090d14; border: 1px solid #1b2738; border-radius: 6px; padding: 7px; }
    .metric .k { font-size: 9px; color: var(--muted); text-transform: uppercase; }
    .metric .v { font-size: 12px; font-weight: 700; margin-top: 2px; }
    .stage { display: grid; grid-template-rows: 1fr 135px; width: 100%; height: 100%; }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; }
    .pwm-strip { background: #070b11; border-top: 1px solid var(--border); position: relative; }
    .hex-bar {
      font-size: 10px; color: var(--amber); background: #070b11; border: 1px solid #1b2738;
      border-radius: 6px; padding: 6px; word-break: break-all;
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
      <h1>🤖 PHASOR v2 · ROBÓTICA WASM+C99</h1>
      <span class="pill">WASM ${wasmOut.byteLength} B</span>
    </div>

    <div class="card">
      <div class="card-title">Control de Cinemática (Mismo Código .ph → WASM/C99)</div>
      <div class="row">
        <button id="btnElbow" class="primary">Codo: ARRIBA</button>
        <button id="btnDemoOrbit">Auto-Trayectoria</button>
        <button id="btnReset">Reset</button>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Hardware Real &amp; Firmware Embebido (ESP32 / STM32)</div>
      <div class="row">
        <button id="btnSerial" class="ok" style="flex:1">🔌 Conectar WebSerial (16B)</button>
        <button id="btnDownloadC99" class="primary">⬇ Firmware C99</button>
      </div>
      <div id="serialStatus" style="font-size:10px;color:var(--muted);margin-top:6px;">
        Trama binaria PHR2 (16 bytes + CRC-16) lista para UART/USB/BLE:
      </div>
      <div id="hexFrame" class="hex-bar" style="margin-top:4px;">50 48 ...</div>
    </div>

    <div class="card">
      <div class="card-title">Telemetría WASM en Vivo (Zero-GC SoA)</div>
      <div class="metrics">
        <div class="metric"><div class="k">Junta 1 (θ1)</div><div id="mTh1" class="v" style="color:var(--cyan)">0.0°</div></div>
        <div class="metric"><div class="k">Junta 2 (θ2)</div><div id="mTh2" class="v" style="color:var(--purple)">0.0°</div></div>
        <div class="metric"><div class="k">Servo 1 PWM</div><div id="mPwm1" class="v" style="color:var(--green)">1500 µs</div></div>
        <div class="metric"><div class="k">Servo 2 PWM</div><div id="mPwm2" class="v" style="color:var(--amber)">1500 µs</div></div>
        <div class="metric"><div class="k">Efector (X, Y)</div><div id="mEff" class="v">0.00, 0.00</div></div>
        <div class="metric"><div class="k">Tick WASM</div><div id="mTickUs" class="v" style="color:var(--green)">—</div></div>
      </div>
    </div>

    <div style="font-size:10px;color:var(--muted);line-height:1.45;">
      Haz clic o arrastra sobre el área de trabajo para mover el objetivo del brazo.<br/>
      El control FK/IK + PID + PWM corre <strong>dentro del binario WebAssembly (${wasmOut.byteLength} B)</strong> compilado desde <code>robot_arm_controller.ph</code>.
    </div>
  </aside>

  <main class="stage">
    <canvas id="armCanvas" style="cursor:crosshair"></canvas>
    <div class="pwm-strip">
      <canvas id="pwmCanvas"></canvas>
    </div>
  </main>
</div>

<script>
(function() {
  'use strict';
${halSrc}

  const WASM_B64 = ${JSON.stringify(wasmB64)};
  const C99_FIRMWARE = ${JSON.stringify(c99Src)};

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  const armCanvas = document.getElementById('armCanvas');
  const armCtx = armCanvas.getContext('2d', { alpha: false });
  const pwmCanvas = document.getElementById('pwmCanvas');
  const pwmCtx = pwmCanvas.getContext('2d', { alpha: false });

  const frame16 = new Uint8Array(16);
  let seq = 0;
  let serialWriter = null;

  const ui = {
    tx: 1.45, ty: 0.75,
    elbowUp: 1.0,
    autoOrbit: true,
    dragging: false,
    t: 0.0
  };

  let wasm = null;
  let arenaView = null;

  async function boot() {
    const bytes = b64ToBytes(WASM_B64);
    const imports = { env: { sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, log: Math.log, pow: Math.pow } };
    const { instance } = await WebAssembly.instantiate(bytes, imports);
    wasm = instance.exports;
    wasm.__phasor_init();
    wasm.robot_reset();
    arenaView = new Float64Array(wasm.memory.buffer, 0, 16);
    requestAnimationFrame(loop);
  }

  function screenToWorld(clientX, clientY) {
    const rect = armCanvas.getBoundingClientRect();
    const cx = rect.width * 0.5, cy = rect.height * 0.54;
    const scale = Math.min(rect.width, rect.height) * 0.19;
    return {
      x: (clientX - rect.left - cx) / scale,
      y: -(clientY - rect.top - cy) / scale
    };
  }

  function drawArm() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = armCanvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (armCanvas.width !== w || armCanvas.height !== h) { armCanvas.width = w; armCanvas.height = h; }

    const cx = w * 0.5, cy = h * 0.54;
    const scale = Math.min(w, h) * 0.19;
    const wx = (x) => cx + x * scale;
    const wy = (y) => cy - y * scale;

    armCtx.fillStyle = '#090d14';
    armCtx.fillRect(0, 0, w, h);

    // Espacio de trabajo alcanzable (L1+L2 = 2.2, |L1-L2| = 0.2)
    armCtx.strokeStyle = '#1b283b';
    armCtx.lineWidth = 1.5 * dpr;
    armCtx.beginPath(); armCtx.arc(cx, cy, 2.2 * scale, 0, Math.PI * 2); armCtx.stroke();
    armCtx.beginPath(); armCtx.arc(cx, cy, 0.2 * scale, 0, Math.PI * 2); armCtx.stroke();
    armCtx.beginPath(); armCtx.moveTo(0, cy); armCtx.lineTo(w, cy); armCtx.moveTo(cx, 0); armCtx.lineTo(cx, h); armCtx.stroke();

    const ex = arenaView[10], ey = arenaView[11];
    const fx = arenaView[12], fy = arenaView[13];

    // Objetivo
    armCtx.strokeStyle = '#f5b841';
    armCtx.lineWidth = 2 * dpr;
    armCtx.beginPath(); armCtx.arc(wx(ui.tx), wy(ui.ty), 9 * dpr, 0, Math.PI * 2); armCtx.stroke();

    // Eslabón 1 (Base -> Codo)
    armCtx.strokeStyle = '#58a6ff';
    armCtx.lineWidth = 8 * dpr;
    armCtx.lineCap = 'round';
    armCtx.beginPath(); armCtx.moveTo(cx, cy); armCtx.lineTo(wx(ex), wy(ey)); armCtx.stroke();

    // Eslabón 2 (Codo -> Efector)
    armCtx.strokeStyle = '#bc8cff';
    armCtx.lineWidth = 6 * dpr;
    armCtx.beginPath(); armCtx.moveTo(wx(ex), wy(ey)); armCtx.lineTo(wx(fx), wy(fy)); armCtx.stroke();

    // Articulaciones
    armCtx.fillStyle = '#e6edf3';
    armCtx.beginPath(); armCtx.arc(cx, cy, 7 * dpr, 0, Math.PI * 2); armCtx.fill();
    armCtx.fillStyle = '#58a6ff';
    armCtx.beginPath(); armCtx.arc(wx(ex), wy(ey), 6 * dpr, 0, Math.PI * 2); armCtx.fill();
    armCtx.fillStyle = '#3fb950';
    armCtx.beginPath(); armCtx.arc(wx(fx), wy(fy), 6 * dpr, 0, Math.PI * 2); armCtx.fill();
  }

  function drawPwmScope(pwm1, pwm2) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = pwmCanvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (pwmCanvas.width !== w || pwmCanvas.height !== h) { pwmCanvas.width = w; pwmCanvas.height = h; }

    pwmCtx.fillStyle = '#070b11';
    pwmCtx.fillRect(0, 0, w, h);

    const drawChannel = (pwmUs, yBase, chH, color, label) => {
      const duty = pwmUs / 20000.0; // 50 Hz = 20,000 µs periodo
      // Zoom visual 6x en el ancho del pulso para inspección clara
      const visualDuty = Math.min(0.92, duty * 6.0);
      pwmCtx.strokeStyle = color;
      pwmCtx.lineWidth = 2 * dpr;
      pwmCtx.beginPath();
      const cycles = 3;
      const cw = w / cycles;
      for (let c = 0; c < cycles; c++) {
        const x0 = c * cw;
        const xHigh = x0 + cw * visualDuty;
        if (c === 0) pwmCtx.moveTo(x0, yBase);
        pwmCtx.lineTo(x0, yBase - chH);
        pwmCtx.lineTo(xHigh, yBase - chH);
        pwmCtx.lineTo(xHigh, yBase);
        pwmCtx.lineTo(x0 + cw, yBase);
      }
      pwmCtx.stroke();
      pwmCtx.fillStyle = color;
      pwmCtx.font = (11 * dpr) + 'px monospace';
      pwmCtx.fillText(label + ': ' + Math.round(pwmUs) + ' µs (50 Hz)', 10 * dpr, yBase - chH - 4 * dpr);
    };
    drawChannel(pwm1, h * 0.44, h * 0.24, '#3fb950', 'PWM CH1 (Junta 1)');
    drawChannel(pwm2, h * 0.90, h * 0.24, '#f5b841', 'PWM CH2 (Junta 2)');
  }

  function loop() {
    ui.t += 1 / 60;
    if (ui.autoOrbit && !ui.dragging) {
      ui.tx = 1.25 * Math.cos(ui.t * 0.95) + 0.35 * Math.cos(ui.t * 2.1);
      ui.ty = 1.25 * Math.sin(ui.t * 0.95) + 0.25 * Math.sin(ui.t * 1.7);
    }

    const t0 = performance.now();
    wasm.robot_tick(ui.tx, ui.ty, 1 / 60, ui.elbowUp);
    const tickUs = (performance.now() - t0) * 1000;

    const th1Deg = arenaView[0] * 57.2957795;
    const th2Deg = arenaView[1] * 57.2957795;
    const pwm1 = arenaView[14], pwm2 = arenaView[15];

    encodeRobotFrameZeroGC(++seq, pwm1, pwm2, 1500, 1500, 5, frame16);
    if (serialWriter) {
      serialWriter.write(frame16).catch(() => {});
    }

    if ((seq & 3) === 0) {
      document.getElementById('mTh1').textContent = th1Deg.toFixed(1) + '°';
      document.getElementById('mTh2').textContent = th2Deg.toFixed(1) + '°';
      document.getElementById('mPwm1').textContent = Math.round(pwm1) + ' µs';
      document.getElementById('mPwm2').textContent = Math.round(pwm2) + ' µs';
      document.getElementById('mEff').textContent = arenaView[12].toFixed(2) + ', ' + arenaView[13].toFixed(2);
      document.getElementById('mTickUs').textContent = tickUs.toFixed(1) + ' µs';
      let hex = '';
      for (let i = 0; i < 16; i++) hex += frame16[i].toString(16).padStart(2, '0').toUpperCase() + (i < 15 ? ' ' : '');
      document.getElementById('hexFrame').textContent = hex;
    }

    drawArm();
    drawPwmScope(pwm1, pwm2);
    requestAnimationFrame(loop);
  }

  armCanvas.addEventListener('pointerdown', (e) => {
    ui.dragging = true; ui.autoOrbit = false;
    const p = screenToWorld(e.clientX, e.clientY);
    ui.tx = p.x; ui.ty = p.y;
    armCanvas.setPointerCapture(e.pointerId);
  });
  armCanvas.addEventListener('pointermove', (e) => {
    if (!ui.dragging) return;
    const p = screenToWorld(e.clientX, e.clientY);
    ui.tx = p.x; ui.ty = p.y;
  });
  armCanvas.addEventListener('pointerup', () => { ui.dragging = false; });

  document.getElementById('btnElbow').onclick = (e) => {
    ui.elbowUp = ui.elbowUp > 0.5 ? 0.0 : 1.0;
    e.target.textContent = ui.elbowUp > 0.5 ? 'Codo: ARRIBA' : 'Codo: ABAJO';
  };
  document.getElementById('btnDemoOrbit').onclick = () => { ui.autoOrbit = !ui.autoOrbit; };
  document.getElementById('btnReset').onclick = () => { if (wasm) wasm.robot_reset(); };

  document.getElementById('btnDownloadC99').onclick = () => {
    const blob = new Blob([C99_FIRMWARE], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'robot_arm_firmware_zero_heap.c';
    a.click();
    URL.revokeObjectURL(url);
  };

  document.getElementById('btnSerial').onclick = async () => {
    const st = document.getElementById('serialStatus');
    if (!('serial' in navigator)) {
      st.textContent = 'WebSerial requiere Chrome/Edge escritorio sobre localhost o file/https compatible.';
      return;
    }
    try {
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: 115200 });
      serialWriter = port.writable.getWriter();
      st.textContent = '🟢 Conectado por WebSerial @ 115200 baud (enviando tramas PHR2 16B).';
    } catch (err) {
      st.textContent = 'Conexión cancelada: ' + err.message;
    }
  };

  boot();
})();
</script>
</body>
</html>`;

  const outDir = path.dirname(outputHtmlPath);
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outputHtmlPath, html, 'utf8');

  return {
    outputHtmlPath,
    htmlBytes: Buffer.byteLength(html, 'utf8'),
    wasmBytes: wasmOut.byteLength,
    c99Bytes: Buffer.byteLength(c99Src, 'utf8'),
    c99Src,
    wasmBinary: wasmOut.binary
  };
}

if (require.main === module) {
  const htmlOut = path.resolve(__dirname, '../dist/phasor_robotics_twin.html');
  const cOut = path.resolve(__dirname, '../dist/robot_arm_firmware_zero_heap.c');
  const res = buildRoboticsDigitalTwin(htmlOut, cOut);
  console.log(`✔ Gemelo Digital Robótico: ${res.outputHtmlPath} (${(res.htmlBytes / 1024).toFixed(1)} KB, WASM=${res.wasmBytes} B)`);
  console.log(`✔ Firmware C99 Zero-Heap : ${cOut} (${res.c99Bytes} B)`);
}

module.exports = { buildRoboticsDigitalTwin };
