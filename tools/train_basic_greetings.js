'use strict';

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../compiler/kora_brain_v2');
const { BASIC_GREETINGS_CURRICULUM } = require('../ai/curriculum/basic_greetings_farewells');

const phbPath = path.resolve(__dirname, '../ai/models/kora_brain_weights.phb');
const brain = new KoraBrainV2ZeroGC();
if (fs.existsSync(phbPath)) {
  const existing = fs.readFileSync(phbPath);
  brain.importPhbWeightsBinary(new Uint8Array(existing.buffer, existing.byteOffset, existing.byteLength));
}
const beforeN = brain.neurons.length;

let added = 0;
for (const item of BASIC_GREETINGS_CURRICULUM) {
  brain.teachNeuron({
    id: item.id,
    category: item.category,
    triggers: item.triggers,
    answer: item.answer,
    confidenceTag: 'VERIFICADO',
    source: 'Conversación Básica (Saludos y Despedidas)'
  }, false);
  added++;
}
const t0 = performance.now();
brain.trainNeuralWeights(18);
const trainMs = (performance.now() - t0).toFixed(1);

const bin = brain.exportPhbWeightsBinary();
fs.writeFileSync(phbPath, Buffer.from(bin));

console.log(`✅ Saludos y despedidas entrenados en .PHB (${trainMs} ms): ${beforeN} -> ${brain.neurons.length} neuronas (+${added})`);
const probes = ['hola', 'buenos días', 'cómo estás?', 'muchas gracias', 'quién eres', 'hasta luego', 'que descanses'];
for (const q of probes) {
  const r = brain.query(q);
  console.log(`  "${q}" -> matched=${r.matched} (${(r.score * 100).toFixed(1)}%) | ${r.answer.slice(0, 90)}`);
}
