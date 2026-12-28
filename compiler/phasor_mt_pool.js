'use strict';

// ============================================================================
// COMPILER/PHASOR_MT_POOL.JS — Pool Dinámico Multi-Hilo WASM SIMD (Zero-GC)
// Escalado Automático de Hardware:
//   - PC de 1 núcleo o `file://` sin SharedArrayBuffer -> 1 hilo (0 errores, 0 Workers)
//   - PC/Laptop 4–16 núcleos (ej. Ryzen 7) -> 4–8 hilos físicos en paralelo
//   - Estaciones futuras 32–128+ núcleos -> escala automáticamente hasta 32 hilos
//   - Cada matriz decide dinámicamente cuántos hilos usar (minRowsPerThread=64)
//   - 1 sola WebAssembly.Memory compartida (1x RAM, 0 copias, 0.0 B Heap en inferencia!)
//   - Barrera Lock-Free Atomics + Green Idle (`Atomics.wait` en reposo -> 0% CPU!)
// ============================================================================

/**
 * Detecta dinámicamente el hardware disponible sin lanzar nunca errores en
 * dispositivos antiguos, 1-core, móviles, sandboxes o `file://`.
 */
function detectAdaptiveHardwareProfile(opts = {}) {
  const isNode = typeof process !== 'undefined' && !!(process.versions && process.versions.node);
  let logicalCores = 1;
  try {
    if (isNode) {
      const os = require('os');
      logicalCores = Math.max(1, (os.cpus() || []).length);
    } else if (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) {
      logicalCores = Math.max(1, navigator.hardwareConcurrency | 0);
    }
  } catch (_) {
    logicalCores = 1;
  }

  let supportsSab = false;
  let supportsSharedWasm = false;
  let crossOriginIsolated = isNode ? true : (typeof self !== 'undefined' && self.crossOriginIsolated === true);

  try {
    supportsSab = typeof SharedArrayBuffer !== 'undefined' && typeof Atomics !== 'undefined' && crossOriginIsolated;
    if (supportsSab && typeof WebAssembly !== 'undefined') {
      const probe = new WebAssembly.Memory({ initial: 1, maximum: 2, shared: true });
      supportsSharedWasm = probe.buffer instanceof SharedArrayBuffer;
    }
  } catch (_) {
    supportsSab = false;
    supportsSharedWasm = false;
  }

  let hasWebGpu = false;
  let hasWebGl2 = false;
  if (!isNode && typeof navigator !== 'undefined') {
    hasWebGpu = !!navigator.gpu;
    try {
      const c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
      hasWebGl2 = !!(c && c.getContext('webgl2'));
    } catch (_) {}
  }

  // Perfiles dinámicos de energía y no-invasividad (por defecto: 'eco' <= 25-35% CPU!):
  //   - 'eco'      : Máxima eficiencia energética sin congelar el PC (1 core -> 1, 2-4 -> 1-2, 8-16 -> 3-4, 32+ -> 6-8)
  //   - 'balanced' : ~50% núcleos físicos (ej. 4-6 hilos en Ryzen 7)
  //   - 'turbo'    : Máximo rendimiento dejando siempre núcleos libres para el SO (hasta 8 en Ryzen 7, 32 en 64+ cores)
  const powerMode = opts.powerMode || 'eco';
  let recommendedThreads = 1;
  if (supportsSharedWasm && logicalCores >= 2) {
    if (powerMode === 'eco') {
      if (logicalCores <= 3) recommendedThreads = 1;
      else if (logicalCores <= 6) recommendedThreads = 2;
      else if (logicalCores <= 16) recommendedThreads = Math.min(4, Math.max(2, Math.floor(logicalCores / 4)));
      else recommendedThreads = Math.min(8, Math.floor(logicalCores / 4));
    } else if (powerMode === 'balanced') {
      if (logicalCores <= 3) recommendedThreads = 2;
      else if (logicalCores <= 16) recommendedThreads = Math.min(6, Math.max(2, Math.floor(logicalCores / 3)));
      else recommendedThreads = Math.min(16, Math.floor(logicalCores / 3));
    } else {
      // turbo: hasta núcleos físicos reales dejando margen al SO
      if (logicalCores <= 3) recommendedThreads = 2;
      else if (logicalCores <= 16) recommendedThreads = Math.min(8, Math.max(2, Math.floor(logicalCores / 2)));
      else recommendedThreads = Math.min(32, Math.floor(logicalCores / 2));
    }
  }

  if (typeof opts.forceThreads === 'number' && opts.forceThreads >= 1) {
    if (opts.forceThreads === 1 || !supportsSharedWasm) {
      recommendedThreads = 1;
    } else {
      recommendedThreads = Math.min(Math.max(1, opts.forceThreads | 0), Math.max(1, logicalCores), 32);
    }
  }

  const cpuBudgetPct = Math.round((recommendedThreads / Math.max(1, logicalCores)) * 100);
  const canMultiThread = supportsSharedWasm && recommendedThreads > 1;
  return {
    env: isNode ? 'node' : 'browser',
    powerMode,
    logicalCores,
    cpuBudgetPct,
    crossOriginIsolated,
    supportsSab,
    supportsSharedWasm,
    canMultiThread,
    optimalThreads: recommendedThreads,
    hasWebGpu,
    hasWebGl2,
    modeLabel: canMultiThread
      ? `WASM SIMD ${powerMode === 'eco' ? '🌿 Eco' : (powerMode === 'balanced' ? '⚖️ Equilibrado' : '⚡ Turbo')} (${recommendedThreads}/${logicalCores} hilos · ~${cpuBudgetPct}% CPU)`
      : `WASM SIMD 🌿 1-Hilo (${logicalCores} core${logicalCores > 1 ? 's' : ''})`
  };
}

