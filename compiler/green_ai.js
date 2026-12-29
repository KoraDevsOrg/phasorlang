'use strict';

// ============================================================================
// COMPILER/GREEN_AI.JS — Motor de Inteligencia Artificial Verde Zero-GC
// PhasorLang v2 / Kora-IR (Zero External Dependencies — Puro TypedArrays SoA)
//
// 4 Primitivas Científicas de Bajo Consumo Energético y Mínima RAM:
//   1. ChebyshevKanZeroGC: Red Kolmogorov-Arnold entrenable con splines de
//      Chebyshev en los bordes (10x menos parámetros que MLP, 0 B Heap).
//   2. TernaryLinearI2ZeroGC: Capa cuantizada BitNet 1.58-bit (pesos ∈ {-1,0,+1}
//      empaquetados a 2 bits/peso = 16x menos RAM vs FP32 y 0 FMUL internos!).
//   3. SsmCellZeroGC: Modelo de Espacio de Estados (Mamba/SSM) con memoria O(1)
//      constante sin importar la longitud del contexto (vs explosión KV-Cache).
//   4. PhasorAgentZeroGC: Runtime de agente autónomo con sandbox estricto de
//      permisos de red y hardware (cumple regla GEMINI.md: bloqueo por defecto).
// ============================================================================

// PRNG determinista rápido (xorshift32) para inicialización reproducible
function makeRng(seed = 1337) {
  let s = seed >>> 0;
  return function nextFloat() {
    s ^= (s << 13); s >>>= 0;
    s ^= (s >>> 17); s >>>= 0;
    s ^= (s << 5); s >>>= 0;
    return (s / 4294967296.0);
  };
}

// ============================================================================
// 1. RED KAN ESPECTRAL ENTRENABLE ZERO-GC (Kolmogorov-Arnold Network)
//    Arquitectura: inDim -> hiddenDim -> outDim
//    Cada borde (i -> j) aprende una función univariada φ(x) = Σ c_k T_k(tanh(x))
// ============================================================================
class ChebyshevKanZeroGC {
  constructor(inDim, hiddenDim, outDim, degree = 4, seed = 42) {
    this.inDim = inDim;
    this.hiddenDim = hiddenDim;
    this.outDim = outDim;
    this.degree = degree;
    this.basisLen = degree + 1; // T_0..T_D

    // Capa 1: inDim * hiddenDim * basisLen coeficientes
    this.w1Len = inDim * hiddenDim * this.basisLen;
    this.w1 = new Float32Array(this.w1Len);
    this.b1 = new Float32Array(hiddenDim);

    // Capa 2: hiddenDim * outDim * basisLen coeficientes
    this.w2Len = hiddenDim * outDim * this.basisLen;
    this.w2 = new Float32Array(this.w2Len);
    this.b2 = new Float32Array(outDim);

    // Buffers scratch preasignados (0 bytes Heap en forward y backward!)
    this.u1 = new Float32Array(inDim);
    this.t1 = new Float32Array(inDim * this.basisLen);
    this.hPre = new Float32Array(hiddenDim);
    this.u2 = new Float32Array(hiddenDim);
    this.t2 = new Float32Array(hiddenDim * this.basisLen);
    this.dt2 = new Float32Array(hiddenDim * this.basisLen); // dT_k/du para backprop exacto
    this.out = new Float32Array(outDim);
    this.dOut = new Float32Array(outDim);
    this.dH = new Float32Array(hiddenDim);

    // Inicialización analítica escalada (Xavier/Chebyshev)
    const rng = makeRng(seed);
    const s1 = 0.6 / Math.sqrt(inDim * this.basisLen);
    const s2 = 0.6 / Math.sqrt(hiddenDim * this.basisLen);
    for (let i = 0; i < this.w1Len; i++) this.w1[i] = (rng() * 2 - 1) * s1;
    for (let i = 0; i < this.w2Len; i++) this.w2[i] = (rng() * 2 - 1) * s2;
  }

  get paramCount() {
    return this.w1Len + this.hiddenDim + this.w2Len + this.outDim;
  }

  get modelBytes() {
    return this.paramCount * 4; // Float32
  }

