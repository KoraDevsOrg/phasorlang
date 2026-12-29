'use strict';

// ============================================================================
// TOOLS/TRAIN_VISUAL_WORLD_CATALOG.JS — "Guardería Visual de Kora" (30 Especies)
//
// Entrenamiento automático en bloque desde APIs abiertas sin derechos de autor
// (Stanford Dogs Open API + iNaturalist Open API):
//   - 10 Razas de Perros (Husky, Golden, Pastor Alemán, Dálmata, Labrador,
//     Beagle, Bulldog Francés, Chihuahua, Poodle, Pug)
//   - 4 Gatos (Siamés, Persa, Atigrado, Gato Doméstico)
//   - 4 Aves (Águila Real, Colibrí, Búho, Guacamayo)
//   - 4 Marinos (Delfín, Orca, Ballena Azul, Tortuga Marina)
//   - 2 Reptiles (Cocodrilo, Iguana Verde)
//   - 6 Salvajes (León, Tigre de Bengala, Elefante, Jirafa, Oso Pardo, Lobo Gris)
//
// Genera:
//   - ai/models/kora_visual_world.phw     (Descriptor visual 64-D Foto->Español)
//   - ai/models/kora_species_breeds.phs   (30 especies/razas listas para 3D)
//   - ai/datasets/kora_visual_world_captions.jsonl (dataset de descripciones)
// ============================================================================

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const { SPECIES_IDS, ENV_IDS, COAT_PATTERNS, PhasorSpeciesBankZeroGC } = require('../compiler/phasor_species_composer');
const { PhasorVisualDescriptorZeroGC } = require('../compiler/phasor_visual_descriptor');
const { searchDogCeoOpenImages, searchINaturalistOpenImages } = require('./train_breeds_from_open_api');