/**
 * Crea una WebAssembly.Memory adaptativa: compartida si el hardware y contexto
 * lo permiten (multi-hilo 1x RAM), o normal sin error si es 1-core / `file://`.
 */
function createAdaptiveWasmMemory(initialPages, maxPages = 32768, preferShared = true) {
  const safeInit = Math.max(16, initialPages | 0);
  const safeMax = Math.max(safeInit, maxPages | 0);
  if (preferShared) {
    try {
      const profile = detectAdaptiveHardwareProfile();
      if (profile.canMultiThread) {
        const mem = new WebAssembly.Memory({ initial: safeInit, maximum: safeMax, shared: true });
        if (mem.buffer instanceof SharedArrayBuffer) {
          return { wasmMemory: mem, isShared: true, profile };
        }
      }
    } catch (_) {
      // Fallback limpio sin lanzar errores
    }
  }
  const mem = new WebAssembly.Memory({ initial: safeInit, maximum: safeMax });
  return {
    wasmMemory: mem,
    isShared: false,
    profile: detectAdaptiveHardwareProfile({ forceThreads: 1 })
  };
}

// Código del Worker (funciona idéntico en Node `worker_threads` y Browser `Blob Worker`!)
function getWorkerLoopSource(isNode) {
  const header = isNode
    ? `const { parentPort, workerData } = require('worker_threads');
       const { slot, wasmBytes, wasmMemory, ctrlSab } = workerData;
       const notifyReady = () => parentPort.postMessage('ready');`
    : `let slot, wasmBytes, wasmMemory, ctrlSab;
       const notifyReady = () => self.postMessage('ready');
       self.onmessage = (ev) => {
         if (ev.data && ev.data.type === 'init') {
           slot = ev.data.slot;
           wasmBytes = ev.data.wasmBytes;
           wasmMemory = ev.data.wasmMemory;
           ctrlSab = ev.data.ctrlSab;
           runLoop();
         }
       };`;

  const body = `
  function runLoop() {
    const ctrl = new Int32Array(ctrlSab);
    const mod = new WebAssembly.Module(wasmBytes);
    const inst = new WebAssembly.Instance(mod, { env: { mem: wasmMemory } });
    const matvecSimd = inst.exports.matvec_q4_simd;
    let lastGen = Atomics.load(ctrl, 0);
    notifyReady();

    while (true) {
      let curGen = Atomics.load(ctrl, 0);
      if (curGen === lastGen) {
        // Micro-spin breve (80 ciclos ~15 µs) y luego sueño inmediato Atomics.wait (0% CPU real!)
        for (let sp = 0; sp < 80; sp++) {
          curGen = Atomics.load(ctrl, 0);
          if (curGen !== lastGen) break;
        }
      }
      if (curGen === lastGen) {
        Atomics.wait(ctrl, 0, lastGen);
        continue;
      }
      lastGen = curGen;
      if (Atomics.load(ctrl, 11) === 1) break;

      const totalThreads = Atomics.load(ctrl, 2);
      if (slot < totalThreads) {
        const rows = ctrl[3];
        const nBlocks = ctrl[4];
        const baseRows = (rows / totalThreads) | 0;
        const rem = rows - baseRows * totalThreads;
        const rowStart = slot * baseRows + (slot < rem ? slot : rem);
        const sliceRows = baseRows + (slot < rem ? 1 : 0);
        if (sliceRows > 0) {
          matvecSimd(
            sliceRows,
            nBlocks,
            ctrl[5] + ((rowStart * nBlocks) << 1),
            ctrl[6] + ((rowStart * nBlocks) << 4),
            ctrl[7],
            ctrl[8],
            ctrl[9],
            ctrl[10] + (rowStart << 2)
          );
        }
        Atomics.add(ctrl, 1, 1);
      }
    }
  }
  ${isNode ? 'runLoop();' : ''}
  `;
  return header + '\n' + body;
}

