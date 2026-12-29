'use strict';

const fs = require('fs');
const path = require('path');
const {
  PhasorSpeciesBankZeroGC,
  emitCompositionalGlsl300
} = require('../../compiler/phasor_species_composer.js');

function runExperiment52() {
  const bank = new PhasorSpeciesBankZeroGC();
  const st = new Float32Array(48);

  // 1. Detectar expresiones faciales vivas (guiñar/matar el ojo, boca cerrada, sonreír)
  bank.composeSceneZeroGC('una mujer guiñando el ojo en la pradera', st);
  const winkCompose = st[45] === 1;

  const edClosed = bank.editActiveSceneZeroGC('que tenga la boca cerrada', st);
  const closedAfter = st[45] === 2 && st[29] === 0;

  const edWink = bank.editActiveSceneZeroGC('ahora que mate el ojo', st);
  const winkAfter = st[45] === 1;

  const edSmile = bank.editActiveSceneZeroGC('que sonría', st);
  const smileAfter = st[45] === 3;

  // 2. Verificar shader (guiño en ojo derecho + labios expresivos + proyección HD 256x256 uHasNeuralTex > 1.5)
  const glsl = emitCompositionalGlsl300();
  const hasGlslExpr = glsl.includes('float isWink') && glsl.includes('float winkLine')
    && glsl.includes('float smileCurve') && glsl.includes('uHasNeuralTex > 1.5');

  // 3. Verificar campo de nombre personalizado y puente "Dar Vida en 3D" en UI
  const markup = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'omnia_ui', 'markup.js'), 'utf8');
  const hasCustomNameAnd3dBridge = markup.includes('id="drawCustomName"')
    && markup.includes('id="btnBringDrawingTo3D"')
    && markup.includes('id="learnedDrawingsChips"');

  const gates = {
    facialExpressionsRouting: winkCompose && edClosed.edited && closedAfter && edWink.edited && winkAfter && edSmile.edited && smileAfter,
    glslWinkSmileClosedMouthAndHdProj: hasGlslExpr,
    customNameAndBringTo3dUi: hasCustomNameAnd3dBridge
  };

  return {
    id: 'exp52_living_drawing_3d_expressions',
    title: 'Exp 52: Puente Vivo 2D→3D (Nombre Personalizado + Expresiones: Guiñar/Matar Ojo, Boca Cerrada, Sonrisa)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      winkExprId: 1,
      closedMouthExprId: 2,
      smileExprId: 3
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment52();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment52 };
