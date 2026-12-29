'use strict';

// ============================================================================
// EXP 03: COMPILADOR SOBERANO KORA-IR -> WASM BINARIO NATIVO & C99 ZERO-HEAP
//         vs PVM v2 INTÉRPRETE vs JAVASCRIPT V8 vs JAVA 21 (OPENJDK JVM)
//
// Mide:
//   1. Exactitud matemática (Phasor v2 WASM == PVM v2 == JS == Java 21)
//   2. Velocidad (p50/p99 µs) y Heap Zero-GC (0.0 B/iter en WASM)
//   3. Tamaño del binario .wasm (< 1 KB), cold start y RAM vs JVM Java 21
//   4. Reducción de tamaño de bytecode (Kora-IR CALL/RET + Optimizador vs v1 Inlining)
//   5. Validez del emisor C99 Zero-Heap para Desktop/Móvil/Robótica MCU
// ============================================================================

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { runBenchmark, printComparisonTable } = require('../harness');

const root = path.resolve(__dirname, '../..');
const { parseToKoraIR, optimizeKoraIR, emitPVMv2Bytecode } = require(path.join(root, 'compiler/kora_ir'));
const { emitWasmBinary, instantiateKoraWasm } = require(path.join(root, 'compiler/wasm_emitter'));
const { emitC99 } = require(path.join(root, 'compiler/c99_emitter'));
const { compilePhasorToBytecode } = require(path.join(root, 'tools/phasor_bundler'));
const { MicroPhasorVM } = require(path.join(root, 'runtime/phasor_runtime'));

// Programa benchmark escrito en PhasorLang v2:
// Controlador PID + Cinemática + Arena SoA de telemetría (5000 pasos por corrida)
const PHASOR_V2_BENCH_SRC = `
signal kp = 1.8
signal ki = 0.25
signal kd = 0.08
signal dt_fixed = 1.0 / 120.0
signal drag = 0.995 + (0.0 * 999.0)
signal arena = alloc_soa(2.0, 64.0)
signal last_pos = 0.0

fn clamp_val(v: f64, lo: f64, hi: f64) -> f64 {
    if (v < lo) { return lo }
    if (v > hi) { return hi }
    return v
}

fn pid_step(err: f64, prev_err: f64, integ: f64, dt: f64) -> f64 {
    let deriv = (err - prev_err) / dt
    let raw = (kp * err) + (ki * integ) + (kd * deriv)
    return clamp_val(raw, -50.0, 50.0)
}

fn simulate_robot(steps: f64) -> f64 {
    let pos = 0.0
    let vel = 0.0
    let integ = 0.0
    let prev_err = 0.0
    let target = 10.0
    let dt = dt_fixed
    let i = 0.0
    if (0.0) {
        pos = pos + 999999.0
    }
    while (i < steps) {
        let err = target - pos
        integ = clamp_val(integ + (err * dt), -20.0, 20.0)
        let force = pid_step(err, prev_err, integ, dt)
        vel = (vel + (force * dt)) * drag
        pos = pos + (vel * dt)
        let slot = i % 64.0
        set_soa(arena, 0.0, slot, 64.0, pos)
        set_soa(arena, 1.0, slot, 64.0, vel)
        prev_err = err
        i = i + 1.0
    }
    return pos + (get_soa(arena, 0.0, 63.0, 64.0) * 0.0)
}

fn simulate_robot_void(steps: f64) -> void {
    last_pos = simulate_robot(steps)
}
`;

// Programa de prueba para comparar tamaño de bytecode (v1 macro-inlining vs v2 CALL/RET + optimizador)
const REUSE_PROGRAM_SRC = `
signal acc = 0.0
compute_wave(x, freq, phase) = {
    a = sin((x * freq) + phase)
    b = cos((x * freq) - phase)
    c = (a * a) + (b * b) + (2.0 * 3.14159265)
    d = sqrt(abs(c)) * 1.0 + 0.0
    d
}
screen main {
    s = 0.0
    s = s + compute_wave(1.0, 2.0, 0.1)
    s = s + compute_wave(2.0, 2.0, 0.2)
    s = s + compute_wave(3.0, 2.0, 0.3)
    s = s + compute_wave(4.0, 2.0, 0.4)
    s = s + compute_wave(5.0, 2.0, 0.5)
    s = s + compute_wave(6.0, 2.0, 0.6)
    s = s + compute_wave(7.0, 2.0, 0.7)
    s = s + compute_wave(8.0, 2.0, 0.8)
    s = s + compute_wave(9.0, 2.0, 0.9)
    s = s + compute_wave(10.0, 2.0, 1.0)
    s = s + compute_wave(11.0, 2.0, 1.1)
    s = s + compute_wave(12.0, 2.0, 1.2)
    acc = s
}
`;

