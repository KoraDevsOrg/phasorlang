'use strict';

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../compiler/kora_brain_v2');
const { DECOR_GELATIN_COCKTAILS_CURRICULUM } = require('../ai/curriculum/cake_decor_gelatin_cocktails');

const phbPath = path.resolve(__dirname, '../ai/models/kora_brain_weights.phb');
const brain = new KoraBrainV2ZeroGC();
if (fs.existsSync(phbPath)) {
  const existing = fs.readFileSync(phbPath);
  brain.importPhbWeightsBinary(new Uint8Array(existing.buffer, existing.byteOffset, existing.byteLength));
}
const beforeN = brain.neurons.length;

let added = 0;
for (const item of DECOR_GELATIN_COCKTAILS_CURRICULUM) {
  brain.teachNeuron({
    id: item.id,
    category: item.category,
    triggers: item.triggers,
    answer: item.answer,
    confidenceTag: 'VERIFICADO',
    source: 'Especialización: Decoración de Tortas, Gelatinas y Coctelería'
  }, false);
  added++;
}

const t0 = performance.now();
brain.trainNeuralWeights(18);
const trainMs = (performance.now() - t0).toFixed(1);

const bin = brain.exportPhbWeightsBinary(true); // Int8 Q8 compacto
fs.writeFileSync(phbPath, Buffer.from(bin));

console.log(`✅ Decoración de Tortas, Gelatinas y Coctelería entrenadas en .PHB Int8 Q8 (${trainMs} ms): ${beforeN} -> ${brain.neurons.length} neuronas (+${added}, ${(bin.length / 1024).toFixed(1)} KB)`);
const probes = [
  'Cómo montar una torta de pisos con dowels y soportes sin que se hunda?',
  'Cuál es la temperatura exacta para un drip cake con gotas perfectas?',
  'Cómo lograr color negro o rojo intenso en buttercream sin amargar?',
  'Cómo funciona el glaseado espejo mirror glaze sobre torta congelada?',
  'Qué es el Bloom en la gelatina y por qué la piña o el kiwi no dejan cuajar?',
  'Cómo se hace la gelatina 3D inyectada con flores y gubias?',
  'Cómo hacer una gelatina mosaico de colores sin derretir los cubos?',
  'Qué diferencia hay entre agar agar y grenetina en climas cálidos?',
  'Cuál es la proporción maestra Sour y las 4 técnicas de coctelería?',
  'Cómo se prepara un Whiskey Sour con dry shake, un Negroni y un Mojito?'
];
let hits = 0;
for (const q of probes) {
  const r = brain.query(q);
  if (r.matched) hits++;
  console.log(`  [${r.matched ? 'OK' : 'NO'}] "${q}" (${(r.score * 100).toFixed(1)}%) -> ${r.answer.slice(0, 88)}`);
}
console.log(`🎯 Precisión Decoración / Gelatinas / Coctelería SIN .PHM: ${hits}/${probes.length} (${((hits / probes.length) * 100).toFixed(0)}%)`);
