'use strict';

// ============================================================================
// EXP 73: SALTO 2 — LABORATORIO DE ROBÓTICA ZERO-GC (FÍSICA RK4 + PID EVOLUTIVO
//         + CINEMÁTICA INVERSA 3-DOF VERIFICADA POR FK + FIRMWARE C99/ESP32)
// ============================================================================

const { performance } = require('perf_hooks');
const { PhasorRoboticsLabZeroGC } = require('../../compiler/phasor_robotics_lab');

function runExperiment73() {
  console.log('\n==============================================================================================');
  console.log('  EXP 73: SALTO 2 — ROBÓTICA RK4 (PID EVOLUTIVO + BRAZO IK 3-DOF + FIRMWARE C99/ESP32)        ');
  console.log('==============================================================================================');

  const lab = new PhasorRoboticsLabZeroGC();

  // 1. Evolución de Controlador PID+PD sobre Péndulo Invertido RK4 con empujón +6N a t=2.0s
  const t0 = performance.now();
  const evo = lab.evolveSelfBalancingPidZeroGC();
  const evoMs = Number((performance.now() - t0).toFixed(1));
  const pidOk = evo.baseline.fell && !evo.eval.fell && evo.eval.survivedSteps === 400 && evo.eval.finalAngleDeg < 2.0 && evo.eval.score >= 80;

  // 2. Cinemática Inversa + Directa 3-DOF (validada por FK < 1e-9 m + PWM válido)
  const ik = lab.solveRoboticArmIKZeroGC(0.35, 0.25, 0.22);
  const ikOk = Boolean(
    ik.reachable && ik.fkVerified && ik.fkErrorM < 1e-9 &&
    ik.pwmUs.servo0 >= 500 && ik.pwmUs.servo0 <= 2500 &&
    ik.pwmUs.servo1 >= 500 && ik.pwmUs.servo1 <= 2500
  );

  // 3. Emisión de Firmware C99 / ESP32 Zero-Heap (0 malloc/free)
  const c99 = lab.emitRoboticsC99Firmware();
  const c99Ok = c99.includes('kora_pid_step') && c99.includes('kora_pwm_duty_10bit') && !/\b(malloc|calloc|realloc|free)\b/.test(c99);

  console.log(`  [PID RK4 ]  Libre=${evo.baseline.survivedSec}s (cayó) -> Evol=${evo.eval.survivedSec}s (${evo.eval.score}/100, θ_fin=${evo.eval.finalAngleDeg}°) en ${evoMs} ms`);
  console.log(`  [Brazo IK]  Base=${ik.anglesDeg.baseYaw}°, Hombro=${ik.anglesDeg.shoulder}°, Codo=${ik.anglesDeg.elbow}° | FK err=${ik.fkErrorM.toExponential(1)} m | PWM=${ik.pwmUs.servo0}/${ik.pwmUs.servo1}/${ik.pwmUs.servo2} µs`);
  console.log(`  [C99/ESP ]  ${c99.length} bytes | Zero-Heap=${c99Ok}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    cartPolePidEvolvedSurvives4SecAndPush: pidOk,
    roboticArm3DofIkVerifiedByFkSubNanometer: ikOk,
    c99Esp32FirmwareZeroHeapValid: c99Ok,
    fastRk4EvolutionSub250Ms: evoMs < 250
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp73_salto2_robotics_pid_ik_c99',
    title: 'Exp 73: Salto 2 — Laboratorio de Robótica RK4 (PID Evolutivo + Brazo IK 3-DOF + C99/ESP32)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      evoMs,
      pidScore: evo.eval.score,
      finalAngleDeg: evo.eval.finalAngleDeg,
      fkErrorM: ik.fkErrorM,
      c99Bytes: c99.length
    },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment73();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment73 };
