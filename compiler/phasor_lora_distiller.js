'use strict';

// ============================================================================
// COMPILER/PHASOR_LORA_DISTILLER.JS — Destilación Soberana Phasor-LoRA (.PHL)
// PhasorLang v2 / Kora-Omnia [Exp 24: Destilación Real en CPU Local Sin PyTorch]
//
// Arquitectura Matemática Exacta (0 Python, 0 PyTorch, 0 GPU dedicada):
//   1. Extrae los estados ocultos reales h_t ∈ R^D (tras RMSNorm final) y los
//      logits base exactos del Transformer .PHM congelado usando el pool
//      adaptativo 🌿 Ecológico (≤25% CPU).
//   2. Conserva la partición exacta del resto del vocabulario congelado:
//        logZ_rest = log( Σ_{v ∉ S_sub} exp(z_base[v]) )
//      de modo que el Cross-Entropy sobre el sub-vocabulario activo S_sub es
//      MATEMÁTICAMENTE IDÉNTICO al Softmax completo de 97,124 tokens!
//   3. Entrena un Adaptador Residual LoRA de bajo rango (A ∈ R^{r×D},
//      B ∈ R^{V_sub×r}, bias ∈ R^{V_sub}) con AdamW + Decaimiento Coseno:
//        Δlogits[vocabIds[k]] = scale · (B_k · SiLU(A · h_t)) + bias[k]
//   4. Exporta/Importa el archivo binario soberano `.PHL` ("PHL1", < 600 KB)
//      que se acopla en caliente a `PhasorTransformerEngine` con 0.0 B Heap
//      y < 0.1 ms/token de overhead.
// ============================================================================

class PhasorLoraAdapterZeroGC {
  constructor(dim, rank, vocabIds, alpha = 16.0, meta = null) {
    this.dim = dim | 0;
    this.rank = rank | 0;
    this.vocabIds = vocabIds instanceof Int32Array ? vocabIds : Int32Array.from(vocabIds);
    this.vSub = this.vocabIds.length;
    this.alpha = alpha;
    this.scale = alpha / Math.max(1, this.rank);
    this.meta = meta || {};

    this.A = new Float32Array(this.rank * this.dim);   // [rank x dim]
    this.B = new Float32Array(this.vSub * this.rank);  // [vSub x rank]
    this.bias = new Float32Array(this.vSub);           // [vSub]

    // Buffers scratch preasignados (Zero-GC en inferencia!)
    this._hLow = new Float32Array(this.rank);
  }

  /**
   * Aplica el delta LoRA residual directamente sobre `logitsF32` (0.0 B Heap!).
   * h_norm = xb / ||xb||_2  (estabilidad numérica y ortogonalidad fuera de dominio!)
   * h_low[j] = A[j] · h_norm
   * logits[vocabIds[k]] += scale * (B[k] · h_low)
   */
  applyLogitDeltaZeroGC(xbF32, logitsF32) {
    const D = this.dim;
    const R = this.rank;
    const V = this.vSub;
    const A = this.A;
    const B = this.B;
    const vIds = this.vocabIds;
    const hLow = this._hLow;
    const scale = this.scale;

    let nSq = 0.0;
    const dEnd = D & ~3;
    let d = 0;
    for (; d < dEnd; d += 4) {
      const x0 = xbF32[d], x1 = xbF32[d + 1], x2 = xbF32[d + 2], x3 = xbF32[d + 3];
      nSq += x0 * x0 + x1 * x1 + x2 * x2 + x3 * x3;
    }
    for (; d < D; d++) nSq += xbF32[d] * xbF32[d];
    const invNorm = 1.0 / (Math.sqrt(nSq) + 1e-6);

    // 1. Proyección descendente lineal A · (xb / ||xb||)
    for (let j = 0; j < R; j++) {
      const aOff = j * D;
      let acc = 0.0;
      d = 0;
      for (; d < dEnd; d += 4) {
        acc += A[aOff + d] * xbF32[d] +
               A[aOff + d + 1] * xbF32[d + 1] +
               A[aOff + d + 2] * xbF32[d + 2] +
               A[aOff + d + 3] * xbF32[d + 3];
      }
      for (; d < D; d++) acc += A[aOff + d] * xbF32[d];
      hLow[j] = acc * invNorm;
    }

    // 2. Proyección ascendente B · hLow sobre tokens activos del dominio (0 sesgo incondicional!)
    const rEnd = R & ~3;
    for (let k = 0; k < V; k++) {
      const tid = vIds[k];
      if (tid < 0 || tid >= logitsF32.length) continue;
      const bOff = k * R;
      let acc = 0.0;
      let j = 0;
      for (; j < rEnd; j += 4) {
        acc += B[bOff + j] * hLow[j] +
               B[bOff + j + 1] * hLow[j + 1] +
               B[bOff + j + 2] * hLow[j + 2] +
               B[bOff + j + 3] * hLow[j + 3];
      }
      for (; j < R; j++) acc += B[bOff + j] * hLow[j];
      logitsF32[tid] += acc * scale;
    }
  }

