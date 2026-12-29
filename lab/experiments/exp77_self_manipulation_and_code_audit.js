'use strict';

// ============================================================================
// EXP 77: AUTO-MANIPULACIÓN ROBÓTICA DEL VISOR 3D + AUTO-EVALUACIÓN REAL
//         DEL PROPIO CÓDIGO DE KORA-OMNIA (ZERO-GC, GLSL ES 3.00, .PHB)
// ============================================================================

const fs = require('fs');
const path = require('path');
const { PhasorSelfManipulatorZeroGC } = require('../../compiler/phasor_self_manipulator');
const { emitCompositionalGlsl300, emitInteractionGlsl300, emitDragonFlightGlsl300 } = require('../../compiler/phasor_species_composer');
const { KoraBrainV2ZeroGC } = require('../../compiler/kora_brain_v2');

function runExperiment77() {
  console.log('\n==============================================================================================');
  console.log('  EXP 77: MANIPULACIÓN ROBÓTICA DEL VISOR 3D + AUTO-EVALUACIÓN REAL DEL PROPIO CÓDIGO         ');
  console.log('==============================================================================================');

  const manip = new PhasorSelfManipulatorZeroGC();

  // 1. Prueba Zero-GC de manipulación robótica de cámara (warmup TurboFan + 5,000 pasos en caliente)
  const cmd = manip.parseManipulationCommand('gira a la derecha desde arriba y acerca el zoom para ver las escamas');
  const camBuf = new Float64Array([0.0, 0.0, 0.0, 0.0, 1.0]);
  manip.scheduleCameraManeuverZeroGC(cmd.ox, cmd.oy, cmd.px, cmd.py, cmd.zm, 6000);
  for (let w = 0; w < 5000; w++) manip.stepCameraControlZeroGC(camBuf);
  manip.scheduleCameraManeuverZeroGC(cmd.ox, cmd.oy, cmd.px, cmd.py, cmd.zm, 5000);
  camBuf.set([0.0, 0.0, 0.0, 0.0, 1.0]);
  if (typeof global.gc === 'function') global.gc();
  const h0 = process.memoryUsage().heapUsed;
  for (let i = 0; i < 5000; i++) manip.stepCameraControlZeroGC(camBuf);
  if (typeof global.gc === 'function') global.gc();
  const heapDelta = Math.max(0, process.memoryUsage().heapUsed - h0);
  const bytesPerStep = heapDelta / 5000;
  const camMovedOk = camBuf[0] > 0.9 && camBuf[1] > 0.45 && camBuf[4] > 2.0;

  // 2. Auto-evaluación REAL del propio código de Kora-Omnia
  const ctrlSrc = fs.readFileSync(path.resolve(__dirname, '../../tools/omnia_ui/controller.js'), 'utf8');
  const loopStart = ctrlSrc.indexOf('function renderGlLoop');
  const hotLoopSource = loopStart >= 0 ? ctrlSrc.slice(loopStart, loopStart + 3200) : '';

  const phbPath = path.resolve(__dirname, '../../ai/models/kora_brain_weights.phb');
  const brain = new KoraBrainV2ZeroGC();
  if (fs.existsSync(phbPath)) {
    const raw = fs.readFileSync(phbPath);
    brain.importPhbWeightsBinary(new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength));
  }
  const distPath = path.resolve(__dirname, '../../dist/kora_omnia_agent.html');
  const bundleKb = fs.existsSync(distPath) ? (fs.statSync(distPath).size / 1024) : 0;

  const audit = manip.auditOwnCode({
    shaders: {
      compProg: emitCompositionalGlsl300(),
      interactProg: emitInteractionGlsl300(),
      dragonProg: emitDragonFlightGlsl300()
    },
    hotLoopSource,
    brain,
    netBlocked: true,
    bundleKb
  });

  // 3. Prueba negativa de honestidad: verificar que SÍ atrapa una palabra reservada GLSL (`float active`)
  const badAudit = manip.auditOwnCode({
    shaders: { badTest: '#version 300 es\nprecision highp float;\nvoid main(){ float active = 1.0; }' },
    hotLoopSource: 'function renderGlLoop(){ const x = new Array(10); }',
    netBlocked: true
  });
  const catchesRealBugsOk = badAudit.findingsCount >= 2 && badAudit.score < 70;

  console.log(`  [Visor 3D]  Acciones=${cmd.actions.join(', ')} | CamFinal=[ox=${camBuf[0].toFixed(2)}, oy=${camBuf[1].toFixed(2)}, zm=${camBuf[4].toFixed(2)}×] | Heap/paso=${bytesPerStep.toFixed(2)} B`);
  console.log(`  [Auditor ]  Score=${audit.score}/100 | Passed=${audit.passedCount} | Findings=${audit.findingsCount} | Brain=${audit.brainNeurons}n (${audit.brainProbeMs} ms) | AuditTime=${audit.elapsedMs} ms`);
  console.log(`  [BugTrap ]  Detecta GLSL reserved + heap leak=${catchesRealBugsOk} (badScore=${badAudit.score}/100, findings=${badAudit.findingsCount})`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    roboticViewportManipulationZeroGC: camMovedOk && bytesPerStep < 24,
    ownCodeSelfAuditHighScoreAndFast: audit.score >= 90 && audit.findingsCount === 0 && audit.brainNeurons >= 1000,
    selfAuditorCatchesRealGlslAndGcBugs: catchesRealBugsOk
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp77_self_manipulation_and_code_audit',
    title: 'Exp 77: Manipulación Robótica del Visor 3D + Auto-Evaluación Real del Propio Código',
    pass: Object.values(gates).every(Boolean),
    metrics: { score: audit.score, brainNeurons: audit.brainNeurons, auditMs: audit.elapsedMs, heapDelta },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment77();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment77 };
