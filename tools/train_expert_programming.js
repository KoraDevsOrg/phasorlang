'use strict';

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../compiler/kora_brain_v2');
const { EXPERT_PROG_CURRICULUM } = require('../ai/curriculum/expert_programming_polyglot_github');
const { fetchRepoKnowledgePairs } = require('./train_github_repo_to_phb');
const { trainDistilledPairsIntoBrain } = require('../compiler/phasor_chat_distiller');

const phbPath = path.resolve(__dirname, '../ai/models/kora_brain_weights.phb');
const brain = new KoraBrainV2ZeroGC();
if (fs.existsSync(phbPath)) {
  const existing = fs.readFileSync(phbPath);
  brain.importPhbWeightsBinary(new Uint8Array(existing.buffer, existing.byteOffset, existing.byteLength));
}
const beforeN = brain.neurons.length;

// 1. Entrenar las 46 neuronas de Ingeniería de Software Políglota Senior
for (const item of EXPERT_PROG_CURRICULUM) {
  brain.teachNeuron({
    id: item.id,
    category: item.category,
    triggers: item.triggers,
    answer: item.answer,
    confidenceTag: 'VERIFICADO',
    source: 'Experto Programación Políglota (Senior)'
  }, false);
}

// 2. Validar y destilar repositorios públicos reales del usuario desde GitHub (solo lectura!)
const ghRepos = [
  'dapcdiegoparra1/phasorlang',
  'dapcdiegoparra1/Arquitectura-de-Software-5-semestre',
  'dapcdiegoparra1/TallerAngularM1JavaFSMartes',
  'dapcdiegoparra1/uib-theory'
];
let ghPairs = [];
for (const repo of ghRepos) {
  try {
    const { pairs } = fetchRepoKnowledgePairs(repo);
    console.log(`  🐙 GitHub leído: ${repo} (+${pairs.length} bloques)`);
    ghPairs = ghPairs.concat(pairs);
  } catch (e) {
    console.warn(`  ⚠️ Omitido ${repo}: ${e.message.split('\n')[0]}`);
  }
}

const t0 = performance.now();
const ghStats = trainDistilledPairsIntoBrain(brain, ghPairs, 500);
if (ghStats.trainedCount === 0) brain.trainNeuralWeights(18);
const trainMs = (performance.now() - t0).toFixed(1);

const bin = brain.exportPhbWeightsBinary();
fs.writeFileSync(phbPath, Buffer.from(bin));

console.log(`\n✅ EXPERTO EN PROGRAMACIÓN + GITHUB ENTRENADO SIN .PHM (${trainMs} ms):`);
console.log(`   Neuronas: ${beforeN} -> ${brain.neurons.length} (+${brain.neurons.length - beforeN} nuevas)`);
console.log(`   Tamaño .PHB: ${(bin.length / 1024).toFixed(1)} KB`);

const probes = [
  'Cómo funciona el Event Loop de JavaScript microtasks y macrotasks',
  'Explícame Ownership y Borrow Checker en Rust sin garbage collector',
  'Cómo prevenir SQL Injection con prepared statements OWASP',
  'Diferencia entre BFS y DFS en grafos y Dijkstra',
  'Principios SOLID y Clean Architecture',
  'Checklist para hacer Code Review en un Pull Request de GitHub',
  'Cómo funciona Angular Signals y RxJS',
  'Qué es git bisect y git reflog',
  'Cómo optimizar índices B-Tree y evitar N+1 en SQL y JPA',
  'Repositorio GitHub dapcdiegoparra1/uib-theory'
];
let hits = 0;
for (const q of probes) {
  const r = brain.query(q);
  if (r.matched) hits++;
  console.log(`  [${r.matched ? 'OK' : 'NO'}] "${q}" (${(r.score * 100).toFixed(1)}%) -> ${r.answer.slice(0, 88)}`);
}
console.log(`🎯 Precisión Experta en Programación + GitHub SIN .PHM: ${hits}/${probes.length} (${((hits / probes.length) * 100).toFixed(0)}%)`);
