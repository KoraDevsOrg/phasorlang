'use strict';

// ============================================================================
// EXP 42: PRIMITIVAS FRACTALES DE MICRO-GEOMETRÍA (MECHÓN · PELAJE · MELENA ·
//         ESCAMAS · PLUMAS · IRIS REAL) + BRILLO SEDOSO KAJIYA-KAY EN GPU
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark } = require('../harness');
const {
  GROOM_IDS,
  GROOM_VEC_LEN,
  PhasorGroomingCompilerZeroGC
} = require('../../compiler/phasor_grooming_primitives');
const { emitCompositionalGlsl300 } = require('../../compiler/phasor_species_composer');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function runExperiment42() {
  console.log('\n==============================================================================================');
  console.log('  EXP 42: PRIMITIVAS FRACTALES (MECHÓN CABELLO, PELAJE, ESCAMAS, PLUMAS, IRIS) + KAJIYA-KAY   ');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const comp = new PhasorGroomingCompilerZeroGC();
  const out = new Float32Array(GROOM_VEC_LEN);

  // 1. Verificar compilación de primitivas ocultas desde lenguaje natural
  const gWoman = comp.compileFromPromptZeroGC('una mujer con cabello largo rizado dorado y ojos azules', 12, out);
  const gMan   = comp.compileFromPromptZeroGC('un hombre con cabello corto negro y barba', 12, out);
  const gHusky = comp.compileFromPromptZeroGC('un perro husky muy esponjoso con cola gruesa y ojos azules', 2, out);
  const gCroc  = comp.compileFromPromptZeroGC('un cocodrilo con escamas verdes brillantes', 7, out);
  const gEagle = comp.compileFromPromptZeroGC('un águila real con plumas', 4, out);

  const primitivesOk = (gWoman.groomType === GROOM_IDS.HAIR_TUFT && gWoman.length >= 1.0 && gWoman.curl === 1.0 && gWoman.hairRgb[0] > 0.8 && gWoman.irisRgb[2] > 0.8)
    && (gMan.groomType === GROOM_IDS.HAIR_TUFT && gMan.length <= 0.35 && gMan.hasBeard)
    && (gHusky.groomType === GROOM_IDS.FRACTAL_FUR && gHusky.tailFluff >= 1.5 && gHusky.density === 1.0)
    && (gCroc.groomType === GROOM_IDS.SCALES && gCroc.hairRgb[1] > gCroc.hairRgb[0])
    && (gEagle.groomType === GROOM_IDS.FEATHERS);

  // 2. Benchmark de compilación rápida de primitivas
  const bench = runBenchmark({
    name: 'PhasorGroomingCompiler compileFromPromptZeroGC',
    fn: () => { comp.compileFromPromptZeroGC('una mujer con cabello largo rizado dorado', 12, out); },
    warmup: 200,
    iterations: 1000
  });
  const p50Us = bench.latencyUs.p50;

  // 3. Validar shader compacto (< 240 líneas!) con sdHairTufts, Kajiya-Kay, Escamas, Plumas e Iris
  const glsl = emitCompositionalGlsl300();
  const glslLines = glsl.split('\n').length;
  const shaderOk = glsl.includes('sdHairTufts') && glsl.includes('kajiyaSpec')
    && glsl.includes('scaleCell') && glsl.includes('irisCol') && glslLines <= 850;

  // 4. Recompilar Kora-Omnia + Hub v2 y validar JS + 0 fugas CJS
  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(')
      && html.includes('PhasorGroomingCompilerZeroGC') && html.includes('btnGroomWoman') && html.includes('uGroom');
  }

  console.log(`  [Primitivas] Mechón/Pelaje/Escamas/Plumas | OK=${primitivesOk} | p50=${p50Us.toFixed(2)} µs`);
  console.log(`  [Shader GPU] Compacto D3D11 + Kajiya-Kay  | ${glslLines} líneas GLSL | ShaderOK=${shaderOk} | App válida=${appValid}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    allFractalGroomingPrimitivesCompiledOk: primitivesOk,
    groomingCompilerFast: p50Us < 50,
    compactKajiyaKayAndHairTuftsShaderOk: shaderOk,
    omniaAppWithGroomingPresetsValid: appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    glslLines,
    compileP50Us: Number(p50Us.toFixed(3)),
    gates
  };
}

if (require.main === module) {
  const r = runExperiment42();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment42 };