// ---- Pool Adaptativo Lock-Free de Hilos WASM SIMD (Zero-GC) ----
class PhasorAdaptiveThreadPool {
  constructor(wasmMemory, wasmSharedBytes, opts = {}) {
    this.wasmMemory = wasmMemory;
    this.wasmSharedBytes = wasmSharedBytes;
    this.isSharedMem = typeof SharedArrayBuffer !== 'undefined' && (wasmMemory.buffer instanceof SharedArrayBuffer);
    this.profile = detectAdaptiveHardwareProfile(opts);
    this.minRowsPerThread = opts.minRowsPerThread || 64;
    this.minRowsForMt = opts.minRowsForMt || 256;

    this.activeThreads = (this.isSharedMem && this.profile.canMultiThread) ? this.profile.optimalThreads : 1;
    this.workers = [];
    this.ctrlSab = null;
    this.ctrl = null;
    this.ready = false;
    this._blobUrl = null;
  }

  /**
   * Inicializa los (T - 1) Workers en paralelo; si falla o si `activeThreads === 1`,
   * degrada limpiamente a 1 hilo sin lanzar nunca una excepción.
   */
  async init() {
    if (this.activeThreads <= 1 || !this.isSharedMem) {
      this.activeThreads = 1;
      this.ready = true;
      return this.activeThreads;
    }

    try {
      this.ctrlSab = new SharedArrayBuffer(64);
      this.ctrl = new Int32Array(this.ctrlSab);
      const isNode = this.profile.env === 'node';
      const workerCode = getWorkerLoopSource(isNode);
      const numWorkers = this.activeThreads - 1;
      const readyPromises = [];

      if (isNode) {
        const { Worker } = require('worker_threads');
        for (let slot = 1; slot <= numWorkers; slot++) {
          const w = new Worker(workerCode, {
            eval: true,
            workerData: {
              slot,
              wasmBytes: this.wasmSharedBytes,
              wasmMemory: this.wasmMemory,
              ctrlSab: this.ctrlSab
            }
          });
          this.workers.push(w);
          readyPromises.push(new Promise((resolve, reject) => {
            w.once('message', (m) => { if (m === 'ready') resolve(); });
            w.once('error', reject);
          }));
        }
      } else {
        const blob = new Blob([workerCode], { type: 'application/javascript' });
        this._blobUrl = URL.createObjectURL(blob);
        for (let slot = 1; slot <= numWorkers; slot++) {
          const w = new Worker(this._blobUrl);
          this.workers.push(w);
          readyPromises.push(new Promise((resolve, reject) => {
            w.onmessage = (ev) => { if (ev.data === 'ready') resolve(); };
            w.onerror = reject;
          }));
          w.postMessage({
            type: 'init',
            slot,
            wasmBytes: this.wasmSharedBytes,
            wasmMemory: this.wasmMemory,
            ctrlSab: this.ctrlSab
          });
        }
      }

      await Promise.all(readyPromises);
      this.ready = true;
      return this.activeThreads;
    } catch (_) {
      // Degradación graciosa garantizada (cero errores en dispositivos restringidos!)
      this.destroy();
      this.activeThreads = 1;
      this.ready = true;
      return 1;
    }
  }

