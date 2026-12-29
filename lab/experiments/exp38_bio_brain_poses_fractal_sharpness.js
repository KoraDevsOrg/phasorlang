'use strict';

// ============================================================================
// EXP 38: BIO-CEREBRO MULTI-LÓBULO NATIVO (`PhasorBioBrainZeroGC`)
//         Hipotálamo · Corteza Motora (6 Posturas) · SSM Híbrido · Pelaje Fractal
//         + Enseñanza Visual "Como a un Niño" (Contraste Nítido, 0 Lavado Gris)
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark } = require('../harness');
const {
  POSE_IDS,
  PhasorBioBrainZeroGC
} = require('../../compiler/phasor_bio_brain');
const {
  PHS_STATE_LEN,
  PhasorSpeciesBankZeroGC,
  emitCompositionalGlsl300
} = require('../../compiler/phasor_species_composer');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function makeHighContrastHuskyOnGrass(w, h) {
  const rgba = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const nx = (x / (w - 1)) * 2 - 1;
      const ny = (y / (h - 1)) * 2 - 1;
      if (Math.abs(nx) < 0.42 && Math.abs(ny) < 0.65) {
        // Lomo/cabeza negro-café oscuro (arriba) + pecho blanco brillante (abajo)
        const isWhiteChest = ny > 0.0;
        rgba[idx]     = isWhiteChest ? 245 : 32;
        rgba[idx + 1] = isWhiteChest ? 244 : 26;
        rgba[idx + 2] = isWhiteChest ? 242 : 24;
      } else {
        // Pasto verde
        rgba[idx] = 48; rgba[idx + 1] = 158; rgba[idx + 2] = 44;
      }
      rgba[idx + 3] = 255;
    }
  }
  return rgba;
}

function runExperiment38() {
  console.log('\n==============================================================================================');
  console.log('  EXP 38: BIO-CEREBRO MULTI-LÓBULO PHASOR (HIPOTÁLAMO + 6 POSTURAS + SSM + PELAJE FRACTAL)   ');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const bio = new PhasorBioBrainZeroGC();
  const species = new PhasorSpeciesBankZeroGC(true);
  const state = new Float32Array(PHS_STATE_LEN);

  // 1. Verificar Hipotálamo Energético (Eco vs Turbo vs Hidden 0 Hz)
  const octEcoIdle = bio.hypothalamus.regulateZeroGC('eco', false, false);
  const octHidden = bio.hypothalamus.regulateZeroGC('eco', false, true);
  const octTurbo = bio.hypothalamus.regulateZeroGC('turbo', true, false);
  const hypoOk = bio.hypothalamus.targetFps === 60 && octTurbo >= 6 && octEcoIdle === 4 && octHidden === 2;

  // 2. Verificar Corteza Motora (6 posturas corporales en español) + SSM Híbrido multi-turno
  const pSit  = bio.motorCortex.detectPoseFromText('imagina un lobo siberiano sentado en la pradera');
  const pRun  = bio.motorCortex.detectPoseFromText('ahora ponlo corriendo en la playa');
  const pJump = bio.motorCortex.detectPoseFromText('que salte en el aire');
  const pLie  = bio.motorCortex.detectPoseFromText('que se acueste descansando');
  const pWave = bio.motorCortex.detectPoseFromText('que salude dando la pata');
  const pStd  = bio.motorCortex.detectPoseFromText('ponlo de pie alerta');
  const posesOk = pSit === POSE_IDS.SITTING && pRun === POSE_IDS.RUNNING && pJump === POSE_IDS.JUMPING
    && pLie === POSE_IDS.LYING && pWave === POSE_IDS.WAVING && pStd === POSE_IDS.STANDING;

  // 3. Verificar Enseñanza "Como a un Niño" (Foto + Descripción -> Contraste Bicolor Nítido, 0 lavado gris!)
  const huskyImg = makeHighContrastHuskyOnGrass(64, 64);
  const ep = bio.teachLikeAChild(huskyImg, 64, 64, 'lobo siberiano husky sentado en el pasto', species, null);
  const childTeachOk = ep.poseId === POSE_IDS.SITTING && ep.breedId === 'dog_husky'
    && ep.isBicolorHighContrast && ep.primaryRgb[0] < 0.25 && ep.secondaryRgb[0] > 0.85;

  // Verificar composición multi-turno con pose en uComp[31]
  const c1 = species.composeSceneZeroGC('un husky sentado en la pradera', state);
  const e2 = species.editActiveSceneZeroGC('ahora ponlo corriendo en el mar', state);
  const poseFlowOk = c1.poseId === POSE_IDS.SITTING && e2.poseId === POSE_IDS.RUNNING && state[31] === POSE_IDS.RUNNING;

  // 4. Benchmark Zero-GC del SSM Híbrido (`0.0 B` Heap)
  const sink = new Float64Array(1);
  const BATCH = 50;
  const benchSsm = runBenchmark({
    name: 'PhasorSsmThoughtCore stepZeroGC (64-D State Space)',
    fn: () => {
      for (let i = 0; i < BATCH; i++) sink[0] = bio.ssmCore.stepZeroGC('ahora ponlo corriendo en el mar', null);
    },
    warmup: 500,
    iterations: 2000
  });
  const ssmP50Us = benchSsm.latencyUs.p50 / BATCH;
  const ssmHeapB = benchSsm.memory.heapBytesPerIter / BATCH;

  // 5. Validar Shader Fractal + 6 Posturas + Compilación App Kora-Omnia
  const glsl = emitCompositionalGlsl300();
  const shaderOk = glsl.includes('anisoFur') && glsl.includes('spinePitch') && glsl.includes('isWave') && glsl.includes('isSit');
  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(')
      && html.includes('PhasorBioBrainZeroGC') && html.includes('scenePoseSel') && html.includes('btnTeachChild');
  }

  console.log(`  [Hipotálamo] Eco/Hidden/Turbo Octavas | OK=${hypoOk} (Eco=${octEcoIdle}, Hidden=${octHidden}, Turbo=${octTurbo})`);
  console.log(`  [Motora 6P]  6 Posturas Corporales    | OK=${posesOk} | Transición Sentado->Corriendo=${poseFlowOk}`);
  console.log(`  [Niño Bio]   Foto+Descripción Contr.  | OK=${childTeachOk} | Bicolor=${ep.isBicolorHighContrast} (Oscuro=${ep.primaryRgb[0].toFixed(2)}, Blanco=${ep.secondaryRgb[0].toFixed(2)})`);
  console.log(`  [SSM + GPU]  SSM 64-D Zero-GC         | p50=${ssmP50Us.toFixed(2)} µs | Heap=${ssmHeapB.toFixed(1)} B | ShaderFractal=${shaderOk} | App=${appValid}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    hypothalamusAndSixPosesOk: hypoOk && posesOk && poseFlowOk,
    teachLikeChildPreservesSharpContrast: childTeachOk,
    ssmHybridZeroGcFast: ssmHeapB <= 1.0 && ssmP50Us < 50,
    fractalFurSixPosesShaderAndAppValid: shaderOk && appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    ssmP50Us: Number(ssmP50Us.toFixed(3)),
    ssmHeapB: Number(ssmHeapB.toFixed(2)),
    childTeachOk,
    gates
  };
}

if (require.main === module) {
  const r = runExperiment38();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment38 };
