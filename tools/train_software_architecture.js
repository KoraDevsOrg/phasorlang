'use strict';

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../compiler/kora_brain_v2');
const { SOFTWARE_ARCH_SPEC_CURRICULUM } = require('../ai/curriculum/software_architecture_specialization');

const phbPath = path.resolve(__dirname, '../ai/models/kora_brain_weights.phb');
const brain = new KoraBrainV2ZeroGC();
if (fs.existsSync(phbPath)) {
  const existing = fs.readFileSync(phbPath);
  brain.importPhbWeightsBinary(new Uint8Array(existing.buffer, existing.byteOffset, existing.byteLength));
}
const beforeN = brain.neurons.length;

let added = 0;
for (const item of SOFTWARE_ARCH_SPEC_CURRICULUM) {
  brain.teachNeuron({
    id: item.id,
    category: item.category,
    triggers: item.triggers,
    answer: item.answer,
    confidenceTag: 'VERIFICADO',
    source: 'Especialización en Arquitectura de Software (Staff)'
  }, false);
  added++;
}

const t0 = performance.now();
brain.trainNeuralWeights(18);
const trainMs = (performance.now() - t0).toFixed(1);

const bin = brain.exportPhbWeightsBinary(true); // Int8 Q8 compacto
fs.writeFileSync(phbPath, Buffer.from(bin));

console.log(`✅ Especialización en Arquitectura de Software entrenada en .PHB Int8 Q8 (${trainMs} ms): ${beforeN} -> ${brain.neurons.length} neuronas (+${added}, ${(bin.length / 1024).toFixed(1)} KB)`);
const probes = [
  'Qué es el Modelo C4 de Simon Brown para documentar arquitectura?',
  'Cuándo conviene un Monolito Modular vs Microservicios?',
  'Explícame DDD Estratégico, Bounded Context y Anti-Corruption Layer',
  'Cómo funciona el Teorema CAP y PACELC en sistemas distribuidos?',
  'Cómo resuelve el Patrón Saga las transacciones distribuidas?',
  'Qué es Transactional Outbox e Idempotencia en microservicios?',
  'Explícame Circuit Breaker, Bulkhead y Exponential Backoff con Jitter',
  'Qué es el patrón Strangler Fig para migrar sistemas legados?',
  'Cuáles son los 3 pilares de la Observabilidad y las métricas RED/USE?',
  'Qué son las Fitness Functions en arquitectura evolutiva?'
];
let hits = 0;
for (const q of probes) {
  const r = brain.query(q);
  if (r.matched) hits++;
  console.log(`  [${r.matched ? 'OK' : 'NO'}] "${q}" (${(r.score * 100).toFixed(1)}%) -> ${r.answer.slice(0, 88)}`);
}
console.log(`🎯 Precisión Especialización Arquitectura de Software SIN .PHM: ${hits}/${probes.length} (${((hits / probes.length) * 100).toFixed(0)}%)`);
