'use strict';

// ============================================================================
// EXP 72: SALTO 1 — MEMORIA EVOLUTIVA PERMANENTE (AUTO-CONSOLIDACIÓN Q.E.D. Y
//         4 AGENTES -> .PHB 512-D) + CARGADOR MULTI-SHARD ZERO-COPY (.PHM 3B/7B+)
// ============================================================================

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../../compiler/kora_brain_v2');
const { PhasorFormalProverKernelZeroGC } = require('../../compiler/phasor_theorem_prover');
const { PhasorAgenticResearchLabZeroGC } = require('../../compiler/phasor_agentic_lab');
const { PhasorMemoryConsolidatorZeroGC, PhasorShardedPhmLoaderZeroGC } = require('../../compiler/phasor_memory_consolidator');

function runExperiment72() {
  console.log('\n==============================================================================================');
  console.log('  EXP 72: SALTO 1 — AUTO-CONSOLIDACIÓN PERMANENTE (.PHB) + CARGADOR MULTI-SHARD .PHM (3B/7B+) ');
  console.log('==============================================================================================');

  // 1. Cargar cerebro real de 347 neuronas
  const brain = new KoraBrainV2ZeroGC(false);
  const phbPath = path.join(__dirname, '..', '..', 'ai', 'models', 'kora_brain_weights.phb');
  if (fs.existsSync(phbPath)) brain.importPhbWeightsBinary(new Uint8Array(fs.readFileSync(phbPath)));
  const startCount = brain.count;

  const consolidator = new PhasorMemoryConsolidatorZeroGC(brain);
  const prover = new PhasorFormalProverKernelZeroGC();

  // 2. Demostrar teorema formal Q.E.D. y auto-consolidar en pesos 512-D
  const stmt = 'sum(k=1..n, k^3) = (n*(n+1)/2)^2';
  const proof = prover.prove(stmt);
  const c1 = consolidator.consolidateTheorem(stmt, proof);

  // 3. Descubrir ley con 4 Agentes y auto-consolidar en pesos 512-D
  const lab = new PhasorAgenticResearchLabZeroGC('custom', 0x1122334, '1:2, 2:5, 3:10, 4:17, 5:26');
  const snap = lab.runEpochs(200);
  const c2 = consolidator.consolidateAgenticDiscovery(snap.challengeTitle, snap.best);

  // 4. Persistencia binaria .PHB round-trip -> verificar recuerdo en un cerebro FRESCO!
  const exportedPhb = brain.exportPhbWeightsBinary();
  const freshBrain = new KoraBrainV2ZeroGC(false);
  freshBrain.importPhbWeightsBinary(exportedPhb);
  const recallProof = freshBrain.query('teorema demostrado qed sum(k=1..n, k^3) = (n*(n+1)/2)^2', 'cientifico');
  const recallAgent = freshBrain.query(`formula descubierta agentes ${snap.challengeTitle} ${snap.best.formula}`, 'cientifico');
  const persistenceOk = freshBrain.count === startCount + 2 && recallProof.matched && recallAgent.matched;

  // 5. Verificar Cargador Multi-Shard Zero-Copy (.PHM 3B/7B+) cruzando fronteras de shards!
  const sharder = new PhasorShardedPhmLoaderZeroGC();
  const sA = new Uint8Array(65536);
  const sB = new Uint8Array(65536);
  const sC = new Uint8Array(32768);
  for (let i = 0; i < sA.length; i++) sA[i] = (i * 7) & 0xFF;
  for (let i = 0; i < sB.length; i++) sB[i] = ((i + 65536) * 7) & 0xFF;
  for (let i = 0; i < sC.length; i++) sC[i] = ((i + 131072) * 7) & 0xFF;
  sharder.addShard('model.phm.part1', sA);
  sharder.addShard('model.phm.part2', sB);
  sharder.addShard('model.phm.part3', sC);

  // Lectura cruzando las 3 fronteras (desde 65000 hasta 132000 -> 67000 bytes)
  const crossDst = new Uint8Array(67000);
  const readLen = sharder.readRangeInto(65000, 67000, crossDst);
  let bitExactShard = readLen === 67000;
  for (let i = 0; i < 67000 && bitExactShard; i++) {
    if (crossDst[i] !== (((65000 + i) * 7) & 0xFF)) bitExactShard = false;
  }
  const tier16 = PhasorShardedPhmLoaderZeroGC.recommendModelTier({ deviceMemoryGB: 16, cores: 16, hasWebGpu: true });
  const tier8 = PhasorShardedPhmLoaderZeroGC.recommendModelTier({ deviceMemoryGB: 8, cores: 8, hasWebGpu: false });

  console.log(`  [Consolid]  Neuronas: ${startCount} -> ${freshBrain.count} (+2 auto) | Q.E.D.=${c1.consolidated} | 4Ag=${c2.consolidated} | Recall=${persistenceOk}`);
  console.log(`  [Shards  ]  3 Shards (${sharder.totalBytes} B) | Cross-Boundary BitExact=${bitExactShard}`);
  console.log(`  [Tier HW ]  16GB+GPU -> ${tier16.tier} | 8GB -> ${tier8.tier}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    autoConsolidatedTheoremAndDiscovery: c1.consolidated && c2.consolidated,
    persistedPhbRecalledInFreshBrain: persistenceOk,
    multiShardCrossBoundaryZeroCopyBitExact: bitExactShard,
    hardwareTierAdvisorAccurate: tier16.tier.includes('7B') && tier8.tier.includes('3B')
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp72_salto1_memory_consolidation_and_sharded_phm',
    title: 'Exp 72: Salto 1 — Auto-Consolidación Permanente (.PHB) y Cargador Multi-Shard .PHM (3B/7B+)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      startCount,
      endCount: freshBrain.count,
      shardedTotalBytes: sharder.totalBytes,
      bitExactShard
    },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment72();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment72 };