  _fillChebBasis(vals, count, outU, outT, outDt) {
    const B = this.basisLen;
    for (let i = 0; i < count; i++) {
      const u = Math.tanh(vals[i]);
      outU[i] = u;
      const base = i * B;
      outT[base] = 1.0;
      if (B > 1) outT[base + 1] = u;
      for (let k = 2; k < B; k++) {
        outT[base + k] = 2.0 * u * outT[base + k - 1] - outT[base + k - 2];
      }
      if (outDt) {
        // Derivadas analíticas dT_k(u)/du mediante recurrencia U_{k-1}(u)
        outDt[base] = 0.0;
        if (B > 1) outDt[base + 1] = 1.0;
        if (B > 2) outDt[base + 2] = 4.0 * u;
        for (let k = 3; k < B; k++) {
          outDt[base + k] = 2.0 * outT[base + k - 1] + 2.0 * u * outDt[base + k - 1] - outDt[base + k - 2];
        }
      }
    }
  }

  // Inferencia Zero-GC ABI void: escribe en this.out sin retornar float boxed a JS
  forwardVoid(inputF32) {
    const I = this.inDim, H = this.hiddenDim, O = this.outDim, B = this.basisLen;
    this._fillChebBasis(inputF32, I, this.u1, this.t1, null);

    // Capa 1: hPre[h] = b1[h] + Σ_i Σ_k W1[h,i,k] * T_k(tanh(x_i))
    const w1 = this.w1, t1 = this.t1, hPre = this.hPre;
    for (let h = 0; h < H; h++) {
      let acc = this.b1[h];
      const hOff = h * I * B;
      for (let i = 0; i < I; i++) {
        const wOff = hOff + i * B;
        const tOff = i * B;
        for (let k = 0; k < B; k++) {
          acc += w1[wOff + k] * t1[tOff + k];
        }
      }
      hPre[h] = acc;
    }

    this._fillChebBasis(hPre, H, this.u2, this.t2, this.dt2);

    // Capa 2: out[o] = b2[o] + Σ_h Σ_k W2[o,h,k] * T_k(tanh(hPre_h))
    const w2 = this.w2, t2 = this.t2, out = this.out;
    for (let o = 0; o < O; o++) {
      let acc = this.b2[o];
      const oOff = o * H * B;
      for (let h = 0; h < H; h++) {
        const wOff = oOff + h * B;
        const tOff = h * B;
        for (let k = 0; k < B; k++) {
          acc += w2[wOff + k] * t2[tOff + k];
        }
      }
      out[o] = acc;
    }
  }

  // Wrapper escalar de conveniencia
  forward(inputF32) {
    this.forwardVoid(inputF32);
    return this.out[0];
  }

  // Paso de entrenamiento analítico (SGD Zero-GC): retorna error cuadrático del ejemplo
  trainStep(inputF32, targetF32, lr) {
    this.forward(inputF32);
    const I = this.inDim, H = this.hiddenDim, O = this.outDim, B = this.basisLen;
    let loss = 0.0;

    for (let o = 0; o < O; o++) {
      const diff = this.out[o] - targetF32[o];
      this.dOut[o] = diff;
      loss += diff * diff;
    }

    // Gradiente hacia capa oculta dH[h] = Σ_o dOut[o] * (Σ_k W2[o,h,k] * dT_k/du2) * (1 - u2^2)
    const w2 = this.w2, t2 = this.t2, dt2 = this.dt2, u2 = this.u2, dH = this.dH;
    for (let h = 0; h < H; h++) dH[h] = 0.0;

    for (let o = 0; o < O; o++) {
      const gOut = this.dOut[o];
      this.b2[o] -= lr * gOut;
      const oOff = o * H * B;
      for (let h = 0; h < H; h++) {
        const wOff = oOff + h * B;
        const tOff = h * B;
        let gradU = 0.0;
        for (let k = 0; k < B; k++) {
          const wVal = w2[wOff + k];
          gradU += wVal * dt2[tOff + k];
          w2[wOff + k] = wVal - lr * gOut * t2[tOff + k];
        }
        const tanhDeriv = 1.0 - u2[h] * u2[h];
        dH[h] += gOut * gradU * tanhDeriv;
      }
    }

    // Actualizar Capa 1
    const w1 = this.w1, t1 = this.t1;
    for (let h = 0; h < H; h++) {
      const gh = dH[h];
      this.b1[h] -= lr * gh;
      const hOff = h * I * B;
      for (let i = 0; i < I; i++) {
        const wOff = hOff + i * B;
        const tOff = i * B;
        for (let k = 0; k < B; k++) {
          w1[wOff + k] -= lr * gh * t1[tOff + k];
        }
      }
    }

    return loss / O;
  }
}

