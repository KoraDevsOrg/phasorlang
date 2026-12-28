'use strict';

// ============================================================================
// COMPILER/PHASOR_DB.JS — Motor de Base de Datos Columnar SoA Local-First
//                         y Sincronización Delta P2P Post-Cuántica Zero-GC
// PhasorLang v2 / Kora-IR (Zero External Dependencies)
//
// Principios de Diseño:
//   1. Aislamiento por Aplicativo y Dispositivo: Cada app (ej. juego de monedas,
//      billetera, robot, inventario) tiene su propia instancia PhasorDB SoA.
//   2. Cero JSON / Cero ORM en caliente: Columnas TypedArray planas contiguas +
//      ledger inmutable encadenado por SHA-256.
//   3. Paquete Delta Binario P2P de 96 BYTES exactos (cifrado y autenticado con
//      clave de sesión Post-Cuántica ML-KEM-512 + ChaCha20-256 + HMAC-SHA256):
//      Solo transfiere la transición mínima (appId, sender, receiver, nonce,
//      opCode, keyId, metaId/winner, deltaValue, chainHash64).
//   4. Protección Anti-Fraude Integrada:
//      - Rechaza paquetes alterados (ERR_AUTH_FAIL)
//      - Rechaza replay / doble gasto por nonce monotónico (ERR_REPLAY_NONCE)
//      - Rechaza sobregiros en débitos locales (ERR_INSUFFICIENT_FUNDS)
//      - Rechaza paquetes de otro aplicativo (ERR_APP_MISMATCH)
// ============================================================================

const { Sha256ZeroGC, PqcAeadZeroGC } = require('./pqc_core');

const DELTA_MAGIC = 0x50484432; // "PHD2"
const DELTA_PLAIN_BYTES = 48;
const DELTA_WIRE_BYTES = 96;    // 12B Nonce + 48B Ciphertext + 32B Tag + 4B Header

const DB_OP = {
  CREDIT: 1,
  DEBIT: 2,
  TRANSFER_OUT: 3,
  TRANSFER_IN: 4,
  MATCH_RESULT: 5
};

const DB_ERR = {
  OK: 0,
  ERR_AUTH_FAIL: -1,
  ERR_MAGIC_INVALID: -2,
  ERR_APP_MISMATCH: -3,
  ERR_REPLAY_NONCE: -4,
  ERR_INSUFFICIENT_FUNDS: -5,
  ERR_LEDGER_FULL: -6
};

function hashAppId(name) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

class PhasorDB {
  constructor(opts = {}) {
    this.appName = opts.appName || 'default_app';
    this.appId = (opts.appId !== undefined) ? (opts.appId >>> 0) : hashAppId(this.appName);
    this.nodeId = (opts.nodeId || 1) >>> 0;
    this.capacity = opts.capacity || 4096;
    this.maxKeys = opts.maxKeys || 256;
    this.maxPeers = opts.maxPeers || 64;

    // 1. Columnas SoA del Ledger Local (Memoria Plana Contigua Zero-GC)
    this.txSeq = new Uint32Array(this.capacity);
    this.txOp = new Uint8Array(this.capacity);
    this.txKeyId = new Uint32Array(this.capacity);
    this.txMetaId = new Uint32Array(this.capacity);
    this.txPeerId = new Uint32Array(this.capacity);
    this.txNonce = new Uint32Array(this.capacity);
    this.txDelta = new Float64Array(this.capacity);
    this.txHash = new Uint8Array(this.capacity * 32);
    this.txCount = 0;

    // 2. Estado Proyectado O(1) por Key (ej. key 0 = monedas, key 1 = victorias)
    this.stateValues = new Float64Array(this.maxKeys);
    this.chainHead = new Uint8Array(32); // Hash SHA-256 actual de la cadena

    // 3. Tabla Anti-Replay por Peer (nonce monotónico por peerId)
    this.peerIds = new Uint32Array(this.maxPeers);
    this.peerLastNonce = new Uint32Array(this.maxPeers);
    this.peerCount = 0;
    this.localNonce = 0;

    // 4. Motores y buffers scratch preasignados (0 allocations en hot path)
    this.sha = new Sha256ZeroGC();
    this.aead = new PqcAeadZeroGC();
    this.plainBuf = new Uint8Array(DELTA_PLAIN_BYTES);
    this.plainView = new DataView(this.plainBuf.buffer);
    this.nonceBuf = new Uint8Array(12);
    this.nonceView = new DataView(this.nonceBuf.buffer);
    this.ledgerScratch = new Uint8Array(64);
    this.ledgerView = new DataView(this.ledgerScratch.buffer);
  }

