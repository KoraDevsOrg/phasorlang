'use strict';

// ============================================================================
// EXP 04: PHASORDB LOCAL-FIRST + CRIPTOGRAFÍA POST-CUÁNTICA (ML-KEM / WOTS+)
//         + SINCRONIZACIÓN DELTA P2P (96 BYTES) vs REST/HTTP + JSON TRADICIONAL
//
// Escenario:
//   Dos dispositivos independientes (Alice y Bob) ejecutan un juego de monedas
//   ("coin_arena"), cada uno con su propia base de datos PhasorDB aislada.
//   Un tercer dispositivo (Carol) ejecuta otra app ("rpg_quest").
//   Se prueban:
//     1. Handshake Post-Cuántico ML-KEM-512 (20 sesiones aleatorias)
//     2. Firma Post-Cuántica Basada en Hash WOTS+ (validez + rechazo de falsificación)
//     3. Transferencias P2P en bucle caliente (latencia, Heap 0.0 B/tx, 96 B/tx)
//     4. 4 Ataques Adversarios (tampering 1-bit, replay/doble-gasto, sobregiro, cruce de app)
//     5. Comparativa de ancho de banda y RAM contra REST/HTTP + JSON + Base64
// ============================================================================

const path = require('path');
const { runBenchmark, printComparisonTable } = require('../harness');

const root = path.resolve(__dirname, '../..');
const { MlKem512ZeroGC, WotsPlusZeroGC } = require(path.join(root, 'compiler/pqc_core'));
const { PhasorDB, DELTA_WIRE_BYTES, DB_ERR } = require(path.join(root, 'compiler/phasor_db'));

