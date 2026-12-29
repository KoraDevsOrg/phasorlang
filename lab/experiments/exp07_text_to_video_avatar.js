'use strict';

// ============================================================================
// EXP 07: TEXTO -> ESCENA 3D CONTINUA (SDF/PBR) + VOZ FORMÁNTICA ZERO-GC
//         + BARGE-IN INSTANTÁNEO + COMPRESIÓN ZERO-STORAGE vs VIDEO MP4/RAW
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark, printComparisonTable } = require('../harness');

const root = path.resolve(__dirname, '../..');
const {
  SCENE_UNIFORM_BYTES,
  compileTextToSceneGraph,
  FormantSpeechSynthZeroGC,
  emitContinuous3DSceneShader
} = require(path.join(root, 'compiler/procedural_scene_engine'));
const { buildMediaAvatarApp } = require(path.join(root, 'tools/build_media_avatar_app'));

function runExperiment7() {
  const prompts = [
    { text: 'Atardecer dorado sobre el océano con olas suaves y bruma', expectMode: 0, expectTodMin: 0.7 },
    { text: 'Montañas con nieve al amanecer y niebla en el valle', expectMode: 1, expectTodMin: 0.2 },
    { text: 'Noche en el espacio con planeta y anillos luminosos', expectMode: 2, expectTodMin: 0.0 },
    { text: 'Avatar futurista hablando con calma sobre física cuántica y energía limpia', expectMode: 3, expectTodMin: 0.0 }
  ];

  const sceneVec = new Float32Array(32);
  const phonemeBuf = new Float32Array(256 * 6);
  let semanticMatches = 0;
  let avatarPhonemes = 0;
  let avatarTotalBytes = 0;

  for (const p of prompts) {
    const res = compileTextToSceneGraph(p.text, sceneVec, phonemeBuf, 256);
    if (res.sceneMode === p.expectMode && res.timeOfDay >= p.expectTodMin && res.phonemeCount > 5) {
      semanticMatches++;
    }
    if (p.expectMode === 3) {
      avatarPhonemes = res.phonemeCount;
      avatarTotalBytes = res.totalRepresentationBytes;
    }
  }

  // 1. Comparativa Zero-Storage vs Video 1080p @ 60 FPS (10 segundos = 600 frames)
  const rawVideo10sBytes = 1920 * 1080 * 4 * 600; // 4.97 GB sin comprimir
  const h264Video10sBytes = 18750000;             // 18.75 MB (15 Mbps H.264)
  const ratioVsH264 = Math.round(h264Video10sBytes / Math.max(1, avatarTotalBytes));
  const ratioVsRaw = Math.round(rawVideo10sBytes / Math.max(1, avatarTotalBytes));

  // 2. Benchmark de Síntesis de Voz Formántica Zero-GC a 44.1 kHz (bloques de 512 muestras = 11.61 ms audio)
  const BLOCK_LEN = 512;
  const pcmOut = new Float32Array(BLOCK_LEN);
  const synth = new FormantSpeechSynthZeroGC(44100);
  synth.reset();

  // Validar que produce audio real acotado [-1, 1], sin NaN, y que Barge-In silencia en 0 ms
  synth.synthesizeBlockZeroGC(pcmOut, BLOCK_LEN, phonemeBuf, avatarPhonemes, 148.0, 9.2);
  let maxAmp = 0, hasNaN = false;
  for (let i = 0; i < BLOCK_LEN; i++) {
    if (Number.isNaN(pcmOut[i])) hasNaN = true;
    const a = Math.abs(pcmOut[i]);
    if (a > maxAmp) maxAmp = a;
  }
  const audioSignalValid = !hasNaN && maxAmp > 0.01 && maxAmp <= 1.0 && synth.curViseme[0] > 0.0;

  // Probar Barge-In (interrupción instantánea -> bloque siguiente 100% silencio = 0.0)
  synth.bargeInStop();
  synth.synthesizeBlockZeroGC(pcmOut, BLOCK_LEN, phonemeBuf, avatarPhonemes, 148.0, 9.2);
  let bargeInSilent = true;
  for (let i = 0; i < BLOCK_LEN; i++) if (pcmOut[i] !== 0.0) bargeInSilent = false;

  // Benchmark sostenido Zero-GC
  const benchAudio = runBenchmark({
    name: 'Formant Speech Synth 44.1kHz (512 samples)',
    warmup: 1500,
    iterations: 3000,
    batchSize: 50,
    fn: () => {
      synth.timeSec = 0.25;
      synth.active = true;
      synth.synthesizeBlockZeroGC(pcmOut, BLOCK_LEN, phonemeBuf, avatarPhonemes, 148.0, 9.2);
    },
    opsPerIter: BLOCK_LEN * 15
  });

  const blockBudgetUs = (BLOCK_LEN / 44100) * 1e6; // 11,610 µs
  const realTimeFactor = Number((blockBudgetUs / benchAudio.latencyUs.p50).toFixed(1));

  // 3. Validar Shader 3D Raymarching SDF+PBR y construir App Standalone
  const glsl3d = emitContinuous3DSceneShader();
  const shader3dValid = glsl3d.includes('renderOcean') && glsl3d.includes('renderMountains') && glsl3d.includes('renderCosmos') && glsl3d.includes('renderAvatar');
  const appPath = path.join(root, 'dist/phasor_text_to_video_avatar.html');
  const built = buildMediaAvatarApp(appPath);
  const appValid = fs.existsSync(appPath) && built.byteLength > 15000 && built.byteLength < 60000;

  const report = {
    experiment: 'exp07_text_to_video_avatar',
    timestamp: new Date().toISOString(),
    semanticCompiler: {
      promptsTested: prompts.length,
      semanticMatches,
      sceneUniformBytes: SCENE_UNIFORM_BYTES,
      avatarTotalBytes
    },
    zeroStorageComparison: {
      phasorRepresentationBytes: avatarTotalBytes,
      h26410sBytes: h264Video10sBytes,
      raw1080p60_10sBytes: rawVideo10sBytes,
      compressionRatioVsH264: ratioVsH264,
      compressionRatioVsRaw: ratioVsRaw
    },
    formantAudioSynth: {
      blockSamples: BLOCK_LEN,
      p50Us: benchAudio.latencyUs.p50,
      heapBytesPerBlock: benchAudio.memory.heapBytesPerIter,
      realTimeSpeedFactor: realTimeFactor,
      audioSignalValid,
      bargeInInstantSilence: bargeInSilent
    },
    shader3dBytes: Buffer.byteLength(glsl3d, 'utf8'),
    standaloneAppBytes: built.byteLength,
    gates: {
      allSemanticPromptsMatched: semanticMatches === prompts.length,
      zeroStorageOver20000xVsH264: ratioVsH264 >= 20000,
      formantAudioValidAndBargeInInstant: audioSignalValid && bargeInSilent,
      formantAudioZeroGc: benchAudio.memory.heapBytesPerIter <= 1.0,
      formantAudioOver50xRealTime: realTimeFactor >= 50,
      shader3dAndStandaloneAppValid: shader3dValid && appValid
    }
  };

  printComparisonTable('EXP 07: TEXTO -> VIDEO 3D SDF/PBR + AVATAR + VOZ FORMÁNTICA ZERO-STORAGE', [
    {
      label: '[Phasor] Escena 3D + Guion Voz',
      p50: `${benchAudio.latencyUs.p50.toFixed(1)} µs/blk`,
      heapPerIter: `${benchAudio.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `Peso=${avatarTotalBytes}B (${ratioVsH264.toLocaleString()}x↓ vs H.264) | Audio=${realTimeFactor}x real-time`
    },
    {
      label: '[Ref] Video H.264 1080p60 (10s)',
      p50: `11,610 µs bud`,
      heapPerIter: `Decode Buf`,
      extra: `Peso=18.75 MB (Raw RGBA = 4.97 GB)`
    }
  ]);
  console.log(`  Compilador Semántico: ${semanticMatches}/${prompts.length} escenas correctas | Shader 3D GLSL=${report.shader3dBytes} B`);
  console.log(`  Audio + Barge-In    : Válido=${audioSignalValid} | Barge-In silencio 0ms=${bargeInSilent} | App=${(built.byteLength / 1024).toFixed(1)} KB`);
  console.log(`  Gates               :`, JSON.stringify(report.gates));

  return report;
}

if (require.main === module) {
  runExperiment7();
}

module.exports = { runExperiment7 };