// Referencia exacta escrita a mano en JavaScript V8
function jsSimulateRobot(steps) {
  const heap = jsSimulateRobot._heap;
  const kp = 1.8, ki = 0.25, kd = 0.08, dt = 1.0 / 120.0, drag = 0.995;
  let pos = 0.0, vel = 0.0, integ = 0.0, prevErr = 0.0;
  const target = 10.0;
  for (let i = 0; i < steps; i++) {
    const err = target - pos;
    let ni = integ + err * dt;
    if (ni < -20.0) ni = -20.0; else if (ni > 20.0) ni = 20.0;
    integ = ni;
    const deriv = (err - prevErr) / dt;
    let force = kp * err + ki * integ + kd * deriv;
    if (force < -50.0) force = -50.0; else if (force > 50.0) force = 50.0;
    vel = (vel + force * dt) * drag;
    pos = pos + vel * dt;
    const slot = i & 63;
    heap[slot] = pos;
    heap[64 + slot] = vel;
    prevErr = err;
  }
  return pos;
}
jsSimulateRobot._heap = new Float64Array(128);

// Benchmark real en OpenJDK 21 (compilado y ejecutado si javac/java existen)
function runJava21Comparison(steps) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phasor-java-bench-'));
  const javaFile = path.join(tmpDir, 'BenchRobot.java');
  const javaSrc = `
public class BenchRobot {
  static double[] heap = new double[128];
  static double clamp(double v, double lo, double hi) {
    if (v < lo) return lo;
    if (v > hi) return hi;
    return v;
  }
  static double pidStep(double err, double prevErr, double integ, double dt) {
    double deriv = (err - prevErr) / dt;
    return clamp(1.8 * err + 0.25 * integ + 0.08 * deriv, -50.0, 50.0);
  }
  static double simulate(int steps) {
    double pos = 0.0, vel = 0.0, integ = 0.0, prevErr = 0.0, target = 10.0, dt = 1.0 / 120.0;
    for (int i = 0; i < steps; i++) {
      double err = target - pos;
      integ = clamp(integ + err * dt, -20.0, 20.0);
      double force = pidStep(err, prevErr, integ, dt);
      vel = (vel + force * dt) * 0.995;
      pos = pos + vel * dt;
      int slot = i & 63;
      heap[slot] = pos;
      heap[64 + slot] = vel;
      prevErr = err;
    }
    return pos;
  }
  public static void main(String[] args) {
    int steps = Integer.parseInt(args[0]);
    double res = 0.0;
    for (int w = 0; w < 2000; w++) res = simulate(steps);
    int iters = 3000;
    long t0 = System.nanoTime();
    for (int k = 0; k < iters; k++) res = simulate(steps);
    long t1 = System.nanoTime();
    double usPerIter = ((t1 - t0) / (double) iters) / 1000.0;
    Runtime rt = Runtime.getRuntime();
    long usedKB = (rt.totalMemory() - rt.freeMemory()) / 1024;
    long totalKB = rt.totalMemory() / 1024;
    System.out.printf(java.util.Locale.US, "%.10f|%.3f|%d|%d%n", res, usPerIter, usedKB, totalKB);
  }
}
`;
  try {
    fs.writeFileSync(javaFile, javaSrc, 'utf8');
    execFileSync('javac', [javaFile], { stdio: 'pipe' });
    const coldStart0 = process.hrtime.bigint();
    const stdout = execFileSync('java', ['-cp', tmpDir, 'BenchRobot', String(steps)], { encoding: 'utf8', stdio: 'pipe' }).trim();
    const coldStartMs = Number(process.hrtime.bigint() - coldStart0) / 1e6;
    const [valStr, usStr, usedKBStr, totalKBStr] = stdout.split('|');
    return {
      available: true,
      result: parseFloat(valStr),
      meanUs: parseFloat(usStr),
      jvmUsedHeapKB: parseInt(usedKBStr, 10),
      jvmReservedHeapKB: parseInt(totalKBStr, 10),
      coldStartTotalMs: Number(coldStartMs.toFixed(1))
    };
  } catch (err) {
    return { available: false, error: err.message };
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) {}
  }
}

