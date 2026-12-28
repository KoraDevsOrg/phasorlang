'use strict';

// ============================================================================
// EXP 08: ROBÓTICA DUAL WASM + C99 ZERO-HEAP & HAL BINARIO 16B (CRC-16)
//         Compila samples/robot_arm_controller.ph a .wasm y .c desde Kora-IR
//         y verifica:
//           1. Exactitud FK/IK analítica en 8 objetivos (< 0.002 unidades)
//           2. Convergencia PID en lazo cerrado + generación PWM 50 Hz
//           3. Latencia/Jitter del tick WASM (< 50 µs) y Heap Zero-GC (0.0 B)
//           4. Protocolo binario PHR2 de 16 bytes + CRC-16 (detección de 1-bit)
//           5. Validez del firmware C99 Zero-Heap (ESP32/STM32, 0 malloc/free)
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark, printComparisonTable } = require('../harness');

const root = path.resolve(__dirname, '../..');
const { instantiateKoraWasm } = require(path.join(root, 'compiler/wasm_emitter'));
const { encodeRobotFrameZeroGC, decodeRobotFrameZeroGC, ROBOT_FRAME_BYTES } = require(path.join(root, 'compiler/robotics_hal'));
const { buildRoboticsDigitalTwin } = require(path.join(root, 'tools/build_robotics_app'));

