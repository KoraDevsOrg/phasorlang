'use strict';

// ============================================================================
// EXP 37: APRENDIZAJE NEURAL ACUMULATIVO MULTI-FOTO + RECORTE AUTOMÁTICO DE
//         FONDO (FOREGROUND MASK) + AUTO-AJUSTE DE SILUETA 3D (.PHN v2)
// ============================================================================

const fs = require('fs');
const path = require('path');
const {
  segmentForegroundAndAnatomy,
  PhasorNeuralVisualBankZeroGC
} = require('../../compiler/phasor_neural_tex_synth');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function makeSyntheticDogOnGrass(w, h, noiseAmp, seed) {
  const rgba = new Uint8Array(w * h * 4);
  let s = seed | 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) | 0; return ((s >>> 8) & 0xFFFF) / 65536 - 0.5; };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const nx = (x / (w - 1)) * 2 - 1;
      const ny = (y / (h - 1)) * 2 - 1;
      const inDog = (nx * nx) / 0.28 + (ny * ny) / 0.42 < 1.0;
      const n = rnd() * noiseAmp;
      if (inDog) {
        // Perro café oscuro y pecho blanco
        const isBelly = ny > 0.15 && Math.abs(nx) < 0.25;
        rgba[idx]     = Math.min(255, Math.max(0, Math.round((isBelly ? 235 : 115) + n)));
        rgba[idx + 1] = Math.min(255, Math.max(0, Math.round((isBelly ? 232 : 70) + n)));
        rgba[idx + 2] = Math.min(255, Math.max(0, Math.round((isBelly ? 228 : 38) + n)));
      } else {
        // Pasto verde saturado de fondo
        rgba[idx]     = Math.min(255, Math.max(0, Math.round(45 + n)));
        rgba[idx + 1] = Math.min(255, Math.max(0, Math.round(165 + n)));
        rgba[idx + 2] = Math.min(255, Math.max(0, Math.round(42 + n)));
      }
      rgba[idx + 3] = 255;
    }
  }
  return rgba;
}

function runExperiment37() {
  console.log('\n==============================================================================================');
  console.log('  EXP 37: APRENDIZAJE MULTI-FOTO ACUMULATIVO + RECORTE DE FONDO + SILUETA 3D (.PHN v2)        ');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');

  // 1. Verificar recorte de fondo (pasto verde eliminado sin contaminar pelaje café/blanco!)
  const p1 = makeSyntheticDogOnGrass(64, 64, 34, 101);
  const p2 = makeSyntheticDogOnGrass(64, 64, 34, 202);
  const p3 = makeSyntheticDogOnGrass(64, 64, 34, 303);
  const seg = segmentForegroundAndAnatomy(p1, 64, 64);
  const grassRemovedOk = seg.bgRemovedPct >= 35 && seg.fgMeanRgb[0] > seg.fgMeanRgb[1]; // Café > Verde!

  // 2. Verificar acumulación multi-foto (1 -> 2 -> 3 fotos) sin sobrescribir y con mejora de PSNR
  const synthBank = new PhasorNeuralVisualBankZeroGC();
  const m1 = synthBank.trainOrAccumulatePhotoRgba('test_dog', 'Perro Prueba', p1, 64, 64, { numGaussians: 128 });
  const m2 = synthBank.trainOrAccumulatePhotoRgba('test_dog', 'Perro Prueba', p2, 64, 64, { numGaussians: 128 });
  const m3 = synthBank.trainOrAccumulatePhotoRgba('test_dog', 'Perro Prueba', p3, 64, 64, { numGaussians: 128 });
  const multiPhotoImproved = m1.photoCount === 1 && m2.photoCount === 2 && m3.photoCount === 3
    && m3.psnrDb > m1.psnrDb && m3.anatomyHint && m3.anatomyHint.bodyLen > 0.7;

  // 3. Verificar banco real entrenado con 3 fotos CC/raza (`ai/models/kora_neural_visuals.phn`)
  const phnPath = path.join(rootDir, 'ai', 'models', 'kora_neural_visuals.phn');
  const realBank = new PhasorNeuralVisualBankZeroGC();
  const imp = realBank.importPhnBinary(new Uint8Array(fs.readFileSync(phnPath)));
  const avgPsnr = realBank.models.reduce((s, m) => s + (m.psnrDb || 0), 0) / Math.max(1, realBank.models.length);
  const allMultiPhoto = realBank.models.filter(m => (m.photoCount || 1) >= 2).length >= 5;

  // 4. Recompilar Kora-Omnia + Hub v2 y validar carga múltiple + acumulación
  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(')
      && html.includes('trainOrAccumulatePhotoRgba') && html.includes('id="fileTrainPhn" accept="image/*" multiple');
  }

  console.log(`  [Recorte BG] Pasto verde eliminado   | FondoRec=${seg.bgRemovedPct}% | Pelaje FG R=${seg.fgMeanRgb[0].toFixed(2)} > G=${seg.fgMeanRgb[1].toFixed(2)} (${grassRemovedOk})`);
  console.log(`  [Multi-Foto] Acumulación 1->2->3 f.  | PSNR: ${m1.psnrDb} dB -> ${m2.psnrDb} dB -> ${m3.psnrDb} dB | Anatomía=${JSON.stringify(m3.anatomyHint)}`);
  console.log(`  [Banco Real] kora_neural_visuals.phn | ${imp.count} modelos multi-foto | PSNR promedio=${avgPsnr.toFixed(2)} dB (vs 15.96 dB antes!)`);
  console.log(`  [App Omnia]  Carga múltiple .PHN     | JS válido=${appValid}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    backgroundGrassRemovedCleanly: grassRemovedOk,
    multiPhotoAccumulationImprovesPsnr: multiPhotoImproved,
    realPhnBankMultiPhotoOver19Db: imp.count >= 5 && allMultiPhoto && avgPsnr >= 19.0,
    omniaAppMultiPhotoUploadValid: appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    bgRemovedPct: seg.bgRemovedPct,
    psnr1Photo: m1.psnrDb,
    psnr3Photos: m3.psnrDb,
    realAvgPsnrDb: Number(avgPsnr.toFixed(2)),
    gates
  };
}

if (require.main === module) {
  const r = runExperiment37();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment37 };
