'use strict';

// ============================================================================
// EXP 34: COMPOSITOR 3D MULTI-OBJETO + BANCO DE RAZAS .PHS (ENTRENADO CON
//         FOTOS REALES LIBRES CC) + 3 ESTILOS GPU (FOTO / CARICATURA / MANGA)
//         + BUSCADOR WEB DE IMÁGENES CON PERMISO DEFAULT-DENY
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark } = require('../harness');
const {
  ENV_IDS,
  SPECIES_IDS,
  STYLE_IDS,
  PHS_STATE_LEN,
  PhasorSpeciesBankZeroGC,
  emitCompositionalGlsl300
} = require('../../compiler/phasor_species_composer');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function runExperiment34() {
  console.log('\n==============================================================================================');
  console.log('  EXP 34: COMPOSITOR 3D MULTI-OBJETO + RAZAS .PHS (FOTOS CC) + 3 ESTILOS + BUSCADOR WEB      ');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const phsPath = path.join(rootDir, 'ai', 'models', 'kora_species_breeds.phs');
  const manifestPath = path.join(rootDir, 'ai', 'datasets', 'kora_species_trained_manifest.json');

  const bank = new PhasorSpeciesBankZeroGC(false);
  const phsRaw = new Uint8Array(fs.readFileSync(phsPath));
  const imp = bank.importPhsBinary(phsRaw);
  const reExport = bank.exportPhsBinary();
  const bank2 = new PhasorSpeciesBankZeroGC(false);
  bank2.importPhsBinary(reExport);
  const reExport2 = bank2.exportPhsBinary();
  let bitExact = reExport.length === reExport2.length && reExport.length > 1000;
  if (bitExact) {
    for (let i = 0; i < reExport.length; i++) {
      if (reExport[i] !== reExport2[i]) { bitExact = false; break; }
    }
  }
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { trainedFromRealPhotos: 0 };

  // Pruebas de razonamiento compositivo (Entorno + Animal/Raza + Estilo en 1 escena)
  const out = new Float32Array(PHS_STATE_LEN);
  const c1 = bank.composeSceneZeroGC('un mar con un delfín saltando estilo manga', out);
  const c2 = bank.composeSceneZeroGC('un bosque con un perro husky siberiano estilo caricatura', out);
  const c3 = bank.composeSceneZeroGC('una pradera verde con un perro dálmata realista', out);
  const c4 = bank.composeSceneZeroGC('un desierto al atardecer con un león', out);
  const c5 = bank.composeSceneZeroGC('un mar con un perro golden retriever', out);

  const compOk = (c1.envId === ENV_IDS.OCEAN && c1.speciesId === SPECIES_IDS.DOLPHIN && c1.styleId === STYLE_IDS.MANGA)
    && (c2.envId === ENV_IDS.FOREST && c2.breedId === 'dog_husky' && c2.styleId === STYLE_IDS.CARTOON)
    && (c3.envId === ENV_IDS.MEADOW && c3.breedId === 'dog_dalmata' && c3.styleId === STYLE_IDS.REALISTIC)
    && (c4.envId === ENV_IDS.DESERT && c4.speciesId === SPECIES_IDS.LION && c4.timeOfDay > 0.6)
    && (c5.envId === ENV_IDS.OCEAN && c5.breedId === 'dog_golden');

  // Benchmark Zero-GC del compositor + validación del Shader WebGL2 300 es
  const glsl = emitCompositionalGlsl300();
  const glslValid = glsl.includes('#version 300 es') && glsl.includes('sdEnvironment')
    && glsl.includes('sdAnimal') && glsl.includes('screentone');
  const BATCH = 100;
  const bench = runBenchmark({
    name: 'PhasorSpeciesBank composeSceneZeroGC (Multi-Objeto + Raza + Estilo)',
    fn: () => {
      for (let i = 0; i < BATCH; i++) bank.composeSceneZeroGC('un mar con un delfin estilo manga', out);
    },
    warmup: 200,
    iterations: 600
  });
  const p50Us = bench.latencyUs.p50 / BATCH;

  // Recompilar Kora-Omnia + Hub v2 y validar Default-Deny en omnia_server.js
  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(')
      && html.includes('PRETRAINED_PHS_B64') && html.includes('sceneStyleSel') && html.includes('btnNetSearchImg');
  }
  const serverSrc = fs.readFileSync(path.join(rootDir, 'ai', 'omnia_server.js'), 'utf8');
  const netGuardValid = serverSrc.includes('/api/net/search-images')
    && serverSrc.includes('/api/net/fetch-image')
    && serverSrc.includes('DENIED_DEFAULT_LOCK');

  console.log(`  [Banco .PHS] kora_species_breeds.phs | ${(phsRaw.length / 1024).toFixed(2)} KB (${imp.count} razas · ${manifest.trainedFromRealPhotos} fotos CC reales) | BitExact=${bitExact}`);
  console.log(`  [Compositor] 5 Escenas Multi-Objeto  | OK=${compOk} (Mar+Delfín Manga, Bosque+Husky Toon, Pradera+Dálmata PBR)`);
  console.log(`  [Shader GPU] WebGL2 Multi-Estilo     | ${(glsl.length / 1024).toFixed(2)} KB GLSL 300 es | p50=${p50Us.toFixed(2)} µs`);
  console.log(`  [Red Segura] /api/net/search-images  | Default-Deny=${netGuardValid} | App Kora-Omnia válida=${appValid}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    phsBankTrainedFromRealCcPhotosBitExact: imp.count >= 13 && manifest.trainedFromRealPhotos >= 8 && bitExact,
    compositionalMultiObjectBreedAndStyleOk: compOk,
    shaderMultiStyleValidAndFast: glslValid && p50Us < 50,
    guardedNetSearchAndOmniaAppValid: netGuardValid && appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    breedCount: imp.count,
    trainedRealPhotos: manifest.trainedFromRealPhotos,
    phsBytes: phsRaw.length,
    composeP50Us: Number(p50Us.toFixed(3)),
    gates
  };
}

if (require.main === module) {
  const r = runExperiment34();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment34 };
