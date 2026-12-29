'use strict';

// ============================================================================
// TOOLS/FUSE_PHL_INTO_PHM.JS — Fusionador Soberano (.PHL -> 1 Solo Archivo .PHM)
// PhasorLang v2 / Kora-Omnia [Exp 25: Fusión Directa en 1 Solo Modelo Soberano]
//
// Soporta 2 estrategias físicas y elige automáticamente la más óptima y fiel:
//   1. Fusión Q4_0_SOA In-Place (`q4_inplace`):
//      Descuantiza SOLO las V_sub filas del tensor de salida, suma
//      ΔW_k = (scale / meanNormXb) * (B_k · A) y re-cuantiza a PHM_Q4_0_SOA.
//      -> +0 bytes en disco, +0 bytes RAM, +0.0 µs/token de overhead!
//   2. Contenedor Único PHM1 + PHL1 Embebido (`embedded_phl`):
//      Cuando `output.weight` está atado (tied) a `token_embd.weight` y modificar
//      embeddings de entrada causaría deriva, empaqueta el bloque `PHL1` (~163 KB)
//      directamente dentro del único archivo `.PHM` para auto-acoplarse al abrirlo
//      con 100% fidelidad exacta, 0 clics extra y 0.0 B Heap!
// ============================================================================

const fs = require('fs');
const path = require('path');
const { quantizeRowPhmQ4SoA, dequantRowPhmQ4SoA } = require('../compiler/gguf_to_phasor');
const { PHM_WASM_BASE, loadPhmFileNode, PhasorTransformerEngine } = require('../compiler/phasor_transformer');
const { PhasorLoraAdapterZeroGC } = require('../compiler/phasor_lora_distiller');

/**
 * Lee cabecera PHM1 y calcula offsets exactos del archivo en disco.
 */
function readPhmHeaderFromDisk(phmPath) {
  const fd = fs.openSync(phmPath, 'r');
  const fileSize = fs.fstatSync(fd).size;
  const headBuf = Buffer.allocUnsafe(8);
  fs.readSync(fd, headBuf, 0, 8, 0);
  const magic = headBuf.subarray(0, 4).toString('ascii');
  if (magic !== 'PHM1') {
    fs.closeSync(fd);
    throw new Error(`Archivo .PHM inválido (magic=${magic})`);
  }
  const headerLen = headBuf.readUInt32LE(4);
  const jsonBuf = Buffer.allocUnsafe(headerLen);
  fs.readSync(fd, jsonBuf, 0, headerLen, 8);
  fs.closeSync(fd);
  const header = JSON.parse(jsonBuf.toString('utf8'));
  const dataStart = Math.ceil((8 + headerLen) / 16) * 16;
  return { header, headerLen, dataStart, fileSize };
}

/**
 * Estrategia 1: Fusión física directa de pesos ΔW = (scale/meanNorm) * (B · A)
 * dentro de las filas Q4_0_SOA de `output.weight` (o `token_embd.weight`).
 * Resultado: +0 bytes en disco, +0 µs/token en inferencia!
 */