  // Inicializa saldo/valor local sin pasar por red (ej. génesis del juego)
  setLocalState(keyId, value) {
    if (keyId >= 0 && keyId < this.maxKeys) {
      this.stateValues[keyId] = value;
    }
  }

  getLocalState(keyId) {
    return (keyId >= 0 && keyId < this.maxKeys) ? this.stateValues[keyId] : 0.0;
  }

  _findOrRegisterPeer(peerId) {
    const pid = peerId >>> 0;
    for (let i = 0; i < this.peerCount; i++) {
      if (this.peerIds[i] === pid) return i;
    }
    if (this.peerCount >= this.maxPeers) return -1;
    const idx = this.peerCount++;
    this.peerIds[idx] = pid;
    this.peerLastNonce[idx] = 0;
    return idx;
  }

  _appendLedger(op, keyId, metaId, peerId, nonce, delta) {
    if (this.txCount >= this.capacity) return DB_ERR.ERR_LEDGER_FULL;
    const idx = this.txCount;
    this.txSeq[idx] = idx + 1;
    this.txOp[idx] = op;
    this.txKeyId[idx] = keyId >>> 0;
    this.txMetaId[idx] = metaId >>> 0;
    this.txPeerId[idx] = peerId >>> 0;
    this.txNonce[idx] = nonce >>> 0;
    this.txDelta[idx] = delta;

    // Encadenar hash inmutable: H_n = SHA256(chainHead[32] || txRecord[32])
    const lv = this.ledgerView;
    lv.setUint32(0, this.appId, true);
    lv.setUint32(4, idx + 1, true);
    lv.setUint32(8, op, true);
    lv.setUint32(12, keyId >>> 0, true);
    lv.setUint32(16, peerId >>> 0, true);
    lv.setUint32(20, nonce >>> 0, true);
    lv.setFloat64(24, delta, true);

    this.sha.reset();
    this.sha.update(this.chainHead, 0, 32);
    this.sha.update(this.ledgerScratch, 0, 32);
    this.sha.digestInto(this.chainHead, 0);
    const hOff = idx * 32;
    const ch = this.chainHead, th = this.txHash;
    for (let i = 0; i < 32; i++) th[hOff + i] = ch[i];

    this.txCount++;
    return DB_ERR.OK;
  }

  /**
   * Emite una transferencia / delta P2P cifrado y firmado post-cuánticamente
   * directamente dentro de `outWire96` (Uint8Array de 96 bytes, 0 allocations!).
   *
   * Ejemplo: Jugador A envía 50 monedas y resultado `winnerId=2` al Jugador B.
   */
  exportTransferDelta(sessionKey32, receiverId, keyId, amount, metaId, outWire96) {
    if (amount < 0 || this.stateValues[keyId] < amount) {
      return DB_ERR.ERR_INSUFFICIENT_FUNDS;
    }
    this.localNonce = (this.localNonce + 1) >>> 0;
    const nonce = this.localNonce;

    // 1. Aplicar débito local atómico y encadenar en ledger propio
    this.stateValues[keyId] -= amount;
    const appRes = this._appendLedger(DB_OP.TRANSFER_OUT, keyId, metaId, receiverId, nonce, -amount);
    if (appRes !== DB_ERR.OK) {
      this.stateValues[keyId] += amount;
      return appRes;
    }

    // 2. Empaquetar Delta Binario de 48 bytes exactos (Cero JSON!)
    const pv = this.plainView;
    pv.setUint32(0, DELTA_MAGIC, true);
    pv.setUint32(4, this.appId, true);
    pv.setUint32(8, this.nodeId, true);
    pv.setUint32(12, receiverId >>> 0, true);
    pv.setUint32(16, nonce, true);
    pv.setUint32(20, DB_OP.TRANSFER_IN, true);
    pv.setUint32(24, keyId >>> 0, true);
    pv.setUint32(28, metaId >>> 0, true);
    pv.setFloat64(32, amount, true);
    // Primeros 8 bytes del hash de cadena del emisor como prueba de estado
    for (let i = 0; i < 8; i++) this.plainBuf[40 + i] = this.chainHead[i];

    // 3. Construir nonce AEAD determinista único (appId || nodeId || monotonicNonce)
    const nv = this.nonceView;
    nv.setUint32(0, this.appId, true);
    nv.setUint32(4, this.nodeId, true);
    nv.setUint32(8, nonce, true);

    // 4. Escribir paquete cifrado de 96 bytes: [0..11 Nonce][12..59 Ciphertext][60..91 Tag][92..95 AppHint]
    for (let i = 0; i < 12; i++) outWire96[i] = this.nonceBuf[i];
    this.aead.sealInto(
      sessionKey32, this.nonceBuf,
      this.plainBuf, 0, DELTA_PLAIN_BYTES,
      outWire96, 12,
      outWire96, 60
    );
    outWire96[92] = this.appId & 0xFF;
    outWire96[93] = (this.appId >>> 8) & 0xFF;
    outWire96[94] = (this.appId >>> 16) & 0xFF;
    outWire96[95] = (this.appId >>> 24) & 0xFF;

    return DB_ERR.OK;
  }

