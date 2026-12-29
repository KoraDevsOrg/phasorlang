'use strict';
// Semantic HTML Markup for Kora-Omnia (4 Tabs + Unified Chat)
function getOmniaMarkup() {
  return `<body>
<div class="app">
  <!-- PANEL IZQUIERDO: AVATAR 3D / IMAGINACIÓN + 4 PESTAÑAS DE ENTRENAMIENTO -->
  <aside class="left">
    <div class="stage-mini" id="stageContainer">
      <canvas id="avatarGl"></canvas>
      <canvas id="stageDrawOverlay" width="256" height="256" style="display:none;position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#f8f5ee;z-index:1;pointer-events:none"></canvas>
      <div class="stage-hud" style="z-index:3">
        <span class="pill ok" id="stageModePill">🧑 Kora Avatar · 60 FPS</span>
        <span class="pill" id="secPill">🔒 RED BLOQUEADA</span>
      </div>
      <div id="stageSubtitleBar" style="display:none;position:absolute;left:8px;right:8px;bottom:40px;z-index:4;background:rgba(4,8,18,0.84);border:1px solid rgba(56,189,248,0.45);border-radius:8px;padding:6px 10px;color:#f8fafc;font-size:12px;line-height:1.35;text-align:center;pointer-events:none;box-shadow:0 4px 16px rgba(0,0,0,0.45)">
        <div id="stageSubtitleText"></div>
        <div style="height:3px;background:#1e293b;border-radius:2px;margin-top:5px;overflow:hidden"><div id="stageSubtitleProg" style="height:100%;width:0%;background:#38bdf8;transition:width 0.15s linear"></div></div>
      </div>
      <div class="stage-actions" style="z-index:3">
        <button class="btn sm" id="btnBackAvatar" style="background:rgba(15,23,42,0.82)">🧑 Avatar</button>
        <div style="display:flex;gap:2px;align-items:center">
          <button class="btn sm" id="btnPanLeft" title="Desplazar izquierda (A / Clic Der.)" style="background:rgba(15,23,42,0.85);padding:3px 5px">⬅</button>
          <button class="btn sm" id="btnPanUp" title="Subir cámara al rostro (W / Clic Der.)" style="background:rgba(15,23,42,0.85);padding:3px 5px">⬆</button>
          <button class="btn sm" id="btnPanDown" title="Bajar cámara (S / Clic Der.)" style="background:rgba(15,23,42,0.85);padding:3px 5px">⬇</button>
          <button class="btn sm" id="btnPanRight" title="Desplazar derecha (D / Clic Der.)" style="background:rgba(15,23,42,0.85);padding:3px 5px">➡</button>
          <button class="btn sm" id="btnZoomOut" title="Alejar (rueda abajo)" style="background:rgba(15,23,42,0.85);padding:3px 6px">➖</button>
          <button class="btn sm" id="btnZoomReset" title="Restablecer cámara 1x" style="background:rgba(15,23,42,0.85);padding:3px 6px">1.0×</button>
          <button class="btn sm" id="btnZoomIn" title="Acercar hasta 12x Macro (rueda arriba)" style="background:rgba(15,23,42,0.85);padding:3px 6px">➕</button>
        </div>
        <div style="display:flex;gap:4px;align-items:center">
          <button class="btn sm ok" id="btnSnapStage" style="background:rgba(5,150,105,0.85)">📸 Foto HD</button>
          <button class="btn sm primary" id="btnFullscreenStage" title="Pantalla completa (Doble clic / ESC)" style="background:rgba(14,116,144,0.92);padding:3px 7px">⛶</button>
        </div>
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
          <h4>🎨 Compositor 3D Multi-Lóbulo + Posturas + Razas (.PHS)</h4>
          <div class="grid2">
            <select id="sceneStyleSel" aria-label="Estilo Visual">
              <option value="0">📸 Realista (Fractal PBR)</option>
              <option value="1">🎨 Caricatura (Toon)</option>
              <option value="2">🖋️ Manga (Tinta 45°)</option>
            </select>
            <select id="scenePoseSel" aria-label="Postura Corporal">
              <option value="0">🧍 De pie</option>
              <option value="1">🪑 Sentado</option>
              <option value="2">🏃 Corriendo</option>
              <option value="3">🦘 Saltando</option>
              <option value="4">🛌 Acostado</option>
              <option value="5">🐾 Saludando</option>
            </select>
          </div>
          <div class="row" style="flex-wrap:wrap;gap:4px">
            <button class="btn sm primary" id="btnCompDolphin">🐬 Mar + Delfín</button>
            <button class="btn sm" id="btnCompHusky">🐕 Husky Sentado</button>
            <button class="btn sm" id="btnCompDalmata">🐕 Dálmata Corriendo</button>
            <button class="btn sm" id="btnCompGolden">🐕 Golden Saludando</button>
            <button class="btn sm" id="btnSavePhs" title="Guardar banco de razas .PHS">💾 .PHS</button>
            <button class="btn sm" id="btnLoadPhs" title="Cargar banco .PHS">📂 .PHS</button>
            <input type="file" id="filePhs" accept=".phs" style="display:none" />
          </div>
          <div class="row">
            <button class="btn sm ok" id="btnTeachChild" style="flex:1">👶 Enseñar Como a un Niño</button>
            <button class="btn sm primary" id="btnPlayThreePigs">📖 Cuento: 3 Cerditos</button>
          </div>
          <div class="row" style="flex-wrap:wrap;gap:4px">
            <button class="btn sm" id="btnGroomWoman">💇 Cabello Largo</button>
            <button class="btn sm" id="btnGroomMan">🧔 Hombre Barba</button>
            <button class="btn sm" id="btnGroomLion">🦁 Melena León</button>
            <button class="btn sm" id="btnGroomCroc">🐊 Cocodrilo</button>
            <button class="btn sm primary" id="btnEnvCity">🏙️ Ciudad 3D</button>
            <button class="btn sm ok" id="btnEnvFarm">🏡 Casa Finca</button>
            <button class="btn sm" id="btnSceneHandsRing">💍 Manos + Anillo</button>
            <button class="btn sm" id="btnSceneHandshake">🤝 Dándose la Mano</button>
            <button class="btn sm primary" id="btnSceneWedding">💒 Boda + Cura y Biblia</button>
          </div>
          <div class="hint" id="phsBankInfo">Bio-Cerebro Phasor: Hipotálamo · Corteza Motora (6 posturas) · Visual Fractal · SSM Híbrido.</div>
        </div>

        <div class="card">
          <h4>✏️ Curso de Dibujo HD (12 Temporadas · Mano Animada + Validación)</h4>
          <div class="row">
            <select id="drawSampleSel" aria-label="Muestra de dibujo" style="flex:1">
              <option value="apple">🍎 Muestra: Manzana con Sombra</option>
              <option value="house">🏡 Muestra: Casa Finca</option>
              <option value="wolf">🐺 Muestra: Lobo y Luna</option>
              <option value="face">👤 Muestra: Rostro Humano</option>
              <option value="custom">📷 Usar Foto Subida / Pegada</option>
            </select>
            <button class="btn sm ok" id="btnRunDrawingCourse">✏️ 12 Temp.</button>
            <button class="btn sm primary" id="btnNextDrawSeason">⏭️ +1</button>
          </div>
          <div class="row">
            <input type="text" id="drawCustomName" placeholder="Nombre para guardar (ej. mi husky, rostro ana)" style="flex:1" />
            <button class="btn sm" id="btnUploadBackPhoto" title="Foto opcional de la espalda/dorso para escultura 360°">📷 Espalda</button>
            <input type="file" id="fileBackPhoto" accept="image/*" style="display:none" />
            <button class="btn sm primary" id="btnBringDrawingTo3D" title="Taller de Escultura 3D en 6 Temporadas (Frente + Espalda)">🗿 Esculpir 3D</button>
          </div>
          <div id="learnedDrawingsChips" class="row" style="flex-wrap:wrap;gap:4px"></div>
          <div class="row" style="justify-content:space-around;gap:8px;margin-top:4px">
            <div style="text-align:center">
              <div style="font-size:10px;color:#94a3b8;margin-bottom:2px">🎯 Muestra Real (HD)</div>
              <canvas id="drawRefCanvas" width="256" height="256" style="width:128px;height:128px;border-radius:8px;border:1px solid #26364d;background:#f8f5ee"></canvas>
            </div>
            <div style="text-align:center">
              <div style="font-size:10px;color:#93c5fd;margin-bottom:2px" id="drawSeasonTitle">✏️ Lienzo de Kora (Temp. 0/12)</div>
              <canvas id="drawLiveCanvas" width="256" height="256" style="width:128px;height:128px;border-radius:8px;border:1px solid #38bdf8;background:#f8f5ee"></canvas>
            </div>
          </div>
          <div class="hint" id="drawMetricsBox">Elige una muestra y pulsa ✏️ 12 Temporadas para ver la mano evolucionar desde boceto tosco (Temp. 1) hasta hiper-detalle HD (Temp. 12). Al terminar queda memorizado para pedirlo en el chat.</div>
        </div>

        <div class="card">
          <h4>📐 Visión Funcional por Curvas (.PHC · 4-5 px → Bézier)</h4>
          <div class="row" style="align-items:center">
            <canvas id="phcPreviewCanvas" width="128" height="128" style="width:76px;height:76px;border-radius:8px;border:1px solid #26364d;background:#070c14;flex-shrink:0"></canvas>
            <div style="flex:1;display:flex;flex-direction:column;gap:4px">
              <div class="hint" id="phcMetricsInfo">Convierte cadenas de 4-5 píxeles en funciones Bézier continuas (bordes ultra-nítidos, resolución infinita y 0.0 B Heap).</div>
              <div class="row">
                <button class="btn sm ok" id="btnExtractPhc" style="flex:1">📐 Foto → Curvas (.PHC)</button>
                <button class="btn sm" id="btnSavePhc" title="Guardar curvas funcionales .PHC">💾 .PHC</button>
                <button class="btn sm" id="btnLoadPhc" title="Cargar curvas funcionales .PHC">📂 .PHC</button>
                <input type="file" id="fileLoadPhc" accept=".phc" style="display:none" />
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <h4>🧠 Sintetizador Neural Gaussian Splat (.PHN)</h4>
          <div class="row" style="align-items:center">
            <canvas id="phnPreviewCanvas" width="64" height="64" style="width:64px;height:64px;border-radius:8px;border:1px solid #26364d;background:#070c14;flex-shrink:0"></canvas>
            <div style="flex:1;display:flex;flex-direction:column;gap:4px">
              <select id="phnModelSel" aria-label="Modelo Neural .PHN"></select>
              <label style="font-size:10.5px;color:#93c5fd;display:flex;align-items:center;gap:5px;cursor:pointer">
                <input type="checkbox" id="chkUseNeuralTex" checked /> Proyectar textura neural (.PHN) en 3D
              </label>
              <div class="hint" id="phnMetricsInfo">5 modelos fotográficos cargados (K=96 Gaussianas · 0.0 B Heap).</div>
            </div>
          </div>
          <div class="row">
            <button class="btn sm ok" id="btnTrainPhotoPhn" style="flex:1">📷 Entrenar 1 o Varias Fotos (.PHN)</button>
            <button class="btn sm" id="btnSavePhn" title="Guardar modelos neuronales .PHN">💾 .PHN</button>
            <button class="btn sm" id="btnLoadPhn" title="Cargar modelos neuronales .PHN">📂 .PHN</button>
            <input type="file" id="fileTrainPhn" accept="image/*" multiple style="display:none" />
            <input type="file" id="fileLoadPhn" accept=".phn" style="display:none" />
          </div>
        </div>

        <div class="card">
          <h4>🌐 Entrenar Razas desde Internet (Default-Deny)</h4>
          <div class="row">
            <input type="text" id="netImgQuery" placeholder="Buscar foto libre (ej. perro poodle, orca, lobo)" style="flex:1" />
            <button class="btn sm ok" id="btnNetSearchImg">🌐 Buscar</button>
          </div>
          <div class="hint">Cada búsqueda pide tu permiso explícito de red y aplica Auto-Relock. Fuentes libres: Stanford Dogs, iNaturalist y Wikimedia Commons (0 derechos de autor).</div>
          <div id="netImgResults" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:4px"></div>
        </div>

        <div class="card">
          <h4>🎬 Cine Procedural en Tiempo Real (Zero-Storage · 0 Bytes en Disco)</h4>
          <textarea id="cinemaScriptIn" style="min-height:66px;font-size:11px" placeholder="Pega un cuento entero, guión o sube un archivo .txt/.md (hasta 100 escenas). Ej:&#10;Había una vez un delfín que saltaba feliz sobre el océano azul al atardecer. Luego un perro husky corrió por el bosque verde hacia una granja. Al final, todos saludaron alegres bajo las estrellas."></textarea>
          <div class="row">
            <button class="btn ok sm" id="btnCinemaRecord" style="flex:1">▶ Reproducir en Vivo</button>
            <button class="btn sm" id="btnCinemaPrev" title="Escena anterior">⏮</button>
            <button class="btn primary sm" id="btnCinemaPause" title="Pausar / Reanudar">⏸</button>
            <button class="btn sm" id="btnCinemaNext" title="Siguiente escena">⏭</button>
            <button class="btn danger sm" id="btnCinemaStop" title="Detener">⏹</button>
            <button class="btn sm" id="btnCinemaLoadDoc" title="Cargar cuento/documento .txt/.md">📂</button>
            <input type="file" id="fileCinemaDoc" accept=".txt,.md" style="display:none" />
          </div>
          <div class="row" style="flex-wrap:wrap;gap:4px;margin-top:6px">
            <button class="btn sm" data-movieset="sala con sofa, televisor, cajonera y bafles de sonido">🛋️ Sala</button>
            <button class="btn sm" data-movieset="fiesta con torta de tres pisos y bafles de sonido">🎂 Torta</button>
            <button class="btn sm" data-movieset="cocina integral con torta de cumpleaños">🍳 Cocina</button>
            <button class="btn sm" data-movieset="habitacion con cama doble, cajonera y televisor">🛏️ Cama</button>
            <button class="btn sm" data-movieset="estudio de cine con camara de video en tripode y bafles">🎥 Estudio</button>
            <button class="btn sm" data-movieset="parque con arboles de diferentes formas pino roble palmera cipres">🌴 Árboles</button>
          </div>
          <div class="hint" id="cinemaStatusBox">Zero-Storage: anima escenas 3D, cámara cinematográfica, subtítulos en vivo y narración sincronizada sin guardar archivos pesados. También funciona con "cine: <tu cuento>" en el chat.</div>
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

      <!-- PESTAÑA 4: CEREBRO HÍBRIDO .PHB/.PHM + LAB AGÉNTICO + ACADEMIA + BÓVEDA .KORA -->
      <div class="tab-pane" id="tabBrain">
        <div class="card">
          <h4>🔬 Lab Agéntico Universal (Tus Propios Retos · 4 Agentes)</h4>
          <textarea id="agenticCustomInput" style="min-height:54px;font-size:11px" placeholder="Escribe TU propio reto libre o pega datos x:y. Ejemplos:&#10;• Datos: 1:2, 2:5, 3:10, 4:17, 5:26&#10;• Reglas: f(0)=0, f'(0)=1, creciente, tiende a 2 en infinito&#10;• O en el chat escribe: investiga: <tu reto>"></textarea>
          <select id="agenticChallengeSel" aria-label="Plantilla opcional">
            <option value="custom">✏️ Usar MI Reto Propio (escrito arriba)</option>
            <option value="compactify_infinity">📋 Ejemplo: Compactificar Infinitos (Smith/Penrose)</option>
            <option value="regularize_singularity">📋 Ejemplo: Regularizar Singularidad 1/r</option>
            <option value="discover_lorentz">📋 Ejemplo: Ley de Lorentz desde datos</option>
          </select>
          <div class="row">
            <button class="btn ok sm" id="btnAgenticStart" style="flex:1">▶ Iniciar (Auto)</button>
            <button class="btn danger sm" id="btnAgenticPause">⏸ Pausar</button>
            <button class="btn sm" id="btnAgenticReset">🔄</button>
            <button class="btn primary sm" id="btnAgenticReport" title="Enviar hallazgo al chat">📋</button>
          </div>
          <div class="hint" id="agenticStatusBox">Escribe cualquier tabla de datos (x:y) o reglas matemáticas/físicas arriba y pulsa ▶ Iniciar para que los 4 agentes investiguen TU problema por épocas continuas.</div>
          <pre id="agenticLogOut" style="max-height:110px;overflow:auto;background:#070c14;border:1px solid #1e2d42;border-radius:8px;padding:7px;font-size:10px;color:#86efac;margin:0;white-space:pre-wrap">Listo para compilar tu reto propio o escribir "investiga: ..." en el chat.</pre>
        </div>

        <div class="card">
          <h4>🤖 Laboratorio de Robótica (PID RK4 + Brazo IK + C99/ESP32)</h4>
          <canvas id="roboticsCanvas" width="260" height="104" style="width:100%;height:104px;border-radius:8px;border:1px solid #1e2d42;background:#070c14"></canvas>
          <div class="row">
            <button class="btn ok sm" id="btnRobTrainPid" style="flex:1">⚡ Entrenar PID</button>
            <button class="btn primary sm" id="btnRobArmIk">🦾 Brazo IK</button>
            <button class="btn sm" id="btnRobExportC99">💾 C99</button>
          </div>
          <div class="hint" id="roboticsStatusBox">Física continua RK4 (100 Hz · Zero-GC): entrena equilibrio PID o prueba "robot: brazo a (0.4, 0.3, 0.25)" en el chat.</div>
        </div>

        <div class="card">
          <h4>⚖️ Pesos Neuronales Reales (Modelo .PHB)</h4>
          <div class="hint" id="weightMetricsBox">Entrenando pesos W en CPU local...</div>
          <div class="hint" id="consolidationInfo" style="color:#86efac">🧬 Memoria Evolutiva Permanente: 0 auto-consolidaciones en esta sesión (teoremas Q.E.D. y leyes de 4 Agentes se guardan solos).</div>
          <div class="row">
            <button class="btn primary sm" id="btnRetrainWeights" style="flex:1">⚡ Ajustar Pesos (+10 ép.)</button>
            <button class="btn ok sm" id="btnSavePhb">💾 .PHB</button>
            <button class="btn sm" id="btnLoadPhb">📂 .PHB</button>
          </div>
          <input type="file" id="filePhb" accept=".phb" style="display:none" />
        </div>

        <div class="card">
          <h4>🎓 Academia Kora (24 Cursos · Ley de Hick UX)</h4>
          <div class="grid2">
            <select id="academyFacultySel" aria-label="Facultad">
              <option value="cultura">🌎 Cultura General (Hist./Geog.)</option>
              <option value="gastronomia">🍳 Gastronomía y Cocina Mundial</option>
              <option value="sociales">🌍 Ciencias Sociales (G1–G4)</option>
              <option value="quimica">⚗️ Química y Cuántica (G1–G4)</option>
              <option value="logica">🧠 Lógica, IQ y Escultura 3D</option>
              <option value="matematicas">📐 Matemáticas (Grados 1–4)</option>
              <option value="vida">🧬 Ciencias de la Vida (G1–G4)</option>
              <option value="espanol">📖 Español y Literatura</option>
              <option value="fisica">🔬 Facultad de Física (G1–G4)</option>
              <option value="ingenieria">🏛️ Ingeniería de Software</option>
              <option value="ux_cli">🎨 UI/UX y Terminal/Git</option>
            </select>
            <select id="academyCourseSel" aria-label="Curso"></select>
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
          <input type="file" id="filePhm" accept=".phm,.part1,.part2,.part3,.part4" multiple style="display:none" />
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
        <div class="card">
          <div class="card-title">📥 IMPORTAR CHATS (GEMINI / NOTEBOOKLM → .PHB)</div>
          <button class="btn primary sm" id="btnImportChatsFile" style="width:100%;margin-bottom:6px">📂 Subir Archivos (.json / .html / .md / .txt / .ipynb)</button>
          <input type="file" id="fileImportChats" accept=".json,.html,.htm,.md,.txt,.ipynb" multiple style="display:none" />
          <textarea id="pasteChatBox" rows="3" placeholder="O pega aquí cualquier chat de Gemini o nota de NotebookLM (Usuario: ... / Gemini: ... o ## Tema)..." style="width:100%;font-size:11px;margin-bottom:6px"></textarea>
          <button class="btn ok sm" id="btnTrainPastedChats" style="width:100%">🧠 Destilar y Entrenar en .PHB (Sin .PHM)</button>
          <div class="hint" id="chatImportStatus">Entrena tus conversaciones y notas directo en neuronas 512-D locales (0.0 B Heap · Sin cargar .PHM).</div>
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
        <label class="pill" style="cursor:pointer;display:flex;align-items:center;gap:4px;user-select:none" title="Modo Conciencia Reflexiva (Sistema 2): retiene la respuesta por defecto, consulta a los 7 módulos internos y compara S1 vs S2">
          <input type="checkbox" id="chkConsciousMode" checked /> 🧠 Reflexión S2
        </label>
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
`;
}
module.exports = { getOmniaMarkup };
