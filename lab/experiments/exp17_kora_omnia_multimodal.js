'use strict';

// ============================================================================
// EXP 17: KORA-OMNIA — AGENTE MULTIMODAL SOBERANO (FASE 15)
// Verifica científicamente la fusión integral Zero-GC:
//   1. Cámara/Imagen -> Ondas Fasoriales 64-D (256 B) + Reconocimiento Zero-GC
//   2. Traducción de Ondas Visuales -> Vector Continuo 3D GPU (uState[32])
//   3. Co-Programador Evolutivo: aprende nuevas lecciones de código y las recupera
//   4. Bóveda Cifrada Post-Cuántica `.KORA` (ChaCha20-256 + MAC): confidencialidad + tamper detect
//   5. Compilación limpia (0 fugas CommonJS) de `dist/kora_omnia_agent.html`
// ============================================================================

const fs = require('fs');
const { runBenchmark } = require('../harness');
const {
  PhasorSceneMemoryBank,
  PhasorCodeTeacherBank,
  exportKoraVaultBinary,
  importKoraVaultBinary
} = require('../../compiler/kora_omnia_core');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');

function makeSynthSceneRgba(w, h, kind, noiseAmp = 0) {
  const rgba = new Uint8Array(w * h * 4);
  let s = 12345;
  const rnd = () => { s = (s * 1664525 + 1013904223) | 0; return ((s >>> 0) / 4294967296 - 0.5) * 2; };
  for (let y = 0; y < h; y++) {
    const ny = y / (h - 1);
    for (let x = 0; x < w; x++) {
      const nx = x / (w - 1);
      let r = 0, g = 0, b = 0;
      if (kind === 'sunset_ocean') {
        if (ny < 0.45) { r = 45 + ny * 380; g = 60 + ny * 210; b = 150 - ny * 110; }
        else if (ny < 0.60) { r = 245; g = 155; b = 55; }
        else { r = 18; g = 75 + Math.sin(nx * 18) * 12; b = 145; }
      } else if (kind === 'night_cosmos') {
        r = 8 + Math.sin(nx * 6) * 6;
        g = 12 + ny * 18;
        b = 32 + ny * 26;
        if (((x * 37 + y * 91) & 127) === 0) { r = 230; g = 240; b = 255; }
      } else {
        // golden_desert
        if (ny < 0.45) { r = 90; g = 175; b = 240; }
        else { r = 218 + Math.sin(nx * 9 + ny * 6) * 18; g = 165; b = 82; }
      }
      if (noiseAmp > 0) {
        const n = rnd() * noiseAmp;
        r += n; g += n; b += n;
      }
      const p = (y * w + x) << 2;
      rgba[p] = Math.max(0, Math.min(255, Math.round(r)));
      rgba[p + 1] = Math.max(0, Math.min(255, Math.round(g)));
      rgba[p + 2] = Math.max(0, Math.min(255, Math.round(b)));
      rgba[p + 3] = 255;
    }
  }
  return rgba;
}