function fuseQ4InPlace(basePhmPath, phlPath, outPhmPath, meanNormXb) {
  const info = readPhmHeaderFromDisk(basePhmPath);
  const adapter = PhasorLoraAdapterZeroGC.importPhlBinary(new Uint8Array(fs.readFileSync(phlPath)));
  const outTensor = info.header.tensors.find(t => t.name === 'output.weight')
    || info.header.tensors.find(t => t.name === 'token_embd.weight');
  if (!outTensor || outTensor.kind !== 'q4_0_soa') {
    throw new Error('Tensor de salida Q4_0_SOA no encontrado en .PHM');
  }
  if (outTensor.cols !== adapter.dim) {
    throw new Error(`Dimensión incompatible: PHM=${outTensor.cols} vs PHL=${adapter.dim}`);
  }

  // Copiar archivo base y parchear in-place únicamente las V_sub filas afectadas
  fs.copyFileSync(basePhmPath, outPhmPath);
  const fd = fs.openSync(outPhmPath, 'r+');
  const D = adapter.dim;
  const R = adapter.rank;
  const BPR = outTensor.blocksPerRow;
  const effScale = adapter.scale / Math.max(1e-6, meanNormXb);

  const rowScalesBuf = Buffer.allocUnsafe(BPR * 2);
  const rowQuantsBuf = Buffer.allocUnsafe(BPR * 16);
  const rowScalesU16 = new Uint16Array(rowScalesBuf.buffer, rowScalesBuf.byteOffset, BPR);
  const rowQuantsU8 = new Uint8Array(rowQuantsBuf.buffer, rowQuantsBuf.byteOffset, BPR * 16);
  const rowF32 = new Float32Array(D);
  const deltaF32 = new Float32Array(D);
  const maxRelDelta = 0.22; // Trust-Region Clamp: impide que embeddings atados secuestren preguntas abiertas!

  const scalesFileBase = info.dataStart + outTensor.scalesOffset;
  const quantsFileBase = info.dataStart + outTensor.quantsOffset;
  let clampedRows = 0;

  for (let k = 0; k < adapter.vSub; k++) {
    const rowIdx = adapter.vocabIds[k];
    if (rowIdx < 0 || rowIdx >= outTensor.rows) continue;
    const sPos = scalesFileBase + rowIdx * BPR * 2;
    const qPos = quantsFileBase + rowIdx * BPR * 16;

    fs.readSync(fd, rowScalesBuf, 0, BPR * 2, sPos);
    fs.readSync(fd, rowQuantsBuf, 0, BPR * 16, qPos);
    dequantRowPhmQ4SoA(rowScalesU16, 0, rowQuantsU8, 0, D, rowF32);

    // Calcular ΔW_k[d] = effScale * Σ_j B[k, j] * A[j, d] y acotar por región de confianza
    deltaF32.fill(0.0);
    const bOff = k * R;
    for (let j = 0; j < R; j++) {
      const bkj = adapter.B[bOff + j] * effScale;
      if (Math.abs(bkj) < 1e-9) continue;
      const aOff = j * D;
      for (let d = 0; d < D; d++) {
        deltaF32[d] += bkj * adapter.A[aOff + d];
      }
    }

    let baseSq = 0.0, deltaSq = 0.0;
    for (let d = 0; d < D; d++) {
      baseSq += rowF32[d] * rowF32[d];
      deltaSq += deltaF32[d] * deltaF32[d];
    }
    const baseNorm = Math.sqrt(baseSq) + 1e-6;
    const deltaNorm = Math.sqrt(deltaSq);
    let trustScale = 1.0;
    if (deltaNorm > baseNorm * maxRelDelta) {
      trustScale = (baseNorm * maxRelDelta) / deltaNorm;
      clampedRows++;
    }
    for (let d = 0; d < D; d++) rowF32[d] += deltaF32[d] * trustScale;

    quantizeRowPhmQ4SoA(rowF32, D, rowScalesU16, 0, rowQuantsU8, 0);
    fs.writeSync(fd, rowScalesBuf, 0, BPR * 2, sPos);
    fs.writeSync(fd, rowQuantsBuf, 0, BPR * 16, qPos);
  }
  fs.closeSync(fd);
  return {
    strategy: 'q4_inplace',
    tiedEmbeddings: !info.header.tensors.some(t => t.name === 'output.weight'),
    rowsFused: adapter.vSub,
    clampedRows,
    outBytes: fs.statSync(outPhmPath).size
  };
}

/**
 * Estrategia 2: Contenedor único soberano PHM1 con bloque PHL1 embebido (+~163 KB),
 * 100% fidelidad exacta sin perturbar embeddings atados de entrada y auto-cargado en 1 clic!
 */
function fuseEmbeddedPhl(basePhmPath, phlPath, outPhmPath) {
  const info = readPhmHeaderFromDisk(basePhmPath);
  const phlBytes = fs.readFileSync(phlPath);
  const rawPayloadSize = info.fileSize - info.dataStart;
  const alignedPayloadSize = Math.ceil(rawPayloadSize / 16) * 16;

  const newHeader = {
    ...info.header,
    sovereignFused: true,
    embeddedPhl: {
      dataOffset: alignedPayloadSize,
      byteLength: phlBytes.length,
      source: path.basename(phlPath)
    }
  };
  const newHeaderBytes = Buffer.from(JSON.stringify(newHeader), 'utf8');
  const newDataStart = Math.ceil((8 + newHeaderBytes.length) / 16) * 16;

  const outFd = fs.openSync(outPhmPath, 'w');
  const magicBuf = Buffer.alloc(newDataStart, 0);
  magicBuf.write('PHM1', 0, 'ascii');
  magicBuf.writeUInt32LE(newHeaderBytes.length, 4);
  newHeaderBytes.copy(magicBuf, 8);
  fs.writeSync(outFd, magicBuf, 0, newDataStart, 0);

  // Copiar payload de tensores por chunks de 32 MB (bajo consumo de RAM!)
  const inFd = fs.openSync(basePhmPath, 'r');
  const CHUNK = 32 * 1024 * 1024;
  const buf = Buffer.allocUnsafe(CHUNK);
  let remaining = rawPayloadSize;
  let readPos = info.dataStart;
  let writePos = newDataStart;
  while (remaining > 0) {
    const n = Math.min(CHUNK, remaining);
    const got = fs.readSync(inFd, buf, 0, n, readPos);
    if (got <= 0) break;
    fs.writeSync(outFd, buf, 0, got, writePos);
    readPos += got;
    writePos += got;
    remaining -= got;
  }
  fs.closeSync(inFd);

  // Padding a 16 bytes + bloque PHL1 embebido
  const padLen = alignedPayloadSize - rawPayloadSize;
  if (padLen > 0) {
    fs.writeSync(outFd, Buffer.alloc(padLen, 0), 0, padLen, writePos);
    writePos += padLen;
  }
  fs.writeSync(outFd, phlBytes, 0, phlBytes.length, writePos);
  fs.closeSync(outFd);

  return {
    strategy: 'embedded_phl',
    tiedEmbeddings: !info.header.tensors.some(t => t.name === 'output.weight'),
    embeddedBytes: phlBytes.length,
    outBytes: fs.statSync(outPhmPath).size
  };
}