// ============================================================================
// 2. CAPA LINEAL CUANTIZADA BITNET 1.58-BIT TERNARIA (i2: 2 BITS/PESO, 0 FMUL!)
//    Codificación de 2 bits por peso (4 pesos por byte en Uint8Array):
//      00 (0) ->  0 (saltado = ahorro energético por dispersión!)
//      01 (1) -> +1 (suma pura)
//      10 (2) -> -1 (resta pura)
// ============================================================================
class TernaryLinearI2ZeroGC {
  constructor(rows, cols) {
    this.rows = rows;
    this.cols = cols;
    this.packedCols = Math.ceil(cols / 4);
    this.packedW = new Uint8Array(rows * this.packedCols);
    this.scale = 1.0;
    this.zeroCount = 0;
    this.nonZeroCount = 0;
  }

  get ramBytes() {
    return this.packedW.byteLength + 8; // 16x menos que Float32Array(rows * cols)
  }

  get sparsityPct() {
    const tot = this.rows * this.cols;
    return tot > 0 ? Number(((this.zeroCount / tot) * 100).toFixed(2)) : 0;
  }

  /**
   * Cuantiza una matriz FP32 a BitNet 1.58-bit {-1, 0, +1} usando absmean scaling:
   *   γ = mean(|W|),  w_q = clip(round(w / γ), -1, 1)
   */
  quantizeFromFP32(fp32Weights) {
    const total = this.rows * this.cols;
    let absSum = 0.0;
    for (let i = 0; i < total; i++) absSum += Math.abs(fp32Weights[i]);
    const gamma = absSum > 1e-12 ? (absSum / total) : 1.0;
    const invGamma = 1.0 / gamma;
    this.scale = gamma;

    this.packedW.fill(0);
    let zeros = 0, nonZeros = 0;
    const R = this.rows, C = this.cols, PC = this.packedCols;
    const pw = this.packedW;

    for (let r = 0; r < R; r++) {
      const rowIn = r * C;
      const rowOut = r * PC;
      for (let c = 0; c < C; c++) {
        const scaled = fp32Weights[rowIn + c] * invGamma;
        let code = 0; // 0
        if (scaled >= 0.5) { code = 1; nonZeros++; }      // +1
        else if (scaled <= -0.5) { code = 2; nonZeros++; } // -1
        else { zeros++; }
        pw[rowOut + (c >> 2)] |= (code << ((c & 3) << 1));
      }
    }
    this.zeroCount = zeros;
    this.nonZeroCount = nonZeros;
  }

  /**
   * Multiplicación Matriz-Vector SIN MULTIPLICACIONES INTERNAS (0 FMUL en bucle!)
   * y Zero-GC (0 bytes Heap). Solo suma/resta y omite pesos 0.
   */
  matvecInto(inVecF32, outVecF32) {
    const R = this.rows, C = this.cols, PC = this.packedCols;
    const pw = this.packedW, scale = this.scale;
    for (let r = 0; r < R; r++) {
      let acc = 0.0;
      const rowOff = r * PC;
      let c = 0;
      for (let pc = 0; pc < PC; pc++) {
        const byte = pw[rowOff + pc];
        if (byte === 0) { c += 4; continue; } // Salto rápido de 4 ceros a la vez!
        // Desempaquetado de 4 pesos ternarios de 2 bits (0 FMUL)
        const c0 = byte & 3;
        if (c0 === 1) acc += inVecF32[c]; else if (c0 === 2) acc -= inVecF32[c];
        if (c + 1 < C) {
          const c1 = (byte >>> 2) & 3;
          if (c1 === 1) acc += inVecF32[c + 1]; else if (c1 === 2) acc -= inVecF32[c + 1];
        }
        if (c + 2 < C) {
          const c2 = (byte >>> 4) & 3;
          if (c2 === 1) acc += inVecF32[c + 2]; else if (c2 === 2) acc -= inVecF32[c + 2];
        }
        if (c + 3 < C) {
          const c3 = (byte >>> 6) & 3;
          if (c3 === 1) acc += inVecF32[c + 3]; else if (c3 === 2) acc -= inVecF32[c + 3];
        }
        c += 4;
      }
      outVecF32[r] = acc * scale;
    }
  }
}