  /**
   * Despacha una multiplicación MatVec Q4_0_SOA en paralelo entre todos los núcleos óptimos
   * para el tamaño de esta matriz (0.0 B Heap, 0 postMessage, 100% bit-exacto!).
   */
  dispatchMatVecZeroGC(rows, nBlocks, scalesOff, quantsOff, qxOff, xScalesOff, lutOff, outOff, mainMatvecSimd) {
    // Selección dinámica por tamaño de matriz (no desperdicia hilos en matrices pequeñas!)
    let totalThreads = this.activeThreads;
    const maxUseful = (rows / this.minRowsPerThread) | 0;
    if (maxUseful < totalThreads) totalThreads = maxUseful;
    if (totalThreads <= 1 || !this.ready || !this.ctrl) {
      mainMatvecSimd(rows, nBlocks, scalesOff, quantsOff, qxOff, xScalesOff, lutOff, outOff);
      return;
    }

    const ctrl = this.ctrl;
    ctrl[2] = totalThreads;
    ctrl[3] = rows;
    ctrl[4] = nBlocks;
    ctrl[5] = scalesOff;
    ctrl[6] = quantsOff;
    ctrl[7] = qxOff;
    ctrl[8] = xScalesOff;
    ctrl[9] = lutOff;
    ctrl[10] = outOff;
    Atomics.store(ctrl, 1, 0);

    // Despertar a todos los workers dormidos (evita deadlock cuando totalThreads < activeThreads!)
    Atomics.add(ctrl, 0, 1);
    Atomics.notify(ctrl, 0);

    // El hilo principal ejecuta el slice 0 al mismo tiempo que los workers!
    const baseRows = (rows / totalThreads) | 0;
    const rem = rows - baseRows * totalThreads;
    const slice0Rows = baseRows + (rem > 0 ? 1 : 0);
    if (slice0Rows > 0) {
      mainMatvecSimd(slice0Rows, nBlocks, scalesOff, quantsOff, qxOff, xScalesOff, lutOff, outOff);
    }

    // Esperar a que los (totalThreads - 1) workers completen su slice
    const targetDone = totalThreads - 1;
    while (Atomics.load(ctrl, 1) < targetDone) {
      // Spin ultra-corto mientras los otros núcleos terminan (microsegundos)
    }
  }

  destroy() {
    if (this.ctrl) {
      Atomics.store(this.ctrl, 11, 1);
      Atomics.add(this.ctrl, 0, 1);
      Atomics.notify(this.ctrl, 0);
    }
    for (const w of this.workers) {
      try { w.terminate(); } catch (_) {}
    }
    this.workers = [];
    if (this._blobUrl && typeof URL !== 'undefined') {
      try { URL.revokeObjectURL(this._blobUrl); } catch (_) {}
      this._blobUrl = null;
    }
    this.ready = false;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    detectAdaptiveHardwareProfile,
    createAdaptiveWasmMemory,
    PhasorAdaptiveThreadPool
  };
}