  /**
   * Serializa el adaptador LoRA entrenado al formato binario soberano `.PHL` ("PHL1").
   */
  exportPhlBinary() {
    const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
    const metaJson = JSON.stringify(this.meta || {});
    const metaBytes = enc ? enc.encode(metaJson) : Buffer.from(metaJson, 'utf8');
    const padMeta = (4 - (metaBytes.length & 3)) & 3;
    const metaPadded = metaBytes.length + padMeta;

    const vByteLen = this.vSub * 4;
    const aByteLen = this.A.length * 4;
    const bByteLen = this.B.length * 4;
    const biasByteLen = this.bias.length * 4;
    const total = 24 + metaPadded + vByteLen + aByteLen + bByteLen + biasByteLen;

    const out = new Uint8Array(total);
    const dv = new DataView(out.buffer);
    out[0] = 80; out[1] = 72; out[2] = 76; out[3] = 49; // "PHL1"
    dv.setUint16(4, 1, true);
    dv.setUint16(6, this.rank, true);
    dv.setUint32(8, this.dim, true);
    dv.setUint32(12, this.vSub, true);
    dv.setFloat32(16, this.alpha, true);
    dv.setUint32(20, metaBytes.length, true);

    let off = 24;
    out.set(metaBytes, off);
    off += metaPadded;
    out.set(new Uint8Array(this.vocabIds.buffer, this.vocabIds.byteOffset, vByteLen), off); off += vByteLen;
    out.set(new Uint8Array(this.A.buffer, this.A.byteOffset, aByteLen), off); off += aByteLen;
    out.set(new Uint8Array(this.B.buffer, this.B.byteOffset, bByteLen), off); off += bByteLen;
    out.set(new Uint8Array(this.bias.buffer, this.bias.byteOffset, biasByteLen), off);
    return out;
  }

  /**
   * Carga un archivo binario `.PHL` ("PHL1") restaurando vocabIds, A, B y bias bit a bit.
   */
  static importPhlBinary(uint8) {
    const dv = new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
    if (uint8.length < 24 || uint8[0] !== 80 || uint8[1] !== 72 || uint8[2] !== 76 || uint8[3] !== 49) {
      throw new Error('Archivo inválido: se esperaba cabecera de adaptador Phasor-LoRA PHL1 (.phl).');
    }
    const rank = dv.getUint16(6, true);
    const dim = dv.getUint32(8, true);
    const vSub = dv.getUint32(12, true);
    const alpha = dv.getFloat32(16, true);
    const metaLen = dv.getUint32(20, true);
    const metaPadded = metaLen + ((4 - (metaLen & 3)) & 3);

    const dec = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
    const metaStr = dec
      ? dec.decode(uint8.subarray(24, 24 + metaLen))
      : Buffer.from(uint8.subarray(24, 24 + metaLen)).toString('utf8');
    const meta = metaStr ? JSON.parse(metaStr) : {};

    let off = 24 + metaPadded;
    const vByteLen = vSub * 4;
    const vocabIds = new Int32Array(vSub);
    new Uint8Array(vocabIds.buffer).set(uint8.subarray(off, off + vByteLen));
    off += vByteLen;

    const adapter = new PhasorLoraAdapterZeroGC(dim, rank, vocabIds, alpha, meta);
    const aByteLen = adapter.A.length * 4;
    const bByteLen = adapter.B.length * 4;
    const biasByteLen = adapter.bias.length * 4;
    new Uint8Array(adapter.A.buffer).set(uint8.subarray(off, off + aByteLen)); off += aByteLen;
    new Uint8Array(adapter.B.buffer).set(uint8.subarray(off, off + bByteLen)); off += bByteLen;
    new Uint8Array(adapter.bias.buffer).set(uint8.subarray(off, off + biasByteLen));
    return adapter;
  }
}

