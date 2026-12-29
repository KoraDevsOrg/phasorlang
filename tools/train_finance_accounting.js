'use strict';

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../compiler/kora_brain_v2');
const { FINANCE_ACCOUNTING_CURRICULUM } = require('../ai/curriculum/finance_accounting_puc_costs');

const phbPath = path.resolve(__dirname, '../ai/models/kora_brain_weights.phb');
const brain = new KoraBrainV2ZeroGC();
if (fs.existsSync(phbPath)) {
  const existing = fs.readFileSync(phbPath);
  brain.importPhbWeightsBinary(new Uint8Array(existing.buffer, existing.byteOffset, existing.byteLength));
}
const beforeN = brain.neurons.length;

let added = 0;
for (const item of FINANCE_ACCOUNTING_CURRICULUM) {
  brain.teachNeuron({
    id: item.id,
    category: item.category,
    triggers: item.triggers,
    answer: item.answer,
    confidenceTag: 'VERIFICADO',
    source: 'Experto en Finanzas, Contaduría, Costos y PUC'
  }, false);
  added++;
}

const t0 = performance.now();
brain.trainNeuralWeights(18);
const trainMs = (performance.now() - t0).toFixed(1);

const bin = brain.exportPhbWeightsBinary(true); // Int8 Q8 compacto
fs.writeFileSync(phbPath, Buffer.from(bin));

console.log(`✅ Finanzas, Contaduría, Costos y PUC entrenados en .PHB Int8 Q8 (${trainMs} ms): ${beforeN} -> ${brain.neurons.length} neuronas (+${added}, ${(bin.length / 1024).toFixed(1)} KB)`);
const probes = [
  'Cómo se estructura el PUC Plan Único de Cuentas y sus 9 clases?',
  'Cuál es la naturaleza débito y crédito de las cuentas en el PUC?',
  'Cómo se calcula el punto de equilibrio con costos fijos y variables?',
  'Cuáles son los 3 elementos del costo de producción y el costo primo?',
  'Qué diferencia hay entre costeo por órdenes de producción y costeo por procesos?',
  'Cómo se calcula el VPN, la TIR y el WACC en finanzas corporativas?',
  'Qué miden el EBITDA, ROA, ROE y la prueba ácida?',
  'Cómo funciona la conciliación bancaria paso a paso?',
  'Cómo se liquidan las prestaciones sociales en la nómina en Colombia?',
  'Dame un ejemplo de asiento contable de venta de mercancía con IVA y retefuente en PUC'
];
let hits = 0;
for (const q of probes) {
  const r = brain.query(q);
  if (r.matched) hits++;
  console.log(`  [${r.matched ? 'OK' : 'NO'}] "${q}" (${(r.score * 100).toFixed(1)}%) -> ${r.answer.slice(0, 88)}`);
}
console.log(`🎯 Precisión Finanzas / Contaduría / Costos / PUC SIN .PHM: ${hits}/${probes.length} (${((hits / probes.length) * 100).toFixed(0)}%)`);
