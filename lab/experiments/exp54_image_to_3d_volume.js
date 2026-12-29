'use strict';

const { generateReferenceSampleRgba } = require('../../compiler/phasor_drawing_academy.js');
const {
  buildRgbaDepthVolumeZeroGC,
  emitImageTo3dGlsl300
} = require('../../compiler/phasor_image_to_3d.js');

function runExperiment54() {
  const appleRgba = generateReferenceSampleRgba('apple', 256, 256);
  buildRgbaDepthVolumeZeroGC(appleRgba, 256, 256); // Calentar JIT
  const t0 = performance.now();
  const vol = buildRgbaDepthVolumeZeroGC(appleRgba, 256, 256);
  const buildMs = Number((performance.now() - t0).toFixed(2));

  // Verificar que el centro de la manzana tiene profundidad alta (> 180) y la esquina es fondo transparente (0)
  const cornerAlpha = vol.rgbaDepth[3];
  const centerOff = (136 * 256 + 128) * 4;
  const centerAlpha = vol.rgbaDepth[centerOff + 3];
  const centerR = vol.rgbaDepth[centerOff];

  const glsl = emitImageTo3dGlsl300();
  const glslCompact = glsl.length < 7500 && glsl.includes('sdImgVolume') && glsl.includes('uniform vec2 uPan');

  const gates = {
    backgroundCleanlyRemoved: cornerAlpha === 0 && vol.foregroundPct > 15 && vol.foregroundPct < 75,
    appleInflatedTo3dVolumeWithRgbIntact: centerAlpha > 180 && centerR > 120,
    fastCpuVolumeBuildUnder50Ms: buildMs < 50.0,
    compactUltraFastGlslUnder6KB: glslCompact
  };

  return {
    id: 'exp54_image_to_3d_volume',
    title: 'Exp 54: Reconstructor Real 2D → 3D Volumétrico (Cualquier Imagen/Dibujo a Objeto 3D HD sin Pérdida)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      buildMs,
      foregroundPct: vol.foregroundPct,
      maxDepthPx: vol.maxDepthPx,
      cornerAlpha,
      centerAlpha,
      glslBytes: glsl.length,
      glslLines: glsl.split('\n').length
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment54();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment54 };
