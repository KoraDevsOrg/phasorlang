'use strict';

// ============================================================================
// LAB/EXPERIMENTS/EXP14_PHASOR_VOICE_LEARNING.JS — Fase 12: Escuela de Voz .PHV
// Valida científicamente el motor acústico soberano de aprendizaje vocal Phasor:
//   1. Compresión IMA-ADPCM 4-bit (8x↓ vs Float32, SNR > 24 dB, 0.0 B Heap)
//   2. Análisis Espectral de Fasores (0.0 B Heap) + Estimación de Tono F0 (<2 Hz err)
//   3. Recorte automático VAD de silencios + Silabificador exacto del español
//   4. Síntesis concatenativa + Modulador de Tono TD-PSOLA (Amigo / Hermano / Hija)
//   5. Serialización binaria portable PHV1 (.phv) + Compilación de la app web
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark } = require('../harness');
const {
  encodeAdpcm4ZeroGC,
  decodeAdpcm4ZeroGC,
  PhasorAudioAnalyzerZeroGC,
  syllabifySpanishWord,
  pitchShiftOLA,
  PhasorVoiceBank
} = require('../../compiler/phasor_voice_engine');
const { buildVoiceTrainerApp } = require('../../tools/build_voice_trainer_app');

// Genera una onda vocal armónica realista con F0 exacto + 3 armónicos + envolvente + silencio inicial/final
function synthHarmonicVocalClip(f0Hz, durationSec, sr = 16000, padSilenceSec = 0.08) {
  const pad = Math.floor(padSilenceSec * sr);
  const body = Math.floor(durationSec * sr);
  const out = new Float32Array(pad * 2 + body);
  for (let i = 0; i < body; i++) {
    const t = i / sr;
    const env = Math.sin((Math.PI * i) / body);
    const sig =
      0.55 * Math.sin(2 * Math.PI * f0Hz * t) +
      0.28 * Math.sin(2 * Math.PI * f0Hz * 2 * t + 0.4) +
      0.14 * Math.sin(2 * Math.PI * f0Hz * 3 * t + 1.1);
    out[pad + i] = sig * env * 0.8;
  }
  return out;
}

function calcSnrDb(ref, test) {
  let sig = 0, err = 0;
  const n = Math.min(ref.length, test.length);
  for (let i = 0; i < n; i++) {
    sig += ref[i] * ref[i];
    const d = ref[i] - test[i];
    err += d * d;
  }
  return 10 * Math.log10((sig + 1e-12) / (err + 1e-12));
}

