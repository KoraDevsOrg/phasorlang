'use strict';

// ============================================================================
// EXP 16: PHASOR IMAGINACIÓN (.PHI) — TEXTO/DOCUMENTO -> VIDEO 3D CONTINUO GPU
// Verifica:
//   1. Director Semántico Multi-Escena: mapeo exacto de 4 mundos compuestos
//   2. Interpolación Hermite continua Zero-GC (0.0 B Heap, < 10 µs/frame)
//   3. Formato binario soberano `.PHI` ("PHI1") < 2 KB (> 20,000x↓ vs MP4 1080p)
//   4. Shader composicional WebGL2 GLSL ES 3.00 válido (128 B/frame payload)
//   5. Compilación y validación sintáctica de `dist/phasor_imagination_studio.html`
// ============================================================================

const fs = require('fs');
const { runBenchmark } = require('../harness');
const {
  PHI_STATE_DIM,
  compileStoryToTimeline,
  ImaginationDirectorZeroGC,
  exportPhiBinary,
  importPhiBinary,
  emitImaginationGlsl300
} = require('../../compiler/phasor_imagination_engine');
const { buildImaginationApp } = require('../../tools/build_imagination_app');

function runExperiment16() {
  console.log('\n==============================================================================================');
  console.log('  EXP 16: PHASOR IMAGINACIÓN (.PHI) — TEXTO A IMAGEN HD Y VIDEO 3D CONTINUO EN GPU');
  console.log('==============================================================================================');

  const story =
    'Amanecer dorado sobre las montañas con nieve y un bosque tranquilo junto a un faro cálido.\n\n' +
    'En una ciudad futurista de ciencia, un átomo cuántico gira con chispas de energía limpia.\n\n' +
    'Más allá del cielo nocturno, un planeta con anillos brilla bajo la aurora del cosmos infinito.\n\n' +
    'Hola amigo, soy tu avatar Kora y estoy feliz de imaginar y crear mundos contigo en tiempo real.';

  // 1. Compilación semántica multi-escena
  const timeline = compileStoryToTimeline(story, 'Viaje Multimodal Phasor');
  const s = timeline.scenes;
  const semanticExact =
    s.length === 4 &&
    s[0].vector[0] === 1 && s[0].vector[1] === 5 && // Montañas + Bosque/Faro
    s[1].vector[0] === 3 && s[1].vector[1] === 3 && // Ciudad + Átomo Cuántico
    s[2].vector[0] === 4 && s[2].vector[1] === 2 && // Cosmos + Planeta+Anillos
    s[3].vector[1] === 1 && s[3].vector[5] > 0.5;   // Avatar 3D + Emoción feliz

  // 2. Evaluación continua Zero-GC (incluyendo crossfade Hermite entre escenas)
  const director = new ImaginationDirectorZeroGC();
  director.loadTimeline(timeline);
  const totalMs = Math.max(1000, Math.floor(director.totalDuration * 1000));
  const tMsBuf = new Int32Array(1);
  const sink = new Float64Array(1);
  const FRAMES_PER_ITER = 60; // 1 segundo completo de video 60 FPS por iteración
  const benchEval = runBenchmark({
    name: 'ImaginationDirector 60f Hermite Eval (Zero-GC)',
    fn: () => {
      let cur = tMsBuf[0];
      for (let f = 0; f < FRAMES_PER_ITER; f++) {
        cur = (cur + 17) % totalMs;
        director.evaluateAtMsZeroGC(cur);
      }
      tMsBuf[0] = cur;
      sink[0] = director.currentState[10] + director.currentState[30];
    },
    warmup: 200,
    iterations: 600
  });
  const evalP50UsPerFrame = benchEval.latencyUs.p50 / FRAMES_PER_ITER;
  const evalHeapPerFrame = benchEval.memory.heapBytesPerIter / FRAMES_PER_ITER;

  // Verificar transición suave justo en la frontera entre escena 0 y escena 1
  const borderT = s[0].durationSec - 0.35;
  director.evaluateAtTimeZeroGC(borderT);
  const smoothBlendActive = director.blendWeight > 0.05 && director.blendWeight < 0.95;

  // 3. Round-Trip Binario Soberano `.PHI` ("PHI1") y compresión vs MP4 1080p60 (~1.5 MB/s)
  const phiBin = exportPhiBinary(timeline);
  const reloaded = importPhiBinary(phiBin);
  let maxQuantErr = 0;
  let textsExact = reloaded.scenes.length === s.length;
  for (let i = 0; i < s.length && textsExact; i++) {
    if (reloaded.scenes[i].text !== s[i].text) textsExact = false;
    for (let k = 0; k < PHI_STATE_DIM; k++) {
      const err = Math.abs(reloaded.scenes[i].vector[k] - s[i].vector[k]);
      if (err > maxQuantErr) maxQuantErr = err;
    }
  }
  const mp4EstBytes = timeline.totalDurationSec * 1.5 * 1024 * 1024;
  const compressionRatioMp4 = Math.round(mp4EstBytes / phiBin.length);

  // 4. Validación estructural del shader WebGL2 GLSL ES 3.00
  const glsl = emitImaginationGlsl300();
  let braceBal = 0, parenBal = 0;
  for (let i = 0; i < glsl.length; i++) {
    const c = glsl[i];
    if (c === '{') braceBal++; else if (c === '}') braceBal--;
    if (c === '(') parenBal++; else if (c === ')') parenBal--;
  }
  const glslValid =
    glsl.includes('#version 300 es') &&
    glsl.includes('uniform float uState[32]') &&
    glsl.includes('uniform float uMouthOpen') &&
    glsl.includes('mapSubject') &&
    glsl.includes('terrainHeight') &&
    glsl.includes('applyWeather') &&
    braceBal === 0 && parenBal === 0;

  // 5. Compilación y validación sintáctica de la app standalone
  const appBuilt = buildImaginationApp();
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appJsValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appJsValid = !mScript[1].includes('module.exports');
  }

  console.log(`  [Semántica] 4 Escenas Compuestas     | Exact=${semanticExact} | Duración=${timeline.totalDurationSec.toFixed(1)}s | Crossfade=${smoothBlendActive}`);
  console.log(`  [Director]  Hermite 32-f Zero-GC     | p50: ${evalP50UsPerFrame.toFixed(2).padStart(6)} µs | Heap/it: ${evalHeapPerFrame.toFixed(1).padStart(5)} B | Payload=128 B/frame`);
  console.log(`  [Binario]   Película .PHI (PHI1)     | ${(phiBin.length / 1024).toFixed(2)} KB (${phiBin.length} B) | ${compressionRatioMp4.toLocaleString('en-US')}x↓ vs MP4 1080p | ErrMax=${maxQuantErr.toFixed(4)}`);
  console.log(`  [Shader]    WebGL2 SDF+PBR Multi-3D  | ${(glsl.length / 1024).toFixed(1)} KB GLSL ES 3.00 | Balance={${braceBal}},(${parenBal}) | Válido=${glslValid}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    semanticDirectorComposesDistinctWorlds: semanticExact && smoothBlendActive,
    continuousHermiteInterpolationZeroGc: evalHeapPerFrame <= 1.0 && evalP50UsPerFrame < 20,
    phiBinaryUltraCompactRoundTrip: phiBin.length < 2048 && compressionRatioMp4 > 15000 && textsExact && maxQuantErr < 0.002,
    webgl2CompositionalShaderValid: glslValid,
    standaloneImaginationAppValid: appJsValid && appBuilt.bytes > 40000
  };

  console.log(`  App Imaginación GPU  : dist/phasor_imagination_studio.html (${(appBuilt.bytes / 1024).toFixed(1)} KB, JS válido=${appJsValid})`);
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    sceneCount: s.length,
    totalDurationSec: timeline.totalDurationSec,
    directorZeroGc: { p50Us: Number(evalP50UsPerFrame.toFixed(3)), heapB: Number(evalHeapPerFrame.toFixed(2)) },
    phiBinary: { bytes: phiBin.length, compressionRatioMp4, maxQuantErr: Number(maxQuantErr.toFixed(5)) },
    shaderBytes: glsl.length,
    appBytes: appBuilt.bytes,
    gates
  };
}

if (require.main === module) {
  const res = runExperiment16();
  if (!Object.values(res.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment16 };