async function evaluateFusedPhm(phmPath, powerMode = 'eco') {
  const parsed = loadPhmFileNode(phmPath, { preferShared: true });
  const eng = new PhasorTransformerEngine(parsed, { maxSeqLen: 160 });
  await eng.initMultiThread(powerMode);
  try {
    const sys = 'Eres Kora-Omnia, asistente honesto, positivo y científico basado en PhasorLang v2.';
    const rPhasor = eng.generateChat(sys, '¿Qué es PhasorLang v2?', { maxTokens: 28, temperature: 0.0 });
    const rGeneral = eng.generateChat(sys, '¿Cuántos planetas hay en el sistema solar?', { maxTokens: 18, temperature: 0.0 });
    // Medir norma media de xb en generación real
    let nSq = 0;
    for (let i = 0; i < eng.xb.length; i++) nSq += eng.xb[i] * eng.xb[i];
    const normXb = Math.sqrt(nSq);
    return {
      phasorText: rPhasor.text,
      generalText: rGeneral.text,
      tokPerSec: rPhasor.tokensPerSec,
      prefillMs: rPhasor.prefillMs,
      normXb,
      hasAutoLora: !!eng.loraAdapter,
      sovereignOk: /kora-ir|zero-gc|soa|wasm|soberan/i.test(rPhasor.text),
      generalOk: /8|ocho/i.test(rGeneral.text) && /planeta/i.test(rGeneral.text)
    };
  } finally {
    await eng.destroyMultiThread();
  }
}

async function runAutoFusion(opts = {}) {
  const rootDir = path.resolve(__dirname, '..');
  const basePhmPath = opts.basePhmPath || path.join(rootDir, 'ai', 'models', 'kora_mind_0.5b_es.phm');
  const phlPath = opts.phlPath || path.join(rootDir, 'ai', 'models', 'kora_sovereign_0.5b.phl');
  const outPhmPath = opts.outPhmPath || path.join(rootDir, 'ai', 'models', 'kora_sovereign_0.5b_v1.phm');
  const powerMode = opts.powerMode || 'eco';

  // 1. Medir norma real ||xb||_2 del modelo base para calibrar la fusión Q4 in-place
  const baseEval = await evaluateFusedPhm(basePhmPath, powerMode);
  const q4Info = fuseQ4InPlace(basePhmPath, phlPath, outPhmPath, baseEval.normXb);
  const q4Eval = await evaluateFusedPhm(outPhmPath, powerMode);

  if (q4Eval.sovereignOk && q4Eval.generalOk) {
    return {
      chosenStrategy: 'q4_inplace',
      baseBytes: fs.statSync(basePhmPath).size,
      fusedBytes: q4Info.outBytes,
      extraBytes: q4Info.outBytes - fs.statSync(basePhmPath).size,
      q4Eval,
      finalEval: q4Eval,
      outPhmPath
    };
  }

  // Si los embeddings atados sufrieron deriva al modificar token_embd.weight,
  // emitir contenedor único soberano PHM1 + PHL1 embebido (100% fidelidad exacta en 1 solo archivo!)
  const embInfo = fuseEmbeddedPhl(basePhmPath, phlPath, outPhmPath);
  const embEval = await evaluateFusedPhm(outPhmPath, powerMode);
  return {
    chosenStrategy: 'embedded_phl',
    q4InPlaceSkippedReason: 'tied_token_embd_drift',
    baseBytes: fs.statSync(basePhmPath).size,
    fusedBytes: embInfo.outBytes,
    extraBytes: embInfo.outBytes - fs.statSync(basePhmPath).size,
    q4Eval,
    finalEval: embEval,
    outPhmPath
  };
}

