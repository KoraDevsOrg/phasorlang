'use strict';

// ============================================================================
// EXP 01: AUDITORÍA ZERO-GC, FOOTPRINT DE RUNTIME, CROSS-LANG OOP vs SoA
//         Y AHORRO ENERGÉTICO EN MODO GREEN REACTIVE IDLE
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark, loadJson, formatBytes, printComparisonTable } = require('../harness');

const root = path.resolve(__dirname, '../..');
const { resolveImports, compilePhasorToBytecode } = require(path.join(root, 'tools/phasor_bundler.js'));
const { MicroPhasorVM } = require(path.join(root, 'runtime/phasor_runtime.js'));

function runExperiment1() {
  const baselineV1 = loadJson('baseline_v1.json');
  const rtPath = path.join(root, 'runtime/phasor_runtime.js');
  const rtBytesV2 = fs.statSync(rtPath).size;
  const rtLinesV2 = fs.readFileSync(rtPath, 'utf8').split(/\r?\n/).length;

  const report = {
    experiment: 'exp01_zero_gc_runtime',
    timestamp: new Date().toISOString(),
    runtimeSize: {
      v1Bytes: baselineV1 ? baselineV1.runtimeFileBytes : null,
      v2Bytes: rtBytesV2,
      v2Lines: rtLinesV2,
      reductionPct: baselineV1
        ? Number(((1 - rtBytesV2 / baselineV1.runtimeFileBytes) * 100).toFixed(2))
        : null
    },
    workloads: {},
    crossLanguageMemory: {},
    greenIdle: {},
    gates: {}
  };

  // --- A. Workloads reales (.ph) en Runtime v2 vs Baseline v1 ---
  const rows = [];
  let allZeroGcPass = true;

  for (const rel of ['chronos_ide.ph', 'samples/template_new_project/main.ph']) {
    const src = resolveImports(path.join(root, rel));
    const compiled = compilePhasorToBytecode(src);
    const vm = new MicroPhasorVM(compiled.bytecode, compiled.constPool, compiled.strings);
    vm.run(0, 1280, 720);

    const benchV2 = runBenchmark({
      name: `${rel} (v2 Zero-GC)`,
      warmup: 200,
      iterations: 5000,
      batchSize: 50,
      fn: () => {
        vm.run(compiled.firstScreenPc, 1280, 720);
      },
      opsPerIter: vm.lastCycles || compiled.bytecode.length
    });

    const v1 = baselineV1 && baselineV1.workloads[rel] ? baselineV1.workloads[rel].bench : null;
    const zeroGcPass = benchV2.memory.heapBytesPerIter <= 1.0; // tolerancia <= 1 B por ruido de medición V8
    if (!zeroGcPass) allZeroGcPass = false;

    report.workloads[rel] = {
      v1: v1 ? {
        p50Us: v1.latencyUs.p50,
        heapBytesPerIter: v1.memory.heapBytesPerIter,
        rawHeapDeltaBytes: v1.memory.rawHeapDeltaBytes
      } : null,
      v2: {
        p50Us: benchV2.latencyUs.p50,
        p99Us: benchV2.latencyUs.p99,
        heapBytesPerIter: benchV2.memory.heapBytesPerIter,
        rawHeapDeltaBytes: benchV2.memory.rawHeapDeltaBytes,
        uiCmdCount: vm.uiCmdCount,
        textCount: vm.textCount,
        cyclesPerFrame: vm.lastCycles,
        zeroGcPass
      },
      speedupVsV1: v1 ? Number((v1.latencyUs.p50 / benchV2.latencyUs.p50).toFixed(2)) : null
    };

    if (v1) {
      rows.push({
        label: `[v1] ${rel}`,
        p50: `${v1.latencyUs.p50.toFixed(1)} µs`,
        heapPerIter: `${v1.memory.heapBytesPerIter.toFixed(1)} B`,
        extra: `Delta=${formatBytes(v1.memory.rawHeapDeltaBytes)}`
      });
    }
    rows.push({
      label: `[v2] ${rel}`,
      p50: `${benchV2.latencyUs.p50.toFixed(1)} µs`,
      heapPerIter: `${benchV2.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `Speedup=${report.workloads[rel].speedupVsV1 || '-'}x | ZeroGC=${zeroGcPass ? 'PASS' : 'FAIL'}`
    });
  }

  // --- B. Comparativa Cross-Paradigma: JS/Java OOP tradicional vs Phasor v2 SoA Zero-GC ---
  // Escenario: Actualizar física y render list de 1,000 entidades (x, y, vx, vy, energy) por frame
  const ENTITIES = 1000;
  const DT = 1 / 120;

  // B1: Estilo OOP clásico (Array de objetos + lista de comandos nueva por frame, patrón React/Canvas/Java)
  const oopEntities = [];
  for (let i = 0; i < ENTITIES; i++) {
    oopEntities.push({ x: i * 0.5, y: i * 0.25, vx: 1.5, vy: -0.75, energy: 100 });
  }
  let oopSink = 0;
  const benchOOP = runBenchmark({
    name: 'Standard OOP (Objects + per-frame drawList)',
    warmup: 100,
    iterations: 1000,
    batchSize: 20,
    fn: () => {
      const drawList = [];
      for (let i = 0; i < ENTITIES; i++) {
        const e = oopEntities[i];
        e.x += e.vx * DT;
        e.y += e.vy * DT;
        e.energy = e.energy * 0.999 + 0.1;
        drawList.push({ op: 'circle', x: e.x, y: e.y, r: 3, color: '#58A6FF' });
      }
      oopSink += drawList.length;
    },
    opsPerIter: ENTITIES * 6
  });

  // B2: Paradigma Phasor v2 (Memoria plana SoA Float64Array + Buffer UI reutilizable)
  const soaX = new Float64Array(ENTITIES);
  const soaY = new Float64Array(ENTITIES);
  const soaVx = new Float64Array(ENTITIES);
  const soaVy = new Float64Array(ENTITIES);
  const soaE = new Float64Array(ENTITIES);
  const soaCmds = new Float64Array(ENTITIES * 6);
  for (let i = 0; i < ENTITIES; i++) {
    soaX[i] = i * 0.5; soaY[i] = i * 0.25; soaVx[i] = 1.5; soaVy[i] = -0.75; soaE[i] = 100;
  }
  let soaSink = 0;
  const benchSoA = runBenchmark({
    name: 'Phasor v2 SoA Arena (Flat TypedArrays Zero-GC)',
    warmup: 100,
    iterations: 1000,
    batchSize: 20,
    fn: () => {
      let ptr = 0;
      for (let i = 0; i < ENTITIES; i++) {
        const nx = soaX[i] + soaVx[i] * DT;
        const ny = soaY[i] + soaVy[i] * DT;
        soaX[i] = nx;
        soaY[i] = ny;
        soaE[i] = soaE[i] * 0.999 + 0.1;
        soaCmds[ptr] = 0x52; soaCmds[ptr + 1] = nx; soaCmds[ptr + 2] = ny;
        soaCmds[ptr + 3] = 3; soaCmds[ptr + 4] = 0x58A6FF; soaCmds[ptr + 5] = 0;
        ptr += 6;
      }
      soaSink += ptr;
    },
    opsPerIter: ENTITIES * 6
  });

  report.crossLanguageMemory = {
    entities: ENTITIES,
    oop: { p50Us: benchOOP.latencyUs.p50, heapBytesPerIter: benchOOP.memory.heapBytesPerIter, rawHeapDeltaBytes: benchOOP.memory.rawHeapDeltaBytes },
    soa: { p50Us: benchSoA.latencyUs.p50, heapBytesPerIter: benchSoA.memory.heapBytesPerIter, rawHeapDeltaBytes: benchSoA.memory.rawHeapDeltaBytes },
    speedupSoAOverOOP: Number((benchOOP.latencyUs.p50 / benchSoA.latencyUs.p50).toFixed(2)),
    memorySavedPerFrameBytes: Number((benchOOP.memory.heapBytesPerIter - benchSoA.memory.heapBytesPerIter).toFixed(1))
  };

  rows.push({
    label: '[Ref] JS/Java OOP 1000 ents',
    p50: `${benchOOP.latencyUs.p50.toFixed(1)} µs`,
    heapPerIter: `${benchOOP.memory.heapBytesPerIter.toFixed(1)} B`,
    extra: `Delta=${formatBytes(benchOOP.memory.rawHeapDeltaBytes)}`
  });
  rows.push({
    label: '[v2]  Phasor SoA 1000 ents',
    p50: `${benchSoA.latencyUs.p50.toFixed(1)} µs`,
    heapPerIter: `${benchSoA.memory.heapBytesPerIter.toFixed(1)} B`,
    extra: `Speedup=${report.crossLanguageMemory.speedupSoAOverOOP}x vs OOP`
  });

  // --- C. Experimento Green Reactive Idle (Ahorro Energético en Reposo) ---
  // Escenario: 10 segundos a 120 FPS (1,200 frames) donde el usuario interactúa en 12 frames (1% del tiempo)
  const srcIdle = resolveImports(path.join(root, 'samples/template_new_project/main.ph'));
  const compIdle = compilePhasorToBytecode(srcIdle);

  const vmLegacy = new MicroPhasorVM(compIdle.bytecode, compIdle.constPool, compIdle.strings);
  vmLegacy.run(0, 1280, 720);
  vmLegacy.rScalar[228] = 1.0; // polling continuo 120 FPS

  const vmGreen = new MicroPhasorVM(compIdle.bytecode, compIdle.constPool, compIdle.strings);
  vmGreen.run(0, 1280, 720);
  vmGreen.rScalar[228] = 0.0; // modo Green Reactive Idle

  const TOTAL_WALL_FRAMES = 1200;
  for (let f = 0; f < TOTAL_WALL_FRAMES; f++) {
    const userEvent = (f % 100 === 0); // 12 eventos en 10 segundos
    vmLegacy.stepReactive(compIdle.firstScreenPc, 1280, 720, userEvent);
    vmGreen.stepReactive(compIdle.firstScreenPc, 1280, 720, userEvent);
  }

  const cycleReductionPct = Number(((1 - vmGreen.totalCycles / vmLegacy.totalCycles) * 100).toFixed(2));
  report.greenIdle = {
    wallFrames: TOTAL_WALL_FRAMES,
    eventFrames: 12,
    legacyExecutedFrames: vmLegacy.executedFrames,
    legacyTotalCycles: vmLegacy.totalCycles,
    greenExecutedFrames: vmGreen.executedFrames,
    greenSkippedFrames: vmGreen.skippedIdleFrames,
    greenTotalCycles: vmGreen.totalCycles,
    energyCycleSavingsPct: cycleReductionPct
  };

  report.gates = {
    zeroGcAllWorkloads: allZeroGcPass,
    soaZeroGc: benchSoA.memory.heapBytesPerIter <= 1.0,
    runtimeShrunkOver70Pct: report.runtimeSize.reductionPct !== null && report.runtimeSize.reductionPct >= 70,
    greenIdleSavingsOver95Pct: cycleReductionPct >= 95
  };

  printComparisonTable('EXP 01: ZERO-GC RUNTIME v2 vs v1 & OOP vs SoA', rows);
  console.log(`  Runtime footprint : v1=${formatBytes(report.runtimeSize.v1Bytes || 0)} -> v2=${formatBytes(rtBytesV2)} (-${report.runtimeSize.reductionPct}%)`);
  console.log(`  Green Idle (10s)  : Legacy=${vmLegacy.totalCycles.toLocaleString()} ciclos -> Green=${vmGreen.totalCycles.toLocaleString()} ciclos (-${cycleReductionPct}% consumo!)`);
  console.log(`  Gates             :`, JSON.stringify(report.gates));

  // Evitar DCE de sinks
  if (oopSink < 0 || soaSink < 0) console.log(oopSink, soaSink);
  return report;
}

if (require.main === module) {
  runExperiment1();
}

module.exports = { runExperiment1 };