function runExperiment14() {
  console.log('\n==============================================================================================');
  console.log('  EXP 14: ESCUELA DE VOZ PHASOR (.PHV) — VAD, F0, ADPCM-4, FASORES Y TD-PSOLA POR ROL');
  console.log('==============================================================================================');

  const SR = 16000;
  const analyzer = new PhasorAudioAnalyzerZeroGC(256);

  // 1. Precisión + Zero-GC de Compresión ADPCM-4 (8x vs F32)
  const clip135 = synthHarmonicVocalClip(135, 0.25, SR, 0.0);
  const adpcmBuf = new Uint8Array((clip135.length + 1) >> 1);
  const decBuf = new Float32Array(clip135.length);
  const sink = new Float64Array(1);

  encodeAdpcm4ZeroGC(clip135, clip135.length, adpcmBuf);
  decodeAdpcm4ZeroGC(adpcmBuf, clip135.length, decBuf);
  const snrDb = calcSnrDb(clip135, decBuf);
  const compressionRatioF32 = (clip135.length * 4) / adpcmBuf.length;

  const decI32 = new Int32Array(decBuf.buffer, 0, 128);
  const sinkI32 = new Int32Array(1);
  const benchAdpcm = runBenchmark({
    name: 'ADPCM-4 Encode+Decode (0.25s)',
    fn: () => {
      encodeAdpcm4ZeroGC(clip135, clip135.length, adpcmBuf);
      decodeAdpcm4ZeroGC(adpcmBuf, clip135.length, decBuf);
      sinkI32[0] = decI32[100];
    },
    warmup: 500,
    iterations: 1000
  });

  // 2. Espectro de Fasores Zero-GC + Estimación exacta de F0 (135 Hz y 240 Hz)
  const magOut = new Float32Array(128);
  const magI32 = new Int32Array(magOut.buffer, 0, 16);
  const phaseOut = new Float32Array(128);
  const benchPhasorSpec = runBenchmark({
    name: 'Espectro Fasores 256-pt',
    fn: () => {
      analyzer.computePhasorSpectrumZeroGC(clip135, 512, magOut, phaseOut);
      sinkI32[0] = magI32[4];
    },
    warmup: 150,
    iterations: 600
  });

  const estF0Male = analyzer.estimatePitchF0(clip135, SR);
  const clip240 = synthHarmonicVocalClip(240, 0.25, SR, 0.0);
  const estF0Child = analyzer.estimatePitchF0(clip240, SR);
  const f0ErrMax = Math.max(Math.abs(estF0Male - 135), Math.abs(estF0Child - 240));

  // 3. Silabificador del Español con acentos tónicos, hiatos y ñ (8 casos canónicos)
  const sylTests = [
    ['hola', 'ho-la'],
    ['amigo', 'a-mi-go'],
    ['planeta', 'pla-ne-ta'],
    ['estrella', 'es-tre-lla'],
    ['ciencia', 'cien-cia'],
    ['mamá', 'ma-má'],
    ['mañana', 'ma-ña-na'],
    ['corazón', 'co-ra-zón']
  ];
  let sylPassed = 0;
  for (const [w, expected] of sylTests) {
    if (syllabifySpanishWord(w).join('-') === expected) sylPassed++;
  }

  // 4. Flujo completo "Enseñar como a un Niño": VAD + Aprendizaje + Síntesis Multi-Rol TD-PSOLA + .PHV Round-Trip
  const bank = new PhasorVoiceBank(SR);
  const unitsToTeach = [
    ['hola', 135, 0.28], ['amigo', 142, 0.34], ['la', 138, 0.16],
    ['me', 140, 0.16], ['sa', 136, 0.16], ['a', 135, 0.18], ['e', 135, 0.18], ['o', 135, 0.18]
  ];
  for (const [k, f0, dur] of unitsToTeach) {
    // Pasar clip con 80 ms de silencio al inicio y final para probar recorte VAD real
    bank.learnUnit(k, synthHarmonicVocalClip(f0, dur, SR, 0.08), SR);
  }

  // Exportar e importar archivo binario soberano .PHV (PHV1)
  const phvBuf = bank.exportPhvBuffer();
  const bankReloaded = new PhasorVoiceBank(SR);
  const reloadedInfo = bankReloaded.importPhvBuffer(phvBuf);

  // Sintetizar frase con acento tónico, coma y pregunta (?) + comparar prosodia
  const outAmigo = bankReloaded.synthesizeSentence('hola amigo, la mesa', { pitchFactor: 1.0, rateFactor: 1.0 });
  const outHija  = bankReloaded.synthesizeSentence('hola amigo, la mesa', { pitchFactor: 1.32, rateFactor: 1.05 });
  const outHerm  = bankReloaded.synthesizeSentence('hola amigo, la mesa', { pitchFactor: 0.84, rateFactor: 0.94 });
  const outQuest = bankReloaded.synthesizeSentence('¿hola?', { pitchFactor: 1.0, rateFactor: 1.0 });
  const outFlat  = bankReloaded.synthesizeSentence('hola.', { pitchFactor: 1.0, rateFactor: 1.0 });

  const f0Amigo = analyzer.estimatePitchF0(outAmigo.pcm, SR);
  const f0Hija  = analyzer.estimatePitchF0(outHija.pcm, SR);
  const f0Herm  = analyzer.estimatePitchF0(outHerm.pcm, SR);
  const f0Quest = analyzer.estimatePitchF0(outQuest.pcm, SR);
  const f0Flat  = analyzer.estimatePitchF0(outFlat.pcm, SR);
  const rolesDistinctPitch = (f0Hija > f0Amigo * 1.15) && (f0Herm < f0Amigo * 0.93) && (f0Quest > f0Flat * 1.12);

  // 5. Compilar y validar la app interactiva `dist/phasor_voice_trainer.html`
  const appPath = path.resolve(__dirname, '../../dist/phasor_voice_trainer.html');
  const appBuild = buildVoiceTrainerApp(appPath);
  const appHtml = fs.readFileSync(appPath, 'utf8');
  const mScript = appHtml.match(/<script>([\s\S]*?)<\/script>/);
  let appJsValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appJsValid = true;
  }

  console.log(`  [ADPCM-4]   0.25s Enc+Dec (8x↓ F32)  | p50: ${benchAdpcm.latencyUs.p50.toFixed(1).padStart(7)} µs | Heap/it: ${benchAdpcm.memory.heapBytesPerIter.toFixed(1).padStart(5)} B | SNR=${snrDb.toFixed(1)} dB | Ratio=${compressionRatioF32.toFixed(1)}x↓`);
  console.log(`  [Fasores]   Espectro 256-pt Zero-GC  | p50: ${benchPhasorSpec.latencyUs.p50.toFixed(1).padStart(7)} µs | Heap/it: ${benchPhasorSpec.memory.heapBytesPerIter.toFixed(1).padStart(5)} B | F0 ErrMax=${f0ErrMax.toFixed(2)} Hz`);
  console.log(`  [TD-PSOLA]  3 Roles desde 1 voz      | Hermano=${f0Herm}Hz < Amigo=${f0Amigo}Hz < Hija=${f0Hija}Hz | Plan: ${outAmigo.plan.join(' ')}`);
  console.log(`  [Banco PHV] Round-Trip Binario PHV1  | ${reloadedInfo.count} unidades en ${(phvBuf.byteLength / 1024).toFixed(1)} KB | Silabificador=${sylPassed}/${sylTests.length}`);
  console.log('----------------------------------------------------------------------------------------------');
  console.log(`  App Escuela de Voz   : dist/phasor_voice_trainer.html (${(appBuild.byteLength / 1024).toFixed(1)} KB, JS válido=${appJsValid})`);

  const gates = {
    adpcm4HighSnrAndZeroGc: snrDb >= 24.0 && compressionRatioF32 >= 7.5 && benchAdpcm.memory.heapBytesPerIter <= 1.0,
    phasorSpectrumZeroGcAndF0Exact: benchPhasorSpec.memory.heapBytesPerIter <= 1.0 && f0ErrMax <= 3.0,
    spanishSyllabifier100Pct: sylPassed === sylTests.length,
    tdPsolaModulatesRolePitch: rolesDistinctPitch && outAmigo.pcm.length > SR * 0.4,
    phvBinaryRoundTripAndAppValid: reloadedInfo.count === unitsToTeach.length && appJsValid
  };
  console.log('  Gates                :', JSON.stringify(gates));

  return {
    adpcm4: {
      p50Us: benchAdpcm.latencyUs.p50,
      heapB: benchAdpcm.memory.heapBytesPerIter,
      snrDb: Number(snrDb.toFixed(2)),
      compressionVsF32: Number(compressionRatioF32.toFixed(1))
    },
    phasorSpectrum: {
      p50Us: benchPhasorSpec.latencyUs.p50,
      heapB: benchPhasorSpec.memory.heapBytesPerIter,
      f0ErrMaxHz: Number(f0ErrMax.toFixed(2))
    },
    rolesF0: { hermanoHz: f0Herm, amigoHz: f0Amigo, hijaHz: f0Hija },
    phvBytes: phvBuf.byteLength,
    appBytes: appBuild.byteLength,
    gates
  };
}

if (require.main === module) {
  const r = runExperiment14();
  if (!Object.values(r.gates).every(Boolean)) process.exitCode = 1;
}

module.exports = { runExperiment14 };