function runExperiment17() {
  console.log('\n==============================================================================================');
  console.log('  EXP 17: KORA-OMNIA — ONDAS VISUALES (CÁMARA), CO-PROGRAMADOR Y BÓVEDA CIFRADA .KORA');
  console.log('==============================================================================================');

  const W = 160, H = 84;
  const imgSunset = makeSynthSceneRgba(W, H, 'sunset_ocean', 0);
  const imgCosmos = makeSynthSceneRgba(W, H, 'night_cosmos', 0);
  const imgDesert = makeSynthSceneRgba(W, H, 'golden_desert', 0);
  const imgSunsetNoisy = makeSynthSceneRgba(W, H, 'sunset_ocean', 18);

  // 1. Memorizar escenas como Ondas Fasoriales 64-D (256 B) y reconocer con ruido
  const sceneBank = new PhasorSceneMemoryBank();
  const sSunset = sceneBank.memorizeFromRgba('Atardecer Marino', imgSunset, W, H, 'sol y olas');
  const sCosmos = sceneBank.memorizeFromRgba('Cosmos Nocturno', imgCosmos, W, H, 'estrellas');
  sceneBank.memorizeFromRgba('Desierto Dorado', imgDesert, W, H, 'dunas');

  const recIdx = sceneBank.recognizeRgbaZeroGC(imgSunsetNoisy, W, H);
  const recSim = sceneBank._lastBestSim;
  const recognizedCorrect = recIdx === 0 && recSim >= 0.94;

  // Benchmark Zero-GC (30 fotogramas de cámara por iteración)
  const sink = new Int32Array(1);
  const FRAMES = 20;
  const benchVision = runBenchmark({
    name: 'VisualWave Encode+Recognize (Zero-GC)',
    fn: () => {
      let acc = 0;
      for (let f = 0; f < FRAMES; f++) acc += sceneBank.recognizeRgbaZeroGC(imgSunsetNoisy, W, H);
      sink[0] = acc;
    },
    warmup: 120,
    iterations: 400
  });
  const visP50Us = benchVision.latencyUs.p50 / FRAMES;
  const visHeapB = benchVision.memory.heapBytesPerIter / FRAMES;

  // 2. Verificar traducción Ondas Visuales -> Vector 3D GPU (uState[32])
  const cosmosNightOk = sCosmos.scene32[0] === 4 && sCosmos.scene32[2] > 0.8 && sCosmos.scene32[29] > 0.8;
  const sunsetOceanOk = sSunset.scene32[0] === 0 && sSunset.scene32[13] > 0.6;

  // 3. Co-Programador Evolutivo: enseñar código nuevo y recuperarlo al instante
  const codeBank = new PhasorCodeTeacherBank(true);
  codeBank.teachLesson({
    title: 'Controlador PID Motor Robot Zero-GC',
    lang: 'phasor',
    tags: 'pid, motor, robot, control, pwm, brazo',
    explanation: 'Control proporcional-derivativo sin asignaciones para actuadores.',
    code: 'fn pid_step(err, derr) { return err * 1.4 + derr * 0.25 }'
  });
  const hitPid = codeBank.searchLessons('ayudame a programar un controlador pid para motor de robot', 1);
  const hitSoa = codeBank.searchLessons('como hago un bucle zero-gc soa en phasor', 1);
  const codeTeacherExact =
    hitPid.length > 0 && hitPid[0].lesson.title.includes('PID') &&
    hitSoa.length > 0 && hitSoa[0].lesson.title.includes('Zero-GC');

  // 4. Bóveda Cifrada Post-Cuántica `.KORA` (ChaCha20-256 + MAC 128-bit)
  const secretPass = 'KoraDevs-2026-Clave-Soberana';
  const vaultBin = exportKoraVaultBinary(sceneBank, codeBank, ['Recuerdo secreto familiar'], secretPass);
  const vaultStr = Buffer.from(vaultBin).toString('utf8');
  const confidential = !vaultStr.includes('Atardecer Marino') && !vaultStr.includes('Recuerdo secreto');

  const restored = importKoraVaultBinary(vaultBin, secretPass);
  const restoredExact =
    restored.scenes.length === 3 &&
    restored.scenes[0].name === 'Atardecer Marino' &&
    restored.codeLessons.length === codeBank.lessons.length;

  let wrongKeyBlocked = false;
  try { importKoraVaultBinary(vaultBin, 'clave-equivocada'); } catch (_) { wrongKeyBlocked = true; }

  let tamperBlocked = false;
  const tampered = new Uint8Array(vaultBin);
  tampered[tampered.length - 5] ^= 0xFF;
  try { importKoraVaultBinary(tampered, secretPass); } catch (_) { tamperBlocked = true; }

  // 5. Compilar y validar sintaxis + 0 fugas CommonJS de `dist/kora_omnia_agent.html`
  const appBuilt = buildKoraOmniaApp();
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(');
  }

  console.log(`  [Ondas Vis] Cámara -> 64 Ondas (256B)| p50: ${visP50Us.toFixed(1).padStart(6)} µs | Heap/f: ${visHeapB.toFixed(1).padStart(5)} B | RecSim=${(recSim * 100).toFixed(1)}% (Exact=${recognizedCorrect})`);
  console.log(`  [Re-Imag3D] Ondas -> Vector 3D GPU   | SunsetOcean=${sunsetOceanOk} | CosmosNoche=${cosmosNightOk}`);
  console.log(`  [Código]    Maestro Programación     | ${codeBank.lessons.length} lecciones | PID+ZeroGC Rank#1=${codeTeacherExact}`);
  console.log(`  [Bóveda]    .KORA ChaCha20-256 + MAC | ${(vaultBin.length / 1024).toFixed(2)} KB | Confid=${confidential} | WrongKey=${wrongKeyBlocked} | Tamper=${tamperBlocked}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    visualWavesEncodeAndRecognizeZeroGc: recognizedCorrect && visHeapB <= 1.0 && visP50Us < 400,
    visualWavesTo3DSceneVectorValid: cosmosNightOk && sunsetOceanOk,
    codeTeacherLearnsAndRetrievesExact: codeTeacherExact,
    koraVaultPqcEncryptedAndTamperProof: confidential && restoredExact && wrongKeyBlocked && tamperBlocked,
    standaloneOmniaAppValidNoCommonJsLeak: appValid && appBuilt.bytes > 120000
  };

  console.log(`  App Kora-Omnia       : dist/kora_omnia_agent.html (${(appBuilt.bytes / 1024).toFixed(1)} KB, JS válido=${appValid})`);
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    visualWaves: { p50Us: Number(visP50Us.toFixed(2)), heapB: Number(visHeapB.toFixed(2)), recognitionSim: Number(recSim.toFixed(4)) },
    codeLessonsCount: codeBank.lessons.length,
    vaultBytes: vaultBin.length,
    appBytes: appBuilt.bytes,
    gates
  };
}

if (require.main === module) {
  const res = runExperiment17();
  if (!Object.values(res.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment17 };
