'use strict';

const fs = require('fs');
const path = require('path');
const {
  emitCompositionalGlsl300,
  emitInteractionGlsl300
} = require('../../compiler/phasor_species_composer.js');

function runExperiment48() {
  const compGlsl = emitCompositionalGlsl300();
  const interGlsl = emitInteractionGlsl300();
  const ctrlSrc = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'omnia_ui', 'controller.js'), 'utf8');

  // 1. Verificar LOD microscópico de piel (poros, arrugas, SSS y uñas) en ambos shaders
  const hasCompSkinLod = compGlsl.includes('float microLod') && compGlsl.includes('float pore1') && compGlsl.includes('vec3 sss');
  const hasInterSkinLod = interGlsl.includes('float microLod') && interGlsl.includes('float isNail') && interGlsl.includes('float wrinkle') && interGlsl.includes('vec3 sss');

  // 2. Verificar rango de zoom restaurado (0.35x .. 12.0x) + dirección natural (-e.deltaY) + botones HUD
  const hasMacroZoom = ctrlSrc.includes('Math.exp(-e.deltaY') && ctrlSrc.includes('Math.min(12.0') && ctrlSrc.includes("getElementById('btnZoomIn')");

  // 3. Verificar que el shader de interacción sigue compacto (< 15 KB) para compilar rápido en ANGLE/D3D11
  const interCompact = interGlsl.length < 15000;

  const gates = {
    compShaderSkinPoresAndSss: hasCompSkinLod,
    interShaderWrinklesNailsAndSss: hasInterSkinLod,
    macroZoom12xAndHudButtons: hasMacroZoom,
    interactionShaderCompactUnder15KB: interCompact
  };

  return {
    id: 'exp48_adaptive_skin_lod_and_zoom',
    title: 'Exp 48: Zoom Libre 12x Macro + LOD Microscópico de Piel (Poros, Arrugas, Uñas y Subsurface Scattering)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      interGlslBytes: interGlsl.length,
      interGlslLines: interGlsl.split('\n').length,
      compGlslLines: compGlsl.split('\n').length,
      maxZoomFactor: 12.0
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment48();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment48 };