  /**
   * Verifica, descifra y aplica un paquete delta P2P de 96 bytes en la DB local
   * del dispositivo receptor (0 allocations en Heap!).
   */
  importTransferDelta(sessionKey32, inWire96) {
    // 1. Verificar firma AEAD Post-Cuántica y descifrar (tiempo constante)
    for (let i = 0; i < 12; i++) this.nonceBuf[i] = inWire96[i];
    const ok = this.aead.openInto(
      sessionKey32, this.nonceBuf,
      inWire96, 12, DELTA_PLAIN_BYTES,
      inWire96, 60,
      this.plainBuf, 0
    );
    if (!ok) return DB_ERR.ERR_AUTH_FAIL;

    // 2. Validar cabecera, aislamiento de AppID y protección Anti-Replay
    const pv = this.plainView;
    const magic = pv.getUint32(0, true);
    if (magic !== DELTA_MAGIC) return DB_ERR.ERR_MAGIC_INVALID;

    const pktAppId = pv.getUint32(4, true);
    if (pktAppId !== this.appId) return DB_ERR.ERR_APP_MISMATCH;

    const senderId = pv.getUint32(8, true);
    const nonce = pv.getUint32(16, true);
    const opCode = pv.getUint32(20, true);
    const keyId = pv.getUint32(24, true);
    const metaId = pv.getUint32(28, true);
    const amount = pv.getFloat64(32, true);

    const pIdx = this._findOrRegisterPeer(senderId);
    if (pIdx < 0 || nonce <= this.peerLastNonce[pIdx]) {
      return DB_ERR.ERR_REPLAY_NONCE;
    }

    // 3. Aplicar crédito atómico y actualizar tabla anti-replay + ledger
    this.peerLastNonce[pIdx] = nonce;
    if (keyId < this.maxKeys) {
      this.stateValues[keyId] += amount;
    }
    return this._appendLedger(opCode, keyId, metaId, senderId, nonce, amount);
  }

  /**
   * Auditoría criptográfica completa del ledger local desde el bloque génesis.
   */
  verifyLedgerIntegrity() {
    const hash = new Uint8Array(32);
    const scratch = new Uint8Array(32);
    const sv = new DataView(scratch.buffer);
    const sha = new Sha256ZeroGC();

    for (let i = 0; i < this.txCount; i++) {
      sv.setUint32(0, this.appId, true);
      sv.setUint32(4, this.txSeq[i], true);
      sv.setUint32(8, this.txOp[i], true);
      sv.setUint32(12, this.txKeyId[i], true);
      sv.setUint32(16, this.txPeerId[i], true);
      sv.setUint32(20, this.txNonce[i], true);
      sv.setFloat64(24, this.txDelta[i], true);

      sha.reset();
      sha.update(hash, 0, 32);
      sha.update(scratch, 0, 32);
      sha.digestInto(hash, 0);

      const off = i * 32;
      for (let b = 0; b < 32; b++) {
        if (hash[b] !== this.txHash[off + b]) return false;
      }
    }
    return true;
  }
}

module.exports = {
  PhasorDB,
  DELTA_WIRE_BYTES,
  DELTA_PLAIN_BYTES,
  DB_OP,
  DB_ERR,
  hashAppId
};
