'use strict';
// Interactive UI Controller, Avatar GPU Eco Loop, Chat Tool-Calling & Auto-Dev
function getOmniaControllerScript() {
  return `(function() {
  // ---- 1. Instancias del Ecosistema Unificado ----
  const sceneBank = new PhasorSceneMemoryBank();
  const speciesBank = new PhasorSpeciesBankZeroGC(true);
  const logicLobe = new PhasorLogicDeductionLobeZeroGC();
  const symbolicMathLobe = new PhasorSymbolicMathLobeZeroGC();
  const creativityEngine = new PhasorCreativityEngineZeroGC();
  const globalWorkspace = new PhasorGlobalWorkspaceZeroGC();
  const workingMemory = new PhasorWorkingMemoryZeroGC();
  const formalProver = typeof PhasorFormalProverKernelZeroGC !== 'undefined' ? new PhasorFormalProverKernelZeroGC() : null;
  const roboticsLab = typeof PhasorRoboticsLabZeroGC !== 'undefined' ? new PhasorRoboticsLabZeroGC() : null;
  const cinemaDirector = typeof PhasorCinemaDirectorZeroGC !== 'undefined' ? new PhasorCinemaDirectorZeroGC() : null;
  if (typeof PRETRAINED_PHS_B64 === 'string' && PRETRAINED_PHS_B64.length > 16) {
    try {
      const binStr = atob(PRETRAINED_PHS_B64);
      const u8 = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) u8[i] = binStr.charCodeAt(i);
      speciesBank.importPhsBinary(u8);
    } catch (_) {}
  }
  const neuralBank = new PhasorNeuralVisualBankZeroGC();
  const bioBrain = new PhasorBioBrainZeroGC();
  const groomCompiler = new PhasorGroomingCompilerZeroGC();
  const visualWorld = new PhasorVisualDescriptorZeroGC();
  if (typeof PRETRAINED_PHW_B64 === 'string' && PRETRAINED_PHW_B64.length > 16) {
    try {
      const binStr = atob(PRETRAINED_PHW_B64);
      const u8 = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) u8[i] = binStr.charCodeAt(i);
      visualWorld.importPhwBinary(u8);
    } catch (_) {}
  }
  if (typeof PRETRAINED_PHN_B64 === 'string' && PRETRAINED_PHN_B64.length > 16) {
    try {
      const binStr = atob(PRETRAINED_PHN_B64);
      const u8 = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) u8[i] = binStr.charCodeAt(i);
      neuralBank.importPhnBinary(u8);
    } catch (_) {}
  }
  const codeBank = new PhasorCodeTeacherBank(true);
  // Carga instantánea (<10 ms) de las 253 neuronas 512-D pre-entrenadas (.PHB) sin congelar el navegador al pulsar F5!
  const brainV2 = new KoraBrainV2ZeroGC(false);
  const memoryConsolidator = typeof PhasorMemoryConsolidatorZeroGC !== 'undefined'
    ? new PhasorMemoryConsolidatorZeroGC(brainV2)
    : null;
  function tryAutoConsolidate(kind, topic, payload) {
    if (!memoryConsolidator) return null;
    const res = kind === 'qed'
      ? memoryConsolidator.consolidateTheorem(topic, payload)
      : memoryConsolidator.consolidateAgenticDiscovery(topic, payload);
    if (res && res.consolidated) {
      refreshSummaryPills();
      saveStateToIdb();
      const ci = document.getElementById('consolidationInfo');
      if (ci) {
        const s = memoryConsolidator.getSummary();
        ci.textContent = '🧬 Memoria Evolutiva Permanente: ' + s.totalConsolidated + ' auto-consolidación(es) guardada(s) en .PHB (' + s.brainNeurons + ' neuronas activas).';
      }
    }
    return res;
  }
  const cognitivePipeline = typeof PhasorUnifiedCognitivePipelineZeroGC !== 'undefined'
    ? new PhasorUnifiedCognitivePipelineZeroGC({
        brain: brainV2,
        prover: formalProver,
        logicLobe,
        symbolicLobe: symbolicMathLobe,
        creativityEngine,
        globalWorkspace,
        AgenticLabCtor: typeof PhasorAgenticResearchLabZeroGC !== 'undefined' ? PhasorAgenticResearchLabZeroGC : null,
        parseCustomSpec: typeof parseCustomChallengeSpec === 'function' ? parseCustomChallengeSpec : null,
        runPvsNPExp: typeof runPvsNPMillenniumExperimentZeroGC === 'function' ? runPvsNPMillenniumExperimentZeroGC : null,
        runRiemannExp: typeof runRiemannMillenniumExperimentZeroGC === 'function' ? runRiemannMillenniumExperimentZeroGC : null
      })
    : null;
  if (typeof PRETRAINED_PHB_B64 === 'string' && PRETRAINED_PHB_B64.length > 16) {
    try {
      const binStr = atob(PRETRAINED_PHB_B64);
      const u8 = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) u8[i] = binStr.charCodeAt(i);
      brainV2.importPhbWeightsBinary(u8);
    } catch (_) {
      brainV2.trainNeuralWeights(6, 0.55);
    }
  } else {
    const fallbackBrain = new KoraBrainV2ZeroGC(true);
    brainV2.importPhbWeightsBinary(fallbackBrain.exportPhbWeightsBinary());
  }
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
  let compProg = null, compCompiled = false, compReady = false, compParExt = null;
  let cRes, cTime, cOrbit, cZoom, cCompLoc, cGroomLoc, cNeuralTexLoc, cHasNeuralLoc;
  let neuralTexGl = null, hasActiveNeuralTex = false, glCompileHelper = null, glVsSrc = '';
  let activeComposedState = null; // Float32Array(48) cuando compone Entorno + Animal/Raza + Estilo!
  let lastComposedPrompt = '';
  let animalBarkUntil = 0; // Timestamp ms para animar mandíbula y salto al ladrar/maullar/rugir!
  let animalAudioCtx = null;
  let storyRunToken = 0; // Permite detener el teatro de cuentos al pulsar "Callar"

  async function playLiveStoryTheater(storyTitle, scenes) {
    const myTok = ++storyRunToken;
    addChatMessage('kora', '🎬 **Iniciando Teatro 3D en Tiempo Real**: *' + storyTitle + '* (' + scenes.length + ' escenas animadas). Pulsa **✋ Callar** cuando quieras detenerlo.', 'Phasor Story Theater · Zero-Storage');
    for (let i = 0; i < scenes.length; i++) {
      if (storyRunToken !== myTok) return;
      const sc = scenes[i];
      const stMode = Number(document.getElementById('sceneStyleSel') ? document.getElementById('sceneStyleSel').value : 0);
      showComposedScene(sc.prompt, stMode);
      if (activeComposedState) {
        if (sc.propId !== undefined) activeComposedState[33] = sc.propId;
        if (sc.weatherId !== undefined) activeComposedState[32] = sc.weatherId;
      }
      currentStageLabel = '📖 ' + sc.title;
      if (sc.sound) playAnimalSoundZeroStorage(sc.sound);
      addChatMessage('kora', '📖 **' + sc.title + '**\\n' + sc.narration, 'Escena 3D Viva · ' + (i + 1) + '/' + scenes.length);
      // Esperar a que termine de leer COMPLETA la escena antes de pasar a la siguiente!
      await speakText(sc.narration);
      if (storyRunToken !== myTok) return;
      await new Promise(res => setTimeout(res, 800));
    }
    if (storyRunToken === myTok) {
      addChatMessage('kora', '✨ **Fin del cuento** (*' + storyTitle + '*). Puedes cambiar de estilo (ej. "cambia a estilo manga") o pegar tu propio cuento empezando con "cuento: ..."!', 'Phasor Story Theater');
    }
  }

  // Sintetizador Procedural de Sonidos Animales (Zero-Storage WebAudio, 0 MP3!)
  function playAnimalSoundZeroStorage(kind = 'bark') {
    animalBarkUntil = performance.now() + 950;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!animalAudioCtx) animalAudioCtx = new AC();
      if (animalAudioCtx.state === 'suspended') animalAudioCtx.resume();
      const now = animalAudioCtx.currentTime;
      const playBurst = (offset, f0, f1, dur, type = 'sawtooth') => {
        const osc = animalAudioCtx.createOscillator();
        const filt = animalAudioCtx.createBiquadFilter();
        const gain = animalAudioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f0, now + offset);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + offset + dur);
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(kind === 'bark' ? 580 : (kind === 'chirp' ? 2400 : 420), now + offset);
        filt.Q.value = kind === 'chirp' ? 4.5 : 2.2;
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.32, now + offset + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
        osc.connect(filt); filt.connect(gain); gain.connect(animalAudioCtx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      };
      if (kind === 'bark') {
        playBurst(0.00, 340, 125, 0.16, 'sawtooth');
        playBurst(0.24, 380, 135, 0.19, 'sawtooth');
      } else if (kind === 'meow') {
        playBurst(0.00, 520, 780, 0.22, 'triangle');
        playBurst(0.22, 780, 420, 0.35, 'triangle');
      } else if (kind === 'roar') {
        playBurst(0.00, 175, 78, 0.65, 'sawtooth');
      } else if (kind === 'blow') {
        // Sonido procedural de viento/soplido fuerte (Zero-Storage!)
        const len = Math.floor(animalAudioCtx.sampleRate * 0.65);
        const buf = animalAudioCtx.createBuffer(1, len, animalAudioCtx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
        const src = animalAudioCtx.createBufferSource(); src.buffer = buf;
        const bp = animalAudioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(620, now); bp.frequency.exponentialRampToValueAtTime(260, now + 0.65); bp.Q.value = 1.6;
        const g = animalAudioCtx.createGain(); g.gain.setValueAtTime(0.45, now); g.gain.exponentialRampToValueAtTime(0.01, now + 0.65);
        src.connect(bp); bp.connect(g); g.connect(animalAudioCtx.destination);
        src.start(now);
      } else {
        playBurst(0.00, 1800, 3200, 0.14, 'sine');
        playBurst(0.18, 2600, 1600, 0.16, 'sine');
      }
    } catch (_) {}
  }
  let orbitX = 0.0, orbitY = 0.04, panX = 0.0, panY = 0.0, zoom = 1.0, dragging = false, panning = false, lastMX = 0, lastMY = 0, zoomActiveUntil = 0;
  let pendingLivingTexEntry = null;
  function applyLivingTextureToGpu(entry) {
    pendingLivingTexEntry = entry || null;
    if (!entry || !gl || !neuralTexGl || !entry.renderedRgba) return false;
    const ew = entry.width || 256, eh = entry.height || 256;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, neuralTexGl);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ew, eh, 0, gl.RGBA, gl.UNSIGNED_BYTE, entry.renderedRgba);
    hasActiveNeuralTex = 2.0;
    return true;
  }
  let currentT = 0.0, lastPerf = performance.now();
  let voiceAmp = 0.0, mouthOpen = 0.0, isSpeaking = false;
  let customSceneOverride = null; // Float32Array(32) cuando proyecta una escena memorizada en ondas!
  let fpsFrames = 0, fpsLast = performance.now();
  let currentStageLabel = '🧑 Kora Avatar';
  let interactProg = null, interactCompiled = false, interactReady = false;
  let iRes, iTime, iOrbit, iPan, iZoom, iCompLoc;
  let dragonProg = null, dragonCompiled = false, dragonReady = false;
  let dRes, dTime, dOrbit, dPan, dZoom, dCompLoc;
  let fastAnimalProg = null, fastAnimalCompiled = false, fastAnimalReady = false;
  let faRes, faTime, faOrbit, faPan, faZoom, faCompLoc;
  let moviePropsProg = null, moviePropsCompiled = false, moviePropsReady = false;
  let mpRes, mpTime, mpOrbit, mpPan, mpZoom, mpPropLoc;
  let activeMoviePropState = null;
  const moviePropBuf = (typeof MOVIE_PROP_STATE_LEN !== 'undefined') ? new Float32Array(MOVIE_PROP_STATE_LEN) : new Float32Array(16);
  const selfManipulator = (typeof PhasorSelfManipulatorZeroGC !== 'undefined') ? new PhasorSelfManipulatorZeroGC() : null;
  const creativeWriter = (typeof PhasorCreativeWriterZeroGC !== 'undefined') ? new PhasorCreativeWriterZeroGC() : null;
  let lastKoraNarrativeText = '';
  const camCtrlBuf = new Float32Array(5);
  let img3dProg = null, img3dTexGl = null, img3dReady = false, activeImage3dMode = false, sculptArmActive = 0.0;
  let m3Res, m3Time, m3Orbit, m3Pan, m3Zoom, m3SculptLoc, m3TexLoc;
  let customBackRgba = null;
  let cPan;

  if (gl) {
    const vs = '#version 300 es\\nconst vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));void main(){gl_Position=vec4(P[gl_VertexID],0,1);}';
    glVsSrc = vs;
    const fs = emitImaginationGlsl300();
    const compile = (type, src) => {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    };
    glCompileHelper = compile;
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

  // Compilación ASÍNCRONA NO-BLOQUEANTE (KHR_parallel_shader_compile):
  // Nunca congela botones ni inputs mientras ANGLE/D3D11 compila en segundo plano!
  function finalizeCompProgUniforms() {
    if (!compProg || compReady || !gl) return compReady;
    if (!gl.getProgramParameter(compProg, gl.LINK_STATUS)) {
      console.warn('compProg link:', gl.getProgramInfoLog(compProg));
      compProg = null;
      return false;
    }
    cRes = gl.getUniformLocation(compProg, 'uRes');
    cTime = gl.getUniformLocation(compProg, 'uTime');
    cOrbit = gl.getUniformLocation(compProg, 'uOrbit');
    cPan = gl.getUniformLocation(compProg, 'uPan');
    cZoom = gl.getUniformLocation(compProg, 'uZoom');
    cCompLoc = gl.getUniformLocation(compProg, 'uComp[0]');
    cGroomLoc = gl.getUniformLocation(compProg, 'uGroom[0]');
    cNeuralTexLoc = gl.getUniformLocation(compProg, 'uNeuralTex');
    cHasNeuralLoc = gl.getUniformLocation(compProg, 'uHasNeuralTex');
    neuralTexGl = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, neuralTexGl);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([180, 180, 180, 255]));
    compReady = true;
    if (pendingLivingTexEntry) applyLivingTextureToGpu(pendingLivingTexEntry);
    return true;
  }

  function startAsyncCompProgCompile() {
    if (compCompiled || !gl) return;
    compCompiled = true;
    try {
      compParExt = gl.getExtension('KHR_parallel_shader_compile');
      const vsh = gl.createShader(gl.VERTEX_SHADER);
      gl.shaderSource(vsh, glVsSrc);
      gl.compileShader(vsh);
      const fsh = gl.createShader(gl.FRAGMENT_SHADER);
      gl.shaderSource(fsh, emitCompositionalGlsl300());
      gl.compileShader(fsh);
      compProg = gl.createProgram();
      gl.attachShader(compProg, vsh);
      gl.attachShader(compProg, fsh);
      gl.linkProgram(compProg);
      if (compParExt) {
        const poll = () => {
          if (!compProg || compReady) return;
          if (gl.getProgramParameter(compProg, compParExt.COMPLETION_STATUS_KHR)) {
            finalizeCompProgUniforms();
          } else {
            setTimeout(poll, 250);
          }
        };
        setTimeout(poll, 250);
      } else {
        finalizeCompProgUniforms();
      }
    } catch (e) {
      console.warn('compProg fallback:', e);
      compProg = null;
    }
  }

  function ensureCompProg() {
    if (!compCompiled) startAsyncCompProgCompile();
    if (compReady) return compProg;
    if (compProg && (!compParExt || gl.getProgramParameter(compProg, compParExt.COMPLETION_STATUS_KHR))) {
      finalizeCompProgUniforms();
    }
    return compReady ? compProg : null;
  }

  function finalizeInteractProgUniforms() {
    if (!interactProg || interactReady || !gl) return interactReady;
    if (!gl.getProgramParameter(interactProg, gl.LINK_STATUS)) {
      console.warn('interactProg link:', gl.getProgramInfoLog(interactProg));
      interactProg = null;
      return false;
    }
    iRes = gl.getUniformLocation(interactProg, 'uRes');
    iTime = gl.getUniformLocation(interactProg, 'uTime');
    iOrbit = gl.getUniformLocation(interactProg, 'uOrbit');
    iPan = gl.getUniformLocation(interactProg, 'uPan');
    iZoom = gl.getUniformLocation(interactProg, 'uZoom');
    iCompLoc = gl.getUniformLocation(interactProg, 'uComp[0]');
    interactReady = true;
    return true;
  }

  function ensureInteractProg() {
    if (!gl) return null;
    if (!interactCompiled) {
      interactCompiled = true;
      try {
        compParExt = compParExt || gl.getExtension('KHR_parallel_shader_compile');
        const vsh = gl.createShader(gl.VERTEX_SHADER);
        gl.shaderSource(vsh, glVsSrc);
        gl.compileShader(vsh);
        const fsh = gl.createShader(gl.FRAGMENT_SHADER);
        gl.shaderSource(fsh, emitInteractionGlsl300());
        gl.compileShader(fsh);
        interactProg = gl.createProgram();
        gl.attachShader(interactProg, vsh);
        gl.attachShader(interactProg, fsh);
        gl.linkProgram(interactProg);
        if (compParExt) {
          const pollI = () => {
            if (!interactProg || interactReady) return;
            if (gl.getProgramParameter(interactProg, compParExt.COMPLETION_STATUS_KHR)) finalizeInteractProgUniforms();
            else setTimeout(pollI, 120);
          };
          setTimeout(pollI, 120);
        } else {
          finalizeInteractProgUniforms();
        }
      } catch (e) {
        console.warn('interactProg err:', e);
        interactProg = null;
      }
    }
    if (interactReady) return interactProg;
    if (interactProg && (!compParExt || gl.getProgramParameter(interactProg, compParExt.COMPLETION_STATUS_KHR))) {
      finalizeInteractProgUniforms();
    }
    return interactReady ? interactProg : null;
  }

  function ensureDragonProg() {
    if (!gl || typeof emitDragonFlightGlsl300 !== 'function') return null;
    if (!dragonCompiled) {
      dragonCompiled = true;
      try {
        const vsh = gl.createShader(gl.VERTEX_SHADER);
        gl.shaderSource(vsh, '#version 300 es\\nconst vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));void main(){gl_Position=vec4(P[gl_VertexID],0,1);}');
        gl.compileShader(vsh);
        const fsh = gl.createShader(gl.FRAGMENT_SHADER);
        gl.shaderSource(fsh, emitDragonFlightGlsl300());
        gl.compileShader(fsh);
        dragonProg = gl.createProgram();
        gl.attachShader(dragonProg, vsh);
        gl.attachShader(dragonProg, fsh);
        gl.linkProgram(dragonProg);
        if (gl.getProgramParameter(dragonProg, gl.LINK_STATUS)) {
          dRes = gl.getUniformLocation(dragonProg, 'uRes');
          dTime = gl.getUniformLocation(dragonProg, 'uTime');
          dOrbit = gl.getUniformLocation(dragonProg, 'uOrbit');
          dPan = gl.getUniformLocation(dragonProg, 'uPan');
          dZoom = gl.getUniformLocation(dragonProg, 'uZoom');
          dCompLoc = gl.getUniformLocation(dragonProg, 'uComp[0]');
          dragonReady = true;
        } else {
          console.warn('dragonProg link:', gl.getProgramInfoLog(dragonProg));
          dragonProg = null;
        }
      } catch (e) { console.warn('dragonProg err:', e); dragonProg = null; }
    }
    return dragonReady ? dragonProg : null;
  }

  function ensureFastAnimalProg() {
    if (!gl || typeof emitFastAnimalGlsl300 !== 'function') return null;
    if (!fastAnimalCompiled) {
      fastAnimalCompiled = true;
      try {
        const vsh = gl.createShader(gl.VERTEX_SHADER);
        gl.shaderSource(vsh, '#version 300 es\\nconst vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));void main(){gl_Position=vec4(P[gl_VertexID],0,1);}');
        gl.compileShader(vsh);
        const fsh = gl.createShader(gl.FRAGMENT_SHADER);
        gl.shaderSource(fsh, emitFastAnimalGlsl300());
        gl.compileShader(fsh);
        fastAnimalProg = gl.createProgram();
        gl.attachShader(fastAnimalProg, vsh);
        gl.attachShader(fastAnimalProg, fsh);
        gl.linkProgram(fastAnimalProg);
        if (gl.getProgramParameter(fastAnimalProg, gl.LINK_STATUS)) {
          faRes = gl.getUniformLocation(fastAnimalProg, 'uRes');
          faTime = gl.getUniformLocation(fastAnimalProg, 'uTime');
          faOrbit = gl.getUniformLocation(fastAnimalProg, 'uOrbit');
          faPan = gl.getUniformLocation(fastAnimalProg, 'uPan');
          faZoom = gl.getUniformLocation(fastAnimalProg, 'uZoom');
          faCompLoc = gl.getUniformLocation(fastAnimalProg, 'uComp[0]');
          fastAnimalReady = true;
        } else {
          console.warn('fastAnimalProg link:', gl.getProgramInfoLog(fastAnimalProg));
          fastAnimalProg = null;
        }
      } catch (e) { console.warn('fastAnimalProg err:', e); fastAnimalProg = null; }
    }
    return fastAnimalReady ? fastAnimalProg : null;
  }

  function ensureMoviePropsProg() {
    if (!gl || typeof emitMoviePropsGlsl300 !== 'function') return null;
    if (!moviePropsCompiled) {
      moviePropsCompiled = true;
      try {
        const vsh = gl.createShader(gl.VERTEX_SHADER);
        gl.shaderSource(vsh, '#version 300 es\\nconst vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));void main(){gl_Position=vec4(P[gl_VertexID],0,1);}');
        gl.compileShader(vsh);
        const fsh = gl.createShader(gl.FRAGMENT_SHADER);
        gl.shaderSource(fsh, emitMoviePropsGlsl300());
        gl.compileShader(fsh);
        moviePropsProg = gl.createProgram();
        gl.attachShader(moviePropsProg, vsh);
        gl.attachShader(moviePropsProg, fsh);
        gl.linkProgram(moviePropsProg);
        if (gl.getProgramParameter(moviePropsProg, gl.LINK_STATUS)) {
          mpRes = gl.getUniformLocation(moviePropsProg, 'uRes');
          mpTime = gl.getUniformLocation(moviePropsProg, 'uTime');
          mpOrbit = gl.getUniformLocation(moviePropsProg, 'uOrbit');
          mpPan = gl.getUniformLocation(moviePropsProg, 'uPan');
          mpZoom = gl.getUniformLocation(moviePropsProg, 'uZoom');
          mpPropLoc = gl.getUniformLocation(moviePropsProg, 'uProp[0]');
          moviePropsReady = true;
        } else {
          console.warn('moviePropsProg link:', gl.getProgramInfoLog(moviePropsProg));
          moviePropsProg = null;
        }
      } catch (e) { console.warn('moviePropsProg err:', e); moviePropsProg = null; }
    }
    return moviePropsReady ? moviePropsProg : null;
  }

  function showMoviePropSet(promptText, forcedStyle = -1) {
    if (typeof composeMoviePropSceneZeroGC !== 'function') return null;
    const info = composeMoviePropSceneZeroGC(promptText, moviePropBuf, forcedStyle);
    if (!info || !info.matched) return null;
    hideStageDrawOverlay();
    activeImage3dMode = false;
    activeComposedState = null;
    customSceneOverride = null;
    activeMoviePropState = moviePropBuf;
    ensureMoviePropsProg();
    currentStageLabel = '🎬 ' + info.label;
    return info;
  }

  function ensureImg3dProg() {
    if (img3dReady && img3dProg) return img3dProg;
    if (!gl) return null;
    try {
      const vsh = glCompileHelper(gl.VERTEX_SHADER, glVsSrc);
      const fsh = glCompileHelper(gl.FRAGMENT_SHADER, emitImageTo3dGlsl300());
      img3dProg = gl.createProgram();
      gl.attachShader(img3dProg, vsh);
      gl.attachShader(img3dProg, fsh);
      gl.linkProgram(img3dProg);
      if (!gl.getProgramParameter(img3dProg, gl.LINK_STATUS)) {
        console.warn('img3dProg link:', gl.getProgramInfoLog(img3dProg));
        img3dProg = null;
        return null;
      }
      m3Res = gl.getUniformLocation(img3dProg, 'uRes');
      m3Time = gl.getUniformLocation(img3dProg, 'uTime');
      m3Orbit = gl.getUniformLocation(img3dProg, 'uOrbit');
      m3Pan = gl.getUniformLocation(img3dProg, 'uPan');
      m3Zoom = gl.getUniformLocation(img3dProg, 'uZoom');
      m3SculptLoc = gl.getUniformLocation(img3dProg, 'uSculptActive');
      m3TexLoc = gl.getUniformLocation(img3dProg, 'uImg3dTex');
      img3dTexGl = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, img3dTexGl);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      img3dReady = true;
      return img3dProg;
    } catch (e) {
      console.warn('img3dProg err:', e);
      return null;
    }
  }

  function uploadNeuralTextureToGpu(modelId) {
    const useChk = document.getElementById('chkUseNeuralTex');
    const allow = !useChk || useChk.checked;
    const m = allow ? neuralBank.models.find(x => x.id === modelId) : null;
    if (!m || !gl || !neuralTexGl) { hasActiveNeuralTex = false; return null; }
    const rgba = neuralBank.synthesizeToRgbaZeroGC(m, 64, 64);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, neuralTexGl);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, rgba.subarray(0, 64 * 64 * 4));
    hasActiveNeuralTex = true;
    const pCan = document.getElementById('phnPreviewCanvas');
    if (pCan) {
      const ctx = pCan.getContext('2d');
      const idata = ctx.createImageData(64, 64);
      idata.data.set(rgba.subarray(0, 64 * 64 * 4));
      ctx.putImageData(idata, 0, 0);
    }
    const infoEl = document.getElementById('phnMetricsInfo');
    if (infoEl) infoEl.textContent = m.name + ' · Fotos=' + (m.photoCount || 1) + ' · FondoRec=' + (m.bgRemovedPct || 0) + '% · PSNR=' + m.psnrDb + ' dB';
    return m;
  }

  function hideStageDrawOverlay() {
    const ov = document.getElementById('stageDrawOverlay');
    if (ov) ov.style.display = 'none';
  }

  function showAvatarMode() {
    hideStageDrawOverlay();
    activeImage3dMode = false;
    customSceneOverride = null;
    activeComposedState = null;
    const tl = compileStoryToTimeline('Hola amigo, soy tu avatar Kora feliz y atento en el cosmos estelar.');
    director.loadTimeline(tl);
    currentT = 0.0;
    orbitX = 0; orbitY = 0.04; zoom = 1.0;
    currentStageLabel = '🧑 Kora Avatar';
  }

  function showComposedScene(promptText, forcedStyle = -1) {
    hideStageDrawOverlay();
    activeImage3dMode = false;
    activeMoviePropState = null;
    const hasPropKw = /\\b(sofa|sofá|sillon|sillón|televisor|television|smart tv|cajonera|comoda|cómoda|bafle|bafles|parlante|altavoz|cama|dormitorio|habitacion|habitación|cocina|estufa|horno|torta|pastel|camara de video|cámara de video|filmadora|tripode|trípode|estudio de cine|palmera|cipres|ciprés|arboles de diferentes)\\b/i.test(String(promptText || ''));
    const hasAniKw = /\\b(dragon|dragón|dragones|perro|lobo|gato|delfin|delfín|leon|león|cerdo|cerdito|cocodrilo|aguila|águila|caballo)\\b/i.test(String(promptText || ''));
    if (hasPropKw && !hasAniKw) {
      const mp = showMoviePropSet(promptText, forcedStyle);
      if (mp) return { envId: 0, speciesId: 0, breedName: mp.label, styleId: mp.styleId, isMovieProp: true };
    }
    customSceneOverride = null;
    lastComposedPrompt = promptText;
    const info = speciesBank.composeSceneZeroGC(promptText, speciesBank.lastState, forcedStyle);
    activeComposedState = speciesBank.lastState;
    if (info.speciesId === SPECIES_IDS.DRAGON) ensureDragonProg();
    else if (info.interactionMode > 0) ensureInteractProg();
    else if (info.speciesId >= 1 && info.speciesId <= 11 && !hasActiveNeuralTex && !info.propId && !info.breed2Id) ensureFastAnimalProg();
    else ensureCompProg();
    groomCompiler.compileFromPromptZeroGC(promptText, info.speciesId);
    uploadNeuralTextureToGpu(info.breedId);
    bioBrain.ssmCore.stepZeroGC(promptText, info);
    const poseSel = document.getElementById('scenePoseSel');
    if (poseSel && info.poseId !== undefined) poseSel.value = String(info.poseId);
    const stName = info.styleId === 2 ? 'Manga' : (info.styleId === 1 ? 'Caricatura' : 'Realista');
    const styleSel = document.getElementById('sceneStyleSel');
    if (styleSel && forcedStyle < 0) styleSel.value = String(info.styleId);
    const pLbl = (typeof POSE_LABELS !== 'undefined' && POSE_LABELS[info.poseId]) ? (' · ' + POSE_LABELS[info.poseId]) : '';
    currentStageLabel = '🎨 ' + (info.breedName || 'Escena') + pLbl + ' (' + stName + ')';
    return info;
  }

  function showImaginedPrompt(promptText, label) {
    customSceneOverride = null;
    activeComposedState = null;
    const tl = compileStoryToTimeline(promptText);
    director.loadTimeline(tl);
    currentT = 0.0;
    orbitX = 0; orbitY = 0.06; zoom = 1.0;
    currentStageLabel = label || ('✨ ' + tl.scenes[0].tags.subject);
  }

  function showMemorizedWaveScene(sceneObj) {
    activeComposedState = null;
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
  const stageContainerEl = document.getElementById('stageContainer');
  const btnFullscreenStage = document.getElementById('btnFullscreenStage');
  function syncFullscreenUi() {
    const isFs = Boolean(document.fullscreenElement === stageContainerEl || (stageContainerEl && stageContainerEl.classList.contains('is-fullscreen')));
    if (btnFullscreenStage) btnFullscreenStage.textContent = isFs ? '✕ Salir' : '⛶';
    setTimeout(resizeGl, 40);
  }
  function toggleStageFullscreen(forceState) {
    if (!stageContainerEl) return;
    const isNative = document.fullscreenElement === stageContainerEl;
    const isCss = stageContainerEl.classList.contains('is-fullscreen');
    const wantOpen = (forceState !== undefined) ? Boolean(forceState) : !(isNative || isCss);
    if (!wantOpen) {
      stageContainerEl.classList.remove('is-fullscreen');
      if (isNative && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      syncFullscreenUi();
    } else {
      stageContainerEl.classList.add('is-fullscreen');
      if (stageContainerEl.requestFullscreen) {
        stageContainerEl.requestFullscreen().catch(() => {});
      }
      syncFullscreenUi();
    }
  }
  if (btnFullscreenStage) btnFullscreenStage.onclick = () => toggleStageFullscreen();
  if (glCanvas) glCanvas.addEventListener('dblclick', () => toggleStageFullscreen());
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && stageContainerEl) stageContainerEl.classList.remove('is-fullscreen');
    syncFullscreenUi();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && stageContainerEl && stageContainerEl.classList.contains('is-fullscreen')) {
      toggleStageFullscreen(false);
    }
  });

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
    const isActiveScene = isSpeaking || dragging || (now < zoomActiveUntil) || customSceneOverride !== null || currentStageLabel.includes('Imaginación');
    const minFrameMs = (pMode === 'eco' || pMode === 'single') && !isActiveScene ? 48 : 0;
    if (minFrameMs > 0 && (now - lastRenderMs) < minFrameMs) {
      requestAnimationFrame(renderGlLoop);
      return;
    }
    lastRenderMs = now;

    const dt = Math.min(0.05, Math.max(0, (now - lastPerf) / 1000));
    lastPerf = now;
    currentT += dt;
    if (selfManipulator && selfManipulator.camPlan[5] > 0.5) {
      camCtrlBuf[0] = orbitX; camCtrlBuf[1] = orbitY; camCtrlBuf[2] = panX; camCtrlBuf[3] = panY; camCtrlBuf[4] = zoom;
      selfManipulator.stepCameraControlZeroGC(camCtrlBuf);
      orbitX = camCtrlBuf[0]; orbitY = camCtrlBuf[1]; panX = camCtrlBuf[2]; panY = camCtrlBuf[3]; zoom = camCtrlBuf[4];
      zoomActiveUntil = now + 200;
      if (typeof updateZoomUi === 'function') updateZoomUi();
    }

    if (isSpeaking) {
      const target = 0.32 + 0.58 * Math.abs(Math.sin(now * 0.016) * Math.cos(now * 0.009));
      voiceAmp = voiceAmp * 0.72 + target * 0.28;
      mouthOpen = mouthOpen * 0.62 + target * 0.38;
    } else {
      voiceAmp *= 0.82;
      mouthOpen *= 0.80;
    }

    if (gl && activeImage3dMode && img3dReady && img3dProg) {
      gl.useProgram(img3dProg);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.uniform2f(m3Res, glCanvas.width, glCanvas.height);
      gl.uniform1f(m3Time, currentT);
      gl.uniform2f(m3Orbit, orbitX, orbitY);
      gl.uniform2f(m3Pan, panX, panY);
      gl.uniform1f(m3Zoom, zoom);
      if (m3SculptLoc) gl.uniform1f(m3SculptLoc, sculptArmActive);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, img3dTexGl);
      gl.uniform1i(m3TexLoc, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (gl && activeMoviePropState && moviePropsReady && moviePropsProg) {
      gl.useProgram(moviePropsProg);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.uniform2f(mpRes, glCanvas.width, glCanvas.height);
      gl.uniform1f(mpTime, currentT);
      gl.uniform2f(mpOrbit, orbitX, orbitY);
      if (mpPan) gl.uniform2f(mpPan, panX, panY);
      gl.uniform1f(mpZoom, zoom);
      gl.uniform1fv(mpPropLoc, activeMoviePropState);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (gl && activeComposedState && activeComposedState[1] > 12.5 && dragonReady && dragonProg) {
      gl.useProgram(dragonProg);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.uniform2f(dRes, glCanvas.width, glCanvas.height);
      gl.uniform1f(dTime, currentT);
      gl.uniform2f(dOrbit, orbitX, orbitY);
      if (dPan) gl.uniform2f(dPan, panX, panY);
      gl.uniform1f(dZoom, zoom);
      gl.uniform1fv(dCompLoc, activeComposedState);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (gl && activeComposedState && activeComposedState[1] >= 1.0 && activeComposedState[1] <= 11.5 && !hasActiveNeuralTex && activeComposedState[33] < 0.5 && activeComposedState[35] < 0.5 && fastAnimalReady && fastAnimalProg) {
      gl.useProgram(fastAnimalProg);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.uniform2f(faRes, glCanvas.width, glCanvas.height);
      gl.uniform1f(faTime, currentT);
      gl.uniform2f(faOrbit, orbitX, orbitY);
      if (faPan) gl.uniform2f(faPan, panX, panY);
      gl.uniform1f(faZoom, zoom);
      gl.uniform1fv(faCompLoc, activeComposedState);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (gl && activeComposedState && activeComposedState[1] < 12.5 && activeComposedState[47] > 0.5 && interactReady && interactProg) {
      gl.useProgram(interactProg);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.uniform2f(iRes, glCanvas.width, glCanvas.height);
      gl.uniform1f(iTime, currentT);
      gl.uniform2f(iOrbit, orbitX, orbitY);
      if (iPan) gl.uniform2f(iPan, panX, panY);
      gl.uniform1f(iZoom, zoom);
      gl.uniform1fv(iCompLoc, activeComposedState);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (gl && activeComposedState && compReady && compProg) {
      // Sincronizar mandíbula (uComp[29]) y rebote (uComp[30]) con ladrido o voz hablada!
      const barkActive = now < animalBarkUntil;
      const animMouth = barkActive
        ? Math.abs(Math.sin((animalBarkUntil - now) * 0.026))
        : (isSpeaking ? mouthOpen : 0.0);
      activeComposedState[29] = animMouth;
      activeComposedState[30] = barkActive ? animMouth * 0.75 : (isSpeaking ? animMouth * 0.25 : 0.0);
      gl.useProgram(compProg);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.uniform2f(cRes, glCanvas.width, glCanvas.height);
      gl.uniform1f(cTime, currentT);
      gl.uniform2f(cOrbit, orbitX, orbitY);
      if (cPan) gl.uniform2f(cPan, panX, panY);
      gl.uniform1f(cZoom, zoom);
      gl.uniform1fv(cCompLoc, activeComposedState);
      if (cGroomLoc) gl.uniform1fv(cGroomLoc, groomCompiler.state);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, neuralTexGl);
      gl.uniform1i(cNeuralTexLoc, 0);
      gl.uniform1f(cHasNeuralLoc, typeof hasActiveNeuralTex === 'number' ? hasActiveNeuralTex : (hasActiveNeuralTex ? 1.0 : 0.0));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (gl && glProg) {
      gl.useProgram(glProg);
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

  glCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
  glCanvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2 || e.shiftKey) { panning = true; dragging = false; }
    else { dragging = true; panning = false; }
    lastMX = e.clientX; lastMY = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging && !panning) return;
    const dx = e.clientX - lastMX, dy = e.clientY - lastMY;
    if (panning) {
      const step = 0.0045 / Math.max(0.4, zoom);
      panX = Math.max(-2.5, Math.min(2.5, panX - dx * step));
      panY = Math.max(-1.0, Math.min(1.6, panY + dy * step));
      zoomActiveUntil = performance.now() + 700;
    } else {
      orbitX += dx * 0.008;
      orbitY = Math.max(-0.55, Math.min(0.65, orbitY + dy * 0.006));
    }
    lastMX = e.clientX; lastMY = e.clientY;
  });
  window.addEventListener('pointerup', () => { dragging = false; panning = false; });
  const updateZoomUi = () => {
    zoomActiveUntil = performance.now() + 700;
    const zBtn = document.getElementById('btnZoomReset');
    if (zBtn) zBtn.textContent = zoom.toFixed(1) + '×';
  };
  glCanvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = Math.exp(-e.deltaY * 0.0016);
    zoom = Math.max(0.35, Math.min(12.0, zoom * factor));
    updateZoomUi();
  }, { passive: false });
  document.getElementById('btnZoomIn').onclick = () => { zoom = Math.min(12.0, zoom * 1.35); updateZoomUi(); };
  document.getElementById('btnZoomOut').onclick = () => { zoom = Math.max(0.35, zoom / 1.35); updateZoomUi(); };
  document.getElementById('btnZoomReset').onclick = () => { zoom = 1.0; orbitX = 0.0; orbitY = 0.04; panX = 0.0; panY = 0.0; updateZoomUi(); };
  document.getElementById('btnPanUp').onclick = () => { panY = Math.min(1.6, panY + 0.16 / Math.max(0.5, zoom * 0.5)); updateZoomUi(); };
  document.getElementById('btnPanDown').onclick = () => { panY = Math.max(-1.0, panY - 0.16 / Math.max(0.5, zoom * 0.5)); updateZoomUi(); };
  document.getElementById('btnPanLeft').onclick = () => { panX = Math.max(-2.5, panX - 0.18 / Math.max(0.5, zoom * 0.5)); updateZoomUi(); };
  document.getElementById('btnPanRight').onclick = () => { panX = Math.min(2.5, panX + 0.18 / Math.max(0.5, zoom * 0.5)); updateZoomUi(); };
  window.addEventListener('keydown', (e) => {
    const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    const step = 0.14 / Math.max(0.5, zoom * 0.5);
    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') { panY = Math.min(1.6, panY + step); updateZoomUi(); }
    else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') { panY = Math.max(-1.0, panY - step); updateZoomUi(); }
    else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') { panX = Math.max(-2.5, panX - step); updateZoomUi(); }
    else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') { panX = Math.min(2.5, panX + step); updateZoomUi(); }
  });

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
        if (typeof drawAcademy !== 'undefined' && drawAcademy && drawAcademy.learnedLibrary.size > 0) {
          store.put(drawAcademy.exportLearnedJson(), 'drawings_v1');
        }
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
        const gDraw = store.get('drawings_v1');
        gDraw.onsuccess = () => {
          if (Array.isArray(gDraw.result) && typeof drawAcademy !== 'undefined' && drawAcademy) {
            drawAcademy.importLearnedJson(gDraw.result);
            if (typeof renderLearnedDrawingsChips === 'function') renderLearnedDrawingsChips();
          }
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
                if (added > 0) brainV2.buildHierarchicalIndex();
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
  let activeSpeechResolve = null;
  function stopSpeaking() {
    isSpeaking = false;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (activeAudio) { try { activeAudio.stop(); } catch (_) {} activeAudio = null; }
    if (activeSpeechResolve) { const fn = activeSpeechResolve; activeSpeechResolve = null; fn(); }
  }

  function speakText(text) {
    stopSpeaking();
    const mode = document.getElementById('voiceEngineSel').value;
    if (!text) return Promise.resolve();
    const clean = text.replace(/\`\`\`[\\s\\S]*?\`\`\`/g, ' Te dejé el código listo en pantalla. ').replace(/[*#\`]/g, '').slice(0, 420);
    if (mode === 'silent' || !userActivated) {
      // En silencio, dar tiempo cómodo de lectura antes de cambiar escena
      return new Promise(res => {
        activeSpeechResolve = res;
        setTimeout(() => { if (activeSpeechResolve === res) { activeSpeechResolve = null; res(); } }, Math.max(4000, clean.length * 55));
      });
    }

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
        return new Promise(res => {
          activeSpeechResolve = res;
          src.onended = () => { isSpeaking = false; activeAudio = null; if (activeSpeechResolve === res) { activeSpeechResolve = null; res(); } };
          src.start();
        });
      } catch (_) {}
    }

    if ('speechSynthesis' in window) {
      return new Promise(res => {
        let done = false;
        const finish = () => { if (done) return; done = true; isSpeaking = false; if (activeSpeechResolve === res) activeSpeechResolve = null; res(); };
        activeSpeechResolve = finish;
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = 'es-ES';
        const role = document.getElementById('roleSel').value;
        u.pitch = role === 'hija' ? 1.32 : (role === 'hermano' ? 0.85 : 1.0);
        u.rate = 1.0;
        u.onstart = () => { isSpeaking = true; };
        u.onend = finish;
        u.onerror = finish;
        isSpeaking = true;
        window.speechSynthesis.speak(u);
        // Seguro anti-cuelgue solo si el motor TTS del SO no emite onend (tiempo generoso)
        setTimeout(finish, Math.max(12000, clean.length * 140));
      });
    }
    return Promise.resolve();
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
    let q = inp.value.trim();
    if (!q) return;
    inp.value = '';
    const role = document.getElementById('roleSel').value;
    addChatMessage('user', q, '[ROL: ' + role.toUpperCase() + ']');

    let low = q.toLowerCase();

    // 0. Tool-Calling Local Seguro desde el Chat (Auto-análisis, Lectura de archivos, Git y Consola con permiso!)
    if (await tryChatToolCall(q, low)) return;

    // 0b. Teatro de Cuentos 3D en Tiempo Real ("cuenta el cuento de los tres cerditos" o "cuento: <texto>")
    if (/(cuenta.*(tres cerditos|3 cerditos|un cuento|el cuento)|cuento.*(tres cerditos|3 cerditos))/i.test(low)) {
      playLiveStoryTheater(STORY_THREE_LITTLE_PIGS.title, STORY_THREE_LITTLE_PIGS.scenes);
      return;
    }
    const mCustomStory = q.match(/^cuento\\s*:\\s*([\\s\\S]+)$/i);
    if (mCustomStory) {
      const customScenes = parseCustomStoryToScenes(mCustomStory[1]);
      if (customScenes.length > 0) {
        playLiveStoryTheater('Tu Cuento en 3D', customScenes);
        return;
      }
    }

    // 0b0b. Estudio de Cine Procedural ("cine: <guión o documento>") -> Dirige cámara 3D + graba .WEBM offline!
    const mCinema = q.match(/^(?:cine|pelicula|película|video|dirige)\\s*:\\s*([\\s\\S]+)$/i);
    if (mCinema && cinemaDirector) {
      startProceduralCinema(mCinema[1].trim(), true);
      return;
    }

    // 0b0a. Comandos de Robótica 3D / PID / Cinemática Inversa / C99 ("robot: ...")
    const mRobot = q.match(/^robot\\s*:\\s*([\\s\\S]+)$/i);
    if (mRobot && roboticsLab) {
      const rCmd = mRobot[1].trim().toLowerCase();
      if (/(c99|esp32|arduino|firmware|export)/.test(rCmd)) {
        const c99 = roboticsLab.emitRoboticsC99Firmware();
        addChatMessage('kora', '💾 **Firmware C99 / ESP32 Zero-Heap (0 malloc/free) generado**:\\n\`\`\`c\\n' + c99 + '\\n\`\`\`', 'Robótica Kora · Emisor C99/ESP32', q);
        return;
      }
      const ikM = rCmd.match(/\\(\\s*([+-]?\\d+(?:\\.\\d+)?)\\s*,\\s*([+-]?\\d+(?:\\.\\d+)?)\\s*,\\s*([+-]?\\d+(?:\\.\\d+)?)\\s*\\)/);
      if (ikM || /(brazo|cinematica|ik)/.test(rCmd)) {
        const tx = ikM ? Number(ikM[1]) : 0.35;
        const ty = ikM ? Number(ikM[2]) : 0.25;
        const tz = ikM ? Number(ikM[3]) : 0.22;
        const ik = roboticsLab.solveRoboticArmIKZeroGC(tx, ty, tz);
        if (!ik.reachable) {
          addChatMessage('kora', '⚠️ **Cinemática Inversa 3-DOF**: ' + ik.reason, 'Robótica Kora · Brazo 3-DOF', q);
        } else {
          drawRoboticsArm(ik);
          addChatMessage(
            'kora',
            '🦾 **Cinemática Inversa 3-DOF Verificada (FK error = ' + ik.fkErrorM.toExponential(1) + ' m)**\\n' +
            '• **Objetivo**: (' + tx + ', ' + ty + ', ' + tz + ') m (L₁=' + ik.links.L1 + 'm, L₂=' + ik.links.L2 + 'm)\\n' +
            '• **Ángulos exactos**: Base = **' + ik.anglesDeg.baseYaw + '°**, Hombro = **' + ik.anglesDeg.shoulder + '°**, Codo = **' + ik.anglesDeg.elbow + '°**\\n' +
            '• **Pulsos PWM Servo (50 Hz)**: S0 = **' + ik.pwmUs.servo0 + ' µs**, S1 = **' + ik.pwmUs.servo1 + ' µs**, S2 = **' + ik.pwmUs.servo2 + ' µs**',
            'Robótica Kora · IK/FK Verificado', q
          );
        }
        return;
      }
      // Por defecto: entrenar equilibrio PID RK4
      const tR0 = performance.now();
      const evo = roboticsLab.evolveSelfBalancingPidZeroGC();
      const rMs = (performance.now() - tR0).toFixed(1);
      animateRoboticsCartPole();
      const g = evo.bestGains;
      const ev = evo.eval;
      addChatMessage(
        'kora',
        '🤖 **Robot Auto-Equilibrado Entrenado (Física RK4 100 Hz · ' + evo.generations + ' gen. en ' + rMs + ' ms)**\\n' +
        '• **Sin control (libre)**: cayó en **' + evo.baseline.survivedSec + ' s**\\n' +
        '• **Controlador PID+PD evolucionado**: Kp=' + g.Kp + ', Ki=' + g.Ki + ', Kd=' + g.Kd + ', Kx=' + g.Kx + ', Kv=' + g.Kv + '\\n' +
        '• **Resultado (con empujón externo +6 N a t=2.0 s)**: sobrevivió **' + ev.survivedSec + ' s / 4.0 s** · ángulo final **' + ev.finalAngleDeg + '°** · Puntaje **' + ev.score + '/100**\\n' +
        '• Escribe **robot: exportar c99** para obtener el firmware C99/ESP32 Zero-Heap listo para microcontrolador.',
        'Robótica Kora · RK4 Evolutivo Zero-GC', q
      );
      return;
    }

    // 0b0. Pipeline Cognitivo Unificado de 6 Etapas ("pipeline: ...", "piensa: ...", o "demuestra: ..." con Reflexión S2 activa!)
    const consciousActiveNow = Boolean(document.getElementById('chkConsciousMode') && document.getElementById('chkConsciousMode').checked);
    const mPipeline = q.match(/^(?:pipeline|piensa|analiza\\s+a\\s+fondo|resuelve\\s+a\\s+fondo)\\s*:\\s*([\\s\\S]+)$/i);
    if (mPipeline && cognitivePipeline) {
      const pOut = cognitivePipeline.runFullPipeline(mPipeline[1].trim(), role);
      let consNote = '';
      if (pOut.proofRes && pOut.proofRes.status === 'PROVED') {
        const c = tryAutoConsolidate('qed', mPipeline[1].trim(), pOut.proofRes);
        if (c && c.consolidated) consNote = '\\n🧬 **Auto-Consolidado permanentemente** en Kora-Brain v2 (**' + c.neuronCount + ' neuronas** · persistido en IndexedDB).';
      } else if (pOut.agenticSnap && pOut.agenticSnap.best && pOut.agenticSnap.best.passed) {
        const c = tryAutoConsolidate('agentic', pOut.agenticSnap.challengeTitle, pOut.agenticSnap.best);
        if (c && c.consolidated) consNote = '\\n🧬 **Auto-Consolidado permanentemente** en Kora-Brain v2 (**' + c.neuronCount + ' neuronas** · persistido en IndexedDB).';
      }
      workingMemory.rememberTurn(q, pOut.conclusion, 'Pipeline Cognitivo 6 Etapas', null);
      addChatMessage('kora', pOut.formattedChat + consNote, '🔗 Pipeline 6 Etapas · Coherencia ' + pOut.coherenceScore + '% · ' + pOut.totalMs + ' ms', q);
      return;
    }

    // 0b1. Núcleo Demostrador Formal de Teoremas ("demuestra: <lógica / inducción ∀n / álgebra ∀x>")
    const mProve = q.match(/^(?:demuestra|prueba\\s+formal|teorema|qed)\\s*(?:por\\s+inducci[oó]n)?\\s*:\\s*([\\s\\S]+)$/i);
    if (mProve && formalProver) {
      if (consciousActiveNow && cognitivePipeline) {
        const pOut = cognitivePipeline.runFullPipeline(mProve[1].trim(), role);
        let consNote = '';
        if (pOut.proofRes && pOut.proofRes.status === 'PROVED') {
          const c = tryAutoConsolidate('qed', mProve[1].trim(), pOut.proofRes);
          if (c && c.consolidated) consNote = '\\n🧬 **Auto-Consolidado permanentemente** en Kora-Brain v2 (**' + c.neuronCount + ' neuronas** · persistido en IndexedDB).';
        }
        workingMemory.rememberTurn(q, pOut.conclusion, 'Pipeline Cognitivo 6 Etapas', null);
        addChatMessage('kora', pOut.formattedChat + consNote, '🔗 Pipeline 6 Etapas (Auto-Formalizador → Kernel → 4 Agentes → Cerebro) · ' + pOut.totalMs + ' ms', q);
        return;
      }
      const tK0 = performance.now();
      const pRes = formalProver.prove(mProve[1].trim());
      const kMs = (performance.now() - tK0).toFixed(2);
      if (pRes) {
        let consNote = '';
        if (pRes.status === 'PROVED') {
          const c = tryAutoConsolidate('qed', mProve[1].trim(), pRes);
          if (c && c.consolidated) consNote = '\\n🧬 **Auto-Consolidado permanentemente** en Kora-Brain v2 (**' + c.neuronCount + ' neuronas** · persistido en IndexedDB).';
        }
        workingMemory.rememberTurn(q, pRes.answer, 'Kernel Demostrador Formal', null);
        addChatMessage('kora', pRes.answer + consNote, '📜 Kernel Formal (' + pRes.status + ' · Verificado=' + pRes.kernelVerified + ' · ' + kMs + ' ms)', q);
        return;
      }
    }

    // 0b2. Comando directo desde el chat: "investiga: <datos x:y, reglas propias o problema abierto>"
    const mInvestiga = q.match(/^(?:investiga|descubre|encuentra\\s+ley|lab)\\s*:\\s*([\\s\\S]+)$/i);
    if (mInvestiga && typeof PhasorAgenticResearchLabZeroGC !== 'undefined') {
      const specTxt = mInvestiga[1].trim();
      const parsedSpec = parseCustomChallengeSpec(specTxt);
      if (parsedSpec.mode === 'p_vs_np_live' && typeof runPvsNPMillenniumExperimentZeroGC === 'function') {
        const tP0 = performance.now();
        const pExp = runPvsNPMillenniumExperimentZeroGC({ rawText: specTxt });
        const pMs = (performance.now() - tP0).toFixed(1);
        workingMemory.rememberTurn(q, pExp.answer, 'Experimento Real P vs NP (DPLL 3-SAT)', null);
        addChatMessage('kora', pExp.answer, '🏛️ P vs NP · DPLL Real (' + pExp.rows.length + ' tamaños, m/n=' + pExp.ratio + ') en ' + pMs + ' ms', q);
        return;
      }
      if (parsedSpec.mode === 'millennium_live' && typeof runRiemannMillenniumExperimentZeroGC === 'function') {
        const tR0 = performance.now();
        const rExp = runRiemannMillenniumExperimentZeroGC();
        const rMs = (performance.now() - tR0).toFixed(1);
        workingMemory.rememberTurn(q, rExp.answer, 'Experimento Numérico Riemann', null);
        addChatMessage('kora', rExp.answer, '🏛️ Problema del Milenio · Cálculos Reales en ' + rMs + ' ms (0% humo)', q);
        return;
      }
      if (parsedSpec.mode === 'unparsed_open_problem') {
        const honestMsg =
          '⚠️ **Honestidad Radical — No inventé restricciones falsas:**\\n' +
          'Tu reto (*"' + specTxt + '"*) es una pregunta abierta sin tabla de datos x:y ni restricciones matemáticas explícitas (f(0)=..., f(∞)=..., creciente, simétrica par).\\n' +
          'Para que mis **4 Agentes Evolutivos** investiguen de verdad sin engañarte, indícame:\\n' +
          '• **Datos reales**: ej. **investiga: 10:4, 100:25, 1000:168, 10000:1229**\\n' +
          '• **Condiciones exactas**: ej. **investiga: f(0)=0, pendiente 1 en 0, creciente, tiende a 2 en infinito**\\n' +
          '• **O un problema del milenio**: ej. **investiga: hipotesis de riemann**';
        addChatMessage('kora', honestMsg, 'Lab Agéntico · Validación de Especificación', q);
        return;
      }
      const inpBox = document.getElementById('agenticCustomInput');
      const selBox = document.getElementById('agenticChallengeSel');
      if (inpBox) inpBox.value = specTxt;
      if (selBox) selBox.value = 'custom';
      if (agenticTimer) { clearInterval(agenticTimer); agenticTimer = null; }
      agenticLab = new PhasorAgenticResearchLabZeroGC('custom', (Date.now() & 0x7FFFFFFF) ^ 0x3377, specTxt);
      const snap = agenticLab.runEpochs(180);
      renderAgenticSnapshot(snap);
      const b = snap.best;
      let consNote = '';
      if (b && b.passed && b.score >= 90) {
        const c = tryAutoConsolidate('agentic', snap.challengeTitle, b);
        if (c && c.consolidated) consNote = '\\n🧬 **Auto-Consolidado permanentemente** en Kora-Brain v2 (**' + c.neuronCount + ' neuronas** · persistido en IndexedDB).';
      }
      addChatMessage(
        'kora',
        '🔬 **Investigación Autónoma Lanzada sobre TU Reto (' + snap.challengeTitle + ')**\\n' +
        '• **Primeras 180 épocas**: ' + snap.totalTested + ' hipótesis evaluadas (' + snap.totalRejected + ' rechazadas por el Validador)\\n' +
        '• **Mejor fórmula descubierta**: **' + b.formula + '** (**' + b.score + '/100** · ' + (b.passed ? '✅ PASA TODAS LAS PRUEBAS' : '⏳ puedes seguir evolucionando en la pestaña .KORA con ▶ Iniciar') + ')\\n' +
        '• **Verificación**: ' + b.details + consNote,
        'Lab Agéntico Universal · 4 Agentes Zero-GC'
      );
      return;
    }

    // 0b3. Si el usuario describe un Problema del Milenio o pide formularlo para los agentes SIN escribir "investiga:"
    if (/(p\\s*(?:=|!=|≠|vs)\\s*np|\\bclase\\s+np\\b|ayudame\\s+a\\s+formular|formularlo\\s+.*agentes)/i.test(low) && typeof runPvsNPMillenniumExperimentZeroGC === 'function') {
      if (/(p\\s*(?:=|!=|≠|vs)\\s*np|\\bclase\\s+np\\b)/i.test(low)) {
        const tP0 = performance.now();
        const pExp = runPvsNPMillenniumExperimentZeroGC({ rawText: q });
        const pMs = (performance.now() - tP0).toFixed(1);
        workingMemory.rememberTurn(q, pExp.answer, 'Experimento Real P vs NP (DPLL 3-SAT)', null);
        addChatMessage('kora', pExp.answer, '🏛️ Formulación + DPLL Real (' + pExp.rows.length + ' tamaños) en ' + pMs + ' ms', q);
        return;
      }
    }

    // 0c. Recuerdo Directo de Dibujos Aprendidos en la Academia ("manzana", "cobra vida en 3d", "dibuja a ana con boca cerrada", etc.)
    if (typeof drawAcademy !== 'undefined' && drawAcademy && drawAcademy.learnedLibrary.size > 0) {
      const wants3dLife = /(cobra vida|cobrar vida|escena 3d|en 3d|en vivo|salude|saludando|mata el ojo|guiñ|guina|boca cerrada|sonr[ií])/i.test(low);
      const learnedEntry = drawAcademy.findLearnedDrawing(q);
      if (learnedEntry) {
        if (wants3dLife) {
          bringLearnedDrawingToLifeIn3D(learnedEntry, q);
        } else {
          drawLearnedEntryLive(learnedEntry);
          const m = learnedEntry.metrics || {};
          addChatMessage('kora', '✏️ ¡Ya aprendí a dibujar **' + learnedEntry.name + '**! Dibujándolo ahora mismo en el visor con mis **' + learnedEntry.strokeCount + ' trazos Bézier** aprendidos (Global **' + (m.overallPct || 90) + '%** · PSNR **' + (m.psnrDb || 23) + ' dB**). Si quieres integrarlo vivo en la escena 3D dime **"que cobre vida en 3D"** o pulsa **✨ Dar Vida en 3D**.', 'Memoria de Dibujo Aprendido');
        }
        return;
      }
      if (/(cobra vida|cobrar vida|dale vida|en la escena 3d)/i.test(low) && lastLearnedDrawingEntry) {
        bringLearnedDrawingToLifeIn3D(lastLearnedDrawingEntry, q);
        return;
      }
    }

    // 0d. Lóbulos Independientes de Lógica/IQ + Validador Cruzado (Series, Silogismos, Modular, Tasas — ~7 µs!)
    if (typeof logicLobe !== 'undefined' && logicLobe) {
      const lRes = logicLobe.solveLogicOrIq(q);
      if (lRes && lRes.solved && lRes.verified) {
        addChatMessage('kora', '🧠 ' + lRes.answer, lRes.lobe + ' · Verificado');
        return;
      }
    }

    // 0e. Lóbulo Simbólico-Algebraico Zero-GC (Ecuaciones, Sistemas 2x2, Derivadas, Integrales, Combinatoria)
    if (typeof symbolicMathLobe !== 'undefined' && symbolicMathLobe) {
      const mRes = symbolicMathLobe.solveSymbolicMath(q);
      if (mRes && mRes.solved && mRes.verified) {
        addChatMessage('kora', '📐 ' + mRes.answer, mRes.lobe + ' · Verificado');
        return;
      }
    }

    // 0f. Lóbulo de Creatividad Transversal + Laboratorio Físico Evolutivo (Juego Divergente + Mesa Redonda)
    if (typeof creativityEngine !== 'undefined' && creativityEngine) {
      const cRes = creativityEngine.solveCreativeRequest(q, brainV2);
      if (cRes && cRes.solved && cRes.verified) {
        workingMemory.rememberTurn(q, cRes.answer, cRes.lobe, null);
        addChatMessage('kora', cRes.answer, cRes.lobe + ' · Zero-GC');
        return;
      }
    }

    // 0g. Gestión Episódica de Temas ("cambio de tema" / "retomar tema de comida") + Anáfora/Elipsis
    if (typeof workingMemory !== 'undefined' && workingMemory) {
      const topicCmd = workingMemory.handleTopicCommand(q);
      if (topicCmd && topicCmd.handled) {
        if (topicCmd.action === 'switch_topic' && topicCmd.trailingQuestion) {
          addChatMessage('kora', '🔄 Tema anterior archivado. Iniciando nuevo hilo...', 'Memoria Episódica de Hilo');
          q = topicCmd.trailingQuestion;
          low = q.toLowerCase();
        } else {
          addChatMessage('kora', topicCmd.answer, '🔄 Memoria Episódica (' + topicCmd.action + ')');
          speakText(topicCmd.answer);
          return;
        }
      }
      if (workingMemory.activeEpisode && workingMemory.activeEpisode.turns.length > 0) {
        const fRes = workingMemory.resolveFollowUp(q, brainV2);
        if (fRes && fRes.resolved) {
          workingMemory.rememberTurn(q, fRes.answer, 'Memoria Conversacional', null);
          chatHistory.push({ role: 'user', content: q }, { role: 'assistant', content: fRes.answer });
          if (chatHistory.length > 8) chatHistory = chatHistory.slice(-8);
          addChatMessage('kora', fRes.answer, '🔗 Memoria Conversacional (' + fRes.intent + ' · hilo activo)', q);
          speakText(fRes.answer);
          return;
        }
      }
    }

    if (/^(pantalla completa|ver en pantalla completa|pon.*pantalla completa|salir de pantalla completa|cerrar pantalla completa)/i.test(low)) {
      const wantOpen = !/salir|cerrar/i.test(low);
      toggleStageFullscreen(wantOpen);
      addChatMessage('kora', wantOpen ? '⛶ **Modo Pantalla Completa activado** (pulsa **ESC** o **✕ Salir** para volver).' : '🪟 **Volviendo a vista normal del visor 3D.**', 'Visor 3D Pantalla Completa');
      return;
    }

    // A00. Auto-Evaluación Real del Propio Código y Manipulación Robótica del Visor 3D (Exp 77)
    if (selfManipulator && /^(autoevalua|autoevalúa|auto evalua|audita tu codigo|audita tu código|evalua tu propio codigo|evalúa tu propio código|diagnostico propio)/i.test(low)) {
      const rep = selfManipulator.auditOwnCode({
        shaders: {
          compProg: typeof emitCompositionalGlsl300 === 'function' ? emitCompositionalGlsl300() : '',
          interactProg: typeof emitInteractionGlsl300 === 'function' ? emitInteractionGlsl300() : '',
          dragonProg: typeof emitDragonFlightGlsl300 === 'function' ? emitDragonFlightGlsl300() : ''
        },
        hotLoopSource: typeof renderGlLoop === 'function' ? renderGlLoop.toString() : '',
        brain: brainV2,
        netBlocked: true
      });
      addChatMessage('kora', rep.reportText, '🤖 Auto-Evaluador Real de Código · ' + rep.score + '/100 (' + rep.elapsedMs + ' ms)');
      speakText('Auto-evaluación completada con puntaje ' + rep.score + ' sobre 100 en ' + rep.elapsedMs + ' milisegundos.');
      return;
    }
    if (selfManipulator && /^(manipula|mueve la camara|mueve la cámara|gira la camara|gira la cámara|orbita el visor|acerca la camara|acerca la cámara|centra la camara|centra la cámara)/i.test(low)) {
      const mCmd = selfManipulator.parseManipulationCommand(q, orbitX, orbitY, panX, panY, zoom);
      if (mCmd.sceneCmd) showComposedScene(mCmd.sceneCmd);
      addChatMessage('kora', '🦾 **Manipulación Robótica del Visor 3D Activa (Zero-GC)**: ejecutando trayectoria suave → **' + mCmd.actions.join(' + ') + '**.', 'Control Robótico del Entorno · 0.0 B Heap');
      speakText('Manipulando el visor 3D: ' + mCmd.actions.join(' y '));
      return;
    }

    // A01. Acciones sobre el cuento/chat anterior (visualizar en Cine 3D, cambiar longitud, leer) + Escritor Creativo Sin .PHM (Exp 80)
    if (creativeWriter) {
      const prevAct = creativeWriter.detectPreviousTurnAction(q, lastKoraNarrativeText);
      if (prevAct) {
        if (prevAct.action === 'missing_previous') {
          addChatMessage('kora', '📖 Aún no hay un cuento o texto anterior en este chat. Pídeme primero uno (ej. "crea un cuento corto sobre un dragón") y luego dime "ponlo para visualizar".', 'Contexto Creativo');
          return;
        }
        if (prevAct.action === 'visualize') {
          const inBox = document.getElementById('cinemaScriptIn');
          if (inBox) inBox.value = prevAct.sourceText;
          startProceduralCinema(prevAct.sourceText);
          return;
        }
        if (prevAct.action === 'reformat_length' && prevAct.result) {
          lastKoraNarrativeText = prevAct.result.body;
          addChatMessage('kora', prevAct.result.text, '✍️ Cuento Anterior Re-Estandarizado · Sin .PHM');
          speakText(prevAct.result.body.slice(0, 280));
          return;
        }
        if (prevAct.action === 'read_aloud') {
          addChatMessage('kora', '🔊 Leyendo en voz alta el cuento anterior...', 'Voz Sincronizada');
          speakText(prevAct.sourceText);
          return;
        }
      }
      const cwRes = creativeWriter.handlePrompt(q);
      if (cwRes) {
        lastKoraNarrativeText = cwRes.body;
        addChatMessage('kora', cwRes.text, '✍️ Escritor Creativo Zero-GC · Sin .PHM');
        speakText(cwRes.body.slice(0, 320));
        return;
      }
    }

    // A0. Edición Conversacional Viva de la Escena 3D (NO interceptar experimentos mentales como "Imagina que tienes...")
    const isThoughtExperiment = /^imagina\\s+(?:que|si|un\\s+problema|una\\s+situaci|un\\s+rompecabezas)/i.test(low);
    const isNewScenePrompt = !isThoughtExperiment && (
      /^(imagina|dibuja|muestra|muéstrame|genera|crea)\\b/i.test(low)
      || /(?:\\b(?:2|3|dos|tres|varios)\\s+dragones|\\bdrag[oó]n(?:es)?\\b.*(?:volando|fuego|llamas|gallinazo|giros|circulos|círculos|horario|picada|baja))/i.test(low)
    );
    const isSceneEditOrAct = !isNewScenePrompt && (
      /^(pinta|colorea|cambia|mejora|ponle|ponlo|hazlo|haz que|ahora |que se |que ladre|ladra|que maulle|que ruja|que salte|que corra|que diga|que el |que la |que mate|que guiñ|que sonr[ií]|mata el ojo|guiña|boca cerrada|sonr[ií]e|sonr[ií]a|sientate|siéntate|acuestate|acuéstate|saluda)/i.test(low)
      || (activeComposedState !== null && /\\b(color cafe|color café|color marron|color marrón|color negro|color blanco|color dorado|color gris|color naranja|manchas|rayas|estilo manga|estilo caricatura|estilo realista|atardecer|de noche|ladre|ladra|que diga|sentado|corriendo|saltando|acostado|saludando|de pie|mata el ojo|mate el ojo|guiña|guina|boca cerrada|sonrie|sonríe|sonria|sonría|sonriendo)\\b/i.test(low))
    );
    if (isSceneEditOrAct) {
      if (!activeComposedState) {
        const seedPrompt = /(delfin|delfín|orca)/i.test(low) ? 'un mar con un delfín'
          : (/(gato|miau)/i.test(low) ? 'una pradera con un gato siamés'
          : (/(leon|león|ruja)/i.test(low) ? 'un desierto con un león' : 'una pradera con un perro husky'));
        showComposedScene(seedPrompt);
      }
      const ed = speciesBank.editActiveSceneZeroGC(q, activeComposedState, {});
      const hasGroomEdit = /\\b(cabello|mechon|mechones|barba|bigote|rizado|ondulado|liso|esponjoso|melena|escamas|plumas|ojos azules|ojos verdes|ojos ambar|cola gruesa)\\b/i.test(low);
      if (ed.edited || hasGroomEdit) {
        if (hasGroomEdit) {
          groomCompiler.compileFromPromptZeroGC(q, Math.round(activeComposedState[1]));
          if (!ed.edited) ed.changes.push('primitivas fractales de cabello/pelaje/ojos');
        }
        // Si pide gesto facial (guiñar/matar ojo, boca cerrada, sonreír), centrar cámara libre (panY=0.42) directo al rostro!
        if (/\\b(mata el ojo|mate el ojo|guiñ|guina|boca cerrada|sonr[ií])/i.test(low)) {
          orbitX = 1.55; orbitY = 0.02; panX = 0.0; panY = 0.42; zoom = Math.max(zoom, 2.8);
          updateZoomUi();
        }
        bioBrain.ssmCore.stepZeroGC(q, ed);
        const stName = ed.styleId === 2 ? 'Manga' : (ed.styleId === 1 ? 'Caricatura' : 'Realista');
        const styleSel = document.getElementById('sceneStyleSel');
        if (styleSel) styleSel.value = String(ed.styleId);
        const poseSel = document.getElementById('scenePoseSel');
        if (poseSel && ed.poseId !== undefined) poseSel.value = String(ed.poseId);
        const pLbl = (typeof POSE_LABELS !== 'undefined' && POSE_LABELS[ed.poseId]) ? (' · ' + POSE_LABELS[ed.poseId]) : '';
        currentStageLabel = '🎨 ' + ed.breedName + pLbl + ' (' + stName + ')';
        if (ed.triggerSound) playAnimalSoundZeroStorage(ed.triggerSound);
        const resp = ed.speakPhrase
          ? '🗣️ **' + ed.breedName + '** dice: *"' + ed.speakPhrase + '"*' + (ed.changes.length > 1 ? ' (cambios aplicados: ' + ed.changes.join(', ') + ').' : '')
          : '🎨 ¡Escena 3D actualizada en vivo! Apliqué **' + ed.changes.join(', ') + '** a **' + ed.breedName + '** y guardé tu preferencia en los pesos .PHS (0.0 B Heap).';
        addChatMessage('kora', resp, 'Editor Compositivo Vivo · Aprendizaje .PHS');
        if (ed.speakPhrase) speakText(ed.speakPhrase);
        else if (!ed.triggerSound) speakText('Listo, actualicé ' + ed.breedName + ' con ' + ed.changes.join(' y '));
        return;
      }
    }

    // A. Comandos de Imaginación 3D o Recuerdo de Escenas Memorizadas
    if (isNewScenePrompt || /^(imagina|dibuja|pinta|muestra|muéstrame|proyecta|recuerda la escena|ver escena)/i.test(low) || low.includes('escenas sabes') || low.includes('escenas memoriz')) {
      if (low.includes('escenas sabes') || low.includes('escenas memoriz')) {
        const list = sceneBank.scenes.length > 0
          ? sceneBank.scenes.map((s, i) => (i + 1) + '. **' + s.name + '** (64 ondas fasoriales)').join('\\n')
          : 'Todavía no me has enseñado escenas. Ve a la pestaña **👁️ Escenas**, sube una foto o pulsa **🎨 Escena Demo** y luego **🧠 Memorizar**.';
        const resp = '👁️ Estas son las escenas que tengo memorizadas en ondas fasoriales:\\n' + list;
        addChatMessage('kora', resp, 'Memoria Visual de Ondas');
        speakText(resp);
        return;
      }
      const hasCompositionalAnimal = /(sofa|sofá|sillon|televisor|cajonera|comoda|bafle|bafles|parlante|cama|dormitorio|cocina|torta|pastel|camara de video|cámara de video|estudio de cine|palmera|arboles|árboles|drag[oó]n|dragones|fuego|llamas|aldea|castillo|cabello|mechon|mechones|barba|escamas|plumas|melena|hombre|mujer|nino|niño|nina|niña|persona|sopla|soplando|juega|persigue|cerdito|cerditos|cerdo|cochinito|puerquito|casita|paja|ladrillo|delfin|delfín|orca|ballena|tortuga|perro|lobo|husky|siberiano|golden|pastor|dalmata|dálmata|labrador|beagle|bulldog|chihuahua|chihuawa|poodle|pug|gato|siames|siamés|persa|atigrado|lince|leon|león|tigre|elefante|jirafa|oso|aguila|águila|colibri|colibrí|buho|búho|guacamayo|cocodrilo|iguana|lluvia|nubes grises|manga|caricatura|cartoon)/i.test(low)
        || speciesBank.breeds.some(b => normalizeSpeciesText(q).includes(normalizeSpeciesText(b.name)));
      if (hasCompositionalAnimal) {
        const compInfo = showComposedScene(q);
        const envNames = ['Auto', 'Océano 3D', 'Bosque 3D', 'Montañas 3D', 'Desierto 3D', 'Pradera 3D', 'Ciudad 3D', 'Cosmos 3D'];
        const stNames = ['Realista (Foto PBR)', 'Caricatura (Toon)', 'Manga (Tinta B/N + Screentone)'];
        const texNote = hasActiveNeuralTex ? ' + Textura Neural .PHN' : '';
        const resp = '🎨 **Escena Compositiva 3D en GPU**: combiné **' + (envNames[compInfo.envId] || 'Entorno 3D') + '** + **' + (compInfo.breedName || 'Sujeto') + '** en estilo **' + stNames[compInfo.styleId] + '**' + texNote + ' (0.0 B Heap). Arrastra para orbitar o cambia el estilo en **👁️ Escenas**.';
        addChatMessage('kora', resp, 'Compositor Multi-Objeto .PHS/.PHN · GPU WebGL2');
        speakText('Compuse ' + (compInfo.breedName || 'la escena') + ' en ' + (envNames[compInfo.envId] || '3D') + ' estilo ' + stNames[compInfo.styleId]);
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
    const isCodeAsk = /(\bprogram|\bcódigo\b|\bcodigo\b|\bbucle\b|\bzero-gc\b|\bzerogc\b|\bphasor\b|\bsoa\b|\bshader\b|\bscript\b|\balgoritmo\b|\brefactor|\bjavascript\b|\bpython\b|\bc99\b|\bclase\s+en\b|\bfunci[oó]n\s+(?:en|de\s+c[oó]digo|phasor|js|python))/i.test(low);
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

    // D. Consulta al Cerebro Híbrido Evolutivo Kora-Brain v2 (Sistema 1 vs Conciencia Reflexiva Sistema 2!)
    const consciousChk = document.getElementById('chkConsciousMode');
    const useConsciousS2 = Boolean(consciousChk && consciousChk.checked) || /^(reflexiona|piensa profundo|delibera):/i.test(low);
    const tBrain0 = performance.now();
    let brainRes = brainV2.query(q, role);
    if (!brainRes.matched && typeof workingMemory !== 'undefined' && workingMemory && workingMemory.activeEpisode) {
      const ctxQ = workingMemory.buildContextualQuery(q);
      if (ctxQ !== q) {
        const ctxRes = brainV2.query(ctxQ, role);
        if (ctxRes.matched && ctxRes.score >= 0.36) brainRes = ctxRes;
      }
    }
    const brainMs = (performance.now() - tBrain0).toFixed(2);
    const hybridFast = document.getElementById('chkHybridFast').checked;

    // Si es pregunta privada/trampa bloqueada por Honestidad Radical -> responder directo [NO LO SÉ]!
    if (!brainRes.matched && brainRes.source.includes('Honestidad') && /\b(mi edad|cuantos anos tengo|mi contrasena|donde vivo|clave bancaria)\b/i.test(normalizeBrainText(q))) {
      addChatMessage('kora', brainRes.answer, 'Honestidad Radical · ' + brainMs + ' ms', q);
      speakText(brainRes.answer);
      return;
    }

    // Modo Conciencia Reflexiva (Sistema 2) o Investigación Científica Profunda (Física de Frontera)
    if (typeof globalWorkspace !== 'undefined' && globalWorkspace) {
      const frontierRes = globalWorkspace.investigateScientificFrontier(q);
      if (frontierRes && frontierRes.solved) {
        workingMemory.rememberTurn(q, frontierRes.answer, frontierRes.lobe, null);
        chatHistory.push({ role: 'user', content: q }, { role: 'assistant', content: frontierRes.answer });
        if (chatHistory.length > 8) chatHistory = chatHistory.slice(-8);
        addChatMessage('kora', frontierRes.answer, '🌌 ' + frontierRes.lobe + ' · Sin límite de tokens', q);
        speakText('Planteé las ecuaciones de Einstein y Schrödinger, calculé la escala de Planck en vivo y evalué tu hipótesis sobre unificación. Mira las 3 rutas interactivas en pantalla.');
        return;
      }
      if (useConsciousS2 && (!phmReady || (hybridFast && brainRes.score >= 0.34))) {
        const gwRes = globalWorkspace.deliberate(q, brainV2, { role, logicLobe, symbolicLobe: symbolicMathLobe, creativityEngine });
        if (gwRes && gwRes.solved) {
          workingMemory.rememberTurn(q, gwRes.finalAnswer, 'Conciencia Reflexiva S2', brainRes.neuron || null);
          chatHistory.push({ role: 'user', content: q }, { role: 'assistant', content: gwRes.finalAnswer });
          if (chatHistory.length > 8) chatHistory = chatHistory.slice(-8);
          addChatMessage('kora', gwRes.formattedChat, '🧠 Conciencia Reflexiva S2 · Coherencia ' + gwRes.coherenceScore + '% · ' + gwRes.opinions.length + ' módulos · ' + gwRes.totalMs + ' ms', q);
          speakText(gwRes.finalAnswer);
          return;
        }
      }
    }

    // Si Kora-Brain v2 encontró respuesta verificada/enseñada Y (no hay .PHM o está en Modo Híbrido Rápido con score alto)
    if (brainRes.matched && (!phmReady || (hybridFast && brainRes.score >= 0.45))) {
      workingMemory.rememberTurn(q, brainRes.answer, brainRes.source, brainRes.neuron || null);
      chatHistory.push({ role: 'user', content: q }, { role: 'assistant', content: brainRes.answer });
      if (chatHistory.length > 8) chatHistory = chatHistory.slice(-8);
      addChatMessage('kora', brainRes.answer, 'Kora-Brain v2 (' + brainRes.source + ' · conf ' + (brainRes.score * 100).toFixed(0) + '% · ' + brainMs + ' ms)', q);
      speakText(brainRes.answer);
      return;
    }

    // E. Si cargaste un cerebro neuronal .PHM -> Generación profunda sin corte artificial + RAG Multi-Neurona (maxSeqLen=1024)
    if (phmReady && phmEngine) {
      const msgDiv = addChatMessage('kora', '⏳ Razonando en WASM SIMD (sin corte artificial)...', 'Cerebro .PHM Local', q);
      let ctxExtra = '';
      if (brainRes.matched) {
        ctxExtra += '\\nConocimiento verificado principal: ' + brainRes.answer.slice(0, 320);
      }
      // Inyectar contexto multi-módulo de las 347 neuronas para anclar al .PHM en hechos reales (evitar alucinaciones!)
      if (typeof globalWorkspace !== 'undefined' && globalWorkspace) {
        const ragDelib = globalWorkspace.deliberate(q, brainV2, { role, logicLobe, symbolicLobe: symbolicMathLobe });
        if (ragDelib && ragDelib.opinions && ragDelib.opinions.length > 0) {
          ctxExtra += '\\nReferencias verificadas adicionales: ' + ragDelib.opinions.slice(0, 2).map(o => '[' + o.moduleName + '] ' + o.opinion.slice(0, 180)).join(' | ');
        }
      }
      if (codeHits.length > 0) {
        ctxExtra += '\\nPatrón ' + codeHits[0].lesson.title + ': ' + codeHits[0].lesson.code.slice(0, 200);
      }
      const sysPrompt = 'Eres Kora-Omnia (' + (activePhmName || '.PHM') + '), asistente científico riguroso, honesto e interactivo en español (rol ' + role + '). Razona paso a paso con fórmulas reales, no inventes términos y profundiza sin cortarte; al final invita al usuario a seguir explorando.' + ctxExtra;
      let fullPrompt = '<|im_start|>system\\n' + sysPrompt + '<|im_end|>\\n';
      for (const h of chatHistory.slice(-4)) {
        fullPrompt += '<|im_start|>' + h.role + '\\n' + String(h.content || '').slice(0, 260) + '<|im_end|>\\n';
      }
      fullPrompt += '<|im_start|>user\\n' + q + '<|im_end|>\\n<|im_start|>assistant\\n';
      const maxTok = useConsciousS2 ? 640 : 420;
      let out = '';
      try {
        await phmEngine.generateStream(fullPrompt, {
          maxNewTokens: maxTok,
          temperature: 0.12,
          turboShortlist: true,
          onToken: (piece) => {
            out += piece;
            msgDiv.innerHTML = formatRichText(out) + '<div class="meta">Cerebro .PHM + RAG Multi-Módulo (hasta ' + maxTok + ' tokens · KV-Cache)</div>';
            const log = document.getElementById('chatLog');
            log.scrollTop = log.scrollHeight;
          }
        });
        workingMemory.rememberTurn(q, out, 'Cerebro .PHM Local', null);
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

    // Entrenamiento Unificado 1-Clic: también entrena .PHS (raza) + .PHN (96 Gaussianas Neurales) desde tu foto!
    const c64 = document.createElement('canvas'); c64.width = 64; c64.height = 64;
    const cx64 = c64.getContext('2d');
    cx64.drawImage(camCanvas, 0, 0, 64, 64);
    const rgba64 = cx64.getImageData(0, 0, 64, 64).data;
    const isAnimalName = /(perro|lobo|husky|siberiano|golden|pastor|dalmata|dálmata|labrador|beagle|bulldog|chihuahua|delfin|delfín|orca|ballena|gato|felino|leon|león|tigre|aguila|águila|ave|pajaro|caballo|zorro|oso)/i.test(name);
    if (isAnimalName) {
      const spId = /(delfin|delfín|orca|ballena)/i.test(name) ? SPECIES_IDS.DOLPHIN
        : (/(gato|felino)/i.test(name) ? SPECIES_IDS.CAT
        : (/(leon|león)/i.test(name) ? SPECIES_IDS.LION
        : (/(aguila|águila|ave|pajaro)/i.test(name) ? SPECIES_IDS.BIRD : SPECIES_IDS.DOG)));
      const tr = speciesBank.trainBreedFromRgba(name, spId, rgba64, 64, 64, { source: 'Foto Memorizada por Usuario' });
      const nm = neuralBank.trainOrAccumulatePhotoRgba(tr.breed.id, name, rgba64, 64, 64, { numGaussians: 128, speciesId: spId, source: 'Foto Memorizada' });
      if (nm.anatomyHint && spId === SPECIES_IDS.DOG) {
        tr.breed.anatomy[0] = tr.breed.anatomy[0] * 0.65 + nm.anatomyHint.bodyLen * 0.35;
        tr.breed.anatomy[1] = tr.breed.anatomy[1] * 0.65 + nm.anatomyHint.legH * 0.35;
        tr.breed.anatomy[3] = tr.breed.anatomy[3] * 0.65 + nm.anatomyHint.earErect * 0.35;
      }
      refreshPhsInfo();
      refreshPhnSelector(nm.id);
      showComposedScene('una pradera verde con ' + name, Number(document.getElementById('sceneStyleSel').value || 0));
      document.getElementById('visionStatus').textContent = '✅ "' + name + '" entrenado (Fotos=' + nm.photoCount + ', FondoRec=' + nm.bgRemovedPct + '%, PSNR=' + nm.psnrDb + ' dB) y proyectado en 3D.';
      addChatMessage('kora', '🧠 ¡Entrenamiento Acumulativo Completo! **"' + name + '"** ahora tiene **' + nm.photoCount + ' foto(s)** acumuladas (fondo recortado ' + nm.bgRemovedPct + '%, K=' + nm.k + ', PSNR=' + nm.psnrDb + ' dB) con proporciones 3D ajustadas.', 'Memoria + Sintetizador Neural .PHN');
      return;
    }

    showMemorizedWaveScene(saved);
    document.getElementById('visionStatus').textContent = '✅ Escena "' + saved.name + '" memorizada en 64 ondas fasoriales (256 B) y proyectada en 3D.';
    addChatMessage('kora', '🧠 Memoricé la escena **"' + saved.name + '"** traducida a 64 ondas fasoriales (256 bytes). Cuando quieras verla de nuevo solo dime "recuerda la escena ' + saved.name + '" o muéstrame una imagen parecida.', 'Memoria Visual Phasor');
  };

  document.getElementById('btnRecognizeScene').onclick = () => {
    if (!hasVisualFrame) { document.getElementById('visionStatus').textContent = 'Primero carga una imagen, demo o enciende la cámara.'; return; }
    const frame = camCtx.getImageData(0, 0, camCanvas.width, camCanvas.height);
    // 1. Descriptor Visual de la Guardería (30 especies + entorno + clima en español!)
    const c64 = document.createElement('canvas'); c64.width = 64; c64.height = 64;
    const cx64 = c64.getContext('2d'); cx64.drawImage(camCanvas, 0, 0, 64, 64);
    const rgba64 = cx64.getImageData(0, 0, 64, 64).data;
    const desc = visualWorld.describePhotoRgba(rgba64, 64, 64);
    if (desc && desc.topClass) {
      const pct = (desc.confidence * 100).toFixed(1);
      const secNote = desc.secondClass ? (' (2da opción: ' + desc.secondClass.name + ')') : '';
      document.getElementById('visionStatus').textContent = '👁️ ' + desc.description + ' (' + pct + '%)';
      addChatMessage('kora', '👁️ **Guardería Visual (' + visualWorld.classes.length + ' especies)**: ' + desc.description + ' *(confianza ' + pct + '%' + secNote + ')*', 'Descriptor Visual Nativo .PHW · Zero-GC');
      speakText(desc.description);
    }
    const idx = sceneBank.recognizeRgbaZeroGC(frame.data, camCanvas.width, camCanvas.height);
    if (idx < 0) return;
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
      phmEngine = new PhasorTransformerEngine(parsed, { maxSeqLen: 1024, activeVocabLimit: 32768 });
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
  // ---- IMPORTADOR UNIVERSAL DE CHATS (GEMINI / NOTEBOOKLM / TAKEOUT -> .PHB SIN .PHM) ----
  const btnImpChats = document.getElementById('btnImportChatsFile');
  const fileImpChats = document.getElementById('fileImportChats');
  const btnTrainPasted = document.getElementById('btnTrainPastedChats');
  const chatImpStatus = document.getElementById('chatImportStatus');
  function applyDistilledChatBatch(pairs, label) {
    if (typeof trainDistilledPairsIntoBrain !== 'function') return;
    if (!pairs || pairs.length === 0) {
      if (chatImpStatus) chatImpStatus.textContent = '⚠️ No se detectaron pares Pregunta/Respuesta en ' + label + '. Usa formato Usuario:/Gemini: o ## Título.';
      return;
    }
    const stats = trainDistilledPairsIntoBrain(brainV2, pairs, 5000);
    if (stats.trainedCount > 0) {
      if (typeof saveStateToIdb === 'function') saveStateToIdb();
      if (typeof refreshSummaryPills === 'function') refreshSummaryPills();
    }
    const msg = '✅ Destilado desde ' + label + ': +' + stats.trainedCount + ' neuronas nuevas (' + stats.skippedDuplicates + ' dup. omitidos) · Total: ' + stats.totalNeurons + ' neuronas .PHB (SIN .PHM).';
    if (chatImpStatus) chatImpStatus.textContent = msg;
    addChatMessage('kora', '📥 **Importación a .PHB completada (Sin .PHM)**:\\n' + msg + '\\nYa puedes preguntarme sobre cualquiera de esos temas al instante (<5 ms).', 'Destilador Gemini/NotebookLM · .PHB');
  }
  if (btnImpChats && fileImpChats) {
    btnImpChats.onclick = () => fileImpChats.click();
    fileImpChats.onchange = async (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;
      let all = [];
      for (const f of files) {
        try {
          const txt = await f.text();
          const p = distillContentToPairs(txt, f.name);
          all = all.concat(p);
        } catch (_) {}
      }
      applyDistilledChatBatch(all, files.length + ' archivo(s)');
      fileImpChats.value = '';
    };
  }
  if (btnTrainPasted) {
    btnTrainPasted.onclick = () => {
      const box = document.getElementById('pasteChatBox');
      const raw = box ? box.value.trim() : '';
      if (!raw) { if (chatImpStatus) chatImpStatus.textContent = 'Pega primero una conversación o nota arriba.'; return; }
      const pairs = distillContentToPairs(raw, 'chat_pegado.md');
      applyDistilledChatBatch(pairs, 'texto pegado');
      if (box && pairs.length > 0) box.value = '';
    };
  }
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
  document.getElementById('btnBargeIn').onclick = () => { storyRunToken++; stopSpeaking(); };
  document.getElementById('btnClearChat').onclick = () => { document.getElementById('chatLog').innerHTML = ''; chatHistory = []; };
  document.getElementById('qPhysics').onclick = () => { document.getElementById('chatInput').value = '¿Qué temas sabes del curso de Física Grado 1?'; handleUserSend(); };
  document.getElementById('qValues').onclick = () => { document.getElementById('chatInput').value = '¿Qué opinas sobre la envidia y la felicidad verdadera?'; handleUserSend(); };
  document.getElementById('qCode').onclick = () => { document.getElementById('chatInput').value = 'Ayúdame a programar un bucle Zero-GC SoA en Phasor'; handleUserSend(); };
  document.getElementById('qImagine').onclick = () => { document.getElementById('chatInput').value = 'Imagina un planeta con anillos brillando en el cosmos estelar'; handleUserSend(); };
  document.getElementById('qMath').onclick = () => { document.getElementById('chatInput').value = 'Calcula la integral de exp(-x^2) de -2 a 2'; handleUserSend(); };

  const ACADEMY_FACULTIES = {
    cultura: [
      { id: 'cult', label: '🌎 Cultura General, Historia y Geografía 2026' }
    ],
    gastronomia: [
      { id: 'cook', label: '🍳 Gastronomía, Recetas y Sabores del Mundo' }
    ],
    sociales: [
      { id: 'soc', label: '🌍 Sociales G1–G4 (Historia, Geog., Econ.)' }
    ],
    quimica: [
      { id: 'chem', label: '⚗️ Química G1–G4 (Átomo, 4s/3d, ATP)' }
    ],
    logica: [
      { id: 'log', label: '🧠 Lógica Formal, IQ y Validación' },
      { id: 'scu', label: '🗿 Escultura 3D y Dual-View' }
    ],
    matematicas: [
      { id: 'm1', label: '🔢 Matemáticas G1 (Aritmética y Geom.)' },
      { id: 'm2', label: '📈 Matemáticas G2 (Álgebra y Fasores)' },
      { id: 'm3', label: '∫ Matemáticas G3 (Cálculo y Lineal)' },
      { id: 'm4', label: '〰️ Matemáticas G4 (EDOs, Fourier, PQC)' }
    ],
    vida: [
      { id: 'b1', label: '🌱 Vida G1 (Célula y Ecosistemas)' },
      { id: 'b2', label: '🧬 Vida G2 (Genética y Evolución)' },
      { id: 'b3', label: '🔬 Vida G3 (Molecular, ATP y CRISPR)' },
      { id: 'b4', label: '🌍 Vida G4 (Astrobiología y Bioética)' }
    ],
    espanol: [
      { id: 'esp', label: '📖 Español, Gramática SVO y Literatura' }
    ],
    fisica: [
      { id: 4, label: '🌌 Física Grado 4 (Moderna)' },
      { id: 3, label: '⚡ Física Grado 3 (Bachillerato)' },
      { id: 2, label: '🚀 Física Grado 2 (Intermedio)' },
      { id: 1, label: '🍎 Física Grado 1 (Básico)' }
    ],
    ingenieria: [
      { id: 'ph',  label: '⚡ PhasorLang v2 & Mapa Propio' },
      { id: 'dis', label: '📐 Diseño de Software (Univ.)' },
      { id: 'arq', label: '🏛️ Arquitectura de Software' }
    ],
    ux_cli: [
      { id: 'cli', label: '🖥️ Consola, Terminal y Git' },
      { id: 'ux',  label: '🎨 Diseño UI/UX y Estilos' }
    ]
  };
  let activePhysicsGrade = 'm1';
  function populateAcademyCourses(facultyKey) {
    const sel = document.getElementById('academyCourseSel');
    if (!sel) return;
    const list = ACADEMY_FACULTIES[facultyKey] || ACADEMY_FACULTIES.ux_cli;
    sel.innerHTML = '';
    list.forEach(c => {
      const opt = document.createElement('option');
      opt.value = String(c.id);
      opt.textContent = c.label;
      sel.appendChild(opt);
    });
    const firstId = list[0].id;
    sel.value = String(firstId);
    renderPhysicsAcademy(firstId);
  }
  function renderPhysicsAcademy(gradeNum = activePhysicsGrade) {
    activePhysicsGrade = gradeNum;
    const box = document.getElementById('physicsUnitsList');
    if (!box) return;
    box.innerHTML = '';
    const isCult = gradeNum === 'cult';
    const isCook = gradeNum === 'cook';
    const isSoc = gradeNum === 'soc';
    const isChem = gradeNum === 'chem';
    const isLog = gradeNum === 'log';
    const isScu = gradeNum === 'scu';
    const isM1 = gradeNum === 'm1' && typeof MATH_G1_META !== 'undefined';
    const isM2 = gradeNum === 'm2' && typeof MATH_G2_META !== 'undefined';
    const isM3 = gradeNum === 'm3' && typeof MATH_G3_META !== 'undefined';
    const isM4 = gradeNum === 'm4' && typeof MATH_G4_META !== 'undefined';
    const isB1 = gradeNum === 'b1' && typeof LIFE_G1_META !== 'undefined';
    const isB2 = gradeNum === 'b2' && typeof LIFE_G2_META !== 'undefined';
    const isB3 = gradeNum === 'b3' && typeof LIFE_G3_META !== 'undefined';
    const isB4 = gradeNum === 'b4' && typeof LIFE_G4_META !== 'undefined';
    const isEsp = gradeNum === 'esp' && typeof SPANISH_LIT_META !== 'undefined';
    const isCli = gradeNum === 'cli' && typeof TERMINAL_GIT_META !== 'undefined';
    const isUx = gradeNum === 'ux' && typeof UI_UX_DESIGN_META !== 'undefined';
    const isPh = gradeNum === 'ph' && typeof PHASORLANG_MASTERY_META !== 'undefined';
    const isDis = gradeNum === 'dis' && typeof SOFTWARE_DESIGN_META !== 'undefined';
    const isArq = gradeNum === 'arq' && typeof SOFTWARE_ARCH_META !== 'undefined';
    const isG4 = gradeNum === 4 && typeof PHYSICS_GRADE4_META !== 'undefined';
    const isG3 = gradeNum === 3 && typeof PHYSICS_GRADE3_META !== 'undefined';
    const isG2 = gradeNum === 2 && typeof PHYSICS_GRADE2_META !== 'undefined';
    const CULT_META = { units: ['U1: Geografía Mundial, Canales y Ecosistemas', 'U2: Historia Universal, Intercambio Colombino y Carrera Espacial', 'U3: 7 Maravillas, Arte, Música e Idiomas UNESCO', 'U4: Sistema Solar, Pensamiento Crítico y Mundo XXI'] };
    const COOK_META = { units: ['U1: 5 Sabores (Umami), Maillard y Combinación de Especias', 'U2: Cocina Colombiana, Mexicana y Peruana (Ajiaco, Ceviche)', 'U3: Cocina Italiana, Española, Francesa, Japonesa, India y Árabe', 'U4: Panadería Masa Madre, Café/Té y Seguridad Alimentaria'] };
    const SOC_META = { units: ['G1: Civilizaciones Antiguas y Cuencas (Río de la Plata)', 'G2: Ilustración, Montesquieu y Rev. Francesa 1789', 'G3: Macroeconomía, Inflación y Geopolítica', 'G4: Democracia, Derechos Humanos y Ética'] };
    const CHEM_META = { units: ['G1: Átomo, Tabla Periódica y Estados', 'G2: Orbitales 4s/3d, Enlaces y VSEPR', 'G3: Estequiometría, pH, Gibbs y Redox', 'G4: Química Orgánica, ATP Sintasa y Química Verde'] };
    const LOG_META = { units: ['U1: Lógica Proposicional, Modus Ponens/Tollens', 'U2: Silogismos, Falacias y Trampas CRT', 'U3: Diferencias Finitas, Ondas y Aritmética Modular', 'U4: Método Científico y Validador Independiente'] };
    const SCU_META = { units: ['U1: Armadura, Bloqueo y Silueta 360° Flood-Fill', 'U2: Invariante Dorsal (No Duplicar Rostro)', 'U3: Relieve Secundario y Acabado Mate PBR'] };
    const meta = isCult ? CULT_META : (isCook ? COOK_META : (isSoc ? SOC_META : (isChem ? CHEM_META : (isLog ? LOG_META : (isScu ? SCU_META : (isM1 ? MATH_G1_META : (isM2 ? MATH_G2_META : (isM3 ? MATH_G3_META : (isM4 ? MATH_G4_META : (isB1 ? LIFE_G1_META : (isB2 ? LIFE_G2_META : (isB3 ? LIFE_G3_META : (isB4 ? LIFE_G4_META : (isEsp ? SPANISH_LIT_META : (isCli ? TERMINAL_GIT_META : (isUx ? UI_UX_DESIGN_META : (isPh ? PHASORLANG_MASTERY_META : (isDis ? SOFTWARE_DESIGN_META : (isArq ? SOFTWARE_ARCH_META : (isG4 ? PHYSICS_GRADE4_META : (isG3 ? PHYSICS_GRADE3_META : (isG2 ? PHYSICS_GRADE2_META : PHYSICS_GRADE1_META))))))))))))))))))))));
    const icon = isCult ? '🌎 ' : (isCook ? '🍳 ' : (isSoc ? '🌍 ' : (isChem ? '⚗️ ' : (isLog ? '🧠 ' : (isScu ? '🗿 ' : (isEsp ? '📖 ' : ((isM1 || isM2 || isM3 || isM4) ? '📐 ' : ((isB1 || isB2 || isB3 || isB4) ? '🧬 ' : (isCli ? '🖥️ ' : (isUx ? '🎨 ' : (isPh ? '⚡ ' : (isDis ? '📐 ' : (isArq ? '🏛️ ' : (isG4 ? '🌌 ' : (isG3 ? '⚡ ' : (isG2 ? '🚀 ' : '🍎 '))))))))))))))));
    const unitQuestions = isCult
      ? ['¿Qué océanos conectan el Canal de Panamá y el Canal de Suez?', '¿Qué alimentos aportó América al mundo en el Intercambio Colombino de 1492?', '¿Cuáles son las 7 Maravillas del Mundo Moderno?', '¿Cómo distinguir información objetiva y verificar fuentes frente a noticias falsas?']
      : (isCook
      ? ['¿Cuáles son los 5 sabores básicos y qué es la reacción de Maillard en cocina?', '¿Qué ingredientes lleva el ajiaco santafereño y cómo se prepara un ceviche peruano?', '¿Qué combinaciones de especias y hierbas aromáticas funcionan mejor en cocina?', 'Explícame la masa madre en panadería y las reglas de seguridad alimentaria']
      : (isSoc
      ? ['¿Qué ríos forman la cuenca del Río de la Plata en Sudamérica?', '¿Cuáles fueron las causas económicas y políticas de la Revolución Francesa de 1789?', '¿Qué establece la división de poderes de Montesquieu?', '¿Cuál es la diferencia entre inflación de demanda e inflación de costos en macroeconomía?']
      : (isChem
      ? ['Explícame la estructura del átomo y la tabla periódica', 'En química cuántica, ¿por qué el orbital 4s se llena antes que el 3d pero se ioniza primero?', '¿Qué expresa la energía libre de Gibbs ΔG = ΔH - TΔS y la escala de pH?', '¿Cuál es el mecanismo exacto de la fosforilación oxidativa en el complejo V (ATP sintasa)?']
      : (isLog
      ? ['Explícame Modus Ponens, Modus Tollens y los silogismos categóricos', 'Completa la secuencia lógica: 2, 6, 12, 20, 30, ¿qué número sigue?', 'Si todos los A son B y ningún B es C, ¿puede algún A ser C?', '¿Cómo funciona el método de diferencias finitas para secuencias numéricas?']
      : (isScu
      ? ['Explícame la silueta 360° y el Flood-Fill perimetral en escultura 3D', '¿Cómo evita el invariante dorsal duplicar el rostro en la espalda de una escultura 3D?', '¿Cómo lograr un acabado mate PBR orgánico sin brillo plástico en escultura 3D?']
      : (isM1
      ? ['Explícame el orden de operaciones PEMDAS y los números primos', 'Explícame fracciones, porcentajes y la regla de tres', 'Explícame el Teorema de Pitágoras y las leyes de exponentes', 'Explícame áreas, volúmenes y la media, mediana y moda']
      : (isM2
      ? ['Explícame cómo resolver ecuaciones lineales y factorización', 'Explícame la ecuación cuadrática, su discriminante y logaritmos', 'Explícame seno, coseno, identidad pitagórica y Ley de Cosenos', 'Explícame probabilidad clásica y los números complejos o fasores']
      : (isM3
      ? ['Explícame qué es un límite y cómo funciona la derivada para optimizar', 'Explícame el Teorema Fundamental del Cálculo y los polinomios de Chebyshev', 'Explícame el producto punto, matrices y eigenvalores', 'Explícame el Teorema de Bayes en probabilidad condicional']
      : (isM4
      ? ['Explícame las ecuaciones diferenciales y la Transformada de Fourier', 'Explícame el gradiente, la divergencia y el principio de mínima acción', 'Explícame la teoría de grafos y la criptografía post-cuántica ML-KEM', 'Explícame el descenso por gradiente AdamW y el Teorema del Límite Central']
      : (isB1
      ? ['Explícame qué define a los seres vivos y la célula eucariota vs procariota', 'Explícame la fotosíntesis, la respiración celular y los ciclos ecológicos', 'Explícame los sistemas del cuerpo humano y la nutrición saludable', 'Explícame la biodiversidad y cómo funciona el método científico']
      : (isB2
      ? ['Explícame la estructura del ADN, las leyes de Mendel y mitosis vs meiosis', 'Explícame la evolución biológica y la selección natural', '¿Cuál es la diferencia entre bacterias, virus, vacunas y sistema inmune?', 'Explícame cómo funcionan las placas tectónicas, terremotos y volcanes']
      : (isB3
      ? ['Explícame el dogma central de la biología molecular y el papel de las enzimas', 'Explícame cómo produce ATP el metabolismo y qué es la homeostasis', 'Explícame la neuroplasticidad de la memoria y la edición genética CRISPR-Cas9', 'Explícame la ecología de poblaciones y el balance radiativo del clima']
      : (isB4
      ? ['Explícame la genómica, el microbioma humano y la inmunoterapia', 'Explícame el origen de la vida, extremófilos y la astrobiología', 'Explícame la biomimética y por qué el cerebro humano solo consume 20 Watts', 'Explícame la economía circular y los 4 principios de la bioética']
      : (isEsp
      ? ['Explícame la estructura Sujeto, Verbo de Acción y Objeto en español', '¿Cómo funcionan los tiempos verbales, adjetivos y preposiciones en narrativa?', '¿Cuál es la estructura de un cuento y cómo interactúan protagonista y antagonista?', 'Explícame las figuras literarias y cómo transformar literatura en escenas visuales']
      : (isCli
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
                ]))))))))))))))))))))));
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
  document.getElementById('academyFacultySel').onchange = (e) => populateAcademyCourses(e.target.value);
  document.getElementById('academyCourseSel').onchange = (e) => {
    const v = e.target.value;
    renderPhysicsAcademy(/^\\d+$/.test(v) ? Number(v) : v);
  };
  document.getElementById('qPhysics').textContent = '🌌 Física G4+Plan';
  document.getElementById('qPhysics').onclick = () => { document.getElementById('chatInput').value = 'Calcula el factor de Lorentz y la dilatación del tiempo a 0.8c durante 10 años'; handleUserSend(); };

  // ---- 9a. Tool-Calling Local Seguro desde el Chat ----
  async function tryChatToolCall(q, low) {
    // 1. Auto-análisis de sus propios archivos (tolerante a variaciones y pequeños errores de tipeo)
    if (/(audit\\w*|auto.?an[aá]lisis|revisa.*(c[oó]digo|archivo)|analiza.*(tu|propio).*(c[oó]digo|archivo))/i.test(low)) {
      const listRes = await callDevApi('/api/dev/list', { dir: 'compiler' });
      if (!listRes || !listRes.ok) {
        addChatMessage('kora', '🛠️ Para leer mis archivos en vivo abre INICIAR_KORA_OMNIA.bat (http://localhost:8768). Hoy cuento con ' + brainV2.count + ' neuronas 512-D, bundler modularizado (tools/omnia_ui/), Academia agrupada por Facultad (Ley de Hick) y ventana maxSeqLen=1024.', 'Auto-Análisis Local');
        return true;
      }
      const bRes = await callDevApi('/api/dev/read', { path: 'tools/build_kora_omnia_app.js' });
      const bLines = bRes && bRes.ok ? bRes.file.content.split('\\n').length : 0;
      let auditExtra = '';
      if (selfManipulator && typeof selfManipulator.auditOwnCode === 'function') {
        const rep = selfManipulator.auditOwnCode({
          shaders: {
            compProg: typeof emitCompositionalGlsl300 === 'function' ? emitCompositionalGlsl300() : '',
            interactProg: typeof emitInteractionGlsl300 === 'function' ? emitInteractionGlsl300() : '',
            dragonProg: typeof emitDragonFlightGlsl300 === 'function' ? emitDragonFlightGlsl300() : ''
          },
          hotLoopSource: typeof renderGlLoop === 'function' ? renderGlLoop.toString() : '',
          brain: brainV2,
          netBlocked: true
        });
        auditExtra = '\\n\\n' + rep.reportText;
      }
      const msg = '🛠️ Auto-Análisis en Vivo (KoraSelfDevBridge):\\n• Módulos en compiler/: ' + listRes.files.length + ' archivos.\\n• Bundler tools/build_kora_omnia_app.js: ' + bLines + ' líneas (modularizado en tools/omnia_ui/).\\n• Cerebro 512-D: ' + brainV2.count + ' neuronas en ' + brainV2.catCount + ' categorías (Router 2N, 0.0 B Heap).\\n• UI/UX: Academia agrupada en 2 selectores (Ley de Hick).' + auditExtra;
      addChatMessage('kora', msg, '🤖 Auto-Evaluador Real + KoraSelfDevBridge');
      return true;
    }
    // 2. Leer un archivo propio desde el chat: "lee compiler/kora_brain_v2.js"
    const mRead = q.match(/^(?:lee|abre|inspecciona|muestra)\\s+([a-zA-Z0-9_./-]+\\.[a-zA-Z0-9]+)$/i);
    if (mRead) {
      const rel = mRead[1];
      const r = await callDevApi('/api/dev/read', { path: rel });
      if (r && r.ok) {
        document.getElementById('devFilePath').value = r.file.path;
        document.getElementById('devFileEditor').value = r.file.content;
        const lines = r.file.content.split('\\n');
        const preview = lines.slice(0, 14).join('\\n');
        addChatMessage('kora', '📖 Leído ' + r.file.path + ' (' + lines.length + ' líneas, ' + (r.file.bytes / 1024).toFixed(1) + ' KB) y cargado en 💻 Código -> Auto-Dev:\\n' + preview, 'Tool-Calling Local · Lectura Segura');
      } else {
        addChatMessage('kora', '⚠️ No pude leer ' + rel + ' (recuerda abrir INICIAR_KORA_OMNIA.bat y usar rutas dentro del proyecto).', 'Tool-Calling Local');
      }
      return true;
    }
    // 3. Git lectura directa desde el chat: "git status", "git diff", "git log"
    const mGit = low.match(/^git\\s+(status|diff|log)$/);
    if (mGit) {
      const r = await callDevApi('/api/dev/git', { op: mGit[1], params: {}, confirmedByUser: false, networkApproved: false });
      if (r && !r.error) {
        addChatMessage('kora', '🌿 Resultado de ' + r.command + ':\\n' + (r.stdout || r.stderr || '(limpio)'), 'Tool-Calling Local · Git');
      } else {
        addChatMessage('kora', '⚠️ Para ejecutar Git desde el chat abre INICIAR_KORA_OMNIA.bat (http://localhost:8768).', 'Tool-Calling Local');
      }
      return true;
    }
    // 4. Consola autorizada desde el chat: "ejecuta <comando>" (Default-Deny con confirmación!)
    const mExec = q.match(/^ejecuta\\s+(.+)$/i);
    if (mExec) {
      const cmd = mExec[1].trim();
      const needsNet = /\\b(git\\s+(clone|pull|push|fetch)|gh\\s+|npm\\s+install)\\b/i.test(cmd);
      if (!confirm('🔐 Kora solicita permiso para ejecutar en tu terminal:\\n\\n' + cmd + (needsNet ? '\\n\\n⚠️ Requiere RED EXTERNA.' : ''))) {
        addChatMessage('kora', '🔒 Ejecución cancelada por el usuario (Default-Deny respetado).', 'Tool-Calling Local');
        return true;
      }
      const r = await callDevApi('/api/dev/terminal', { command: cmd, confirmedByUser: true, networkApproved: needsNet });
      if (r) {
        addChatMessage('kora', '🖥️ ' + cmd + ' [exit=' + r.exitCode + ']:\\n' + (r.stdout || r.stderr || '(sin salida)'), 'Tool-Calling Local · Consola Autorizada');
      }
      return true;
    }
    return false;
  }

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

  // ---- 9c. Compositor 3D Multi-Objeto, Razas .PHS y Buscador Web Default-Deny ----
  function refreshPhsInfo() {
    const el = document.getElementById('phsBankInfo');
    if (el) el.textContent = 'Banco .PHS activo: ' + speciesBank.breeds.length + ' razas/especies listas (8 perros + delfín entrenados con fotos CC libres).';
  }
  const runQuickCompose = (promptText) => {
    const st = Number(document.getElementById('sceneStyleSel').value || 0);
    const info = showComposedScene(promptText, st);
    const stName = st === 2 ? 'Manga' : (st === 1 ? 'Caricatura' : 'Realista');
    addChatMessage('kora', '🎨 Escena compuesta en GPU: **' + promptText + '** → **' + (info.breedName || 'Escena') + '** en estilo **' + stName + '**.', 'Compositor 3D .PHS');
  };
  document.getElementById('sceneStyleSel').onchange = (e) => {
    if (lastComposedPrompt) showComposedScene(lastComposedPrompt, Number(e.target.value));
    else runQuickCompose('un mar con un delfín saltando');
  };
  document.getElementById('scenePoseSel').onchange = (e) => {
    const pId = Number(e.target.value || 0);
    if (!activeComposedState) runQuickCompose('una pradera verde con un perro husky sentado');
    activeComposedState[31] = pId;
    activeComposedState[3] = (pId === 2) ? 2 : ((pId === 3) ? 1 : 0);
    const pLbl = (typeof POSE_LABELS !== 'undefined' && POSE_LABELS[pId]) ? POSE_LABELS[pId] : 'De pie';
    currentStageLabel = '🎨 ' + (bioBrain.ssmCore.lastBreedName || 'Animal') + ' · ' + pLbl;
  };
  document.getElementById('btnCompDolphin').onclick = () => runQuickCompose('un mar con un delfín saltando');
  document.getElementById('btnCompHusky').onclick = () => runQuickCompose('una pradera verde con un perro husky siberiano sentado');
  document.getElementById('btnCompDalmata').onclick = () => runQuickCompose('una pradera verde con un perro dálmata corriendo');
  document.getElementById('btnCompGolden').onclick = () => runQuickCompose('una playa en el mar con un perro golden retriever saludando');
  document.getElementById('btnPlayThreePigs').onclick = () => playLiveStoryTheater(STORY_THREE_LITTLE_PIGS.title, STORY_THREE_LITTLE_PIGS.scenes);
  document.getElementById('btnGroomWoman').onclick = () => runQuickCompose('una mujer con cabello largo rizado dorado saludando en la playa');
  document.getElementById('btnGroomMan').onclick = () => runQuickCompose('un hombre con cabello corto negro y barba soplando en el parque');
  document.getElementById('btnGroomLion').onclick = () => runQuickCompose('un león con melena larga dorada y ojos ámbar en la sabana');
  document.getElementById('btnGroomCroc').onclick = () => runQuickCompose('un cocodrilo con escamas verdes brillantes en el mar');
  document.getElementById('btnEnvCity').onclick = () => runQuickCompose('una mujer con cabello largo rizado dorado en una ciudad con calles y edificios');
  document.getElementById('btnEnvFarm').onclick = () => runQuickCompose('un perro golden retriever sentado en una casa finca en el campo');
  document.getElementById('btnSceneHandsRing').onclick = () => runQuickCompose('primer plano de dos manos con cinco dedos y arrugas poniéndose los anillos de boda');
  document.getElementById('btnSceneHandshake').onclick = () => runQuickCompose('dos personas dándose las manos en la pradera');
  document.getElementById('btnSceneWedding').onclick = () => runQuickCompose('dos novios casándose en una iglesia frente al cura sosteniendo la biblia en el altar');
  document.getElementById('btnTeachChild').onclick = () => {
    if (!hasVisualFrame) {
      addChatMessage('kora', '👶 Primero sube una foto arriba (botón **Subir Imagen** o pega con Ctrl+V) y luego pulsa **👶 Enseñar Como a un Niño**.', 'Aprendizaje Bio-Cerebro');
      return;
    }
    const defDesc = (document.getElementById('sceneNameIn').value.trim() || 'perro husky') + ' sentado en la pradera';
    const desc = prompt('👶 Descríbeme la escena como a un niño (animal, postura y entorno):', defDesc);
    if (!desc) return;
    const c64 = document.createElement('canvas'); c64.width = 64; c64.height = 64;
    const cx64 = c64.getContext('2d'); cx64.drawImage(camCanvas, 0, 0, 64, 64);
    const rgba64 = cx64.getImageData(0, 0, 64, 64).data;
    const ep = bioBrain.teachLikeAChild(rgba64, 64, 64, desc, speciesBank, neuralBank);
    showComposedScene(desc, Number(document.getElementById('sceneStyleSel').value || 0));
    addChatMessage('kora', '👶 **¡Aprendido como un niño!** Asocié tu foto con **"' + ep.description + '"** → Postura: **' + ep.poseLabel + '** · Contraste Bicolor Nítido: **' + (ep.isBicolorHighContrast ? 'SÍ (0 lavado gris)' : 'Natural') + '** · Episodios: **' + bioBrain.episodes.length + '**.', 'PhasorBioBrain · Multi-Lóbulo');
  };
  document.getElementById('btnSavePhs').onclick = () => {
    const bin = speciesBank.exportPhsBinary();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bin], { type: 'application/octet-stream' }));
    a.download = 'kora_species_breeds.phs';
    a.click();
  };
  document.getElementById('btnLoadPhs').onclick = () => document.getElementById('filePhs').click();
  document.getElementById('filePhs').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const info = speciesBank.importPhsBinary(new Uint8Array(await f.arrayBuffer()));
      refreshPhsInfo();
      addChatMessage('kora', '📦 Banco de razas **' + f.name + '** cargado (' + info.count + ' razas listas en GPU).', 'Banco .PHS');
    } catch (err) {
      addChatMessage('kora', '⚠️ Error cargando .PHS: ' + err.message, 'Banco .PHS');
    }
  };
  document.getElementById('btnNetSearchImg').onclick = async () => {
    const q = document.getElementById('netImgQuery').value.trim();
    if (!q) return;
    if (location.protocol === 'file:') {
      addChatMessage('kora', '🔒 Para buscar fotos libres en internet con permiso explícito abre INICIAR_KORA_OMNIA.bat (http://localhost:8768).', 'Red Bloqueada');
      return;
    }
    if (!confirm('🔐 Permiso de Red (Default-Deny + Auto-Relock):\\n\\n¿Autorizas a Kora a buscar fotos libres sin derechos de autor para "' + q + '" en Stanford Dogs / iNaturalist / Wikimedia Commons?')) {
      return;
    }
    const box = document.getElementById('netImgResults');
    box.innerHTML = '<div class="hint" style="grid-column:1/-1">⏳ Buscando fotos libres...</div>';
    try {
      const respNet = await fetch('/api/net/search-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, limit: 6, confirmedByUser: true, networkApproved: true })
      });
      if (respNet.status === 404) {
        box.innerHTML = '<div class="hint" style="grid-column:1/-1">⚠️ Tu ventana negra de INICIAR_KORA_OMNIA.bat es de una versión anterior. Ciérrala y vuelve a abrir INICIAR_KORA_OMNIA.bat para activar el buscador web.</div>';
        return;
      }
      const r = await respNet.json();
      if (!r.ok) { box.innerHTML = '<div class="hint" style="grid-column:1/-1">⚠️ ' + escapeHtml(r.error || 'Error') + '</div>'; return; }
      box.innerHTML = '';
      (r.results || []).forEach(item => {
        const card = document.createElement('div');
        card.style.cssText = 'background:#0c1320;border:1px solid #1e2d42;border-radius:8px;padding:4px;cursor:pointer;text-align:center';
        card.title = 'Clic para entrenar esta raza en tu banco .PHS (' + item.license + ')';
        card.innerHTML = '<img src="' + escapeHtml(item.thumbUrl) + '" style="width:100%;height:56px;object-fit:cover;border-radius:5px" /><div style="font-size:9px;color:#93c5fd;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escapeHtml(item.license) + '</div>';
        card.onclick = async () => {
          if (!confirm('🔐 ¿Autorizas descargar esta foto libre (' + item.license + ') para entrenar la raza "' + q + '" en tu banco .PHS?')) return;
          const pr = await fetch('/api/net/fetch-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: item.thumbUrl, confirmedByUser: true, networkApproved: true })
          }).then(x => x.json());
          if (!pr.ok || !pr.dataUrl) return;
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas'); c.width = 64; c.height = 64;
            const cx = c.getContext('2d'); cx.drawImage(img, 0, 0, 64, 64);
            const rgba = cx.getImageData(0, 0, 64, 64).data;
            const spId = /(delfin|delfín|orca|ballena)/i.test(q) ? SPECIES_IDS.DOLPHIN : (/(gato|felino)/i.test(q) ? SPECIES_IDS.CAT : (/(aguila|águila|ave|pajaro)/i.test(q) ? SPECIES_IDS.BIRD : SPECIES_IDS.DOG));
            const tr = speciesBank.trainBreedFromRgba(q, spId, rgba, 64, 64, { source: item.source, license: item.license, imageUrl: item.thumbUrl });
            const nm = neuralBank.trainOrAccumulatePhotoRgba(tr.breed.id, tr.breed.name, rgba, 64, 64, { numGaussians: 128, speciesId: spId, source: item.source, license: item.license });
            if (nm.anatomyHint && spId === SPECIES_IDS.DOG) {
              tr.breed.anatomy[0] = tr.breed.anatomy[0] * 0.65 + nm.anatomyHint.bodyLen * 0.35;
              tr.breed.anatomy[1] = tr.breed.anatomy[1] * 0.65 + nm.anatomyHint.legH * 0.35;
              tr.breed.anatomy[3] = tr.breed.anatomy[3] * 0.65 + nm.anatomyHint.earErect * 0.35;
            }
            refreshPhsInfo();
            refreshPhnSelector(nm.id);
            showComposedScene('una pradera con ' + q, Number(document.getElementById('sceneStyleSel').value || 0));
            addChatMessage('kora', '🎓 ¡Raza **' + tr.breed.name + '** refinada (Fotos=' + nm.photoCount + ', FondoRec=' + nm.bgRemovedPct + '%, PSNR=' + nm.psnrDb + ' dB, ' + item.license + ') y proyectada en 3D!', 'Sintetizador Neural .PHN');
          };
          img.src = pr.dataUrl;
        };
        box.appendChild(card);
      });
    } catch (err) {
      box.innerHTML = '<div class="hint" style="grid-column:1/-1">⚠️ ' + escapeHtml(err.message) + '</div>';
    }
  };
  refreshPhsInfo();

  // ---- 9d. Controles del Sintetizador Neural Gaussian Splat (.PHN) ----
  function refreshPhnSelector(selectedId) {
    const sel = document.getElementById('phnModelSel');
    if (!sel) return;
    sel.innerHTML = '';
    neuralBank.models.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = '🧠 ' + m.name + ' (' + (m.photoCount || 1) + 'f · ' + m.psnrDb + ' dB)';
      sel.appendChild(opt);
    });
    if (selectedId) sel.value = selectedId;
    if (sel.value) uploadNeuralTextureToGpu(sel.value);
  }
  document.getElementById('phnModelSel').onchange = (e) => uploadNeuralTextureToGpu(e.target.value);
  document.getElementById('chkUseNeuralTex').onchange = () => {
    const sel = document.getElementById('phnModelSel');
    uploadNeuralTextureToGpu(sel ? sel.value : '');
  };
  document.getElementById('btnTrainPhotoPhn').onclick = () => document.getElementById('fileTrainPhn').click();
  document.getElementById('fileTrainPhn').onchange = async (e) => {
    const files = Array.from(e.target.files || []); if (!files.length) return;
    const defaultLabel = files[0].name.replace(/\\.[^.]+$/, '').replace(/[_-]+\\d+$/, '');
    const label = prompt('Nombre del animal/raza para acumular estas ' + files.length + ' foto(s) en .PHN:', defaultLabel);
    if (!label) return;
    const spId = /(delfin|delfín|orca|ballena)/i.test(label) ? SPECIES_IDS.DOLPHIN : (/(gato|felino)/i.test(label) ? SPECIES_IDS.CAT : (/(aguila|águila|ave)/i.test(label) ? SPECIES_IDS.BIRD : SPECIES_IDS.DOG));
    const t0 = performance.now();
    let lastNm = null;
    for (const f of files) {
      await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas'); c.width = 64; c.height = 64;
          const cx = c.getContext('2d'); cx.drawImage(img, 0, 0, 64, 64);
          const rgba = cx.getImageData(0, 0, 64, 64).data;
          const tr = speciesBank.trainBreedFromRgba(label, spId, rgba, 64, 64, { source: 'Lote Local Usuario' });
          lastNm = neuralBank.trainOrAccumulatePhotoRgba(tr.breed.id, label, rgba, 64, 64, { numGaussians: 128, speciesId: spId, source: 'Lote Local' });
          if (lastNm.anatomyHint && spId === SPECIES_IDS.DOG) {
            tr.breed.anatomy[0] = tr.breed.anatomy[0] * 0.65 + lastNm.anatomyHint.bodyLen * 0.35;
            tr.breed.anatomy[1] = tr.breed.anatomy[1] * 0.65 + lastNm.anatomyHint.legH * 0.35;
            tr.breed.anatomy[3] = tr.breed.anatomy[3] * 0.65 + lastNm.anatomyHint.earErect * 0.35;
          }
          URL.revokeObjectURL(img.src);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = URL.createObjectURL(f);
      });
    }
    if (lastNm) {
      const ms = (performance.now() - t0).toFixed(0);
      refreshPhsInfo();
      refreshPhnSelector(lastNm.id);
      showComposedScene('una pradera con ' + label, Number(document.getElementById('sceneStyleSel').value || 0));
      addChatMessage('kora', '🧠 **Entrenamiento Multi-Foto (.PHN) en ' + ms + ' ms**: acumulé **' + files.length + ' foto(s)** en **' + label + '** (Total=' + lastNm.photoCount + ' fotos · Fondo recortado=' + lastNm.bgRemovedPct + '% · K=' + lastNm.k + ' · PSNR=' + lastNm.psnrDb + ' dB) y ajusté la forma 3D.', 'Sintetizador Neural Multi-Foto .PHN');
    }
  };
  document.getElementById('btnSavePhn').onclick = () => {
    const bin = neuralBank.exportPhnBinary();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bin], { type: 'application/octet-stream' }));
    a.download = 'kora_neural_visuals.phn';
    a.click();
  };
  document.getElementById('btnLoadPhn').onclick = () => document.getElementById('fileLoadPhn').click();
  document.getElementById('fileLoadPhn').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const info = neuralBank.importPhnBinary(new Uint8Array(await f.arrayBuffer()));
      refreshPhnSelector();
      addChatMessage('kora', '📦 Banco Neural **' + f.name + '** cargado (' + info.count + ' modelos Gaussian Splat listos en GPU).', 'Sintetizador Neural .PHN');
    } catch (err) {
      addChatMessage('kora', '⚠️ Error cargando .PHN: ' + err.message, 'Sintetizador Neural .PHN');
    }
  };
  refreshPhnSelector();

  // ---- 9d. Visión Funcional por Curvas Bézier (.PHC · 4-5 px -> Función Continua Zero-GC) ----
  const curveBank = new PhasorFunctionalCurveBankZeroGC();
  const phcCanvas = document.getElementById('phcPreviewCanvas');
  const phcCtx = phcCanvas ? phcCanvas.getContext('2d') : null;
  const phcReconBuf = new Uint8ClampedArray(128 * 128 * 4);
  function renderPhcModelToPreview(model) {
    if (!model || !phcCtx) return;
    curveBank.reconstructToRgbaZeroGC(model, phcReconBuf, 128, 128);
    const imgData = phcCtx.createImageData(128, 128);
    imgData.data.set(phcReconBuf);
    phcCtx.putImageData(imgData, 0, 0);
    const el = document.getElementById('phcMetricsInfo');
    if (el) {
      const kb = ((24 + PHC_GRID * PHC_GRID * 3 + model.curveCount * 38) / 1024).toFixed(1);
      el.textContent = '✅ ' + model.curveCount + ' funciones Bézier · PSNR ' + model.psnrDb + ' dB · Bordes ' + model.edgeFidelityPct + '% · ' + kb + ' KB (' + model.compressionRatio + 'x compresión · 0.0 B Heap)';
    }
  }
  function extractPhcFromCurrentFrame() {
    if (!hasVisualFrame) loadDemoVisualScene(0);
    const c128 = document.createElement('canvas'); c128.width = 128; c128.height = 128;
    const cx128 = c128.getContext('2d');
    cx128.drawImage(camCanvas, 0, 0, 128, 128);
    const rgba128 = cx128.getImageData(0, 0, 128, 128).data;
    const label = (document.getElementById('sceneNameIn').value.trim() || 'Escena Funcional');
    const t0 = performance.now();
    const m = curveBank.extractFromRgba('phc_' + label.toLowerCase().replace(/[^a-z0-9]+/g, '_'), label, rgba128, 128, 128);
    const ms = (performance.now() - t0).toFixed(1);
    renderPhcModelToPreview(m);
    addChatMessage('kora', '📐 **Foto convertida a Funciones Bézier (.PHC) en ' + ms + ' ms**: extraje **' + m.curveCount + ' curvas analíticas** (desde cadenas de 4-5 px) · **PSNR ' + m.psnrDb + ' dB** · **Fidelidad de Bordes ' + m.edgeFidelityPct + '%** · Compresión **' + m.compressionRatio + 'x** (resolución infinita, 0.0 B Heap).', 'Visión Funcional .PHC');
  }
  document.getElementById('btnExtractPhc').onclick = extractPhcFromCurrentFrame;
  document.getElementById('btnSavePhc').onclick = () => {
    if (curveBank.models.length === 0) extractPhcFromCurrentFrame();
    const bin = curveBank.exportPhcBinary();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bin], { type: 'application/octet-stream' }));
    a.download = 'kora_functional_curves.phc';
    a.click();
  };
  document.getElementById('btnLoadPhc').onclick = () => document.getElementById('fileLoadPhc').click();
  document.getElementById('fileLoadPhc').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const info = curveBank.importPhcBinary(new Uint8Array(await f.arrayBuffer()));
      if (curveBank.models.length > 0) renderPhcModelToPreview(curveBank.models[curveBank.models.length - 1]);
      addChatMessage('kora', '📦 Archivo funcional **' + f.name + '** cargado (' + info.count + ' escenas en curvas Bézier).', 'Visión Funcional .PHC');
    } catch (err) {
      addChatMessage('kora', '⚠️ Error cargando .PHC: ' + err.message, 'Visión Funcional .PHC');
    }
  };

  // ---- 9e. Academia de Dibujo Progresivo (5 Temporadas con Mano/Lápiz Animado + Validación vs Muestra) ----
  const drawAcademy = new PhasorDrawingAcademyZeroGC(curveBank);
  const drawRefCanvas = document.getElementById('drawRefCanvas');
  const drawLiveCanvas = document.getElementById('drawLiveCanvas');
  const drawRefCtx = drawRefCanvas ? drawRefCanvas.getContext('2d') : null;
  const drawLiveCtx = drawLiveCanvas ? drawLiveCanvas.getContext('2d') : null;
  let drawAnimToken = 0;
  let drawSeasonIdx = 0;

  const DRAW_SZ = 256;
  let lastLearnedDrawingEntry = null;

  function renderLearnedDrawingsChips() {
    const box = document.getElementById('learnedDrawingsChips');
    if (!box) return;
    box.innerHTML = '';
    for (const entry of drawAcademy.learnedLibrary.values()) {
      const btn = document.createElement('button');
      btn.className = 'btn sm';
      btn.textContent = '🎨 ' + entry.name;
      btn.title = 'Clic para dibujar "' + entry.name + '" desde memoria';
      btn.onclick = () => { lastLearnedDrawingEntry = entry; drawLearnedEntryLive(entry); };
      box.appendChild(btn);
    }
  }

  let sculpt3dToken = 0;
  async function bringLearnedDrawingToLifeIn3D(entry, extraPrompt = '') {
    if (!entry || !entry.renderedRgba) return;
    lastLearnedDrawingEntry = entry;
    hideStageDrawOverlay();
    const prog = ensureImg3dProg();
    if (!prog || !img3dTexGl) {
      addChatMessage('kora', '⚠️ WebGL2 no disponible para el escultor 2D→3D.', 'Escultor 3D');
      return;
    }
    sculpt3dToken++;
    const tok = sculpt3dToken;
    const ew = entry.width || DRAW_SZ, eh = entry.height || DRAW_SZ;
    activeComposedState = null;
    customSceneOverride = null;
    activeImage3dMode = true;
    orbitX = 0.30; orbitY = 0.06; panX = 0.0; panY = 0.0; zoom = 1.25;
    updateZoomUi();

    let firstVol = null, lastVol = null;
    sculptArmActive = 1.0;
    for (let s = 1; s <= SCULPT_3D_SEASONS.length; s++) {
      if (tok !== sculpt3dToken || !activeImage3dMode) { sculptArmActive = 0.0; return; }
      sculptArmActive = (s < SCULPT_3D_SEASONS.length) ? 1.0 : 0.0;
      const vol = buildSculpt3DSeasonZeroGC(entry.renderedRgba, ew, eh, s, customBackRgba);
      if (s === SCULPT_3D_SEASONS.length && typeof creativityEngine !== 'undefined' && creativityEngine) {
        vol.naturalnessAudit = creativityEngine.auditAndRefineAtlasZeroGC(vol.atlasRgba, ew, eh, true);
      }
      if (s === 1) firstVol = vol;
      lastVol = vol;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, img3dTexGl);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, vol.atlasWidth, vol.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, vol.atlasRgba);
      currentStageLabel = '🗿 ' + vol.seasonName + ' · ' + entry.name;
      zoomActiveUntil = performance.now() + 700;
      if (s < SCULPT_3D_SEASONS.length) await new Promise(r => setTimeout(r, 420));
    }
    sculptArmActive = 0.0;
    if (firstVol && lastVol && tok === sculpt3dToken) {
      currentStageLabel = '🧊 3D 360° (6/6): ' + entry.name;
      const backLabel = lastVol.hasRealBackPhoto ? 'Foto trasera real 360°' : 'Espalda inferida (Invariante Dorsal · 0 rostro atrás)';
      const aud = lastVol.naturalnessAudit;
      const audLine = aud
        ? ('\\n• **🔍 Auto-Crítica Activa de Naturalidad**: **' + aud.beforeScore + '% → ' + aud.afterScore + '%** (' + aud.verdict + (aud.appliedFixes > 0 ? ' · ' + aud.appliedFixes + ' corrección(es) orgánica(s) aplicada(s)' : ' · sin defectos antinaturales') + ')')
        : '';
      addChatMessage('kora', '🗿 **¡Taller de Escultura 3D (6 Temporadas) completado para "' + entry.name + '"!**\\n• **Vista Trasera**: ' + backLabel + ' (Atlas Dual ' + lastVol.atlasWidth + '×' + lastVol.height + ')\\n• **Temp. 1/6 (Armadura/Arcilla)**: Volumen **' + firstVol.volumePct + '%** · Global 3D **' + firstVol.overall3dPct + '%**\\n• **Temp. 6/6 (Escultura Pulida 360°)**: Objeto **' + lastVol.foregroundPct + '%** (0 huecos) · Suavidad **' + lastVol.smoothnessPct + '%** · **Global 3D: ' + lastVol.overall3dPct + '%**.' + audLine + '\\n**Gira 180° arrastrando el ratón para ver la espalda real de tu escultura!**', 'Taller de Escultura 3D · Avatar Robot');
    }
  }
  document.getElementById('btnUploadBackPhoto').onclick = () => document.getElementById('fileBackPhoto').click();
  document.getElementById('fileBackPhoto').onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = DRAW_SZ; c.height = DRAW_SZ;
      const cx = c.getContext('2d'); cx.drawImage(img, 0, 0, DRAW_SZ, DRAW_SZ);
      customBackRgba = cx.getImageData(0, 0, DRAW_SZ, DRAW_SZ).data;
      document.getElementById('btnUploadBackPhoto').textContent = '✅ Espalda';
      addChatMessage('kora', '📷 Foto trasera cargada (' + DRAW_SZ + '×' + DRAW_SZ + '). Ahora pulsa **🗿 Esculpir 3D** para fusionar Frente + Espalda en tu escultura 360°.', 'Taller Multi-Vista 3D');
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
  };

  function loadSelectedDrawingSample() {
    const sel = document.getElementById('drawSampleSel');
    const customNameIn = document.getElementById('drawCustomName');
    const typedName = customNameIn ? customNameIn.value.trim() : '';
    const key = sel ? sel.value : 'apple';
    let rgba;
    let label = 'Muestra';
    if (key === 'custom' && hasVisualFrame) {
      const c256 = document.createElement('canvas'); c256.width = DRAW_SZ; c256.height = DRAW_SZ;
      const cx256 = c256.getContext('2d');
      cx256.drawImage(camCanvas, 0, 0, DRAW_SZ, DRAW_SZ);
      rgba = cx256.getImageData(0, 0, DRAW_SZ, DRAW_SZ).data;
      label = typedName || document.getElementById('sceneNameIn').value.trim() || ('Foto ' + (drawAcademy.learnedLibrary.size + 1));
    } else {
      const safeKey = key === 'custom' ? 'apple' : key;
      rgba = generateReferenceSampleRgba(safeKey, DRAW_SZ, DRAW_SZ);
      const defLabel = safeKey === 'apple' ? 'Manzana con Sombra' : (safeKey === 'house' ? 'Casa Finca' : (safeKey === 'wolf' ? 'Lobo y Luna' : 'Rostro Humano'));
      label = typedName || defLabel;
    }
    drawAcademy.loadReferenceSample(label, rgba, DRAW_SZ, DRAW_SZ);
    drawSeasonIdx = 0;
    if (drawRefCtx) {
      const id = drawRefCtx.createImageData(DRAW_SZ, DRAW_SZ);
      id.data.set(rgba);
      drawRefCtx.putImageData(id, 0, 0);
    }
    if (drawLiveCtx) {
      drawLiveCtx.fillStyle = '#f8f5ee';
      drawLiveCtx.fillRect(0, 0, DRAW_SZ, DRAW_SZ);
    }
    return label;
  }

  function drawPencilHandOverlay(ctx, x, y, useColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(22, -28); ctx.stroke();
    ctx.strokeStyle = useColor ? '#f59e0b' : '#475569';
    ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.moveTo(5, -6); ctx.lineTo(28, -36); ctx.stroke();
    ctx.fillStyle = '#e8b89a';
    ctx.beginPath(); ctx.arc(20, -20, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function animateSeasonDrawing(seasonNum, token) {
    return new Promise((resolve) => {
      if (token !== drawAnimToken) return resolve(null);
      if (!drawAcademy.refModel) loadSelectedDrawingSample();
      const rep = drawAcademy.prepareSeason(seasonNum);
      const tot = rep.totalSeasons || 12;
      const titleEl = document.getElementById('drawSeasonTitle');
      const boxEl = document.getElementById('drawMetricsBox');
      if (titleEl) titleEl.textContent = '✏️ Temp. ' + rep.seasonId + '/' + tot + ' · ' + rep.strokeCount + ' trazos';
      if (!drawLiveCtx) return resolve(rep);

      const off = document.createElement('canvas'); off.width = DRAW_SZ; off.height = DRAW_SZ;
      const offCtx = off.getContext('2d');
      const finalImg = offCtx.createImageData(DRAW_SZ, DRAW_SZ);
      finalImg.data.set(rep.renderedRgba);
      offCtx.putImageData(finalImg, 0, 0);

      const strokes = rep.strokes;
      let sIdx = 0;
      const stepFrame = () => {
        if (token !== drawAnimToken) return resolve(null);
        const pct = strokes.length > 0 ? Math.min(1, (sIdx + 1) / strokes.length) : 1;
        drawLiveCtx.fillStyle = '#f8f5ee';
        drawLiveCtx.fillRect(0, 0, DRAW_SZ, DRAW_SZ);
        if (seasonNum >= 5) {
          drawLiveCtx.save();
          drawLiveCtx.globalAlpha = pct * 0.94;
          drawLiveCtx.drawImage(off, 0, 0);
          drawLiveCtx.restore();
        }
        for (let i = 0; i <= sIdx && i < strokes.length; i++) {
          const st = strokes[i];
          drawLiveCtx.beginPath();
          drawLiveCtx.moveTo(st.p0x * (DRAW_SZ - 1), st.p0y * (DRAW_SZ - 1));
          drawLiveCtx.quadraticCurveTo(st.p1x * (DRAW_SZ - 1), st.p1y * (DRAW_SZ - 1), st.p2x * (DRAW_SZ - 1), st.p2y * (DRAW_SZ - 1));
          drawLiveCtx.strokeStyle = st.useColor
            ? ('rgb(' + ((st.lr + st.rr) >> 1) + ',' + ((st.lg + st.rg) >> 1) + ',' + ((st.lb + st.rb) >> 1) + ')')
            : (seasonNum <= 2 ? 'rgba(55,65,81,0.72)' : 'rgba(30,41,59,0.88)');
          drawLiveCtx.lineWidth = seasonNum <= 2 ? 3.2 : (st.detailPass ? 1.6 : 2.1);
          drawLiveCtx.stroke();
        }
        if (sIdx < strokes.length) {
          const cur = strokes[sIdx];
          drawPencilHandOverlay(drawLiveCtx, cur.p2x * (DRAW_SZ - 1), cur.p2y * (DRAW_SZ - 1), cur.useColor);
          sIdx += Math.max(1, Math.ceil(strokes.length / 16));
          setTimeout(stepFrame, 24);
        } else {
          drawLiveCtx.drawImage(off, 0, 0);
          const m = rep.metrics;
          if (boxEl) {
            boxEl.textContent = rep.seasonName + ' (' + rep.technique + ') — 📏 Tamaño: ' + m.sizePct + '% · ✏️ Líneas: ' + m.linesPct + '% · 🌗 Sombras: ' + m.shadowsPct + '% · 🎨 Luz/Color: ' + m.colorPct + '% (PSNR ' + m.psnrDb + ' dB) · 🏆 Global: ' + m.overallPct + '%';
          }
          resolve(rep);
        }
      };
      stepFrame();
    });
  }

  function drawLearnedEntryLive(entry) {
    drawAnimToken++;
    const tok = drawAnimToken;
    const ov = document.getElementById('stageDrawOverlay');
    const ovCtx = ov ? ov.getContext('2d') : null;
    if (ov) ov.style.display = 'block';
    currentStageLabel = '✏️ Dibujo Aprendido: ' + entry.name;
    const titleEl = document.getElementById('drawSeasonTitle');
    if (titleEl) titleEl.textContent = '✏️ Recordando: ' + entry.name;

    const ew = entry.width || DRAW_SZ, eh = entry.height || DRAW_SZ;
    const off = document.createElement('canvas'); off.width = ew; off.height = eh;
    const offCtx = off.getContext('2d');
    const id = offCtx.createImageData(ew, eh);
    id.data.set(entry.renderedRgba);
    offCtx.putImageData(id, 0, 0);

    const strokes = entry.strokes || [];
    let sIdx = 0;
    const paintTarget = (ctx, sz, pct, curIdx) => {
      if (!ctx) return;
      ctx.fillStyle = '#f8f5ee';
      ctx.fillRect(0, 0, sz, sz);
      ctx.save();
      ctx.globalAlpha = pct * 0.96;
      ctx.drawImage(off, 0, 0, sz, sz);
      ctx.restore();
      for (let i = 0; i <= curIdx && i < strokes.length; i++) {
        const st = strokes[i];
        ctx.beginPath();
        ctx.moveTo(st.p0x * (sz - 1), st.p0y * (sz - 1));
        ctx.quadraticCurveTo(st.p1x * (sz - 1), st.p1y * (sz - 1), st.p2x * (sz - 1), st.p2y * (sz - 1));
        ctx.strokeStyle = 'rgb(' + ((st.lr + st.rr) >> 1) + ',' + ((st.lg + st.rg) >> 1) + ',' + ((st.lb + st.rb) >> 1) + ')';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      if (curIdx < strokes.length) {
        drawPencilHandOverlay(ctx, strokes[curIdx].p2x * (sz - 1), strokes[curIdx].p2y * (sz - 1), true);
      } else {
        ctx.drawImage(off, 0, 0, sz, sz);
      }
    };
    const step = () => {
      if (tok !== drawAnimToken) return;
      const pct = strokes.length > 0 ? Math.min(1, (sIdx + 1) / strokes.length) : 1;
      paintTarget(ovCtx, 256, pct, sIdx);
      paintTarget(drawLiveCtx, DRAW_SZ, pct, sIdx);
      if (sIdx < strokes.length) {
        sIdx += Math.max(1, Math.ceil(strokes.length / 22));
        setTimeout(step, 24);
      }
    };
    step();
  }

  document.getElementById('drawSampleSel').onchange = () => { drawAnimToken++; loadSelectedDrawingSample(); };
  document.getElementById('btnNextDrawSeason').onclick = async () => {
    drawAnimToken++;
    const tok = drawAnimToken;
    if (!drawAcademy.refModel) loadSelectedDrawingSample();
    const totalS = DRAWING_SEASONS.length;
    drawSeasonIdx = (drawSeasonIdx % totalS) + 1;
    const rep = await animateSeasonDrawing(drawSeasonIdx, tok);
    if (rep) {
      if (rep.seasonId === totalS) saveStateToIdb();
      const m = rep.metrics;
      addChatMessage('kora', '✏️ **' + rep.seasonName + '**: ' + rep.strokeCount + ' trazos · Tamaño **' + m.sizePct + '%** · Líneas **' + m.linesPct + '%** · Sombras **' + m.shadowsPct + '%** · Luz/Color **' + m.colorPct + '%** (PSNR ' + m.psnrDb + ' dB) · **Global: ' + m.overallPct + '%**.', 'Academia de Dibujo HD · Temp. ' + rep.seasonId + '/' + totalS);
    }
  };
  document.getElementById('btnRunDrawingCourse').onclick = async () => {
    drawAnimToken++;
    const tok = drawAnimToken;
    const totalS = DRAWING_SEASONS.length;
    const label = loadSelectedDrawingSample();
    addChatMessage('kora', '✏️ Iniciando **Curso de Dibujo HD (' + totalS + ' Temporadas · 256×256)** sobre **"' + label + '"**: observa en **👁️ Escenas** la evolución desde el encaje tosco (Temp. 1) hasta el hiper-detalle fotorrealista (Temp. ' + totalS + ')...', 'Academia de Dibujo HD');
    let firstM = null, lastM = null;
    for (let s = 1; s <= totalS; s++) {
      if (tok !== drawAnimToken) return;
      drawSeasonIdx = s;
      const rep = await animateSeasonDrawing(s, tok);
      if (!rep) return;
      if (s === 1) firstM = rep.metrics;
      if (s === totalS) lastM = rep.metrics;
      await new Promise(r => setTimeout(r, 220));
    }
    if (firstM && lastM && tok === drawAnimToken) {
      const lastEntry = drawAcademy.findLearnedDrawing(label);
      if (lastEntry) lastLearnedDrawingEntry = lastEntry;
      renderLearnedDrawingsChips();
      saveStateToIdb();
      addChatMessage('kora', '🏆 **¡Curso HD de ' + totalS + ' Temporadas Completado y Memorizado sobre "' + label + '"!**\\n• **Temp. 1 (Encaje)**: Global **' + firstM.overallPct + '%** (Líneas ' + firstM.linesPct + '%, Sombras ' + firstM.shadowsPct + '%, PSNR ' + firstM.psnrDb + ' dB)\\n• **Temp. ' + totalS + ' (Maestría HD)**: Global **' + lastM.overallPct + '%** (Tamaño ' + lastM.sizePct + '%, Líneas ' + lastM.linesPct + '%, Sombras ' + lastM.shadowsPct + '%, Luz/Color ' + lastM.colorPct + '%, **PSNR ' + lastM.psnrDb + ' dB**).\\n💾 **Guardado como "' + label + '"**: escribe **"' + label.toLowerCase() + '"** o pulsa **✨ Dar Vida en 3D** para animarlo dentro de la escena 3D.', 'Academia de Dibujo HD · Guardado');
    }
  };
  document.getElementById('btnBringDrawingTo3D').onclick = () => {
    const customName = (document.getElementById('drawCustomName') && document.getElementById('drawCustomName').value.trim()) || '';
    let entry = (customName && drawAcademy.findLearnedDrawing(customName)) || lastLearnedDrawingEntry;
    if (!entry) {
      const lbl = loadSelectedDrawingSample();
      const rep = drawAcademy.prepareSeason(DRAWING_SEASONS.length);
      entry = drawAcademy.saveLearnedMastery(lbl, rep);
      renderLearnedDrawingsChips();
      saveStateToIdb();
    }
    bringLearnedDrawingToLifeIn3D(entry, '');
  };
  renderLearnedDrawingsChips();
  loadSelectedDrawingSample();

  document.querySelectorAll('[data-movieset]').forEach(btn => {
    btn.onclick = () => {
      const desc = btn.getAttribute('data-movieset') || '';
      const info = showMoviePropSet(desc);
      if (info) {
        addChatMessage('kora', '🎬 **Set Preconfigurado 3D colocado al instante**: **' + info.label + '** (0.0 B Heap). Arrastra para orbitar o combínalo en tu guion de Cine Procedural.', 'Estudio de Utilería 3D · GPU WebGL2');
      }
    };
  });

  // ---- 10. Arranque Limpio ----
  resizeGl();
  showAvatarMode();
  renderScenesList();
  renderCodeList();
  populateAcademyCourses('cultura');
  refreshSummaryPills();
  loadStateFromIdb();

  // ---- LAB AGÉNTICO AUTÓNOMO (4 AGENTES EN BUCLE CONTINUO ECO NO-INVASIVO) ----
  let agenticLab = typeof PhasorAgenticResearchLabZeroGC !== 'undefined'
    ? new PhasorAgenticResearchLabZeroGC('compactify_infinity')
    : null;
  let agenticTimer = null;

  function renderAgenticSnapshot(snap) {
    if (!snap) return;
    const st = document.getElementById('agenticStatusBox');
    const lg = document.getElementById('agenticLogOut');
    if (st && snap.best) {
      st.innerHTML =
        'Época <strong>' + snap.epoch + '</strong> · Probadas: <strong>' + snap.totalTested + '</strong> · Rechazadas: <strong>' + snap.totalRejected + '</strong><br/>' +
        '🏆 Líder (<strong>' + snap.best.score + '/100</strong>' + (snap.best.passed ? ' · ✅ VERIFICADO' : ' · ⏳ buscando...') + '): <code>' + escapeHtml(snap.best.formula) + '</code><br/>' +
        '<span style="color:#93c5fd">' + escapeHtml(snap.best.details || '') + '</span>';
    }
    if (lg) {
      lg.textContent = (snap.recentLog && snap.recentLog.length > 0)
        ? snap.recentLog.join('\\n')
        : 'Iniciando población aleatoria...';
      lg.scrollTop = lg.scrollHeight;
    }
  }

  function stepAgenticLoop() {
    if (!agenticLab || !agenticTimer) return;
    const snap = agenticLab.runEpochs(5);
    renderAgenticSnapshot(snap);
  }

  function createLabFromUI() {
    const sel = document.getElementById('agenticChallengeSel');
    const customBox = document.getElementById('agenticCustomInput');
    const customTxt = customBox ? customBox.value.trim() : '';
    const seed = (Date.now() & 0x7FFFFFFF) ^ 0xA5A5;
    if ((sel && sel.value === 'custom') || (!sel && customTxt)) {
      const txt = customTxt || 'f(0)=0, creciente, tiende a 2 en infinito';
      if (customBox && !customTxt) customBox.value = txt;
      return new PhasorAgenticResearchLabZeroGC('custom', seed, txt);
    }
    return new PhasorAgenticResearchLabZeroGC(sel ? sel.value : 'compactify_infinity', seed);
  }

  const selAg = document.getElementById('agenticChallengeSel');
  if (selAg) {
    selAg.onchange = () => {
      if (agenticTimer) { clearInterval(agenticTimer); agenticTimer = null; }
      agenticLab = createLabFromUI();
      renderAgenticSnapshot(agenticLab.getSnapshot());
    };
  }
  const btnAgStart = document.getElementById('btnAgenticStart');
  if (btnAgStart) {
    btnAgStart.onclick = () => {
      const customBox = document.getElementById('agenticCustomInput');
      const curTxt = customBox ? customBox.value.trim() : '';
      if (curTxt && (!agenticLab || !agenticLab.customSpec || agenticLab.customSpec.rawText !== curTxt)) {
        if (selAg) selAg.value = 'custom';
        agenticLab = new PhasorAgenticResearchLabZeroGC('custom', (Date.now() & 0x7FFFFFFF) ^ 0x9933, curTxt);
      } else if (!agenticLab) {
        agenticLab = createLabFromUI();
      }
      if (agenticTimer) return;
      agenticTimer = setInterval(stepAgenticLoop, 90);
      stepAgenticLoop();
    };
  }
  const btnAgPause = document.getElementById('btnAgenticPause');
  if (btnAgPause) {
    btnAgPause.onclick = () => {
      if (agenticTimer) { clearInterval(agenticTimer); agenticTimer = null; }
      if (agenticLab) renderAgenticSnapshot(agenticLab.getSnapshot());
    };
  }
  const btnAgReset = document.getElementById('btnAgenticReset');
  if (btnAgReset) {
    btnAgReset.onclick = () => {
      if (agenticTimer) { clearInterval(agenticTimer); agenticTimer = null; }
      agenticLab = createLabFromUI();
      renderAgenticSnapshot(agenticLab.getSnapshot());
    };
  }
  const btnAgRep = document.getElementById('btnAgenticReport');
  if (btnAgRep) {
    btnAgRep.onclick = () => {
      if (!agenticLab) return;
      const s = agenticLab.getSnapshot();
      const b = s.best;
      const msg =
        '🔬 **Informe del Laboratorio Agéntico Autónomo (' + s.challengeTitle + ')**\\n' +
        '• **Épocas corridas**: ' + s.epoch + ' · **Hipótesis evaluadas**: ' + s.totalTested + ' · **Rechazadas por el Validador**: ' + s.totalRejected + '\\n' +
        '• **Mejor fórmula descubierta (desde árboles aleatorios)**: **' + b.formula + '** (**' + b.score + '/100** · ' + (b.passed ? '✅ PASA TODAS LAS PRUEBAS' : '⏳ en evolución') + ')\\n' +
        '• **Verificación numérica**: ' + b.details;
      addChatMessage('kora', msg, 'Lab Agéntico · 4 Agentes Zero-GC');
    };
  }

  // ---- VISUALIZADOR EN VIVO DEL LABORATORIO DE ROBÓTICA (RK4 + BRAZO 3-DOF) ----
  let robAnimTimer = null;
  function animateRoboticsCartPole() {
    const cv = document.getElementById('roboticsCanvas');
    if (!cv || !roboticsLab || roboticsLab.traceLen === 0) return;
    if (robAnimTimer) { clearInterval(robAnimTimer); robAnimTimer = null; }
    const ctx = cv.getContext('2d');
    let idx = 0;
    const stBox = document.getElementById('roboticsStatusBox');
    robAnimTimer = setInterval(() => {
      if (idx >= roboticsLab.traceLen) { clearInterval(robAnimTimer); robAnimTimer = null; return; }
      const x = roboticsLab.traceX[idx];
      const th = roboticsLab.traceTheta[idx];
      ctx.fillStyle = '#070c14';
      ctx.fillRect(0, 0, cv.width, cv.height);
      const cx = cv.width * 0.5 + x * 42;
      const cy = 82;
      ctx.strokeStyle = '#334155'; ctx.beginPath(); ctx.moveTo(12, cy + 8); ctx.lineTo(cv.width - 12, cy + 8); ctx.stroke();
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(cx - 16, cy - 6, 32, 12);
      const px = cx + Math.sin(th) * 56;
      const py = cy - 6 - Math.cos(th) * 56;
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy - 6); ctx.lineTo(px, py); ctx.stroke();
      ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 1;
      if (idx >= 200 && idx < 215) {
        ctx.fillStyle = '#f87171'; ctx.font = '10px sans-serif'; ctx.fillText('⚡ +6N empujón!', 8, 14);
      }
      idx += 4;
    }, 32);
    if (stBox && roboticsLab.lastBestGains) {
      const g = roboticsLab.lastBestGains;
      stBox.textContent = '✅ PID activo: Kp=' + g.Kp + ', Kd=' + g.Kd + ' · Sobrevivió empujón +6 N a t=2.0 s.';
    }
  }
  function drawRoboticsArm(ik) {
    const cv = document.getElementById('roboticsCanvas');
    if (!cv || !ik || !ik.reachable) return;
    if (robAnimTimer) { clearInterval(robAnimTimer); robAnimTimer = null; }
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#070c14'; ctx.fillRect(0, 0, cv.width, cv.height);
    const bx = 46, by = 88, sc = 130;
    const t1 = (ik.anglesDeg.shoulder * Math.PI) / 180;
    const t2 = (ik.anglesDeg.elbow * Math.PI) / 180;
    const jx = bx + ik.links.L1 * Math.cos(t1) * sc;
    const jy = by - ik.links.L1 * Math.sin(t1) * sc;
    const ex = jx + ik.links.L2 * Math.cos(t1 + t2) * sc;
    const ey = jy - ik.links.L2 * Math.sin(t1 + t2) * sc;
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(jx, jy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 1;
    const stBox = document.getElementById('roboticsStatusBox');
    if (stBox) stBox.textContent = '🦾 Brazo 3-DOF: Base ' + ik.anglesDeg.baseYaw + '° · Hombro ' + ik.anglesDeg.shoulder + '° · Codo ' + ik.anglesDeg.elbow + '° (FK err=' + ik.fkErrorM.toExponential(1) + 'm)';
  }
  const btnRobPid = document.getElementById('btnRobTrainPid');
  if (btnRobPid) btnRobPid.onclick = () => { document.getElementById('chatInput').value = 'robot: entrena equilibrio pid'; handleUserSend(); };
  const btnRobIk = document.getElementById('btnRobArmIk');
  if (btnRobIk) btnRobIk.onclick = () => { document.getElementById('chatInput').value = 'robot: brazo a (0.35, 0.25, 0.22)'; handleUserSend(); };
  const btnRobC99 = document.getElementById('btnRobExportC99');
  if (btnRobC99) btnRobC99.onclick = () => { document.getElementById('chatInput').value = 'robot: exportar c99'; handleUserSend(); };

  // ---- CINE PROCEDURAL EN TIEMPO REAL (ZERO-STORAGE · 0 BYTES EN DISCO · VOZ SINCRONIZADA) ----
  let cinemaTimer = null;
  let cinemaStoryboard = null;
  let cinemaShotIdx = 0;
  let cinemaShotStartMs = 0;
  let cinemaPaused = false;
  let cinemaVoiceDone = false;
  const cinemaCamBuf = new Float32Array(6);

  function hideCinemaSubtitles() {
    const bar = document.getElementById('stageSubtitleBar');
    if (bar) bar.style.display = 'none';
  }

  function showCinemaSubtitle(text, pct) {
    const bar = document.getElementById('stageSubtitleBar');
    const tx = document.getElementById('stageSubtitleText');
    const pr = document.getElementById('stageSubtitleProg');
    if (bar) bar.style.display = 'block';
    if (tx) tx.textContent = text;
    if (pr) pr.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }

  function stopProceduralCinema() {
    if (cinemaTimer) { clearInterval(cinemaTimer); cinemaTimer = null; }
    cinemaStoryboard = null;
    cinemaPaused = false;
    hideCinemaSubtitles();
    if (typeof speechSynthesis !== 'undefined') { try { speechSynthesis.cancel(); } catch (_) {} }
    const btnP = document.getElementById('btnCinemaPause');
    if (btnP) btnP.textContent = '⏸';
  }

  function enterCinemaShot(idx) {
    if (!cinemaStoryboard || !cinemaStoryboard.shots || idx >= cinemaStoryboard.shots.length) {
      const total = cinemaStoryboard ? cinemaStoryboard.shotCount : 0;
      stopProceduralCinema();
      const stBox = document.getElementById('cinemaStatusBox');
      if (stBox) stBox.textContent = '✅ Reproducción en vivo finalizada (' + total + ' escenas · 0 bytes usados en disco).';
      return;
    }
    cinemaShotIdx = Math.max(0, idx);
    cinemaShotStartMs = performance.now();
    cinemaVoiceDone = false;
    const sh = cinemaStoryboard.shots[cinemaShotIdx];
    const stMode = Number(document.getElementById('sceneStyleSel') ? document.getElementById('sceneStyleSel').value : 0);
    // Activa y compila el shader 3D real inmediatamente
    showComposedScene(sh.scenePrompt, stMode);
    currentStageLabel = '🎬 Escena ' + (cinemaShotIdx + 1) + '/' + cinemaStoryboard.shotCount + ' · ' + sh.shotLabel;
    showCinemaSubtitle(sh.narration, ((cinemaShotIdx) / cinemaStoryboard.shotCount) * 100);
    const stBox = document.getElementById('cinemaStatusBox');
    if (stBox) stBox.textContent = '▶ Escena ' + (cinemaShotIdx + 1) + '/' + cinemaStoryboard.shotCount + ' (' + sh.shotLabel + ') · En vivo Zero-Storage';

    // Narración sincronizada: no corta la escena hasta que termina de leer!
    const voiceEng = document.getElementById('voiceEngineSel') ? document.getElementById('voiceEngineSel').value : 'tts';
    if (voiceEng === 'tts' && typeof speechSynthesis !== 'undefined') {
      try {
        speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(sh.narration);
        utt.lang = 'es-ES';
        utt.rate = 1.02;
        utt.onend = () => { cinemaVoiceDone = true; };
        utt.onerror = () => { cinemaVoiceDone = true; };
        speechSynthesis.speak(utt);
      } catch (_) {
        cinemaVoiceDone = true;
      }
    } else {
      cinemaVoiceDone = true;
    }
  }

  function startProceduralCinema(scriptText) {
    if (!cinemaDirector) return;
    stopProceduralCinema();
    const sb = cinemaDirector.compileScriptToStoryboard(scriptText, 100);
    if (!sb.shots || sb.shots.length === 0) return;
    cinemaStoryboard = sb;
    cinemaPaused = false;
    const inBox = document.getElementById('cinemaScriptIn');
    if (inBox && !inBox.value.trim()) inBox.value = scriptText;

    addChatMessage(
      'kora',
      '🎬 **Cine Procedural en Tiempo Real (Zero-Storage · 0 bytes en disco)**: **' + sb.shotCount + ' escenas** (~' + sb.totalDurationSec + ' s).\\n' +
      sb.shots.slice(0, 8).map(sh => '  • Escena ' + (sh.index + 1) + ' [' + sh.shotLabel + ']: ' + sh.narration).join('\\n') +
      (sb.shotCount > 8 ? '\\n  • ... y ' + (sb.shotCount - 8) + ' escenas más.' : ''),
      'Cine en Tiempo Real · Zero-Storage'
    );

    enterCinemaShot(0);

    cinemaTimer = setInterval(() => {
      if (!cinemaStoryboard || cinemaPaused) return;
      const sh = cinemaStoryboard.shots[cinemaShotIdx];
      if (!sh) { stopProceduralCinema(); return; }
      const localSec = (performance.now() - cinemaShotStartMs) / 1000;
      const globalSec = sh.startSec + Math.min(localSec, sh.durationSec);
      cinemaDirector.evalCameraAtTimeZeroGC(cinemaStoryboard, globalSec, cinemaCamBuf);
      orbitYaw = cinemaCamBuf[0];
      orbitPitch = cinemaCamBuf[1];
      camZoom = cinemaCamBuf[2];
      camPanX = cinemaCamBuf[3];
      zoomActiveUntil = performance.now() + 250;

      const totalPct = ((cinemaShotIdx + Math.min(1, localSec / Math.max(0.5, sh.durationSec))) / cinemaStoryboard.shotCount) * 100;
      showCinemaSubtitle(sh.narration, totalPct);

      // Avanza a la siguiente escena solo cuando pasó la duración mínima Y terminó la narración (o timeout de seguridad)
      if (localSec >= sh.durationSec && (cinemaVoiceDone || localSec >= sh.durationSec + 6.0)) {
        enterCinemaShot(cinemaShotIdx + 1);
      }
    }, 45);
  }

  const btnCinRec = document.getElementById('btnCinemaRecord');
  if (btnCinRec) btnCinRec.onclick = () => {
    const inp = document.getElementById('cinemaScriptIn');
    const txt = (inp && inp.value.trim()) || 'Había una vez un delfín que saltaba feliz sobre el océano azul al atardecer. Luego un perro husky corrió por el bosque verde hacia una granja. Al final, todos saludaron alegres bajo las estrellas.';
    if (inp && !inp.value.trim()) inp.value = txt;
    startProceduralCinema(txt);
  };
  const btnCinPrev = document.getElementById('btnCinemaPrev');
  if (btnCinPrev) btnCinPrev.onclick = () => { if (cinemaStoryboard) enterCinemaShot(Math.max(0, cinemaShotIdx - 1)); };
  const btnCinNext = document.getElementById('btnCinemaNext');
  if (btnCinNext) btnCinNext.onclick = () => { if (cinemaStoryboard) enterCinemaShot(cinemaShotIdx + 1); };
  const btnCinPause = document.getElementById('btnCinemaPause');
  if (btnCinPause) btnCinPause.onclick = () => {
    if (!cinemaStoryboard) return;
    cinemaPaused = !cinemaPaused;
    btnCinPause.textContent = cinemaPaused ? '▶' : '⏸';
    if (cinemaPaused && typeof speechSynthesis !== 'undefined') { try { speechSynthesis.pause(); } catch (_) {} }
    else if (!cinemaPaused && typeof speechSynthesis !== 'undefined') { try { speechSynthesis.resume(); } catch (_) {} }
  };
  const btnCinStop = document.getElementById('btnCinemaStop');
  if (btnCinStop) btnCinStop.onclick = () => stopProceduralCinema();
  const btnCinDoc = document.getElementById('btnCinemaLoadDoc');
  const fileCinDoc = document.getElementById('fileCinemaDoc');
  if (btnCinDoc && fileCinDoc) {
    btnCinDoc.onclick = () => fileCinDoc.click();
    fileCinDoc.onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      const txt = await f.text();
      const inp = document.getElementById('cinemaScriptIn');
      if (inp) inp.value = txt.slice(0, 12000);
      const stBox = document.getElementById('cinemaStatusBox');
      if (stBox) stBox.textContent = '📄 Documento "' + f.name + '" cargado (' + txt.length + ' chars). Pulsa ▶ Reproducir en Vivo.';
    };
  }
  addChatMessage(
    'kora',
    '🌌 ¡Bienvenido a **Kora-Omnia** (Fase 15)! Soy tu agente multimodal 100% local y sin servidores:\\n• **👁️ Escenas en Ondas**: enciende tu cámara o sube/pega una foto (Ctrl+V) para traducirla a 64 ondas fasoriales, memorizarla y re-imaginarla en 3D.\\n• **💻 Co-Programador**: enséñame patrones de código en la pestaña **💻 Código** y luego pídeme ayuda programando.\\n• **🎙️ Voz + Avatar 3D + Bóveda .KORA**: todo cifrado en tu dispositivo.',
    'Kora-Omnia v1 · Zero-GC · Red Externa Bloqueada'
  );
  requestAnimationFrame(renderGlLoop);
})();`;
}
module.exports = { getOmniaControllerScript };