// ============================================================================
// 3. STATE SPACE MODEL (SSM / MAMBA-STYLE) CON MEMORIA CONSTANTE O(1) ZERO-GC
//    h_t = A_bar * h_{t-1} + B_bar * x_t,   y_t = sum(C * h_t) + D * x_t
// ============================================================================
class SsmCellZeroGC {
  constructor(stateDim = 256, seed = 7) {
    this.stateDim = stateDim;
    this.h = new Float32Array(stateDim);     // Estado oculto fijo O(1) sin importar longitud de secuencia!
    this.aBar = new Float32Array(stateDim);  // Decaimiento exponencial estable ∈ (0.85, 0.995)
    this.bBar = new Float32Array(stateDim);
    this.cVec = new Float32Array(stateDim);
    this.dSkip = 0.25;

    const rng = makeRng(seed);
    for (let i = 0; i < stateDim; i++) {
      this.aBar[i] = 0.85 + 0.145 * rng();
      this.bBar[i] = (rng() * 2 - 1) * 0.15;
      this.cVec[i] = (rng() * 2 - 1) * (1.0 / Math.sqrt(stateDim));
    }
  }

  get stateRamBytes() {
    return this.h.byteLength; // Constante sin importar si procesa 100 o 10,000,000 tokens!
  }

  reset() {
    this.h.fill(0.0);
  }

  step(tokenScalar) {
    const N = this.stateDim;
    const h = this.h, A = this.aBar, B = this.bBar, C = this.cVec;
    let y = this.dSkip * tokenScalar;
    for (let i = 0; i < N; i++) {
      const nh = A[i] * h[i] + B[i] * tokenScalar;
      h[i] = nh;
      y += C[i] * nh;
    }
    return y;
  }
}

// ============================================================================
// 4. PHASOR AGENT RUNTIME ZERO-GC CON SANDBOX ESTRICTO DE PERMISOS DE RED/HW
//    Directriz GEMINI.md: toda petición de red externa bloqueada por defecto
//    hasta autorización explícita del usuario.
// ============================================================================
const AGENT_CAP = {
  LOCAL_MATH: 1,
  LOCAL_DB: 2,
  ROBOT_ACTUATOR: 4,
  NET_EXTERNAL: 8
};

const AGENT_ERR = {
  OK: 0,
  ERR_UNKNOWN_TOOL: -1,
  ERR_NET_PERMISSION_REQUIRED: -2,
  ERR_CAPABILITY_DENIED: -3
};

class PhasorAgentZeroGC {
  constructor(opts = {}) {
    this.name = opts.name || 'kora_local_agent';
    this.brainKan = opts.brainKan || new ChebyshevKanZeroGC(2, 6, 1, 4);
    this.memorySsm = opts.memorySsm || new SsmCellZeroGC(64);
    // Por defecto SOLO capacidades locales; NET_EXTERNAL = 0 (prohibido sin consentimiento)
    this.grantedMask = (opts.grantedMask !== undefined)
      ? (opts.grantedMask & ~AGENT_CAP.NET_EXTERNAL)
      : (AGENT_CAP.LOCAL_MATH | AGENT_CAP.LOCAL_DB);
    this.netAuthorizedOnce = false;
    this.tools = new Map();
    this.sensorBuf = new Float32Array(4);
    this.blockedAttempts = 0;
    this.executedActions = 0;
  }

  registerTool(id, requiredCap, handler) {
    this.tools.set(id, { requiredCap, handler });
  }

  // Solicitud explícita del usuario para autorizar 1 petición de red o habilitar capacidad
  authorizeNetwork(userApproved) {
    this.netAuthorizedOnce = Boolean(userApproved);
  }

  perceiveAndDecide(s0, s1) {
    this.sensorBuf[0] = s0;
    this.sensorBuf[1] = s1;
    const score = this.brainKan.forward(this.sensorBuf);
    const ctx = this.memorySsm.step(score);
    return ctx;
  }

  invokeTool(toolId, argValue) {
    const tool = this.tools.get(toolId);
    if (!tool) return { code: AGENT_ERR.ERR_UNKNOWN_TOOL, value: 0 };

    if ((tool.requiredCap & AGENT_CAP.NET_EXTERNAL) !== 0) {
      if (!this.netAuthorizedOnce) {
        this.blockedAttempts++;
        return { code: AGENT_ERR.ERR_NET_PERMISSION_REQUIRED, value: 0 };
      }
      // Permiso de un solo uso consumido por seguridad estricta
      this.netAuthorizedOnce = false;
    } else if ((this.grantedMask & tool.requiredCap) === 0) {
      this.blockedAttempts++;
      return { code: AGENT_ERR.ERR_CAPABILITY_DENIED, value: 0 };
    }

    this.executedActions++;
    return { code: AGENT_ERR.OK, value: tool.handler(argValue) };
  }
}

module.exports = {
  ChebyshevKanZeroGC,
  TernaryLinearI2ZeroGC,
  SsmCellZeroGC,
  PhasorAgentZeroGC,
  AGENT_CAP,
  AGENT_ERR,
  makeRng
};
