'use strict';

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../compiler/kora_brain_v2');
const { FAMILY_CULTURES_CURRICULUM } = require('../ai/curriculum/family_home_cultures_dialogues');

const phbPath = path.resolve(__dirname, '../ai/models/kora_brain_weights.phb');
const brain = new KoraBrainV2ZeroGC();
if (fs.existsSync(phbPath)) {
  const existing = fs.readFileSync(phbPath);
  brain.importPhbWeightsBinary(new Uint8Array(existing.buffer, existing.byteOffset, existing.byteLength));
}
const beforeN = brain.neurons.length;

let added = 0;
for (const item of FAMILY_CULTURES_CURRICULUM) {
  brain.teachNeuron({
    id: item.id,
    category: item.category,
    triggers: item.triggers,
    answer: item.answer,
    confidenceTag: 'VERIFICADO',
    source: 'Conversaciones Familiares y Culturas del Mundo'
  }, false);
  added++;
}

const t0 = performance.now();
brain.trainNeuralWeights(18);
const trainMs = (performance.now() - t0).toFixed(1);

// Exportar automáticamente en Int8 Q8 (PHB1 v2 compacto!)
const bin = brain.exportPhbWeightsBinary(true);
fs.writeFileSync(phbPath, Buffer.from(bin));

console.log(`✅ Conversaciones Familiares y Multiculturales entrenadas en .PHB Int8 Q8 (${trainMs} ms): ${beforeN} -> ${brain.neurons.length} neuronas (+${added}, ${(bin.length / 1024).toFixed(1)} KB)`);
const probes = [
  'Buenos días familia, cómo dormiste? ya está listo el desayuno?',
  'Apúrate que se nos hace tarde para el colegio, dónde están las llaves?',
  'Cómo es el desayuno en una casa colombiana con arepa y tinto?',
  'Cómo se saludan y desayunan las familias en Japón?',
  'Cómo desayuna una familia en Argentina con mate y medialunas?',
  'Cómo es el desayuno familiar en Francia con café au lait?',
  'Cómo se saludan por la mañana y desayunan en el mundo árabe?',
  'Cómo desayuna una familia en la India con masala chai?',
  'Cómo se dice buen provecho en otros idiomas y culturas?',
  'Cómo es el desayuno en una casa mexicana con chilaquiles?'
];
let hits = 0;
for (const q of probes) {
  const r = brain.query(q);
  if (r.matched) hits++;
  console.log(`  [${r.matched ? 'OK' : 'NO'}] "${q}" (${(r.score * 100).toFixed(1)}%) -> ${r.answer.slice(0, 88)}`);
}
console.log(`🎯 Precisión Vida Familiar & Culturas del Mundo SIN .PHM: ${hits}/${probes.length} (${((hits / probes.length) * 100).toFixed(0)}%)`);
