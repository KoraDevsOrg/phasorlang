'use strict';

// ============================================================================
// COMPILER/PHASOR_MEMORY_CONSOLIDATOR.JS — Salto 1 (Exp 72)
//   1. PhasorMemoryConsolidatorZeroGC:
//      Consolida automáticamente en KoraBrainV2ZeroGC (pesos 512-D reales .PHB)
//      cada teorema demostrado (Q.E.D.) por el Kernel Formal y cada fórmula
//      descubierta y verificada (>= 90/100) por los 4 Agentes Evolutivos.
//      Persiste entre sesiones en IndexedDB y en la bóveda cifrada .KORA!
//   2. PhasorShardedPhmLoaderZeroGC:
//      Espacio virtual de direcciones Multi-Shard para modelos .PHM de 3B / 7B+
//      (> 2 GB, superando el límite de ArrayBuffer único del navegador) +
//      Asesor de Hardware (RAM, núcleos, WebGPU) para elegir tier sin OOM.
// ============================================================================

class PhasorMemoryConsolidatorZeroGC {
  constructor(brain = null) {
    this.brain = brain;
    this.records = []; // [{ id, kind, topic, summary, timestamp }]
    this._dedup = new Set();
  }

  consolidateTheorem(statement, proofRes) {
    if (!this.brain || !proofRes || proofRes.status !== 'PROVED' || !proofRes.kernelVerified) {
      return { consolidated: false, reason: 'No es un teorema Q.E.D. verificado' };
    }
    const cleanStmt = String(statement || '').trim();
    const key = 'thm:' + cleanStmt.toLowerCase().replace(/\s+/g, '');
    if (this._dedup.has(key)) return { consolidated: false, reason: 'Ya consolidado previamente' };
    this._dedup.add(key);

    const id = 'auto_qed_' + (this.records.length + 1) + '_' + Math.abs(this._hash32(key)).toString(36);
    const triggers = `teorema demostrado qed ${cleanStmt} demostracion formal kernel verificado`;
    const answer = `Teorema demostrado formalmente (Q.E.D. verificado por el Kernel de Kora): ${cleanStmt}. ${String(proofRes.answer || '').slice(0, 260)}`;

    this.brain.teachNeuron({
      id,
      category: 'auto_consolidado_qed',
      triggers,
      answer,
      confidenceTag: 'VERIFICADO · Q.E.D.',
      source: 'Auto-Consolidación Kernel Formal'
    }, true);

    const rec = { id, kind: 'Q.E.D.', topic: cleanStmt, neuronCount: this.brain.count, timestamp: new Date().toISOString() };
    this.records.push(rec);
    return { consolidated: true, record: rec, neuronCount: this.brain.count };
  }

  consolidateAgenticDiscovery(challengeTitle, best) {
    if (!this.brain || !best || !best.passed || (best.score || 0) < 90) {
      return { consolidated: false, reason: 'Descubrimiento aún no supera 90/100 verificado' };
    }
    const key = 'ag:' + String(challengeTitle || '').toLowerCase().slice(0, 48) + '|' + String(best.formula || '');
    if (this._dedup.has(key)) return { consolidated: false, reason: 'Ya consolidado previamente' };
    this._dedup.add(key);

    const id = 'auto_disc_' + (this.records.length + 1) + '_' + Math.abs(this._hash32(key)).toString(36);
    const triggers = `formula descubierta agentes ${challengeTitle} ${best.formula} ley matematica verificada`;
    const answer = `Ley descubierta y verificada por los 4 Agentes Evolutivos de Kora (${best.score}/100) para "${challengeTitle}": fórmula ${best.formula} (${best.details || 'verificada numéricamente'}).`;

    this.brain.teachNeuron({
      id,
      category: 'auto_consolidado_agentes',
      triggers,
      answer,
      confidenceTag: 'VERIFICADO · 4 AGENTES',
      source: 'Auto-Consolidación Lab Agéntico'
    }, true);

    const rec = { id, kind: 'DESCUBRIMIENTO', topic: `${challengeTitle} -> ${best.formula}`, neuronCount: this.brain.count, timestamp: new Date().toISOString() };
    this.records.push(rec);
    return { consolidated: true, record: rec, neuronCount: this.brain.count };
  }

