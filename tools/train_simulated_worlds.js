'use strict';

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../compiler/kora_brain_v2');
const { SIMULATED_WORLDS_CURRICULUM } = require('../ai/curriculum/simulated_worlds_rendering_course');

const phbPath = path.resolve(__dirname, '../ai/models/kora_brain_weights.phb');
const brain = new KoraBrainV2ZeroGC();
if (fs.existsSync(phbPath)) {
  const existing = fs.readFileSync(phbPath);
  brain.importPhbWeightsBinary(new Uint8Array(existing.buffer, existing.byteOffset, existing.byteLength));
}
const beforeN = brain.neurons.length;

let added = 0;
for (const item of SIMULATED_WORLDS_CURRICULUM) {
  brain.teachNeuron({
    id: item.id,
    category: item.category,
    triggers: item.triggers,
    answer: item.answer,
    confidenceTag: 'VERIFICADO',
    source: 'Curso Maestro: Mundos Simulados y Renderizado 3D'
  }, false);
  added++;
}

const t0 = performance.now();
brain.trainNeuralWeights(18);
const trainMs = (performance.now() - t0).toFixed(1);

const bin = brain.exportPhbWeightsBinary();
fs.writeFileSync(phbPath, Buffer.from(bin));

console.log(`✅ Curso de Mundos Simulados y Renderizado 3D entrenado SIN .PHM (${trainMs} ms): ${beforeN} -> ${brain.neurons.length} neuronas (+${added})`);
const probes = [
  'Cómo funciona el Fixed Timestep con acumulador en mundos simulados',
  'Por qué usar ECS con memoria SoA en vez de AoS para simulaciones',
  'Diferencia entre integrador Euler, Verlet y RK4 en física',
  'Cómo funcionan los SDF, Raymarching y smin para modelar sin polígonos',
  'Explícame PBR Cook-Torrance, GGX, Fresnel y Metallic Roughness',
  'Cómo evitar el efecto plástico usando Subsurface Scattering SSS',
  'Por qué dividir en shaders modulares en WebGL2 sobre Windows D3D11',
  'Cómo funciona el algoritmo Boids para bandadas de aves o dragones',
  'Cómo generar un terreno procedural con fBm, erosión y biomas',
  'Cómo crear un mundo simulado desde cero paso a paso'
];
let hits = 0;
for (const q of probes) {
  const r = brain.query(q);
  if (r.matched) hits++;
  console.log(`  [${r.matched ? 'OK' : 'NO'}] "${q}" (${(r.score * 100).toFixed(1)}%) -> ${r.answer.slice(0, 88)}`);
}
console.log(`🎯 Precisión Mundos Simulados + Renderizado 3D SIN .PHM: ${hits}/${probes.length} (${((hits / probes.length) * 100).toFixed(0)}%)`);