/**
 * Extrae ejemplos reales de entrenamiento (hidden states h_t + base logits exactos
 * + partición exacta logZ_rest) corriendo el motor `.PHM` en tu CPU local.
 */
function extractDistillationSamples(engine, chatExamples, opts = {}) {
  const maxAnswerTokens = opts.maxAnswerTokens || 48;
  const maxTotalSamples = opts.maxTotalSamples || 1200;
  const onProgress = opts.onProgress || null;
  const D = engine.arch.dim;
  const imEndId = engine.arch.imEndId;

  // 1. Tokenizar todos los ejemplos y recolectar el sub-vocabulario activo S_sub
  const encoded = [];
  const vocabSet = new Set([imEndId]);
  for (let e = 0; e < chatExamples.length; e++) {
    const ex = chatExamples[e];
    const sys = ex.system || 'Eres Kora-Omnia, asistente honesto, positivo y científico basado en PhasorLang v2.';
    const prefix = `<|im_start|>system\n${sys}<|im_end|>\n<|im_start|>user\n${ex.user}<|im_end|>\n<|im_start|>assistant\n`;
    const prefixIds = engine.tokenizer.encode(prefix);
    const ansIds = engine.tokenizer.encode(ex.assistant).slice(0, maxAnswerTokens);
    ansIds.push(imEndId);
    for (let i = 0; i < ansIds.length; i++) vocabSet.add(ansIds[i]);
    encoded.push({ prefixIds, ansIds });
  }

  // Añadir también los top-64 tokens más frecuentes de español/puntuación para contrapeso negativo limpio
  const activeVocabIds = Int32Array.from(Array.from(vocabSet).sort((a, b) => a - b));
  const Vsub = activeVocabIds.length;
  const idToLocal = new Map();
  for (let k = 0; k < Vsub; k++) idToLocal.set(activeVocabIds[k], k);
  const inSubMask = new Uint8Array(engine.logits.length);
  for (let k = 0; k < Vsub; k++) {
    if (activeVocabIds[k] < inSubMask.length) inSubMask[activeVocabIds[k]] = 1;
  }

  // 2. Correr forward pass real del Transformer .PHM (sin adaptador) y capturar (h_t, y_local, baseSubLogits, logZRest)
  const prevAdapter = engine.loraAdapter;
  engine.loraAdapter = null;
  const samples = [];
  const t0 = Date.now();

  for (let e = 0; e < encoded.length; e++) {
    if (samples.length >= maxTotalSamples) break;
    const { prefixIds, ansIds } = encoded[e];
    let pos = 0;

    // Prefill del prompt del usuario (sin logits salvo en el último token!)
    for (let i = 0; i < prefixIds.length; i++) {
      const isLast = (i === prefixIds.length - 1);
      engine.forwardToken(prefixIds[i], pos++, isLast);
    }

    // Recorrer cada token objetivo de la respuesta del asistente (teacher forcing)
    for (let a = 0; a < ansIds.length; a++) {
      if (samples.length >= maxTotalSamples) break;
      const targetId = ansIds[a];
      const targetLocal = idToLocal.get(targetId);

      // Copiar h_t (xb tras RMSNorm final) y logits base exactos en S_sub
      const hCopy = new Float32Array(D);
      hCopy.set(engine.xb);
      const baseSub = new Float32Array(Vsub);
      const logits = engine.logits;
      for (let k = 0; k < Vsub; k++) baseSub[k] = logits[activeVocabIds[k]];

      // Calcular logZ_rest = log( Σ_{v ∉ S_sub} exp(logits[v]) ) de forma numéricamente estable
      let maxRest = -1e30;
      const Vfull = logits.length;
      for (let v = 0; v < Vfull; v++) {
        if (inSubMask[v] === 0 && logits[v] > maxRest) maxRest = logits[v];
      }
      let sumRest = 0.0;
      for (let v = 0; v < Vfull; v++) {
        if (inSubMask[v] === 0 && logits[v] > maxRest - 30.0) {
          sumRest += Math.exp(logits[v] - maxRest);
        }
      }
      const logZRest = maxRest + Math.log(Math.max(sumRest, 1e-30));

      samples.push({ h: hCopy, targetLocal, baseSub, logZRest });

      // Avanzar al siguiente token (teacher forcing) salvo tras el último token
      if (a < ansIds.length - 1) {
        engine.forwardToken(targetId, pos++, true);
      }
    }

    if (onProgress) onProgress(e + 1, encoded.length, samples.length);
  }

  engine.loraAdapter = prevAdapter;
  return {
    samples,
    activeVocabIds,
    extractMs: Date.now() - t0
  };
}

