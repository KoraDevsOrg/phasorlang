'use strict';

// ============================================================================
// EXP 39: GUARDERÍA VISUAL DE KORA (30 ESPECIES: DOMÉSTICOS + AVES + MARINOS +
//         REPTILES + SALVAJES) · DESCRIPTOR FOTO->ESPAÑOL (.PHW) + CLIMA LLUVIA
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark } = require('../harness');
const {
  PHW_VEC_DIM,
  analyzeSkyAndGround,
  PhasorVisualDescriptorZeroGC
} = require('../../compiler/phasor_visual_descriptor');
const {
  SPECIES_IDS,
  PHS_STATE_LEN,
  PhasorSpeciesBankZeroGC,
  emitCompositionalGlsl300
} = require('../../compiler/phasor_species_composer');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function makeRainyGrassPhoto(w, h) {
  const rgba = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      if (y < h * 0.32) {
        // Cielo gris nublado como de lluvia
        rgba[p] = 132; rgba[p + 1] = 136; rgba[p + 2] = 142;
      } else if (y > h * 0.68) {
        // Pasto verde
        rgba[p] = 45; rgba[p + 1] = 152; rgba[p + 2] = 42;
      } else {
        // Perro café claro en el centro
        rgba[p] = 175; rgba[p + 1] = 130; rgba[p + 2] = 85;
      }
      rgba[p + 3] = 255;
    }
  }
  return rgba;
}

function runExperiment39() {
  console.log('\n==============================================================================================');
  console.log('  EXP 39: GUARDERÍA VISUAL (30 ESPECIES: PERROS, GATOS, AVES, MARINOS, REPTILES Y SALVAJES)   ');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const phwPath = path.join(rootDir, 'ai', 'models', 'kora_visual_world.phw');
  const phsPath = path.join(rootDir, 'ai', 'models', 'kora_species_breeds.phs');

  // 1. Validar banco .PHW (30 especies entrenadas con 60 fotos reales libres) + BitExact
  const desc = new PhasorVisualDescriptorZeroGC();
  const rawPhw = new Uint8Array(fs.readFileSync(phwPath));
  const impPhw = desc.importPhwBinary(rawPhw);
  const rePhw = desc.exportPhwBinary();
  let phwBitExact = rawPhw.length === rePhw.length;
  if (phwBitExact) {
    for (let i = 0; i < rawPhw.length; i++) if (rawPhw[i] !== rePhw[i]) { phwBitExact = false; break; }
  }

  // 2. Verificar descripción de escena "pasto verde + nubes grises como de lluvia"
  const rainyImg = makeRainyGrassPhoto(64, 64);
  const skyGround = analyzeSkyAndGround(rainyImg, 64, 64);
  const fullDesc = desc.describePhotoRgba(rainyImg, 64, 64);
  const captionOk = skyGround.groundPhrase.includes('pasto verde')
    && skyGround.skyPhrase.includes('nubes grises')
    && skyGround.weatherId === 1
    && fullDesc.description.includes('pasto verde')
    && fullDesc.description.includes('nubes grises');

  // 3. Benchmark Zero-GC de clasificación 64-D sobre 30 especies (`0.0 B` Heap)
  const qVec = new Float32Array(PHW_VEC_DIM);
  qVec.set(desc.centroids.subarray(0, PHW_VEC_DIM));
  const scoreOut = new Float32Array(1);
  const sink = new Int32Array(1);
  const BATCH = 100;
  const bench = runBenchmark({
    name: 'PhasorVisualDescriptor classifyVecZeroGC (30 especies 64-D)',
    fn: () => { for (let i = 0; i < BATCH; i++) sink[0] = desc.classifyVecZeroGC(qVec, scoreOut); },
    warmup: 400,
    iterations: 1000
  });
  const p50Us = bench.latencyUs.p50 / BATCH;
  const heapB = bench.memory.heapBytesPerIter / BATCH;

  // 4. Validar composición 3D de fauna salvaje/reptil + clima lluvia
  const spBank = new PhasorSpeciesBankZeroGC(false);
  spBank.importPhsBinary(new Uint8Array(fs.readFileSync(phsPath)));
  const st = new Float32Array(PHS_STATE_LEN);
  const cChih = spBank.composeSceneZeroGC('un perro chihuahua en el pasto verde con nubes grises y lluvia', st);
  const cCroc = spBank.composeSceneZeroGC('un cocodrilo en el mar con lluvia', st);
  const cElef = spBank.composeSceneZeroGC('un elefante africano en la sabana', st);
  const cJir  = spBank.composeSceneZeroGC('una jirafa en el desierto', st);
  const wild3dOk = cChih.breedId === 'dog_chihuahua' && cChih.weatherId === 1
    && cCroc.speciesId === SPECIES_IDS.REPTILE
    && cElef.speciesId === SPECIES_IDS.ELEPHANT
    && cJir.speciesId === SPECIES_IDS.GIRAFFE;

  // 5. Recompilar Kora-Omnia + Hub v2 y validar shader + 0 fugas CJS
  const glsl = emitCompositionalGlsl300();
  const shaderOk = glsl.includes('weatherId') && glsl.includes('COCODRILO') && glsl.includes('ELEFANTE') && glsl.includes('JIRAFA');
  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(')
      && html.includes('PRETRAINED_PHW_B64') && html.includes('PhasorVisualDescriptorZeroGC');
  }

  console.log(`  [Guardería]  kora_visual_world.phw   | ${(rawPhw.length / 1024).toFixed(2)} KB (${impPhw.count} especies · BitExact=${phwBitExact})`);
  console.log(`  [Descriptor] "${fullDesc.description}"`);
  console.log(`  [Zero-GC]    Clasificador 64-D 30 sp | p50=${p50Us.toFixed(2)} µs | Heap=${heapB.toFixed(1)} B | 3D Salvaje+Lluvia=${wild3dOk}`);
  console.log(`  [App Omnia]  dist/kora_omnia_agent   | ShaderOK=${shaderOk} | App válida=${appValid}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    phw30SpeciesBitExact: impPhw.count >= 30 && phwBitExact,
    spanishCaptionEnvAndRainDetected: captionOk,
    classifierZeroGcFast: heapB <= 1.0 && p50Us < 20,
    wild3DWeatherAndOmniaAppValid: wild3dOk && shaderOk && appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    speciesCount: impPhw.count,
    phwBytes: rawPhw.length,
    classifyP50Us: Number(p50Us.toFixed(3)),
    classifyHeapB: Number(heapB.toFixed(2)),
    gates
  };
}

if (require.main === module) {
  const r = runExperiment39();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment39 };