  _hash32(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h | 0;
  }

  getSummary() {
    return {
      totalConsolidated: this.records.length,
      brainNeurons: this.brain ? this.brain.count : 0,
      recent: this.records.slice(-5)
    };
  }
}

// ============================================================================
// CARGADOR MULTI-SHARD ZERO-COPY PARA MODELOS .PHM GRANDES (3B / 7B+ > 2 GB)
// ============================================================================
class PhasorShardedPhmLoaderZeroGC {
  constructor() {
    this.shards = [];     // [{ name, byteLength, offsetStart, data: Uint8Array }]
    this.totalBytes = 0;
  }

  reset() {
    this.shards = [];
    this.totalBytes = 0;
  }

  addShard(name, uint8Data) {
    if (!(uint8Data instanceof Uint8Array)) throw new Error('Shard debe ser Uint8Array');
    const entry = {
      name: String(name || ('shard_' + this.shards.length)),
      byteLength: uint8Data.byteLength,
      offsetStart: this.totalBytes,
      data: uint8Data
    };
    this.shards.push(entry);
    this.totalBytes += uint8Data.byteLength;
    return entry;
  }

  // Lectura Zero-Copy continua incluso cruzando fronteras entre shards (offset, len -> dstBuf)
  readRangeInto(offset, length, dstBuf) {
    if (offset < 0 || offset + length > this.totalBytes) {
      throw new RangeError(`Lectura fuera de rango Multi-Shard: [${offset}, ${offset + length}) > ${this.totalBytes}`);
    }
    if (!dstBuf || dstBuf.byteLength < length) {
      throw new Error('Buffer destino insuficiente para lectura Zero-Copy');
    }
    let remaining = length;
    let curOff = offset;
    let dstPos = 0;

    for (let i = 0; i < this.shards.length && remaining > 0; i++) {
      const sh = this.shards[i];
      const shEnd = sh.offsetStart + sh.byteLength;
      if (curOff >= shEnd) continue;
      const localStart = curOff - sh.offsetStart;
      const take = Math.min(remaining, sh.byteLength - localStart);
      dstBuf.set(sh.data.subarray(localStart, localStart + take), dstPos);
      dstPos += take;
      curOff += take;
      remaining -= take;
    }
    return dstPos;
  }

  static recommendModelTier(hw = {}) {
    const ramGB = Number(hw.deviceMemoryGB || 8);
    const cores = Number(hw.cores || 4);
    const hasWebGpu = Boolean(hw.hasWebGpu);
    if (ramGB >= 16 && (hasWebGpu || cores >= 8)) {
      return {
        tier: '7B Q4 Multi-Shard',
        estRamGB: 4.6,
        shardedRequired: true,
        recommended: 'Qwen2.5-7B-Instruct Q4 (.phm.part1..part3 · ~4.2 GB)',
        note: `Tu hardware (${ramGB} GB RAM, ${cores} hilos${hasWebGpu ? ', WebGPU' : ''}) soporta modelos 7B Multi-Shard sin límite de 2 GB.`
      };
    }
    if (ramGB >= 8 && cores >= 4) {
      return {
        tier: '3B Q4 Multi-Shard',
        estRamGB: 2.2,
        shardedRequired: true,
        recommended: 'Qwen2.5-3B-Instruct Q4 (.phm.part1..part2 · ~1.9 GB)',
        note: `Tu hardware (${ramGB} GB RAM, ${cores} hilos) es ideal para saltar de 1.5B a 3B Q4 con el doble de calidad en español.`
      };
    }
    return {
      tier: '1.5B Q4 Eco',
      estRamGB: 1.1,
      shardedRequired: false,
      recommended: 'kora_sovereign_1.5b_unified.phm (~1.0 GB)',
      note: `Hardware compacto (${ramGB} GB RAM, ${cores} hilos): recomendado 1.5B Eco + 347n .PHB.`
    };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PhasorMemoryConsolidatorZeroGC, PhasorShardedPhmLoaderZeroGC };
}