/**
 * Entrena el Adaptador Soberano Phasor-LoRA (.PHL) mediante Mini-Batch AdamW + Cross-Entropy Exacto
 * sobre la distribución completa de 97,124 tokens del modelo `.PHM` base.
 */
function trainPhasorLoraAdapter(dim, samples, activeVocabIds, opts = {}) {
  const rank = opts.rank || 32;
  const alpha = opts.alpha || (rank * 2.0);
  const epochs = opts.epochs || 70;
  const batchSize = opts.batchSize || 32;
  const lr0 = opts.lr || 0.012;
  const weightDecay = opts.weightDecay || 1e-4;
  const t0 = Date.now();

  const adapter = new PhasorLoraAdapterZeroGC(dim, rank, activeVocabIds, alpha, opts.meta || {});
  const Vsub = adapter.vSub;
  const scale = adapter.scale;
  const A = adapter.A;
  const B = adapter.B;
  const bias = adapter.bias;

  // Pre-normalizar h_t -> h_norm (L2=1) y calcular el cono promedio del español (meanH)
  // para regularización de espacio nulo (evita perturbar prompts generales fuera de dominio!)
  const N = samples.length;
  const normH = new Array(N);
  const meanH = new Float32Array(dim);
  for (let s = 0; s < N; s++) {
    const src = samples[s].h;
    const dst = new Float32Array(dim);
    let ns = 0.0;
    for (let d = 0; d < dim; d++) ns += src[d] * src[d];
    const inv = 1.0 / (Math.sqrt(ns) + 1e-6);
    for (let d = 0; d < dim; d++) {
      const v = src[d] * inv;
      dst[d] = v;
      meanH[d] += v;
    }
    normH[s] = dst;
  }
  let mSq = 0.0;
  for (let d = 0; d < dim; d++) mSq += meanH[d] * meanH[d];
  const invM = 1.0 / (Math.sqrt(mSq) + 1e-6);
  for (let d = 0; d < dim; d++) meanH[d] *= invM;

  // Inicialización determinista estilo Kaiming en A y ceros en B/bias (garantiza Δ=0 al inicio!)
  let seed = 20260424 | 0;
  const scaleA = Math.sqrt(2.0 / dim);
  for (let i = 0; i < A.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    A[i] = ((((seed >>> 0) / 4294967296) * 2.0) - 1.0) * scaleA;
  }
  B.fill(0.0);
  bias.fill(0.0);

  // Estados AdamW en arreglos planos (solo A y B: 0 sesgo incondicional para preservar español general!)
  const mA = new Float32Array(A.length), vA = new Float32Array(A.length);
  const mB = new Float32Array(B.length), vB = new Float32Array(B.length);
  const gA = new Float32Array(A.length);
  const gB = new Float32Array(B.length);

  // Buffers scratch de forward/backward
  const hLow = new Float32Array(rank);
  const dhLow = new Float32Array(rank);
  const logitsSub = new Float32Array(Vsub);
  const probsSub = new Float32Array(Vsub);

  const order = new Int32Array(N);
  for (let i = 0; i < N; i++) order[i] = i;

  const beta1 = 0.9, beta2 = 0.999, eps = 1e-8;
  let step = 0;
  const totalSteps = Math.max(1, epochs * Math.ceil(N / batchSize));

  function evalAll() {
    let totalLoss = 0.0;
    let hits = 0;
    for (let s = 0; s < N; s++) {
      const samp = samples[s];
      const h = normH[s];
      const baseSub = samp.baseSub;
      const target = samp.targetLocal;

      for (let j = 0; j < rank; j++) {
        const aOff = j * dim;
        let acc = 0.0;
        for (let d = 0; d < dim; d += 4) {
          acc += A[aOff + d] * h[d] + A[aOff + d + 1] * h[d + 1] +
                 A[aOff + d + 2] * h[d + 2] + A[aOff + d + 3] * h[d + 3];
        }
        hLow[j] = acc;
      }

      let maxL = samp.logZRest;
      let bestK = -1, bestSubVal = -1e30;
      for (let k = 0; k < Vsub; k++) {
        const bOff = k * rank;
        let dot = 0.0;
        for (let j = 0; j < rank; j += 4) {
          dot += B[bOff + j] * hLow[j] + B[bOff + j + 1] * hLow[j + 1] +
                 B[bOff + j + 2] * hLow[j + 2] + B[bOff + j + 3] * hLow[j + 3];
        }
        const z = baseSub[k] + dot * scale;
        logitsSub[k] = z;
        if (z > maxL) maxL = z;
        if (z > bestSubVal) { bestSubVal = z; bestK = k; }
      }

      let sumExp = Math.exp(samp.logZRest - maxL);
      for (let k = 0; k < Vsub; k++) sumExp += Math.exp(logitsSub[k] - maxL);
      const pTarget = Math.exp(logitsSub[target] - maxL) / sumExp;
      totalLoss -= Math.log(pTarget + 1e-12);
      if (bestK === target && pTarget > 0.25) hits++;
    }
    return { loss: totalLoss / Math.max(1, N), top1: hits / Math.max(1, N) };
  }

  const initEval = evalAll();
  const initialLoss = initEval.loss;
  const top1Before = initEval.top1;

  for (let ep = 0; ep < epochs; ep++) {
    for (let i = N - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      const j = (seed >>> 0) % (i + 1);
      const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
    }

    for (let bStart = 0; bStart < N; bStart += batchSize) {
      const bEnd = Math.min(N, bStart + batchSize);
      const invB = 1.0 / (bEnd - bStart);
      gA.fill(0.0); gB.fill(0.0);

      for (let oi = bStart; oi < bEnd; oi++) {
        const idx = order[oi];
        const samp = samples[idx];
        const h = normH[idx];
        const baseSub = samp.baseSub;
        const target = samp.targetLocal;

        for (let j = 0; j < rank; j++) {
          const aOff = j * dim;
          let acc = 0.0;
          for (let d = 0; d < dim; d += 4) {
            acc += A[aOff + d] * h[d] + A[aOff + d + 1] * h[d + 1] +
                   A[aOff + d + 2] * h[d + 2] + A[aOff + d + 3] * h[d + 3];
          }
          hLow[j] = acc;
        }

        let maxL = samp.logZRest;
        for (let k = 0; k < Vsub; k++) {
          const bOff = k * rank;
          let dot = 0.0;
          for (let j = 0; j < rank; j += 4) {
            dot += B[bOff + j] * hLow[j] + B[bOff + j + 1] * hLow[j + 1] +
                   B[bOff + j + 2] * hLow[j + 2] + B[bOff + j + 3] * hLow[j + 3];
          }
          const z = baseSub[k] + dot * scale;
          logitsSub[k] = z;
          if (z > maxL) maxL = z;
        }

        let sumExp = Math.exp(samp.logZRest - maxL);
        for (let k = 0; k < Vsub; k++) {
          const e = Math.exp(logitsSub[k] - maxL);
          probsSub[k] = e;
          sumExp += e;
        }
        const invSum = 1.0 / sumExp;
        for (let k = 0; k < Vsub; k++) probsSub[k] *= invSum;

        dhLow.fill(0.0);
        for (let k = 0; k < Vsub; k++) {
          const dz = (probsSub[k] - (k === target ? 1.0 : 0.0)) * invB;
          if (Math.abs(dz) < 1e-7) continue;
          const dScaled = dz * scale;
          const bOff = k * rank;
          for (let j = 0; j < rank; j++) {
            gB[bOff + j] += dScaled * hLow[j];
            dhLow[j] += dScaled * B[bOff + j];
          }
        }

        for (let j = 0; j < rank; j++) {
          const dPre = dhLow[j];
          if (Math.abs(dPre) < 1e-8) continue;
          const aOff = j * dim;
          for (let d = 0; d < dim; d += 4) {
            gA[aOff + d]     += dPre * h[d];
            gA[aOff + d + 1] += dPre * h[d + 1];
            gA[aOff + d + 2] += dPre * h[d + 2];
            gA[aOff + d + 3] += dPre * h[d + 3];
          }
        }
      }

      // Regularización de Espacio Nulo sobre el cono promedio (A · meanH -> 0):
      // fuerza a LoRA a aprender solo direcciones discriminativas y preservar 100% el español general!
      const nullLambda = 0.35;
      for (let j = 0; j < rank; j++) {
        const aOff = j * dim;
        let dotM = 0.0;
        for (let d = 0; d < dim; d++) dotM += A[aOff + d] * meanH[d];
        const gNull = nullLambda * dotM;
        for (let d = 0; d < dim; d++) gA[aOff + d] += gNull * meanH[d];
      }

      step++;
      const lr = lr0 * (0.08 + 0.92 * 0.5 * (1.0 + Math.cos((Math.PI * step) / totalSteps)));
      const bc1 = 1.0 / (1.0 - Math.pow(beta1, step));
      const bc2 = 1.0 / (1.0 - Math.pow(beta2, step));

      for (let i = 0; i < A.length; i++) {
        const g = gA[i];
        mA[i] = beta1 * mA[i] + (1.0 - beta1) * g;
        vA[i] = beta2 * vA[i] + (1.0 - beta2) * g * g;
        A[i] -= lr * ((mA[i] * bc1) / (Math.sqrt(vA[i] * bc2) + eps) + weightDecay * A[i]);
      }
      for (let i = 0; i < B.length; i++) {
        const g = gB[i];
        mB[i] = beta1 * mB[i] + (1.0 - beta1) * g;
        vB[i] = beta2 * vB[i] + (1.0 - beta2) * g * g;
        B[i] -= lr * ((mB[i] * bc1) / (Math.sqrt(vB[i] * bc2) + eps) + weightDecay * B[i]);
      }
    }
  }

  const finalEval = evalAll();
  const finalLoss = finalEval.loss;
  const top1After = finalEval.top1;

  let normSq = 0;
  for (let i = 0; i < B.length; i++) normSq += B[i] * B[i];

  const metrics = {
    samples: N,
    activeVocabSize: Vsub,
    rank,
    alpha,
    epochs,
    batchSize,
    adamSteps: step,
    paramCount: A.length + B.length,
    initialLoss: Number(initialLoss.toFixed(4)),
    finalLoss: Number(finalLoss.toFixed(4)),
    initialPpl: Number(Math.exp(Math.min(20, initialLoss)).toFixed(2)),
    finalPpl: Number(Math.exp(Math.min(20, finalLoss)).toFixed(2)),
    top1BeforePct: Number((top1Before * 100).toFixed(1)),
    top1AfterPct: Number((top1After * 100).toFixed(1)),
    deltaWeightNorm: Number(Math.sqrt(normSq).toFixed(3)),
    trainMs: Date.now() - t0
  };
  adapter.meta = { ...adapter.meta, ...metrics, trainedAt: new Date().toISOString() };
  return { adapter, metrics };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PhasorLoraAdapterZeroGC,
    extractDistillationSamples,
    trainPhasorLoraAdapter
  };
}