async function runExperiment3() {
  const STEPS = 1000; // 1000 pasos de control robótico PID + SoA por iteración

  // 1. Compilar PhasorLang v2 -> Kora-IR Optimizado -> WASM Binario + PVM v2 + C99
  const tCompile0 = process.hrtime.bigint();
  const ir = optimizeKoraIR(parseToKoraIR(PHASOR_V2_BENCH_SRC));
  const wasmOut = emitWasmBinary(ir);
  const pvmOut = emitPVMv2Bytecode(ir);
  const c99Src = emitC99(ir);
  const compileMs = Number(process.hrtime.bigint() - tCompile0) / 1e6;

  // Instanciar WASM binario nativo emitido por nuestro compilador (0 deps)
  const tInst0 = process.hrtime.bigint();
  const wasmExports = await instantiateKoraWasm(wasmOut.binary);
  const wasmColdStartMs = Number(process.hrtime.bigint() - tInst0) / 1e6;

  // Verificar exactitud contra JS nativo
  const refVal = jsSimulateRobot(STEPS);
  const wasmVal = wasmExports.simulate_robot(STEPS);
  const wasmErr = Math.abs(wasmVal - refVal);

  // Preparar PVM v2 intérprete (llamando directamente a simulate_robot vía ARG0=R200, RET=R216)
  const vm = new MicroPhasorVM(pvmOut.bytecode, pvmOut.constPool, pvmOut.strings);
  vm.run(0, 800, 600); // init globals
  const simPc = pvmOut.fnRoutes.simulate_robot;
  vm.rScalar[200] = STEPS;
  vm.run(simPc, 800, 600);
  const pvmVal = vm.rScalar[216];
  const pvmErr = Math.abs(pvmVal - refVal);

  // 2. Benchmarks de rendimiento y Zero-GC (ABI Zero-GC void: resultado escrito en memoria lineal/signal)
  const sinkBuf = new Float64Array(1);
  const benchWasm = runBenchmark({
    name: 'Phasor v2 -> WASM Binario Nativo (Zero-GC ABI)',
    warmup: 1500,
    iterations: 3000,
    batchSize: 50,
    fn: () => {
      wasmExports.simulate_robot_void(STEPS);
    },
    opsPerIter: STEPS * 18
  });

  // Nota: Resetear heapPtr en PVM para evitar desborde tras miles de corridas
  const benchPvm = runBenchmark({
    name: 'Phasor v2 -> PVM v2 Intérprete (CALL/RET)',
    warmup: 30,
    iterations: 150,
    batchSize: 10,
    fn: () => {
      vm.heapPtr = 0;
      vm.rScalar[200] = STEPS;
      vm.run(simPc, 800, 600);
      sinkBuf[0] = vm.rScalar[216];
    },
    opsPerIter: vm.lastCycles
  });

  const benchJs = runBenchmark({
    name: 'JavaScript V8 Nativo (referencia manual)',
    warmup: 1500,
    iterations: 3000,
    batchSize: 50,
    fn: () => {
      sinkBuf[0] = jsSimulateRobot(STEPS);
    },
    opsPerIter: STEPS * 18
  });

  const javaBench = runJava21Comparison(STEPS);

  // 3. Experimento 3B: Compresión de código (Kora-IR CALL/RET + Optimizador vs v1 Macro-Inlining)
  const v1Comp = compilePhasorToBytecode(REUSE_PROGRAM_SRC);
  const v2IrReuse = optimizeKoraIR(parseToKoraIR(REUSE_PROGRAM_SRC));
  const v2Comp = emitPVMv2Bytecode(v2IrReuse);
  const codeReductionPct = Number(((1 - v2Comp.bytecode.length / v1Comp.bytecode.length) * 100).toFixed(2));

  // 4. Validación del Emisor C99 Zero-Heap
  const c99Valid = (
    c99Src.includes('double ph_simulate_robot') &&
    c99Src.includes('double ph_pid_step') &&
    !c99Src.includes('malloc(') &&
    !c99Src.includes('free(')
  );

  const speedupWasmVsPvm = Number((benchPvm.latencyUs.p50 / benchWasm.latencyUs.p50).toFixed(1));
  const ratioWasmVsJs = Number((benchJs.latencyUs.p50 / benchWasm.latencyUs.p50).toFixed(2));

  const report = {
    experiment: 'exp03_compiler_wasm_vs_js_java',
    timestamp: new Date().toISOString(),
    compileTimeMs: Number(compileMs.toFixed(2)),
    optimizerStats: ir.stats,
    wasm: {
      binaryBytes: wasmOut.byteLength,
      coldStartMs: Number(wasmColdStartMs.toFixed(3)),
      p50Us: benchWasm.latencyUs.p50,
      p99Us: benchWasm.latencyUs.p99,
      heapBytesPerIter: benchWasm.memory.heapBytesPerIter,
      result: wasmVal,
      errorVsRef: wasmErr
    },
    pvmV2: {
      instructions: pvmOut.bytecode.length,
      p50Us: benchPvm.latencyUs.p50,
      heapBytesPerIter: benchPvm.memory.heapBytesPerIter,
      result: pvmVal,
      errorVsRef: pvmErr
    },
    jsV8: {
      p50Us: benchJs.latencyUs.p50,
      heapBytesPerIter: benchJs.memory.heapBytesPerIter,
      result: refVal
    },
    java21: javaBench,
    codeSizeOptimization: {
      v1MacroInliningInstr: v1Comp.bytecode.length,
      v2KoraIrCallRetInstr: v2Comp.bytecode.length,
      reductionPct: codeReductionPct,
      optimizerStats: v2IrReuse.stats
    },
    c99: {
      bytes: Buffer.byteLength(c99Src, 'utf8'),
      zeroHeapValid: c99Valid
    },
    comparisons: {
      speedupWasmVsPvm,
      ratioWasmVsJs
    },
    gates: {
      wasmOutputMatchesRef: wasmErr < 1e-10,
      pvmOutputMatchesRef: pvmErr < 1e-10,
      wasmZeroGc: benchWasm.memory.heapBytesPerIter <= 1.0,
      wasmFasterThanPvmOver10x: speedupWasmVsPvm >= 10,
      wasmBinaryUnder2KB: wasmOut.byteLength < 2048,
      irReducesCodeSizeOver40Pct: codeReductionPct >= 40,
      c99ZeroHeapValid: c99Valid
    }
  };

  const rows = [
    {
      label: '[Phasor v2 -> WASM Binario]',
      p50: `${benchWasm.latencyUs.p50.toFixed(2)} µs`,
      heapPerIter: `${benchWasm.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `Bin=${wasmOut.byteLength}B | Cold=${wasmColdStartMs.toFixed(2)}ms | ${speedupWasmVsPvm}x vs PVM`
    },
    {
      label: '[Phasor v2 -> PVM Intérprete]',
      p50: `${benchPvm.latencyUs.p50.toFixed(1)} µs`,
      heapPerIter: `${benchPvm.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `Ops=${pvmOut.bytecode.length} | Err=${pvmErr.toExponential(1)}`
    },
    {
      label: '[Ref] JavaScript V8 Nativo',
      p50: `${benchJs.latencyUs.p50.toFixed(2)} µs`,
      heapPerIter: `${benchJs.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `WASM/JS ratio=${ratioWasmVsJs}x`
    }
  ];
  if (javaBench.available) {
    rows.push({
      label: '[Ref] Java 21 (OpenJDK JVM)',
      p50: `${javaBench.meanUs.toFixed(2)} µs`,
      heapPerIter: `JVM Heap`,
      extra: `Cold=${javaBench.coldStartTotalMs}ms | JVM Reserved=${(javaBench.jvmReservedHeapKB / 1024).toFixed(1)}MB`
    });
  }

  printComparisonTable('EXP 03: PHASOR v2 WASM BINARIO vs PVM vs JS V8 vs JAVA 21 (PID+SoA 1000 pasos)', rows);
  console.log(`  Compresión Kora-IR : v1 Macro-Inlining=${v1Comp.bytecode.length} ops -> v2 CALL/RET=${v2Comp.bytecode.length} ops (-${codeReductionPct}%)`);
  console.log(`  Optimizador IR     : folded=${ir.stats.foldedConstants}, simplified=${ir.stats.simplifiedOps}, deadBranches=${ir.stats.deadBranchesEliminated}`);
  console.log(`  Emisor C99 ZeroHeap: ${report.c99.bytes} bytes (Zero malloc/free: ${c99Valid ? 'PASS' : 'FAIL'})`);
  console.log(`  Gates              :`, JSON.stringify(report.gates));

  if (sinkBuf[0] < -1e300) console.log(sinkBuf[0]);
  return report;
}

if (require.main === module) {
  runExperiment3().catch(err => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { runExperiment3 };
