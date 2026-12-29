'use strict';

const { SCULPTURE_3D_LESSONS } = require('../../ai/curriculum/sculpture_3d_course.js');
const {
  buildSculpt3DSeasonZeroGC,
  emitImageTo3dGlsl300
} = require('../../compiler/phasor_image_to_3d.js');

function makeHuskyWithRedTongueFront(W = 128, H = 128) {
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      let r = 250, g = 250, b = 250;
      if (Math.hypot((x - 64) / 36, (y - 64) / 42) <= 1.0) {
        r = 72; g = 76; b = 82; // Pelaje gris oscuro exterior
        if (Math.hypot(x - 64, y - 64) <= 10) { r = 235; g = 65; b = 95; } // Lengua rosada/roja en el centro del frente!
      }
      rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = 255;
    }
  }
  return rgba;
}

function runExperiment56() {
  const front = makeHuskyWithRedTongueFront(128, 128);
  const vol = buildSculpt3DSeasonZeroGC(front, 128, 128, 6, null);

  // Verificar Invariante Dorsal:
  // En el centro del FRENTE (x=64, y=64) está la lengua rosada (R > 200).
  // En el centro de la ESPALDA (mitad derecha del atlas: x=128+64, y=64) debe haber pelaje gris (R < 110), ¡NO la lengua!
  const atlasW = vol.atlasWidth;
  const fOff = (64 * atlasW + 64) * 4;
  const bOff = (64 * atlasW + 128 + 64) * 4;
  const frontCenterR = vol.atlasRgba[fOff];
  const backCenterR = vol.atlasRgba[bOff];
  const backCenterAlpha = vol.atlasRgba[bOff + 3];

  const glsl = emitImageTo3dGlsl300();
  const hasStudioAndDualAtlas = glsl.includes('uSculptActive') && glsl.includes('float dPed')
    && glsl.includes('float dArm') && glsl.includes('vec3 cBack') && glsl.length < 7500;

  const gates = {
    sculptureCourse6LessonsReady: SCULPTURE_3D_LESSONS.length === 6,
    dualAtlasDorsalInvariantNoFaceOnBack: atlasW === 256 && frontCenterR > 200 && backCenterR < 115 && backCenterAlpha > 180,
    glslSculptorTurntableAndRobotArm: hasStudioAndDualAtlas
  };

  return {
    id: 'exp56_sculptor_tutorial_dualview_3d',
    title: 'Exp 56: Curso Escultura 3D + Taller Simulado con Brazo Robot + Atlas Dual Frente/Espalda (0 rostro atrás)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      courseLessons: SCULPTURE_3D_LESSONS.length,
      atlasDims: `${vol.atlasWidth}x${vol.height}`,
      frontCenterRed: frontCenterR,
      backCenterRed: backCenterR,
      glslBytes: glsl.length
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment56();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment56 };
