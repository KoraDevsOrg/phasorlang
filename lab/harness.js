'use strict';

// ============================================================================
// LAB/HARNESS.JS — Motor de Experimentación Científica y Auditoría Zero-GC
// PhasorLang v2 / Kora-IR Scientific Lab (Zero External Dependencies)
//
// Metodología de Medición de Heap Sin Contaminación (Diferencial 2-Puntos):
//   Mide ΔH(N) y ΔH(2N) tras calentamiento completo de JIT y doble GC forzado.
//   La pendiente verdadera por iteración es:
//       slope = (ΔH(2N) - ΔH(N)) / N
//   De este modo el overhead constante de process.memoryUsage() / V8 se cancela
//   algebraicamente, exponiendo únicamente asignaciones reales por iteración.
// ============================================================================

const fs = require('fs');
const path = require('path');

const RESULTS_DIR = path.resolve(__dirname, 'results');

function ensureResultsDir() {
  if (!fs.existsSync(RESULTS_DIR)) {
    fs.mkdirSync(RESULTS_DIR, { recursive: true });
  }
}

function forceGC() {
  if (typeof global.gc === 'function') {
    global.gc();
    global.gc();
    return true;
  }
  return false;
}

function percentile(sortedArr, p) {
  if (!sortedArr.length) return 0;
  const idx = Math.min(sortedArr.length - 1, Math.max(0, Math.floor((p / 100) * sortedArr.length)));
  return sortedArr[idx];
}

function measureHeapRun(fn, n) {
  forceGC();
  const h0 = process.memoryUsage().heapUsed;
  for (let i = 0; i < n; i++) {
    fn(i);
  }
  const h1 = process.memoryUsage().heapUsed;
  return h1 - h0;
}

function runBenchmark(opts) {
  const {
    name,
    warmup = 1500,
    iterations = 5000,
    batchSize = 50,
    fn,
    opsPerIter = 0,
    validate = null,
    skipHeapProbe = false
  } = opts;

  // 1. Warmup completo para estabilizar JIT (TurboFan / ICs)
  for (let i = 0; i < warmup; i++) {
    fn(i);
  }

  // 2. Medición diferencial de Heap (mediana de 3 sondas N vs 2N) para cancelar overhead y jitter de página V8
  const gcAvailable = forceGC();
  const memBefore = process.memoryUsage();
  let deltaN = 0;
  let delta2N = 0;
  let heapBytesPerIter = 0;

  if (!skipHeapProbe) {
    const nProbe = Math.max(1, Math.min(iterations, 2500));
    const slopes = [];
    for (let trial = 0; trial < 3; trial++) {
      const d1 = measureHeapRun(fn, nProbe);
      const d2 = measureHeapRun(fn, nProbe * 2);
      deltaN = d1;
      delta2N = d2;
      const slope = (d2 < d1 && d1 > 65536) ? (d1 / nProbe) : Math.max(0, (d2 - d1) / nProbe);
      slopes.push(slope);
    }
    slopes.sort((a, b) => a - b);
    heapBytesPerIter = slopes[1]; // mediana estadística
  }

  forceGC();
  const memAfterGC = process.memoryUsage();
  const retainedLeakBytes = Math.max(0, memAfterGC.heapUsed - memBefore.heapUsed);

  // 3. Medición de tiempo total y throughput
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < iterations; i++) {
    fn(i);
  }
  const t1 = process.hrtime.bigint();
  const totalNs = Number(t1 - t0);
  const totalMs = totalNs / 1e6;
  const meanUs = (totalNs / iterations) / 1e3;
  const throughput = iterations / (totalMs / 1000);

  // 4. Distribución de latencia por batches en buffer preasignado
  const numBatches = Math.max(10, Math.min(400, Math.floor(iterations / batchSize)));
  const batchLatenciesUs = new Float64Array(numBatches);
  for (let b = 0; b < numBatches; b++) {
    const bt0 = process.hrtime.bigint();
    for (let k = 0; k < batchSize; k++) {
      fn(b * batchSize + k);
    }
    const bt1 = process.hrtime.bigint();
    batchLatenciesUs[b] = Number(bt1 - bt0) / batchSize / 1e3;
  }

  const sorted = Array.from(batchLatenciesUs).sort((a, b) => a - b);
  const latencyUs = {
    min: sorted[0],
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
    mean: meanUs
  };

  let validation = null;
  if (typeof validate === 'function') {
    validation = validate();
  }

  return {
    name,
    iterations,
    gcAvailable,
    totalMs: Number(totalMs.toFixed(4)),
    throughputPerSec: Number(throughput.toFixed(1)),
    latencyUs: {
      min: Number(latencyUs.min.toFixed(3)),
      p50: Number(latencyUs.p50.toFixed(3)),
      p95: Number(latencyUs.p95.toFixed(3)),
      p99: Number(latencyUs.p99.toFixed(3)),
      mean: Number(latencyUs.mean.toFixed(3))
    },
    memory: {
      deltaNBytes: deltaN,
      delta2NBytes: delta2N,
      rawHeapDeltaBytes: delta2N,
      heapBytesPerIter: Number(heapBytesPerIter.toFixed(2)),
      retainedLeakBytes,
      rssMB: Number((memAfterGC.rss / (1024 * 1024)).toFixed(2)),
      heapUsedMB: Number((memAfterGC.heapUsed / (1024 * 1024)).toFixed(2))
    },
    energyProxy: {
      opsPerIter,
      totalOps: opsPerIter * iterations
    },
    validation
  };
}

function saveJson(filename, data) {
  ensureResultsDir();
  const fullPath = path.join(RESULTS_DIR, filename);
  fs.writeFileSync(fullPath, JSON.stringify(data, null, 2), 'utf8');
  return fullPath;
}

function loadJson(filename) {
  const fullPath = path.join(RESULTS_DIR, filename);
  if (!fs.existsSync(fullPath)) return null;
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

function appendHistory(entry) {
  ensureResultsDir();
  const histPath = path.join(RESULTS_DIR, 'history.jsonl');
  fs.appendFileSync(histPath, JSON.stringify(entry) + '\n', 'utf8');
  return histPath;
}

function formatBytes(b) {
  const abs = Math.abs(b);
  const sign = b < 0 ? '-' : '';
  if (abs < 1024) return `${sign}${abs.toFixed(1)} B`;
  if (abs < 1024 * 1024) return `${sign}${(abs / 1024).toFixed(2)} KB`;
  return `${sign}${(abs / (1024 * 1024)).toFixed(2)} MB`;
}

function printComparisonTable(title, rows) {
  console.log('\n' + '='.repeat(94));
  console.log('  ' + title);
  console.log('='.repeat(94));
  for (const r of rows) {
    console.log(
      `  ${String(r.label).padEnd(36)} | ` +
      `p50: ${String(r.p50).padStart(9)} | ` +
      `Heap/it: ${String(r.heapPerIter).padStart(10)} | ` +
      `${r.extra || ''}`
    );
  }
  console.log('-'.repeat(94));
}

module.exports = {
  runBenchmark,
  forceGC,
  saveJson,
  loadJson,
  appendHistory,
  formatBytes,
  printComparisonTable,
  RESULTS_DIR
};
