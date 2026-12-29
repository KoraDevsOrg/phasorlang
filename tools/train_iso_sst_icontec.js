'use strict';

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../compiler/kora_brain_v2');
const { ISO_QUALITY_SST_CURRICULUM } = require('../ai/curriculum/iso_quality_sst_icontec_standards');

const phbPath = path.resolve(__dirname, '../ai/models/kora_brain_weights.phb');
const brain = new KoraBrainV2ZeroGC();
if (fs.existsSync(phbPath)) {
  const existing = fs.readFileSync(phbPath);
  brain.importPhbWeightsBinary(new Uint8Array(existing.buffer, existing.byteOffset, existing.byteLength));
}
const beforeN = brain.neurons.length;

let added = 0;
for (const item of ISO_QUALITY_SST_CURRICULUM) {
  brain.teachNeuron({
    id: item.id,
    category: item.category,
    triggers: item.triggers,
    answer: item.answer,
    confidenceTag: 'VERIFICADO',
    source: 'Normas ISO, Calidad, SST e ICONTEC'
  }, false);
  added++;
}

const t0 = performance.now();
brain.trainNeuralWeights(18);
const trainMs = (performance.now() - t0).toFixed(1);

const bin = brain.exportPhbWeightsBinary(true); // Int8 Q8 compacto
fs.writeFileSync(phbPath, Buffer.from(bin));

console.log(`✅ Normas ISO, Calidad, SST e ICONTEC entrenadas en .PHB Int8 Q8 (${trainMs} ms): ${beforeN} -> ${brain.neurons.length} neuronas (+${added}, ${(bin.length / 1024).toFixed(1)} KB)`);
const probes = [
  'Cuáles son los 7 principios de ISO 9001:2015 de calidad?',
  'Qué exige ISO/IEC 27001 y la tríada CIA de seguridad de la información?',
  'Cómo funciona la GTC 45 de ICONTEC para matriz de peligros y riesgos?',
  'Cuál es la jerarquía de controles en SST según ISO 45001?',
  'Qué exige el SG-SST en Colombia Decreto 1072 y Resolución 0312?',
  'Cuáles son los márgenes y estructura de la norma NTC 1486 ICONTEC?',
  'Cuál es la diferencia entre corrección y acción correctiva en una no conformidad?',
  'Cómo usar el diagrama de Ishikawa 6M y los 5 porqués para causa raíz?',
  'Qué es la norma ISO/IEC 42001 de gestión de Inteligencia Artificial?',
  'Qué regula la NTC 2050 y el RETIE en instalaciones eléctricas?'
];
let hits = 0;
for (const q of probes) {
  const r = brain.query(q);
  if (r.matched) hits++;
  console.log(`  [${r.matched ? 'OK' : 'NO'}] "${q}" (${(r.score * 100).toFixed(1)}%) -> ${r.answer.slice(0, 88)}`);
}
console.log(`🎯 Precisión ISO / Calidad / SST / ICONTEC SIN .PHM: ${hits}/${probes.length} (${((hits / probes.length) * 100).toFixed(0)}%)`);