const WORLD_CATALOG_30 = [
  // ---- 10 RAZAS DE PERROS (Stanford Dogs Open Dataset) ----
  { id: 'dog_husky',           name: 'Perro Husky Siberiano',    group: 'Perros',   speciesId: SPECIES_IDS.DOG,      env: ENV_IDS.MOUNTAINS, pat: COAT_PATTERNS.BICOLOR_MASK, dogCeo: 'husky',            triggers: 'husky siberiano lobo perro nordico' },
  { id: 'dog_golden',          name: 'Perro Golden Retriever',   group: 'Perros',   speciesId: SPECIES_IDS.DOG,      env: ENV_IDS.MEADOW,    pat: COAT_PATTERNS.SOLID,        dogCeo: 'retriever/golden', triggers: 'golden retriever dorado perro' },
  { id: 'dog_pastor_aleman',   name: 'Perro Pastor Alemán',      group: 'Perros',   speciesId: SPECIES_IDS.DOG,      env: ENV_IDS.FOREST,    pat: COAT_PATTERNS.BICOLOR_MASK, dogCeo: 'german/shepherd',  triggers: 'pastor aleman german shepherd ovejero' },
  { id: 'dog_dalmata',         name: 'Perro Dálmata',            group: 'Perros',   speciesId: SPECIES_IDS.DOG,      env: ENV_IDS.MEADOW,    pat: COAT_PATTERNS.SPOTTED,      dogCeo: 'dalmatian',        triggers: 'dalmata dalmatian manchas blanco negro' },
  { id: 'dog_labrador',        name: 'Perro Labrador Retriever', group: 'Perros',   speciesId: SPECIES_IDS.DOG,      env: ENV_IDS.MEADOW,    pat: COAT_PATTERNS.SOLID,        dogCeo: 'labrador',         triggers: 'labrador retriever perro' },
  { id: 'dog_beagle',          name: 'Perro Beagle',             group: 'Perros',   speciesId: SPECIES_IDS.DOG,      env: ENV_IDS.MEADOW,    pat: COAT_PATTERNS.SPOTTED,      dogCeo: 'beagle',           triggers: 'beagle sabueso tricolor' },
  { id: 'dog_bulldog_frances', name: 'Perro Bulldog Francés',    group: 'Perros',   speciesId: SPECIES_IDS.DOG,      env: ENV_IDS.CITY,      pat: COAT_PATTERNS.BICOLOR_MASK, dogCeo: 'bulldog/french',   triggers: 'bulldog frances frenchie' },
  { id: 'dog_chihuahua',       name: 'Perro Chihuahua',          group: 'Perros',   speciesId: SPECIES_IDS.DOG,      env: ENV_IDS.MEADOW,    pat: COAT_PATTERNS.SOLID,        dogCeo: 'chihuahua',        triggers: 'chihuahua chihuawa perro pequeno' },
  { id: 'dog_poodle',          name: 'Perro Poodle Caniche',     group: 'Perros',   speciesId: SPECIES_IDS.DOG,      env: ENV_IDS.CITY,      pat: COAT_PATTERNS.SOLID,        dogCeo: 'poodle/standard',  triggers: 'poodle caniche perro rizado' },
  { id: 'dog_pug',             name: 'Perro Pug Carlino',        group: 'Perros',   speciesId: SPECIES_IDS.DOG,      env: ENV_IDS.CITY,      pat: COAT_PATTERNS.BICOLOR_MASK, dogCeo: 'pug',              triggers: 'pug carlino perro chato' },

  // ---- 4 GATOS (iNaturalist Open API) ----
  { id: 'cat_siames',          name: 'Gato Siamés',              group: 'Gatos',    speciesId: SPECIES_IDS.CAT,      env: ENV_IDS.MEADOW,    pat: COAT_PATTERNS.BICOLOR_MASK, inat: 'Felis catus',         triggers: 'gato siames felino' },
  { id: 'cat_persa',           name: 'Gato Persa',               group: 'Gatos',    speciesId: SPECIES_IDS.CAT,      env: ENV_IDS.CITY,      pat: COAT_PATTERNS.SOLID,        inat: 'Felis silvestris',    triggers: 'gato persa peludo felino' },
  { id: 'cat_atigrado',        name: 'Gato Atigrado',            group: 'Gatos',    speciesId: SPECIES_IDS.CAT,      env: ENV_IDS.MEADOW,    pat: COAT_PATTERNS.STRIPED,      inat: 'Felis lybica',        triggers: 'gato atigrado rayado tabby' },
  { id: 'cat_lince',           name: 'Lince Salvaje',            group: 'Gatos',    speciesId: SPECIES_IDS.CAT,      env: ENV_IDS.FOREST,    pat: COAT_PATTERNS.SPOTTED,      inat: 'Lynx rufus',          triggers: 'lince gato montes felino salvaje' },

  // ---- 4 AVES (iNaturalist Open API) ----
  { id: 'bird_aguila',         name: 'Águila Real',              group: 'Aves',     speciesId: SPECIES_IDS.BIRD,     env: ENV_IDS.MOUNTAINS, pat: COAT_PATTERNS.BICOLOR_MASK, inat: 'Aquila chrysaetos',   triggers: 'aguila real ave pajaro' },
  { id: 'bird_colibri',        name: 'Colibrí Esmeralda',        group: 'Aves',     speciesId: SPECIES_IDS.BIRD,     env: ENV_IDS.FOREST,    pat: COAT_PATTERNS.SOLID,        inat: 'Archilochus colubris',triggers: 'colibri picaflor ave pajaro pequeno' },
  { id: 'bird_buho',           name: 'Búho Real',                group: 'Aves',     speciesId: SPECIES_IDS.BIRD,     env: ENV_IDS.FOREST,    pat: COAT_PATTERNS.SPOTTED,      inat: 'Bubo virginianus',    triggers: 'buho lechuza ave nocturna' },
  { id: 'bird_guacamayo',      name: 'Guacamayo Rojo',           group: 'Aves',     speciesId: SPECIES_IDS.BIRD,     env: ENV_IDS.FOREST,    pat: COAT_PATTERNS.BICOLOR_MASK, inat: 'Ara macao',           triggers: 'guacamayo loro papagayo ave tropical' },

  // ---- 4 MARINOS (iNaturalist Open API) ----
  { id: 'marine_delfin',       name: 'Delfín Nariz de Botella',  group: 'Marinos',  speciesId: SPECIES_IDS.DOLPHIN,  env: ENV_IDS.OCEAN,     pat: COAT_PATTERNS.BICOLOR_MASK, inat: 'Tursiops truncatus',  triggers: 'delfin delfines dolphin marino' },
  { id: 'marine_orca',         name: 'Orca Marina',              group: 'Marinos',  speciesId: SPECIES_IDS.WHALE,    env: ENV_IDS.OCEAN,     pat: COAT_PATTERNS.BICOLOR_MASK, inat: 'Orcinus orca',        triggers: 'orca ballena asesina mar' },
  { id: 'marine_ballena',      name: 'Ballena Azul',             group: 'Marinos',  speciesId: SPECIES_IDS.WHALE,    env: ENV_IDS.OCEAN,     pat: COAT_PATTERNS.SOLID,        inat: 'Balaenoptera musculus', triggers: 'ballena azul jorobada cetaceo mar' },
  { id: 'marine_tortuga',      name: 'Tortuga Marina',           group: 'Marinos',  speciesId: SPECIES_IDS.TURTLE,   env: ENV_IDS.OCEAN,     pat: COAT_PATTERNS.SPOTTED,      inat: 'Chelonia mydas',      triggers: 'tortuga marina mar caparazon' },

  // ---- 2 REPTILES (iNaturalist Open API) ----
  { id: 'reptile_cocodrilo',   name: 'Cocodrilo',                group: 'Reptiles', speciesId: SPECIES_IDS.REPTILE,  env: ENV_IDS.OCEAN,     pat: COAT_PATTERNS.SPOTTED,      inat: 'Crocodylus acutus',   triggers: 'cocodrilo caiman reptil pantano rio' },
  { id: 'reptile_iguana',      name: 'Iguana Verde',             group: 'Reptiles', speciesId: SPECIES_IDS.REPTILE,  env: ENV_IDS.FOREST,    pat: COAT_PATTERNS.SOLID,        inat: 'Iguana iguana',       triggers: 'iguana verde lagarto reptil' },

  // ---- 6 ANIMALES SALVAJES (iNaturalist Open API) ----
  { id: 'wild_leon',           name: 'León Africano',            group: 'Salvajes', speciesId: SPECIES_IDS.LION,     env: ENV_IDS.DESERT,    pat: COAT_PATTERNS.BICOLOR_MASK, inat: 'Panthera leo',        triggers: 'leon leona sabana salvaje' },
  { id: 'wild_tigre',          name: 'Tigre de Bengala',         group: 'Salvajes', speciesId: SPECIES_IDS.LION,     env: ENV_IDS.FOREST,    pat: COAT_PATTERNS.STRIPED,      inat: 'Panthera tigris',     triggers: 'tigre bengala rayas salvaje selva' },
  { id: 'wild_elefante',       name: 'Elefante Africano',        group: 'Salvajes', speciesId: SPECIES_IDS.ELEPHANT, env: ENV_IDS.DESERT,    pat: COAT_PATTERNS.SOLID,        inat: 'Loxodonta africana',  triggers: 'elefante trompa sabana salvaje' },
  { id: 'wild_jirafa',         name: 'Jirafa',                   group: 'Salvajes', speciesId: SPECIES_IDS.GIRAFFE,  env: ENV_IDS.DESERT,    pat: COAT_PATTERNS.SPOTTED,      inat: 'Giraffa camelopardalis', triggers: 'jirafa cuello largo manchas sabana' },
  { id: 'wild_oso',            name: 'Oso Pardo',                group: 'Salvajes', speciesId: SPECIES_IDS.DOG,      env: ENV_IDS.FOREST,    pat: COAT_PATTERNS.SOLID,        inat: 'Ursus arctos',        triggers: 'oso pardo grizzly bosque salvaje' },
  { id: 'wild_lobo',           name: 'Lobo Gris',                group: 'Salvajes', speciesId: SPECIES_IDS.DOG,      env: ENV_IDS.MOUNTAINS, pat: COAT_PATTERNS.BICOLOR_MASK, inat: 'Canis lupus',         triggers: 'lobo gris salvaje manada bosque' }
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

async function trainVisualWorldCatalog30() {
  const rootDir = path.resolve(__dirname, '..');
  const tmpDir = path.join(os.tmpdir(), 'kora_world30_' + Date.now());
  fs.mkdirSync(tmpDir, { recursive: true });

  const phsPath = path.join(rootDir, 'ai', 'models', 'kora_species_breeds.phs');
  const speciesBank = new PhasorSpeciesBankZeroGC(true);
  if (fs.existsSync(phsPath)) {
    try { speciesBank.importPhsBinary(new Uint8Array(fs.readFileSync(phsPath))); } catch (_) {}
  }

  const descriptor = new PhasorVisualDescriptorZeroGC();
  const captionsJsonl = [];
  let totalPhotos = 0;
  let trainedSpecies = 0;

  console.log('\n==============================================================================================');
  console.log('  GUARDERÍA VISUAL DE KORA: ENTRENAMIENTO AUTOMÁTICO DE 30 ESPECIES (DOMÉSTICOS + SALVAJES)   ');
  console.log('==============================================================================================');

  for (const item of WORLD_CATALOG_30) {
    let hits = [];
    try {
      hits = item.dogCeo
        ? await searchDogCeoOpenImages(item.dogCeo, 2)
        : await searchINaturalistOpenImages(item.inat, 2);
    } catch (_) {}

    let countForSpecies = 0;
    let lastCaption = '';
    for (const h of hits) {
      if (countForSpecies >= 2) break;
      try {
        const res = await fetch(h.thumbUrl, { headers: { 'User-Agent': 'KoraOmniaVisualKindergarten/1.0' } });
        if (!res.ok) continue;
        const imgPath = path.join(tmpDir, `${item.id}_${countForSpecies}.img`);
        fs.writeFileSync(imgPath, Buffer.from(await res.arrayBuffer()));
        const { rgba, width, height } = decodeImageFileToRgba64(imgPath);
        try { fs.unlinkSync(imgPath); } catch (_) {}

        // 1. Entrenar Descriptor Visual 64-D (Foto -> Frase en Español)
        const dRes = descriptor.trainPhotoExample(item.id, item.name, item.group, item.speciesId, rgba, width, height, h.license);
        lastCaption = dRes.caption;
        captionsJsonl.push(JSON.stringify({
          id: item.id,
          species: item.name,
          group: item.group,
          caption: dRes.caption,
          env: dRes.env.envKey,
          weatherId: dRes.env.weatherId,
          source: h.source,
          license: h.license,
          imageUrl: h.thumbUrl
        }));

        // 2. Actualizar/Añadir especie al Banco 3D `.PHS`
        const tr = speciesBank.trainBreedFromRgba(item.name, item.speciesId, rgba, width, height, {
          id: item.id,
          triggers: item.triggers,
          defaultEnv: item.env,
          source: h.source,
          license: h.license,
          imageUrl: h.thumbUrl,
          blend: countForSpecies > 0
        });
        tr.breed.anatomy[5] = item.pat;
        if (item.id === 'wild_oso') { tr.breed.anatomy[6] = 1.35; tr.breed.anatomy[3] = 0.45; }
        countForSpecies++;
        totalPhotos++;
      } catch (_) {}
    }

    if (countForSpecies > 0) {
      trainedSpecies++;
      console.log(`  ✅ [${item.group.padEnd(8)}] ${item.name.padEnd(25)} | ${countForSpecies}f | "${lastCaption}"`);
    } else {
      console.log(`  ⚠️ [${item.group.padEnd(8)}] ${item.name.padEnd(25)} | sin foto disponible en esta corrida`);
    }
  }

  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) {}

  const phwPath = path.join(rootDir, 'ai', 'models', 'kora_visual_world.phw');
  const phwBin = descriptor.exportPhwBinary();
  fs.writeFileSync(phwPath, phwBin);

  const phsBin = speciesBank.exportPhsBinary();
  fs.writeFileSync(phsPath, phsBin);

  const capPath = path.join(rootDir, 'ai', 'datasets', 'kora_visual_world_captions.jsonl');
  fs.writeFileSync(capPath, captionsJsonl.join('\n'), 'utf8');

  console.log('----------------------------------------------------------------------------------------------');
  console.log(`  📦 Descriptor .PHW : ${phwPath} (${(phwBin.length / 1024).toFixed(2)} KB · ${descriptor.classes.length} especies · ${totalPhotos} fotos reales)`);
  console.log(`  📦 Banco 3D  .PHS  : ${phsPath} (${(phsBin.length / 1024).toFixed(2)} KB · ${speciesBank.breeds.length} especies/razas)`);
  console.log(`  📝 Captions JSONL  : ${capPath} (${captionsJsonl.length} descripciones generadas)`);
  return { phwPath, phwBytes: phwBin.length, speciesCount: descriptor.classes.length, totalPhotos, trainedSpecies };
}

if (require.main === module) {
  trainVisualWorldCatalog30().catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
  });
}

module.exports = { WORLD_CATALOG_30, trainVisualWorldCatalog30 };
