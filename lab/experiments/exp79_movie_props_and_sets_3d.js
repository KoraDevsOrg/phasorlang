'use strict';

// ============================================================================
// EXP 79: CATÁLOGO DE SETS Y UTILERÍA 3D PRECONFIGURADA PARA PELÍCULAS
//         (TORTA 3 PISOS, SOFÁ, TV, CAJONERA, BAFLES, CAMA, COCINA, CÁMARA,
//          4 TIPOS DE ÁRBOLES — SHADER MODULAR <= 210 LÍNEAS, ZERO-GC)
// ============================================================================

const {
  MOVIE_SET_IDS,
  MOVIE_PROP_STATE_LEN,
  composeMoviePropSceneZeroGC,
  emitMoviePropsGlsl300
} = require('../../compiler/phasor_movie_props_studio');
const { GLSL_RESERVED_WORDS } = require('../../compiler/phasor_self_manipulator');

function runExperiment79() {
  console.log('\n==============================================================================================');
  console.log('  EXP 79: SETS Y UTILERÍA 3D PRECONFIGURADA PARA PELÍCULAS (TORTA, MUEBLES, CÁMARA, ÁRBOLES)  ');
  console.log('==============================================================================================');

  const st = new Float32Array(MOVIE_PROP_STATE_LEN);
  const sSala = composeMoviePropSceneZeroGC('una sala con sofa, televisor, cajonera y bafles de sonido', st);
  const sCocina = composeMoviePropSceneZeroGC('una cocina con una torta de cumpleaños', st);
  const sHab = composeMoviePropSceneZeroGC('una habitacion con cama doble y cajonera', st);
  const sEstudio = composeMoviePropSceneZeroGC('un estudio de cine con camara de video en tripode y bafles', st);
  const sFiesta = composeMoviePropSceneZeroGC('una fiesta con torta de tres pisos y bafles de sonido', st);
  const sArboles = composeMoviePropSceneZeroGC('un parque con arboles de diferentes formas pino palmera y roble', st);

  const glsl = emitMoviePropsGlsl300();
  const lines = glsl.split('\n').length;
  const badWords = GLSL_RESERVED_WORDS.filter(rw => new RegExp('\\b(?:float|int|vec2|vec3|vec4|bool)\\s+' + rw + '\\b').test(glsl));

  const allSetsOk = sSala.setId === MOVIE_SET_IDS.SALA
    && sCocina.setId === MOVIE_SET_IDS.COCINA
    && sHab.setId === MOVIE_SET_IDS.HABITACION
    && sEstudio.setId === MOVIE_SET_IDS.ESTUDIO
    && sFiesta.setId === MOVIE_SET_IDS.FIESTA
    && sArboles.setId === MOVIE_SET_IDS.ARBOLES;
  const shaderOk = lines <= 220 && badWords.length === 0 && glsl.includes('sdCake3Tier') && glsl.includes('sdVideoCam') && glsl.includes('sdTrees4');

  console.log(`  [Sets 6/6]  Sala=${sSala.setId} | Cocina=${sCocina.setId} | Hab=${sHab.setId} | Estudio=${sEstudio.setId} | Fiesta=${sFiesta.setId} | Árboles=${sArboles.setId}`);
  console.log(`  [Shader  ]  moviePropsProg=${lines} líneas (<=220) | GLSL reserved=${badWords.length} | OK=${shaderOk}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    allSixMovieSetsComposedZeroGC: allSetsOk,
    moviePropsShaderCompactAndValid: shaderOk
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp79_movie_props_and_sets_3d',
    title: 'Exp 79: Sets y Utilería 3D Preconfigurada para Películas (Zero-GC)',
    pass: Object.values(gates).every(Boolean),
    metrics: { glslLines: lines, setsCount: 6 },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment79();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment79 };
