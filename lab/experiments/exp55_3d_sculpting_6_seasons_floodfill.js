'use strict';

const {
  SCULPT_3D_SEASONS,
  buildSculpt3DSeasonZeroGC
} = require('../../compiler/phasor_image_to_3d.js');

/**
 * Crea un Husky sintético con FONDO BLANCO y PECHO BLANCO rodeado de pelaje gris oscuro
 * para demostrar matemáticamente que Flood-Fill preserva el pecho blanco SIN NINGÚN HUECO!
 */
function makeWhiteBgHuskyTestRgba(W = 128, H = 128) {
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      // Fondo blanco puro (252,252,252)
      let r = 252, g = 252, b = 252;
      const dOuter = Math.hypot((x - 64) / 36, (y - 68) / 42);
      const dInnerChest = Math.hypot((x - 64) / 16, (y - 72) / 18);
      if (dOuter <= 1.0) {
        // Pelaje exterior gris oscuro del Husky
        r = 62; g = 66; b = 74;
        // Pecho blanco PURO (mismo color exacto que el fondo!) rodeado por el pelaje
        if (dInnerChest <= 1.0) { r = 252; g = 252; b = 252; }
      }
      rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = 255;
    }
  }
  return rgba;
}

function runExperiment55() {
  const huskyRgba = makeWhiteBgHuskyTestRgba(128, 128);
  const seasons = [];
  for (let s = 1; s <= SCULPT_3D_SEASONS.length; s++) {
    const v = buildSculpt3DSeasonZeroGC(huskyRgba, 128, 128, s);
    seasons.push({ season: s, volumePct: v.volumePct, smoothnessPct: v.smoothnessPct, overall3dPct: v.overall3dPct });
  }
  const finalVol = buildSculpt3DSeasonZeroGC(huskyRgba, 128, 128, 6);
  const cornerAlpha = finalVol.rgbaDepth[3];
  const whiteChestAlpha = finalVol.rgbaDepth[(72 * 128 + 64) * 4 + 3];

  const s1 = seasons[0], s6 = seasons[5];
  const gates = {
    floodFillPreservesWhiteChestNoHoles: cornerAlpha === 0 && whiteChestAlpha > 180,
    sixSeasonsProgressive3dSculpting: s6.overall3dPct > s1.overall3dPct + 25.0 && s6.volumePct === 100.0,
    highSmoothnessNoStaircases: s6.smoothnessPct >= 75.0
  };

  return {
    id: 'exp55_3d_sculpting_6_seasons_floodfill',
    title: 'Exp 55: Escultura 3D en 6 Temporadas + Flood-Fill sin Huecos en Pecho Blanco',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      cornerAlpha,
      whiteChestAlpha,
      t1Overall3dPct: s1.overall3dPct,
      t6Overall3dPct: s6.overall3dPct,
      t6SmoothnessPct: s6.smoothnessPct
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment55();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment55 };
