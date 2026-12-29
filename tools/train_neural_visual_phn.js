'use strict';

// ============================================================================
// TOOLS/TRAIN_NEURAL_VISUAL_PHN.JS — Entrenador de Sintetizador Neural (.PHN)
//
// Alimenta el Sintetizador Neural Gaussian Splat (`PhasorNeuralVisualBankZeroGC`)
// con fotografías reales abiertas (Stanford Dogs / iNaturalist CC-BY) y genera
// `ai/models/kora_neural_visuals.phn` (~15 KB para 5 animales fotográficos!).
// ============================================================================

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const { SPECIES_IDS } = require('../compiler/phasor_species_composer');
const { PhasorNeuralVisualBankZeroGC } = require('../compiler/phasor_neural_tex_synth');
const { searchDogCeoOpenImages, searchINaturalistOpenImages } = require('./train_breeds_from_open_api');

const NEURAL_PHOTO_TARGETS = [
  { id: 'dog_husky',         name: 'Perro Husky Siberiano',   speciesId: SPECIES_IDS.DOG,     dogCeo: 'husky' },
  { id: 'dog_golden',        name: 'Perro Golden Retriever',  speciesId: SPECIES_IDS.DOG,     dogCeo: 'retriever/golden' },
  { id: 'dog_pastor_aleman', name: 'Perro Pastor Alemán',     speciesId: SPECIES_IDS.DOG,     dogCeo: 'german/shepherd' },
  { id: 'dog_dalmata',       name: 'Perro Dálmata',           speciesId: SPECIES_IDS.DOG,     dogCeo: 'dalmatian' },
  { id: 'marine_delfin',     name: 'Delfín Nariz de Botella', speciesId: SPECIES_IDS.DOLPHIN, inatQuery: 'Tursiops truncatus' }
];

function decodeImageFileToRgba64(imgPath) {
  const rawOut = imgPath + '.rgba';
  const psScript = `
Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap '${imgPath.replace(/'/g, "''")}'
$res = New-Object System.Drawing.Bitmap 64, 64
$g = [System.Drawing.Graphics]::FromImage($res)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::Bilinear
$g.DrawImage($bmp, 0, 0, 64, 64)
$bytes = New-Object byte[] (64 * 64 * 4)
$i = 0
for ($y = 0; $y -lt 64; $y++) {
  for ($x = 0; $x -lt 64; $x++) {
    $c = $res.GetPixel($x, $y)
    $bytes[$i++] = $c.R; $bytes[$i++] = $c.G; $bytes[$i++] = $c.B; $bytes[$i++] = $c.A
  }
}
[System.IO.File]::WriteAllBytes('${rawOut.replace(/'/g, "''")}', $bytes)
$g.Dispose(); $res.Dispose(); $bmp.Dispose()
`;
  execFileSync('powershell', ['-NoProfile', '-Command', psScript], { timeout: 15000, stdio: 'pipe' });
  const rgba = new Uint8Array(fs.readFileSync(rawOut));
  try { fs.unlinkSync(rawOut); } catch (_) {}
  return { rgba, width: 64, height: 64 };
}

async function trainNeuralVisualPhnFromOpenPhotos() {
  const rootDir = path.resolve(__dirname, '..');
  const tmpDir = path.join(os.tmpdir(), 'kora_phn_train_' + Date.now());
  fs.mkdirSync(tmpDir, { recursive: true });

  const bank = new PhasorNeuralVisualBankZeroGC();
  console.log('\n==============================================================================================');
  console.log('  ENTRENAMIENTO NEURAL MULTI-FOTO (.PHN) CON RECORTE DE FONDO (3 FOTOS CC/RAZA · K=128)       ');
  console.log('==============================================================================================');

  for (const t of NEURAL_PHOTO_TARGETS) {
    let hits = [];
    try {
      hits = t.dogCeo ? await searchDogCeoOpenImages(t.dogCeo, 5) : await searchINaturalistOpenImages(t.inatQuery, 5);
    } catch (_) {}

    let lastModel = null;
    let trainedForTarget = 0;
    const t0 = performance.now();
    for (const h of hits) {
      if (trainedForTarget >= 3) break;
      try {
        const res = await fetch(h.thumbUrl, { headers: { 'User-Agent': 'KoraOmniaPhasorTrainer/1.0' } });
        if (!res.ok) continue;
        const imgPath = path.join(tmpDir, `${t.id}_${trainedForTarget}.img`);
        fs.writeFileSync(imgPath, Buffer.from(await res.arrayBuffer()));
        const { rgba, width, height } = decodeImageFileToRgba64(imgPath);
        try { fs.unlinkSync(imgPath); } catch (_) {}

        lastModel = bank.trainOrAccumulatePhotoRgba(t.id, t.name, rgba, width, height, {
          numGaussians: 128,
          speciesId: t.speciesId,
          source: h.source,
          license: h.license
        });
        trainedForTarget++;
      } catch (_) {}
    }
    if (lastModel) {
      const dt = (performance.now() - t0).toFixed(0);
      console.log(`  🧠 ${t.name.padEnd(25)} | Fotos=${lastModel.photoCount} | FondoRec=${lastModel.bgRemovedPct}% | K=${lastModel.k} | PSNR=${lastModel.psnrDb.toFixed(2)} dB | ${dt} ms`);
    }
  }

  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) {}

  const outPath = path.join(rootDir, 'ai', 'models', 'kora_neural_visuals.phn');
  const bin = bank.exportPhnBinary();
  fs.writeFileSync(outPath, bin);
  console.log('----------------------------------------------------------------------------------------------');
  console.log(`  📦 Banco Neural .PHN guardado: ${outPath} (${(bin.length / 1024).toFixed(2)} KB · ${bank.models.length} modelos fotográficos)`);
  return { outPath, bytes: bin.length, models: bank.models };
}

if (require.main === module) {
  trainNeuralVisualPhnFromOpenPhotos().catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
  });
}

module.exports = { trainNeuralVisualPhnFromOpenPhotos };
