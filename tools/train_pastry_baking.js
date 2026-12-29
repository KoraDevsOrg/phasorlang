'use strict';

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../compiler/kora_brain_v2');
const { PASTRY_BAKING_CURRICULUM } = require('../ai/curriculum/pastry_baking_specialization');

const phbPath = path.resolve(__dirname, '../ai/models/kora_brain_weights.phb');
const brain = new KoraBrainV2ZeroGC();
if (fs.existsSync(phbPath)) {
  const existing = fs.readFileSync(phbPath);
  brain.importPhbWeightsBinary(new Uint8Array(existing.buffer, existing.byteOffset, existing.byteLength));
}
const beforeN = brain.neurons.length;

let added = 0;
for (const item of PASTRY_BAKING_CURRICULUM) {
  brain.teachNeuron({
    id: item.id,
    category: item.category,
    triggers: item.triggers,
    answer: item.answer,
    confidenceTag: 'VERIFICADO',
    source: 'Especialización Profesional en Repostería y Pastelería'
  }, false);
  added++;
}

const t0 = performance.now();
brain.trainNeuralWeights(18);
const trainMs = (performance.now() - t0).toFixed(1);

const bin = brain.exportPhbWeightsBinary(true); // Int8 Q8 compacto
fs.writeFileSync(phbPath, Buffer.from(bin));

console.log(`✅ Especialización en Repostería entrenada en .PHB Int8 Q8 (${trainMs} ms): ${beforeN} -> ${brain.neurons.length} neuronas (+${added}, ${(bin.length / 1024).toFixed(1)} KB)`);
const probes = [
  'Cuál es la diferencia entre merengue francés, suizo e italiano?',
  'Cómo templar chocolate oscuro, con leche y blanco para que tenga brillo?',
  'Qué proporciones tiene una ganache de chocolate para trufas y cobertura?',
  'Cómo ajustar una receta de torta para hornear en altura en Bogotá?',
  'Por qué se hundió mi torta en el centro al hornear?',
  'Cómo hacer un cheesecake horneado sin grietas al baño María?',
  'Cómo preparar crema pastelera sin grumos paso a paso?',
  'Cuál es el secreto de un brownie fudgy con costra brillante?',
  'Cómo hacer masa quebrada sablée para tarta sin que se encoja?',
  'Cómo rescatar un buttercream o una ganache cortada?'
];
let hits = 0;
for (const q of probes) {
  const r = brain.query(q);
  if (r.matched) hits++;
  console.log(`  [${r.matched ? 'OK' : 'NO'}] "${q}" (${(r.score * 100).toFixed(1)}%) -> ${r.answer.slice(0, 88)}`);
}
console.log(`🎯 Precisión Especialización en Repostería SIN .PHM: ${hits}/${probes.length} (${((hits / probes.length) * 100).toFixed(0)}%)`);
