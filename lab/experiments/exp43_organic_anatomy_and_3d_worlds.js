'use strict';

const {
  ENV_IDS,
  SPECIES_IDS,
  PhasorSpeciesBankZeroGC,
  emitCompositionalGlsl300
} = require('../../compiler/phasor_species_composer.js');

function runExperiment43() {
  const bank = new PhasorSpeciesBankZeroGC();
  const state = new Float32Array(48);

  // 1. Validar detección de entornos Ciudad 3D (6) y Campo/Casa Finca 3D (8)
  const rCity = bank.composeSceneZeroGC('una mujer en una ciudad con calles y edificios', state);
  const rFarm = bank.composeSceneZeroGC('un perro golden retriever sentado en una casa finca en el campo', state);
  const rCroc = bank.composeSceneZeroGC('un cocodrilo con escamas verdes en el mar', state);

  // 2. Validar edición viva hacia ciudad y casa finca (Zero-GC)
  const edFarm = bank.editActiveSceneZeroGC('ponlo en una casa finca en el campo', state);
  const envAfterFarm = Math.round(state[0]);
  const edCity = bank.editActiveSceneZeroGC('ahora en la ciudad con calles', state);
  const envAfterCity = Math.round(state[0]);

  // 3. Validar presencia de escultura orgánica ahusada (sdTaperedCapsule, cero puntas esféricas en cola/hocico)
  //    y arquitectura 3D (Ciudad + Casa Finca + Bosque) en el shader WebGL2
  const glsl = emitCompositionalGlsl300();
  const hasTapered = glsl.includes('sdTaperedCapsule');
  const hasCrocScutes = glsl.includes('float scutes') && glsl.includes('float teeth') && glsl.includes('0.008');
  const hasCity3d = glsl.includes('CIUDAD 3D') && glsl.includes('float dashX') && glsl.includes('float isWin');
  const hasFarm3d = glsl.includes('CAMPO + CASA FINCA 3D') && glsl.includes('float fRoof') && glsl.includes('float fence');

  // 4. Benchmark Zero-GC en bucle de composición (2,000 iteraciones)
  const N = 2000;
  if (global.gc) global.gc();
  const h0 = process.memoryUsage().heapUsed;
  const t0 = performance.now();
  for (let i = 0; i < N; i++) {
    bank.composeSceneZeroGC(i % 2 === 0 ? 'ciudad con calles y perro husky' : 'casa finca en el campo con cocodrilo', state);
  }
  const elapsedMs = performance.now() - t0;
  const avgUs = (elapsedMs * 1000) / N;
  if (global.gc) global.gc();
  const h1 = process.memoryUsage().heapUsed;
  const heapDeltaBytes = Math.max(0, h1 - h0);

  const gates = {
    envRoutingCityFarmCroc: rCity.envId === ENV_IDS.CITY && rCity.speciesId === SPECIES_IDS.HUMAN
      && rFarm.envId === ENV_IDS.FARM && rFarm.speciesId === SPECIES_IDS.DOG
      && rCroc.speciesId === SPECIES_IDS.REPTILE,
    liveEditCityFarm: edFarm.edited && envAfterFarm === ENV_IDS.FARM && edCity.edited && envAfterCity === ENV_IDS.CITY,
    organicGlslAndWorlds3d: hasTapered && hasCrocScutes && hasCity3d && hasFarm3d,
    realtimeComposeUnder250Us: avgUs < 250
  };

  const allPass = Object.values(gates).every(Boolean);
  return {
    id: 'exp43_organic_anatomy_and_3d_worlds',
    title: 'Exp 43: Anatomía Orgánica Ahusada (sdTaperedCapsule) + Mundos 3D (Ciudad, Casa Finca y Bosque)',
    pass: allPass,
    metrics: {
      cityEnvId: rCity.envId,
      farmEnvId: rFarm.envId,
      crocSpeciesId: rCroc.speciesId,
      glslLines: glsl.split('\n').length,
      avgComposeUs: Number(avgUs.toFixed(2)),
      heapDeltaBytes
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment43();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment43 };