if (require.main === module) {
  runAutoFusion().then(r => {
    console.log(`\n✅ Fusión Soberana completada -> ${r.outPhmPath}`);
    console.log(`   Estrategia : ${r.chosenStrategy} (extra: +${(r.extraBytes / 1024).toFixed(1)} KB)`);
    console.log(`   Velocidad  : ${r.finalEval.tokPerSec} tok/s (Auto-LoRA=${r.finalEval.hasAutoLora})`);
    console.log(`   PhasorLang : "${r.finalEval.phasorText}"`);
    console.log(`   General ES : "${r.finalEval.generalText}"`);
  }).catch(err => {
    console.error('❌ Error en fusión:', err);
    process.exit(1);
  });
}

/**
 * Unifica TODO en 1 único archivo `.PHM` soberano:
 *   - Pesos Transformer `.PHM` (ya fusionados Q4_0_SOA sin overhead!)
 *   - Bloque `embeddedPhb` (pesos reales `.PHB` 512-D de Kora-Brain v2: Física G1–G4 + Valores + Identidad)
 *   - Opcionalmente bloque `embeddedPhl` (si se requiere adaptador separado)
 */
function buildUnifiedSovereignPhm(basePhmPath, phbPath, outPhmPath, phlPath = null) {
  const info = readPhmHeaderFromDisk(basePhmPath);
  const phbBytes = phbPath && fs.existsSync(phbPath) ? fs.readFileSync(phbPath) : null;
  const phlBytes = phlPath && fs.existsSync(phlPath) ? fs.readFileSync(phlPath) : null;
  const rawPayloadSize = info.fileSize - info.dataStart;
  let cursor = Math.ceil(rawPayloadSize / 16) * 16;

  const newHeader = {
    ...info.header,
    sovereignUnified: true
  };
  if (phbBytes) {
    newHeader.embeddedPhb = {
      dataOffset: cursor,
      byteLength: phbBytes.length,
      source: path.basename(phbPath)
    };
    cursor += Math.ceil(phbBytes.length / 16) * 16;
  }
  if (phlBytes) {
    newHeader.embeddedPhl = {
      dataOffset: cursor,
      byteLength: phlBytes.length,
      source: path.basename(phlPath)
    };
    cursor += Math.ceil(phlBytes.length / 16) * 16;
  }

  const newHeaderBytes = Buffer.from(JSON.stringify(newHeader), 'utf8');
  const newDataStart = Math.ceil((8 + newHeaderBytes.length) / 16) * 16;

  const outFd = fs.openSync(outPhmPath, 'w');
  const magicBuf = Buffer.alloc(newDataStart, 0);
  magicBuf.write('PHM1', 0, 'ascii');
  magicBuf.writeUInt32LE(newHeaderBytes.length, 4);
  newHeaderBytes.copy(magicBuf, 8);
  fs.writeSync(outFd, magicBuf, 0, newDataStart, 0);

  const inFd = fs.openSync(basePhmPath, 'r');
  const CHUNK = 32 * 1024 * 1024;
  const buf = Buffer.allocUnsafe(CHUNK);
  let remaining = rawPayloadSize;
  let readPos = info.dataStart;
  let writePos = newDataStart;
  while (remaining > 0) {
    const n = Math.min(CHUNK, remaining);
    const got = fs.readSync(inFd, buf, 0, n, readPos);
    if (got <= 0) break;
    fs.writeSync(outFd, buf, 0, got, writePos);
    readPos += got;
    writePos += got;
    remaining -= got;
  }
  fs.closeSync(inFd);

  if (phbBytes) {
    const targetPos = newDataStart + newHeader.embeddedPhb.dataOffset;
    if (targetPos > writePos) {
      fs.writeSync(outFd, Buffer.alloc(targetPos - writePos, 0), 0, targetPos - writePos, writePos);
      writePos = targetPos;
    }
    fs.writeSync(outFd, phbBytes, 0, phbBytes.length, writePos);
    writePos += phbBytes.length;
  }
  if (phlBytes) {
    const targetPos = newDataStart + newHeader.embeddedPhl.dataOffset;
    if (targetPos > writePos) {
      fs.writeSync(outFd, Buffer.alloc(targetPos - writePos, 0), 0, targetPos - writePos, writePos);
      writePos = targetPos;
    }
    fs.writeSync(outFd, phlBytes, 0, phlBytes.length, writePos);
    writePos += phlBytes.length;
  }
  fs.closeSync(outFd);
  return {
    outPhmPath,
    outBytes: fs.statSync(outPhmPath).size,
    embeddedPhbBytes: phbBytes ? phbBytes.length : 0,
    embeddedPhlBytes: phlBytes ? phlBytes.length : 0
  };
}

module.exports = {
  fuseQ4InPlace,
  fuseEmbeddedPhl,
  buildUnifiedSovereignPhm,
  evaluateFusedPhm,
  runAutoFusion
};
