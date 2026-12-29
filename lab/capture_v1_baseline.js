'use strict';

// Captura el snapshot inmutable del estado v1 ANTES del upgrade in-place a v2
const fs = require('fs');
const path = require('path');
const { runBenchmark, saveJson } = require('./harness');

const root = path.resolve(__dirname, '..');
const { resolveImports, compilePhasorToBytecode } = require(path.join(root, 'tools/phasor_bundler.js'));

const rtPath = path.join(root, 'runtime/phasor_runtime.js');
const rtSrc = fs.readFileSync(rtPath, 'utf8');
const runtimeSizeBytes = Buffer.byteLength(rtSrc, 'utf8');

// Extrae MicroPhasorVM v1
const vmEndIdx = rtSrc.indexOf('// REUSABLE UI LIBRARIES');
const vmOnlyCode = rtSrc.slice(rtSrc.indexOf('function MicroPhasorVM'), vmEndIdx) + '\nmodule.exports = MicroPhasorVM;';
const vmMod = { exports: {} };
new Function('module', 'exports', vmOnlyCode)(vmMod, vmMod.exports);
const MicroPhasorVM = vmMod.exports;

const snapshot = {
  version: 'v1.0-baseline',
  timestamp: new Date().toISOString(),
  nodeVersion: process.version,
  runtimeFileBytes: runtimeSizeBytes,
  runtimeLines: rtSrc.split(/\r?\n/).length,
  workloads: {}
};

for (const rel of ['chronos_ide.ph', 'samples/template_new_project/main.ph']) {
  const src = resolveImports(path.join(root, rel));
  const compiled = compilePhasorToBytecode(src);
  const vm = new MicroPhasorVM(compiled.bytecode, compiled.constPool, compiled.strings);
  vm.run(0, 1280, 720);

  const bench = runBenchmark({
    name: rel,
    warmup: 100,
    iterations: 2000,
    batchSize: 50,
    fn: () => {
      vm.run(compiled.firstScreenPc, 1280, 720);
    },
    opsPerIter: compiled.bytecode.length
  });

  snapshot.workloads[rel] = {
    bytecodeLen: compiled.bytecode.length,
    constCount: compiled.constPool.length,
    stringCount: compiled.strings.length,
    uiCmdsPerFrame: vm.uiCmds.length / 6,
    textsPerFrame: vm.texts.length,
    bench
  };
}

const savedPath = saveJson('baseline_v1.json', snapshot);
console.log('Baseline v1 guardado en:', savedPath);
console.log(JSON.stringify(snapshot, null, 2));