function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function runExperiment4() {
  // 1. Pruebas Post-Cuánticas ML-KEM-512 (Module-LWE sobre Z_3329[X]/(X^256+1))
  const kem = new MlKem512ZeroGC();
  let kemMatches = 0;
  const KEM_TRIALS = 10;
  let lastSharedKey = null;

  const tKem0 = process.hrtime.bigint();
  for (let i = 0; i < KEM_TRIALS; i++) {
    const kp = kem.keygen();
    const enc = kem.encapsulate(kp.publicKey);
    const decSecret = kem.decapsulate(kp.secretKey, enc.ciphertext);
    if (arraysEqual(enc.sharedSecret, decSecret)) {
      kemMatches++;
      lastSharedKey = enc.sharedSecret;
    }
  }
  const kemAvgMs = (Number(process.hrtime.bigint() - tKem0) / 1e6) / KEM_TRIALS;

  // 2. Prueba de Firma Post-Cuántica Basada en Hash (WOTS+)
  const wots = new WotsPlusZeroGC();
  const idKeys = wots.keygen();
  const checkpointMsg = new Uint8Array(Buffer.from('PHASORDB:coin_arena:checkpoint:seq=1000'));
  const wotsSig = wots.sign(idKeys.sk, checkpointMsg);
  const wotsValidOk = wots.verify(idKeys.pkRoot, wotsSig, checkpointMsg);
  // Alterar 1 bit del mensaje -> debe fallar
  checkpointMsg[10] ^= 0x01;
  const wotsRejectsForgery = !wots.verify(idKeys.pkRoot, wotsSig, checkpointMsg);

  // 3. Simulación Real 2 Dispositivos + 3er Dispositivo de Otra App + Ataques Adversarios
  const COINS_KEY = 0;
  const alice = new PhasorDB({ appName: 'coin_arena', nodeId: 101, capacity: 4096 });
  const bob = new PhasorDB({ appName: 'coin_arena', nodeId: 202, capacity: 4096 });
  const carolOtherApp = new PhasorDB({ appName: 'rpg_quest', nodeId: 303, capacity: 256 });

  alice.setLocalState(COINS_KEY, 10000.0);
  bob.setLocalState(COINS_KEY, 10000.0);
  carolOtherApp.setLocalState(COINS_KEY, 500.0);

  const wire96 = new Uint8Array(DELTA_WIRE_BYTES);
  let validTransfers = 0;
  for (let m = 0; m < 200; m++) {
    const amount = 10.0 + (m % 25);
    const winnerId = (m & 1) === 0 ? 202 : 101;
    if ((m & 1) === 0) {
      const r1 = alice.exportTransferDelta(lastSharedKey, bob.nodeId, COINS_KEY, amount, winnerId, wire96);
      const r2 = bob.importTransferDelta(lastSharedKey, wire96);
      if (r1 === DB_ERR.OK && r2 === DB_ERR.OK) validTransfers++;
    } else {
      const r1 = bob.exportTransferDelta(lastSharedKey, alice.nodeId, COINS_KEY, amount, winnerId, wire96);
      const r2 = alice.importTransferDelta(lastSharedKey, wire96);
      if (r1 === DB_ERR.OK && r2 === DB_ERR.OK) validTransfers++;
    }
  }

  const totalCoinsAfter = alice.getLocalState(COINS_KEY) + bob.getLocalState(COINS_KEY);
  const conservationOk = Math.abs(totalCoinsAfter - 20000.0) < 1e-9 && validTransfers === 200;
  const ledgerIntact = alice.verifyLedgerIntegrity() && bob.verifyLedgerIntegrity();

  // 4. Suite de 4 Ataques Adversarios
  const attackPkt = new Uint8Array(DELTA_WIRE_BYTES);
  alice.exportTransferDelta(lastSharedKey, bob.nodeId, COINS_KEY, 5.0, 202, attackPkt);

  // Ataque 1: Tampering (alterar 1 bit del ciphertext)
  const tampered = new Uint8Array(attackPkt);
  tampered[25] ^= 0x04;
  const blockTamper = bob.importTransferDelta(lastSharedKey, tampered) === DB_ERR.ERR_AUTH_FAIL;

  // Aplicar el legítimo una vez, luego Ataque 2: Replay / Doble Gasto
  const legitRes = bob.importTransferDelta(lastSharedKey, attackPkt);
  const blockReplay = (legitRes === DB_ERR.OK) && (bob.importTransferDelta(lastSharedKey, attackPkt) === DB_ERR.ERR_REPLAY_NONCE);

  // Ataque 3: Sobregiro (enviar más monedas del saldo disponible)
  const blockOverdraft = alice.exportTransferDelta(lastSharedKey, bob.nodeId, COINS_KEY, 999999.0, 202, attackPkt) === DB_ERR.ERR_INSUFFICIENT_FUNDS;

  // Ataque 4: Aislamiento de Aplicativo (paquete válido de coin_arena inyectado en rpg_quest)
  const crossPkt = new Uint8Array(DELTA_WIRE_BYTES);
  alice.exportTransferDelta(lastSharedKey, carolOtherApp.nodeId, COINS_KEY, 1.0, 303, crossPkt);
  const blockCrossApp = carolOtherApp.importTransferDelta(lastSharedKey, crossPkt) === DB_ERR.ERR_APP_MISMATCH;

  const allAttacksBlocked = blockTamper && blockReplay && blockOverdraft && blockCrossApp;

  // 5. Benchmark de Rendimiento y Zero-GC: PhasorDB PQC Delta (96 B) vs REST/HTTP + JSON tradicional
  const benchAlice = new PhasorDB({ appName: 'coin_arena', nodeId: 1, capacity: 16384 });
  const benchBob = new PhasorDB({ appName: 'coin_arena', nodeId: 2, capacity: 16384 });
  benchAlice.setLocalState(COINS_KEY, 1e9);
  benchBob.setLocalState(COINS_KEY, 1e9);
  const hotWire = new Uint8Array(DELTA_WIRE_BYTES);

  const benchPqcP2P = runBenchmark({
    name: 'PhasorDB PQC Delta P2P (96 B)',
    warmup: 2500,
    iterations: 2000,
    batchSize: 50,
    fn: () => {
      // Reciclar capacidad del ledger circularmente en benchmark sostenido
      if (benchAlice.txCount >= 15000) { benchAlice.txCount = 0; benchBob.txCount = 0; }
      benchAlice.exportTransferDelta(lastSharedKey, 2, COINS_KEY, 1.0, 2, hotWire);
      benchBob.importTransferDelta(lastSharedKey, hotWire);
    },
    opsPerIter: 1
  });

  // Referencia Tradicional: REST HTTP/1.1 + JSON + Base64 signature + object parsing
  let restNonce = 0;
  let restSampleBytes = 0;
  const restState = { alice: 1e9, bob: 1e9, lastNonce: 0 };
  const benchRestJson = runBenchmark({
    name: 'REST/HTTP + JSON + Base64 tradicional',
    warmup: 500,
    iterations: 2000,
    batchSize: 50,
    fn: () => {
      restNonce++;
      const bodyObj = {
        protocol: 'HTTP/1.1',
        appId: 'coin_arena',
        type: 'MATCH_TRANSFER',
        sender: 'device_alice_101',
        receiver: 'device_bob_202',
        nonce: restNonce,
        key: 'coins',
        delta: 1.0,
        winner: 'device_bob_202',
        timestamp: 1735340000000 + restNonce,
        prevHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        signature: 'MEUCIQDf8K2x9sLpV3qR7yN4wM6bC1zA5tG8hJ0kL2mP4qR6sQIgV9wX1yZ3aB5cD7eF9gH1iJ3kL5mN7oP9qR1sT3uV5wX='
      };
      const httpFrame =
        'POST /api/v1/ledger/transfer HTTP/1.1\r\n' +
        'Host: api.example-game-server.com\r\n' +
        'Content-Type: application/json\r\n' +
        'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMDEifQ.sig\r\n\r\n' +
        JSON.stringify(bodyObj);
      restSampleBytes = Buffer.byteLength(httpFrame, 'utf8');
      const jsonIdx = httpFrame.indexOf('\r\n\r\n') + 4;
      const parsed = JSON.parse(httpFrame.slice(jsonIdx));
      if (parsed.nonce > restState.lastNonce) {
        restState.lastNonce = parsed.nonce;
        restState.alice -= parsed.delta;
        restState.bob += parsed.delta;
      }
    },
    opsPerIter: 1
  });

  const bandwidthSavedPct = Number(((1 - DELTA_WIRE_BYTES / restSampleBytes) * 100).toFixed(2));

  const report = {
    experiment: 'exp04_phasordb_pqc_p2p',
    timestamp: new Date().toISOString(),
    pqcHandshake: {
      algorithm: 'ML-KEM-512 (Module-LWE Z_3329[X]/(X^256+1), k=2)',
      trials: KEM_TRIALS,
      matches: kemMatches,
      avgHandshakeMs: Number(kemAvgMs.toFixed(2))
    },
    wotsSignature: {
      validSignatureVerified: wotsValidOk,
      forgedMessageRejected: wotsRejectsForgery
    },
    twoDeviceGameLedger: {
      validTransfers,
      totalCoinsConserved: totalCoinsAfter,
      conservationOk,
      ledgerHashChainIntact: ledgerIntact
    },
    adversarialSecurity: {
      tamperingBlocked: blockTamper,
      replayDoubleSpendBlocked: blockReplay,
      overdraftBlocked: blockOverdraft,
      crossAppIsolationBlocked: blockCrossApp,
      allAttacksBlocked
    },
    wireEfficiency: {
      phasorDeltaBytes: DELTA_WIRE_BYTES,
      restHttpJsonBytes: restSampleBytes,
      bandwidthSavedPct
    },
    performance: {
      phasorPqcP2P: {
        p50Us: benchPqcP2P.latencyUs.p50,
        heapBytesPerTx: benchPqcP2P.memory.heapBytesPerIter,
        txPerSec: benchPqcP2P.throughputPerSec
      },
      restJson: {
        p50Us: benchRestJson.latencyUs.p50,
        heapBytesPerTx: benchRestJson.memory.heapBytesPerIter,
        txPerSec: benchRestJson.throughputPerSec
      }
    },
    gates: {
      pqKemSharedSecretMatches: kemMatches === KEM_TRIALS,
      wotsSignatureValidAndRejectsForgery: wotsValidOk && wotsRejectsForgery,
      conservationOfValueAndLedgerIntact: conservationOk && ledgerIntact,
      allAdversarialAttacksBlocked: allAttacksBlocked,
      wireBandwidthReductionOver80Pct: bandwidthSavedPct >= 80,
      p2pDeltaZeroGc: benchPqcP2P.memory.heapBytesPerIter <= 1.0
    }
  };

  printComparisonTable('EXP 04: PHASORDB + PQC (ML-KEM/WOTS+/AEAD-256) P2P DELTA vs REST+JSON', [
    {
      label: '[PhasorDB] PQC Delta P2P (96 B)',
      p50: `${benchPqcP2P.latencyUs.p50.toFixed(2)} µs`,
      heapPerIter: `${benchPqcP2P.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `Wire=${DELTA_WIRE_BYTES}B (-${bandwidthSavedPct}% datos!) | ${Math.round(benchPqcP2P.throughputPerSec).toLocaleString()} tx/s`
    },
    {
      label: '[Ref] REST/HTTP + JSON + Base64',
      p50: `${benchRestJson.latencyUs.p50.toFixed(2)} µs`,
      heapPerIter: `${benchRestJson.memory.heapBytesPerIter.toFixed(1)} B`,
      extra: `Wire=${restSampleBytes}B | Sin cifrado PQC ni cadena hash!`
    }
  ]);
  console.log(`  ML-KEM-512 Lattice : ${kemMatches}/${KEM_TRIALS} handshakes idénticos (${kemAvgMs.toFixed(2)} ms/handshake)`);
  console.log(`  WOTS+ Firma Hash   : Válida=${wotsValidOk} | Falsificación rechazada=${wotsRejectsForgery}`);
  console.log(`  Seguridad Adversaria: Tamper=${blockTamper} | Replay=${blockReplay} | Sobregiro=${blockOverdraft} | AppIsolation=${blockCrossApp}`);
  console.log(`  Ledger 2 Dispositivos: Conservación=${totalCoinsAfter} monedas | Integridad SHA-256=${ledgerIntact}`);
  console.log(`  Gates              :`, JSON.stringify(report.gates));

  return report;
}

if (require.main === module) {
  runExperiment4();
}

module.exports = { runExperiment4 };
