'use strict';

const fs = require('fs');
const path = require('path');
const {
  emitCompositionalGlsl300,
  emitInteractionGlsl300
} = require('../../compiler/phasor_species_composer.js');

function runExperiment53() {
  const compGlsl = emitCompositionalGlsl300();
  const interGlsl = emitInteractionGlsl300();
  const markup = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'omnia_ui', 'markup.js'), 'utf8');
  const ctrl = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'omnia_ui', 'controller.js'), 'utf8');

  const hasFreePanGlsl = compGlsl.includes('uniform vec2 uPan') && compGlsl.includes('target += camRight * uPan.x')
    && interGlsl.includes('uniform vec2 uPan') && interGlsl.includes('target += camRight * uPan.x');
  const hasCleanFaceAndOneArm = compGlsl.includes('float ovalMask') && compGlsl.includes('float armL') && compGlsl.includes('float armR');
  const hasPanControlsUi = markup.includes('id="btnPanUp"') && markup.includes('id="btnPanDown"')
    && markup.includes('id="btnPanLeft"') && markup.includes('id="btnPanRight"')
    && ctrl.includes('e.button === 2 || e.shiftKey') && ctrl.includes("e.key === 'ArrowUp'");

  const gates = {
    glslFreePanCameraBothShaders: hasFreePanGlsl,
    cleanOvalFaceMaskAndSingleArmWave: hasCleanFaceAndOneArm,
    hudPanButtonsRightClickAndWasd: hasPanControlsUi
  };

  return {
    id: 'exp53_free_pan_camera_and_clean_face',
    title: 'Exp 53: Cámara Libre 3D (Pan Horizontal/Vertical uPan + Clic Der./WASD/HUD) + Rostro Limpio y Saludo 1 Brazo',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      compGlslLines: compGlsl.split('\n').length,
      interGlslLines: interGlsl.split('\n').length
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment53();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment53 };
