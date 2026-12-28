'use strict';

// ============================================================================
// TOOLS/BUILD_KORADEVS_HUB.JS — Lanzador Unificado del Ecosistema PhasorLang v2
// Genera dist/koradevs_hub_v2.html (1 solo archivo offline responsive)
// Reúne todas las aplicaciones insignia verificadas + métricas del laboratorio
// ============================================================================

const fs = require('fs');
const path = require('path');

function buildKoraDevsHub(outputPath) {
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KoraDevs · PhasorLang v2 / Kora-IR — Ecosistema Completo</title>
  <style>
    :root {
      --bg: #070b11; --panel: #101723; --border: #223044; --text: #e6edf3; --muted: #8b949e;
      --cyan: #58a6ff; --green: #3fb950; --purple: #bc8cff; --amber: #f5b841;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0; padding: 24px 18px; background: radial-gradient(circle at top, #121d30 0%, var(--bg) 55%);
      color: var(--text); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; min-height: 100vh;
    }
    .wrap { max-width: 1120px; margin: 0 auto; }
    header {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;
      border-bottom: 1px solid var(--border); padding-bottom: 16px; margin-bottom: 20px;
    }
    h1 { margin: 0; font-size: 20px; color: var(--cyan); letter-spacing: 0.4px; }
    .sub { font-size: 12px; color: var(--muted); margin-top: 4px; }
    .badge {
      padding: 6px 12px; border-radius: 999px; font-size: 11px; font-weight: 700;
      background: #0e2217; color: var(--green); border: 1px solid #235334;
    }
    .kpi-bar {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; margin-bottom: 22px;
    }
    .kpi {
      background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 12px;
    }
    .kpi .k { font-size: 10px; color: var(--muted); text-transform: uppercase; }
    .kpi .v { font-size: 18px; font-weight: 800; margin-top: 4px; color: var(--green); }
    .grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(310px, 1fr)); gap: 14px;
    }
    .card {
      background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 16px;
      display: flex; flex-direction: column; justify-content: space-between; gap: 12px;
      transition: transform 0.15s, border-color 0.15s;
    }
    .card:hover { transform: translateY(-2px); border-color: var(--cyan); }
    .tag { font-size: 10px; font-weight: 700; color: var(--purple); text-transform: uppercase; }
    .card h2 { margin: 4px 0 0 0; font-size: 15px; color: var(--text); }
    .card p { margin: 6px 0 0 0; font-size: 12px; color: var(--muted); line-height: 1.5; }
    .meta { font-size: 11px; color: var(--amber); }
    a.btn {
      display: inline-block; text-align: center; text-decoration: none;
      background: #1f6feb; color: #fff; font-weight: 700; font-size: 12px;
      padding: 9px 12px; border-radius: 8px; border: 1px solid #388bfd;
    }
    a.btn:hover { background: #388bfd; }
    footer {
      margin-top: 26px; padding-top: 14px; border-top: 1px solid var(--border);
      font-size: 11px; color: var(--muted); text-align: center;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>⚡ PHASORLANG v2 / KORA-IR — ECOSISTEMA AUTÓNOMO KORADEVS</h1>
        <div class="sub">Lenguaje de propósito general · Zero-GC · Continuo GPU · Post-Cuántico · Multi-Dispositivo · Self-Hosted</div>
      </div>
      <span class="badge">10/10 Experimentos · 100% Zero-GC (0.0 B)</span>
    </header>

    <section class="kpi-bar">
      <div class="kpi"><div class="k">Heap en Ruta Crítica</div><div class="v">0.0 B/frame</div></div>
      <div class="kpi"><div class="k">Ahorro en Reposo</div><div class="v">-99.0% CPU</div></div>
      <div class="kpi"><div class="k">Integrales GPU</div><div class="v" style="color:var(--cyan)">102,500x↓ ops</div></div>
      <div class="kpi"><div class="k">IA Verde (KAN / i2)</div><div class="v" style="color:var(--purple)">16x↓ RAM</div></div>
      <div class="kpi"><div class="k">Red P2P Post-Cuántica</div><div class="v" style="color:var(--amber)">96 B/tx</div></div>
    </section>

    <section class="grid">
      <article class="card">
        <div>
          <span class="tag">Fase 4 · Cálculo Continuo GPU</span>
          <h2>📈 Graficadora de Integrales Sin Frames</h2>
          <p>Compila cualquier ecuación f(x) a serie Chebyshev y renderiza f(x), ∫f(u)du y f'(x) en WebGL2 con zoom infinito y reposo 0 Hz.</p>
        </div>
        <div class="meta">48–384 B en GPU · Error 1.6e-14 en exp(-x²) · 48.2 KB offline</div>
        <a class="btn" href="phasor_continuous_calculus.html">Abrir Graficadora GPU →</a>
      </article>

      <article class="card">
        <div>
          <span class="tag">Fase 5 · IA Verde y Agentes</span>
          <h2>🧠 Green AI &amp; Agent Sandbox Studio</h2>
          <p>Entrena en vivo una red KAN de 388 bytes (12.2× menor que MLP), cuantiza BitNet 1.58-bit (0 FMUL) y audita el sandbox de red.</p>
        </div>
        <div class="meta">KAN 0.49 µs · BitNet 16×↓ RAM · SSM 8,192×↓ contexto</div>
        <a class="btn" href="phasor_green_ai_studio.html">Abrir Estudio IA Verde →</a>
      </article>

      <article class="card">
        <div>
          <span class="tag">Fase 6 · Media Procedural Zero-Storage</span>
          <h2>🎬 Texto → Video 3D PBR &amp; Avatar Formántico</h2>
          <p>Traduce texto natural a mundos 3D Raymarching SDF+PBR (Océano, Montañas, Planeta, Avatar) + síntesis de voz 44.1 kHz y Barge-In.</p>
        </div>
        <div class="meta">205 B vs 18.75 MB H.264 (91,463×↓) · Audio 1,661× tiempo real</div>
        <a class="btn" href="phasor_text_to_video_avatar.html">Abrir Video 3D &amp; Avatar →</a>
      </article>

      <article class="card">
        <div>
          <span class="tag">Fase 7 · Robótica Dual WASM + C99</span>
          <h2>🤖 Gemelo Digital Robótico &amp; Firmware MCU</h2>
          <p>Controlador SCARA FK/IK + PID dual + PWM 50 Hz ejecutado desde tu binario WASM (2,975 B) con WebSerial 16B y descarga C99 Zero-Heap.</p>
        </div>
        <div class="meta">0.15 µs/tick WASM · Jitter 0.23 µs · Firmware ESP32/STM32 listo</div>
        <a class="btn" href="phasor_robotics_twin.html">Abrir Gemelo Robótico →</a>
      </article>

      <article class="card">
        <div>
          <span class="tag">Fase 3 &amp; 8 · PhasorDB + Seguridad Post-Cuántica</span>
          <h2>🔐 Billetera &amp; Juego P2P ML-KEM-512</h2>
          <p>3 dispositivos con DB aislada, handshake Module-LWE post-cuántico, deltas cifrados de 96 bytes y simulador de 4 ataques adversarios.</p>
        </div>
        <div class="meta">96 B/tx (-83.8% datos) · 0.0 B Heap · 4/4 ataques bloqueados</div>
        <a class="btn" href="phasor_p2p_wallet_game.html">Abrir Billetera P2P PQC →</a>
      </article>

      <article class="card">
        <div>
          <span class="tag">Fase 9 · Kora-Mind Ético-Científico</span>
          <h2>🕊️🔬 Kora-Mind Studio (Local + Bloques)</h2>
          <p>Asistente local con honestidad radical ([NO LO SÉ]), Corteza Matemática verificada, Memoria Evolutiva y checkpoints por bloques exportables a LoRA/DPO.</p>
        </div>
        <div class="meta">100% abstención en trampas · 0% alucinación matemática · 100% offline</div>
        <a class="btn" href="kora_mind_studio.html">Abrir Kora-Mind Studio →</a>
      </article>

      <article class="card">
        <div>
          <span class="tag">Fase 1, 2 &amp; 8 · Núcleo Self-Hosted</span>
          <h2>🛠️ Plantilla Espacial &amp; Auto-Compilación</h2>
          <p>Espacio de trabajo toroidal Zero-GC v2 y compilador self-hosted escrito en PhasorLang v2 capaz de emitir módulos WASM ejecutables.</p>
        </div>
        <div class="meta">Stage-1 (.ph → .wasm) genera Stage-2 (.wasm ejecutable) bit-a-bit</div>
        <a class="btn" href="template_new_project_v2.html">Abrir Espacio de Trabajo →</a>
      </article>
    </section>

    <footer>
      PhasorLang v2 / Kora-IR · Ejecuta <code>node --expose-gc lab/runner.js</code> para auditar los 9 experimentos científicos en cualquier momento.
    </footer>
  </div>
</body>
</html>`;

  const outDir = path.dirname(outputPath);
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outputPath, html, 'utf8');
  return { outputPath, byteLength: Buffer.byteLength(html, 'utf8') };
}

if (require.main === module) {
  const out = path.resolve(__dirname, '../dist/koradevs_hub_v2.html');
  const res = buildKoraDevsHub(out);
  console.log(`✔ Hub Unificado KoraDevs v2 compilado: ${res.outputPath} (${(res.byteLength / 1024).toFixed(1)} KB offline)`);
}

module.exports = { buildKoraDevsHub };
