'use strict';

// ============================================================================
// EXP 15: OCR LOCAL SOBERANO PHASOR (.PHO) — CUBO 3D + FWHT 2D + SAUVOLA ZERO-GC
// Verifica:
//   1. Precisión >= 98% en texto multilínea en español con acentos (áéíóúñ¿¡) y números
//   2. Robustez bajo sombra diagonal 42% + ruido fotográfico (Sauvola O(1)) y modo oscuro
//   3. Inferencia Zero-GC (0.0 B Heap) en extractor 2D FWHT + Cubo 3D (8x4x4) + SoA
//   4. Round-Trip binario `.PHO` ("PHO1") < 50 KB (>500x más liviano que Tesseract 25 MB)
//   5. Compilación y validación sintáctica de `dist/phasor_ocr_studio.html` (0 servidores)
// ============================================================================

const fs = require('fs');
const { runBenchmark } = require('../harness');
const {
  PhasorOcrEngine,
  renderVectorTextToGray,
  computeCharAccuracy
} = require('../../compiler/phasor_ocr_engine');
const { buildOcrApp } = require('../../tools/build_ocr_app');

function runExperiment15() {
  console.log('\n==============================================================================================');
  console.log('  EXP 15: OCR LOCAL SOBERANO PHASOR (.PHO) — CUBO 3D + 2D FWHT + SAUVOLA ZERO-GC');
  console.log('==============================================================================================');

  const tTrain0 = process.hrtime.bigint();
  const engine = new PhasorOcrEngine();
  const protoCount = engine.trainSovereignVectorBank();
  const trainMs = Number(process.hrtime.bigint() - tTrain0) / 1e6;

  const docSpanish =
    'Hola amigo, ¿cómo estás?\n' +
    'La física cuántica y el corazón.\n' +
    'PhasorLang v2: 100% local (2026).';

  // 1. Documento limpio en español con acentos, ñ, signos y números
  const imgClean = renderVectorTextToGray(docSpanish, { fontSize: 30, strokeWidth: 2.5 });
  const resClean = engine.recognizeImage(imgClean.gray, imgClean.width, imgClean.height, { isGray: true });
  const accClean = computeCharAccuracy(docSpanish, resClean.text);

  // 2. Documento degradado con gradiente de sombra 42% + ruido fotográfico
  const imgNoisy = renderVectorTextToGray(docSpanish, {
    fontSize: 26, strokeWidth: 2.2, shadowGradient: 0.42, noiseStd: 14, seed: 4242
  });
  const resNoisy = engine.recognizeImage(imgNoisy.gray, imgNoisy.width, imgNoisy.height, { isGray: true });
  const accNoisy = computeCharAccuracy(docSpanish, resNoisy.text);

  // 3. Captura en Modo Oscuro (texto claro sobre fondo oscuro -> autodetección)
  const darkGray = new Uint8Array(imgClean.gray.length);
  for (let i = 0; i < darkGray.length; i++) darkGray[i] = 255 - imgClean.gray[i];
  const resDark = engine.recognizeImage(darkGray, imgClean.width, imgClean.height, { isGray: true });
  const accDark = computeCharAccuracy(docSpanish, resDark.text);

  // 4. Medición estricta Zero-GC en el núcleo de inferencia por glifo (2D FWHT + Fasores + Cubo 3D + SoA)
  const bSample = engine.preprocessor.binarizeZeroGC(imgClean.gray, imgClean.width, imgClean.height, true, true);
  const firstBox = resClean.boxes[0];
  let sinkIdx = 0;
  const benchGlyph = runBenchmark({
    name: 'OCR Glyph 2D-FWHT + Cube3D (Zero-GC)',
    fn: () => {
      sinkIdx = engine.classifyGlyphZeroGC(
        bSample.bin, imgClean.width,
        firstBox.x0, firstBox.y0, firstBox.x1, firstBox.y1,
        firstBox.lineY0, firstBox.lineH
      );
    },
    warmup: 100,
    iterations: 800
  });

  // 5. Exportación / Importación Binaria Soberana `.PHO` (Int8)
  const phoBin = engine.exportPhoBinary();
  const engine2 = new PhasorOcrEngine();
  const importedCount = engine2.importPhoBinary(phoBin);
  const resReload = engine2.recognizeImage(imgClean.gray, imgClean.width, imgClean.height, { isGray: true });
  const accReload = computeCharAccuracy(docSpanish, resReload.text);
  const sizeRatioVsTesseract = Number(((25 * 1024 * 1024) / phoBin.length).toFixed(0));

  // 6. Compilación y validación sintáctica de la app autónoma file://
  const appBuilt = buildOcrApp();
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  let jsValid = false;
  if (scriptMatch) {
    new Function(scriptMatch[1]);
    jsValid = true;
  }

  console.log(`  [Limpio ES] Multilínea + áéíóúñ¿¡    | Acc: ${(accClean * 100).toFixed(2).padStart(6)}% | ${resClean.elapsedMs.toFixed(1).padStart(5)} ms | ${resClean.charCount} glifos`);
  console.log(`  [Sombra+R]  42% Sombra + Ruido Foto  | Acc: ${(accNoisy * 100).toFixed(2).padStart(6)}% | ${resNoisy.elapsedMs.toFixed(1).padStart(5)} ms | Sauvola O(1)`);
  console.log(`  [Oscuro]    Autodetección Dark Mode  | Acc: ${(accDark * 100).toFixed(2).padStart(6)}% | darkMode=${resDark.invertedDarkMode}`);
  console.log(`  [Cubo 3D]   FWHT 2D + 8x4x4 Zero-GC  | p50: ${benchGlyph.latencyUs.p50.toFixed(1).padStart(6)} µs | Heap/it: ${benchGlyph.memory.heapBytesPerIter.toFixed(1).padStart(5)} B | sink=${sinkIdx}`);
  console.log(`  [Modelo]    Binario .PHO (PHO1 Int8) | ${(phoBin.length / 1024).toFixed(1)} KB (${importedCount} protos) | ${sizeRatioVsTesseract}x↓ vs Tesseract | Reload Acc=${(accReload * 100).toFixed(2)}%`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    cleanSpanishAccentsOver98Pct: accClean >= 0.98,
    noisyShadowAndDarkModeOver92Pct: accNoisy >= 0.92 && accDark >= 0.98 && resDark.invertedDarkMode === true,
    cube3dAndClassifierZeroGc: benchGlyph.memory.heapBytesPerIter <= 1.0 && benchGlyph.latencyUs.p50 < 500,
    phoBinaryCompactAndExactRoundTrip: phoBin.length < 50 * 1024 && importedCount === protoCount && accReload >= 0.98,
    standaloneOcrAppValid: jsValid && appBuilt.bytes > 20000
  };

  console.log(`  App OCR Autónoma     : dist/phasor_ocr_studio.html (${(appBuilt.bytes / 1024).toFixed(1)} KB, JS válido=${jsValid})`);
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    trainMs: Number(trainMs.toFixed(2)),
    protoCount,
    cleanSpanish: { accuracy: Number(accClean.toFixed(4)), elapsedMs: resClean.elapsedMs, chars: resClean.charCount },
    noisyShadow: { accuracy: Number(accNoisy.toFixed(4)), elapsedMs: resNoisy.elapsedMs },
    darkMode: { accuracy: Number(accDark.toFixed(4)), detected: resDark.invertedDarkMode },
    glyphKernelZeroGc: { p50Us: benchGlyph.latencyUs.p50, heapB: benchGlyph.memory.heapBytesPerIter },
    phoBinary: { bytes: phoBin.length, sizeRatioVsTesseract, reloadAccuracy: Number(accReload.toFixed(4)) },
    appBytes: appBuilt.bytes,
    gates
  };
}

if (require.main === module) {
  const res = runExperiment15();
  const ok = Object.values(res.gates).every(Boolean);
  if (!ok) process.exit(1);
}

module.exports = { runExperiment15 };
