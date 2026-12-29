'use strict';

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../compiler/kora_brain_v2');
const { EVERYDAY_SPANISH_CURRICULUM } = require('../ai/curriculum/everyday_spanish_dialogues_a1_b2');

const phbPath = path.resolve(__dirname, '../ai/models/kora_brain_weights.phb');
const brain = new KoraBrainV2ZeroGC();
if (fs.existsSync(phbPath)) {
  const existing = fs.readFileSync(phbPath);
  brain.importPhbWeightsBinary(new Uint8Array(existing.buffer, existing.byteOffset, existing.byteLength));
}
const beforeN = brain.neurons.length;

let added = 0;
for (const item of EVERYDAY_SPANISH_CURRICULUM) {
  brain.teachNeuron({
    id: item.id,
    category: item.category,
    triggers: item.triggers,
    answer: item.answer,
    confidenceTag: 'VERIFICADO',
    source: 'Español Cotidiano y Turismo (A1–B2)'
  }, false);
  added++;
}

const t0 = performance.now();
brain.trainNeuralWeights(18);
const trainMs = (performance.now() - t0).toFixed(1);

const bin = brain.exportPhbWeightsBinary();
fs.writeFileSync(phbPath, Buffer.from(bin));

console.log(`✅ Español Cotidiano, Turismo y Foros entrenado en .PHB (${trainMs} ms): ${beforeN} -> ${brain.neurons.length} neuronas (+${added})`);
const probes = [
  '¿Me puede traer la carta por favor?',
  'Tengo una reserva en el hotel a nombre de Carlos',
  'Disculpe dónde está la puerta de embarque en el aeropuerto',
  '¿Cómo puedo llegar a la estación de metro más cercana?',
  'Cuánto cuesta esta chaqueta y dónde están los probadores',
  'Necesito ver a un médico tengo fiebre y dolor de cabeza',
  'Qué calor hace hoy, va a llover esta tarde?',
  'No hablo muy bien español, puede hablar más despacio por favor?',
  'Qué opinas de esto, qué me aconsejas?',
  'Estoy nervioso por mi examen de mañana'
];
let hits = 0;
for (const q of probes) {
  const r = brain.query(q);
  if (r.matched) hits++;
  console.log(`  [${r.matched ? 'OK' : 'NO'}] "${q}" (${(r.score * 100).toFixed(1)}%) -> ${r.answer.slice(0, 88)}`);
}
console.log(`🎯 Precisión en conversación cotidiana/turismo SIN .PHM: ${hits}/${probes.length} (${((hits / probes.length) * 100).toFixed(0)}%)`);