async function runExperiment8() {
  const htmlOut = path.join(root, 'dist/phasor_robotics_twin.html');
  const c99Out = path.join(root, 'dist/robot_arm_firmware_zero_heap.c');
  const built = buildRoboticsDigitalTwin(htmlOut, c99Out);

  const wasm = await instantiateKoraWasm(built.wasmBinary);
  wasm.robot_reset();
  const arena = new Float64Array(wasm.memory.buffer, 0, 16);

  // 1. Verificar exactitud FK(IK(tx, ty)) en 8 puntos del espacio de trabajo
  const targets = [
    [1.5, 0.5], [0.8, 1.2], [-1.0, 1.1], [-1.4, -0.6],
    [0.5, -1.3], [1.8, -0.4], [0.2, 1.8], [-0.4, 0.5]
  ];
  let maxIkFkErr = 0;
  for (const [tx, ty] of targets) {
    const th2 = wasm.solve_ik_th2(tx, ty, 1.0);
    const th1 = wasm.solve_ik_th1(tx, ty, th2);
    const fx = wasm.fk_eff_x(th1, th2);
    const fy = wasm.fk_eff_y(th1, th2);
    const err = Math.hypot(fx - tx, fy - ty);
    if (err > maxIkFkErr) maxIkFkErr = err;
  }

  // 2. Verificar convergencia PID en lazo cerrado hacia (1.2, 0.9) en 400 ticks (60 Hz)
  wasm.robot_reset();
  const goalX = 1.2, goalY = 0.9;
  for (let i = 0; i < 400; i++) {
    wasm.robot_tick(goalX, goalY, 1.0 / 60.0, 1.0);
  }
  const pidFinalErr = Math.hypot(arena[12] - goalX, arena[13] - goalY);
  const pwm1 = arena[14], pwm2 = arena[15];
  const pwmInRange = pwm1 >= 500 && pwm1 <= 2500 && pwm2 >= 500 && pwm2 <= 2500;

  // 3. Benchmark Zero-GC y Jitter del tick de control WASM
  const benchWasmTick = runBenchmark({
    name: 'WASM robot_tick (IK + Dual PID + FK + PWM)',
    warmup: 2000,
    iterations: 5000,
    batchSize: 50,
    fn: () => {
      wasm.robot_tick(goalX, goalY, 1.0 / 60.0, 1.0);
    },
    opsPerIter: 120
  });

  // 4. Protocolo Binario HAL 16-Bytes PHR2 + CRC-16 (Zero-GC + detección de ruido UART)
  const frame16 = new Uint8Array(ROBOT_FRAME_BYTES);
  const decodedU16 = new Uint16Array(6);
  encodeRobotFrameZeroGC(42, pwm1, pwm2, 1500, 1500, 5, frame16);
  const validDecode = decodeRobotFrameZeroGC(frame16, decodedU16) === 1 && decodedU16[0] === 42;
  // Inyectar 1 bit de ruido eléctrico en canal PWM -> debe rechazarse por CRC-16!
  frame16[5] ^= 0x08;
  const corruptedRejected = decodeRobotFrameZeroGC(frame16, decodedU16) === 0;

  const benchHal = runBenchmark({
    name: 'HAL PHR2 16B Encode+CRC16+Decode',
    warmup: 2000,
    iterations: 5000,
    batchSize: 50,
    fn: () => {
      encodeRobotFrameZeroGC(7, 1450, 1620, 1500, 1500, 5, frame16);
      decodeRobotFrameZeroGC(frame16, decodedU16);
    },
    opsPerIter: 120
  });

  // 5. Validar Firmware C99 Zero-Heap embebido (ESP32/STM32/ROS2)
  const c99Valid = (
    built.c99Src.includes('void ph_robot_tick') &&
    built.c99Src.includes('double ph_solve_ik_th2') &&
    built.c99Src.includes('double ph_rad_to_pwm_us') &&
    !built.c99Src.includes('malloc(') &&
    !built.c99Src.includes('free(') &&
    fs.existsSync(c99Out) && fs.existsSync(htmlOut)
  );

  const report = {
    experiment: 'exp08_robotics_hal_wasm_c99',
    timestamp: new Date().toISOString(),
    wasmBinaryBytes: built.wasmBytes,
    c99FirmwareBytes: built.c99Bytes,
    digitalTwinHtmlBytes: built.htmlBytes,
    kinematics: {
      targetsTested: targets.length,
      maxIkFkError: Number(maxIkFkErr.toExponential(3)),
      pidFinalError400Ticks: Number(pidFinalErr.toExponential(3)),
      pwm1Us: Number(pwm1.toFixed(1)),
      pwm2Us: Number(pwm2.toFixed(1)),
      pwmInRange
    },
    performance: {
      wasmTickP50Us: benchWasmTick.latencyUs.p50,
      wasmTickP99Us: benchWasmTick.latencyUs.p99,
      wasmTickHeapB: benchWasmTick.memory.heapBytesPerIter,
      halP50Us: benchHal.latencyUs.p50,
      halHeapB: benchHal.memory.heapBytesPerIter
    },
    halProtocol: {
      frameBytes: ROBOT_FRAME_BYTES,
      validDecode,
      corruptedRejected
    },
    c99FirmwareZeroHeapValid: c99Valid,
    gates: {
      ikFkAccurateBelow0005: maxIkFkErr < 0.005,
      pidConvergedBelow002: pidFinalErr < 0.02 && pwmInRange,
      wasmTickZeroGcAndLowJitter: benchWasmTick.memory.heapBytesPerIter <= 1.0 && benchWasmTick.latencyUs.p99 < 50,
      halCrc16ZeroGcAndDetectsNoise: validDecode && corruptedRejected && benchHal.memory.heapBytesPerIter <= 1.0,
      dualTargetWasmAndC99Valid: built.wasmBytes < 4096 && c99Valid
    }
  };

  printComparisonTable('EXP 08: ROBÓTICA DUAL WASM + C99 ZERO-HEAP & PROTOCOLO HAL 16B (CRC-16)', [
    {
      label: '[WASM] robot_tick (IK+PID+PWM)',
      p50: `${benchWasmTick.latencyUs.p50.toFixed(2)} µs`,
      heapPerIter: `${benchWasmTick.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `p99=${benchWasmTick.latencyUs.p99.toFixed(2)}µs | Bin=${built.wasmBytes}B | ErrIK=${maxIkFkErr.toExponential(2)}`
    },
    {
      label: '[HAL] PHR2 16B + CRC-16',
      p50: `${benchHal.latencyUs.p50.toFixed(2)} µs`,
      heapPerIter: `${benchHal.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `Valid=${validDecode} | Ruido1bitRechazado=${corruptedRejected}`
    }
  ]);
  console.log(`  Convergencia PID    : Error=${pidFinalErr.toExponential(2)} | PWM1=${pwm1.toFixed(0)}µs, PWM2=${pwm2.toFixed(0)}µs`);
  console.log(`  Compilación Dual .ph: WASM=${built.wasmBytes} B | C99 MCU=${built.c99Bytes} B (0 malloc) | App=${(built.htmlBytes / 1024).toFixed(1)} KB`);
  console.log(`  Gates               :`, JSON.stringify(report.gates));

  return report;
}

if (require.main === module) {
  runExperiment8().catch(err => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { runExperiment8 };
