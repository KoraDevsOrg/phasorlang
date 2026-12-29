'use strict';

// ============================================================================
// TOOLS/TRAIN_STORY_THREE_PIGS.JS — Entrena Personajes de "Los Tres Cerditos"
//
// Busca fotos reales sin derechos de autor (iNaturalist Open API) de:
//   - Cerdito (Sus scrofa domesticus)
//   - Lobo Gris (Canis lupus)
// y actualiza .PHS (3D), .PHW (Descriptor Visual) y .PHN (Splat Neural K=128).
// ============================================================================

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const { SPECIES_IDS, ENV_IDS, COAT_PATTERNS, PhasorSpeciesBankZeroGC } = require('../compiler/phasor_species_composer');
const { PhasorVisualDescriptorZeroGC } = require('../compiler/phasor_visual_descriptor');
const { PhasorNeuralVisualBankZeroGC } = require('../compiler/phasor_neural_tex_synth');
const { searchINaturalistOpenImages } = require('./train_breeds_from_open_api');

const STORY_CHARACTERS = [
  {
    id: 'farm_cerdito',
    name: 'Cerdito Rosado',
    group: 'Cuento',
    speciesId: SPECIES_IDS.PIG,
    env: ENV_IDS.MEADOW,
    pat: COAT_PATTERNS.SOLID,
    inat: 'Sus scrofa domesticus',
    triggers: 'cerdito cerditos cerdo cochinito puerquito chanchito pig'
  },
  {
    id: 'wild_lobo',
    name: 'Lobo Gris Feroz',
    group: 'Cuento',
    speciesId: SPECIES_IDS.DOG,
    env: ENV_IDS.FOREST,
    pat: COAT_PATTERNS.BICOLOR_MASK,
    inat: 'Canis lupus',
    triggers: 'lobo gris feroz salvaje manada bosque'
  }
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

async function trainThreePigsCharacters() {
  const rootDir = path.resolve(__dirname, '..');
  const tmpDir = path.join(os.tmpdir(), 'kora_pigs_' + Date.now());
  fs.mkdirSync(tmpDir, { recursive: true });

  const phsPath = path.join(rootDir, 'ai', 'models', 'kora_species_breeds.phs');
  const phwPath = path.join(rootDir, 'ai', 'models', 'kora_visual_world.phw');
  const phnPath = path.join(rootDir, 'ai', 'models', 'kora_neural_visuals.phn');

  const spBank = new PhasorSpeciesBankZeroGC(true);
  if (fs.existsSync(phsPath)) spBank.importPhsBinary(new Uint8Array(fs.readFileSync(phsPath)));
  const visBank = new PhasorVisualDescriptorZeroGC();
  if (fs.existsSync(phwPath)) visBank.importPhwBinary(new Uint8Array(fs.readFileSync(phwPath)));
  const neuBank = new PhasorNeuralVisualBankZeroGC();
  if (fs.existsSync(phnPath)) neuBank.importPhnBinary(new Uint8Array(fs.readFileSync(phnPath)));

  console.log('\n==============================================================================================');
  console.log('  ENTRENAMIENTO PERSONAJES DEL CUENTO "LOS TRES CERDITOS" (FOTOS LIBRES iNATURALIST CC)       ');
  console.log('==============================================================================================');

  for (const ch of STORY_CHARACTERS) {
    let hits = [];
    try { hits = await searchINaturalistOpenImages(ch.inat, 3); } catch (_) {}
    let n = 0;
    let lastPsnr = 0;
    for (const h of hits) {
      if (n >= 2) break;
      try {
        const res = await fetch(h.thumbUrl, { headers: { 'User-Agent': 'KoraOmniaStoryTrainer/1.0' } });
        if (!res.ok) continue;
        const imgPath = path.join(tmpDir, `${ch.id}_${n}.img`);
        fs.writeFileSync(imgPath, Buffer.from(await res.arrayBuffer()));
        const { rgba, width, height } = decodeImageFileToRgba64(imgPath);
        try { fs.unlinkSync(imgPath); } catch (_) {}

        visBank.trainPhotoExample(ch.id, ch.name, ch.group, ch.speciesId, rgba, width, height, h.license);
        const nm = neuBank.trainOrAccumulatePhotoRgba(ch.id, ch.name, rgba, width, height, {
          numGaussians: 128, speciesId: ch.speciesId, source: h.source, license: h.license
        });
        lastPsnr = nm.psnrDb;
        const tr = spBank.trainBreedFromRgba(ch.name, ch.speciesId, rgba, width, height, {
          id: ch.id, triggers: ch.triggers, defaultEnv: ch.env, source: h.source, license: h.license, blend: true
        });
        tr.breed.anatomy[5] = ch.pat;
        // Conservar tono rosado amigable de cuento para el cerdito!
        if (ch.id === 'farm_cerdito') {
          tr.breed.primaryRgb = [0.95, 0.68, 0.72];
          tr.breed.secondaryRgb = [0.98, 0.82, 0.84];
        }
        n++;
      } catch (_) {}
    }
    console.log(`  🐷/🐺 ${ch.name.padEnd(22)} | Fotos reales=${n} | Splat Neural PSNR=${lastPsnr.toFixed(2)} dB`);
  }

  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) {}

  fs.writeFileSync(phsPath, spBank.exportPhsBinary());
  fs.writeFileSync(phwPath, visBank.exportPhwBinary());
  fs.writeFileSync(phnPath, neuBank.exportPhnBinary());
  console.log(`  📦 Modelos actualizados: .PHS (${spBank.breeds.length} sp), .PHW (${visBank.classes.length} sp), .PHN (${neuBank.models.length} modelos)`);
}

if (require.main === module) {
  trainThreePigsCharacters().catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
  });
}

module.exports = { trainThreePigsCharacters };
