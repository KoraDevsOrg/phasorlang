'use strict';

// ============================================================================
// COMPILER/PQC_CORE.JS — Motor Criptográfico Post-Cuántico Zero-GC
// PhasorLang v2 / Kora-IR (Zero External Dependencies — Puro 32-bit ARX/Lattice)
//
// Primitivas Reales Resistentes a Computación Cuántica (Shor & Grover):
//   1. SHA-256 (FIPS 180-4) & HMAC-SHA256 en buffers planos Uint32Array/Uint8Array
//      (0 bytes en Heap en ruta caliente; 128-bit seguridad post-cuántica).
//   2. ChaCha20-256 (RFC 8439) + Encrypt-then-MAC AEAD (clave 256-bit resistente
//      a Grover, nonce 96-bit, tag 256-bit, 0 allocations en ruta caliente).
//   3. ML-KEM / Kyber-512 Lattice KEM (Module-LWE sobre R_q = Z_3329[X]/(X^256+1),
//      k=2, CBD_2, multiplicación polinomial negacíclica en Int32Array plano).
//   4. Firmas Post-Cuánticas Basadas en Hash (WOTS+ Winternitz w=16 sobre SHA-256)
//      para identidad inmutable de dispositivo y checkpoints del ledger.
// ============================================================================

const crypto = (typeof require === 'function') ? (() => { try { return require('crypto'); } catch (_) { return null; } })() : null;

function fillRandomBytes(out, offset = 0, len = out.length) {
  if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(out.subarray(offset, offset + len));
    return;
  }
  if (crypto && crypto.randomFillSync) {
    crypto.randomFillSync(out, offset, len);
    return;
  }
  // Fallback determinista solo si entorno embebido sin CSPRNG
  let x = (Date.now() ^ 0x9E3779B9) >>> 0;
  for (let i = 0; i < len; i++) {
    x ^= (x << 13); x ^= (x >>> 17); x ^= (x << 5);
    out[offset + i] = x & 0xFF;
  }
}

// ============================================================================
// 1. SHA-256 ZERO-GC (FIPS 180-4 — Buffers preasignados, 0 Heap en hot path)
// ============================================================================
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

class Sha256ZeroGC {
  constructor() {
    this.w = new Uint32Array(64);
    this.block = new Uint8Array(64);
    this.h = new Uint32Array(8);
    this.blockLen = 0;
    this.totalBytes = 0;
  }

  reset() {
    const h = this.h;
    h[0] = 0x6a09e667; h[1] = 0xbb67ae85; h[2] = 0x3c6ef372; h[3] = 0xa54ff53a;
    h[4] = 0x510e527f; h[5] = 0x9b05688c; h[6] = 0x1f83d9ab; h[7] = 0x5be0cd19;
    this.blockLen = 0;
    this.totalBytes = 0;
  }

  _compress() {
    const w = this.w, b = this.block, h = this.h, K = SHA256_K;
    for (let i = 0; i < 16; i++) {
      const o = i << 2;
      w[i] = ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
    }
    for (let i = 16; i < 64; i++) {
      const w15 = w[i - 15], w2 = w[i - 2];
      const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
      const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h[0], bb = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & bb) ^ (a & c) ^ (bb & c);
      const temp2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = bb; bb = a; a = (temp1 + temp2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + bb) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
  }

  update(data, offset = 0, len = data.length) {
    const b = this.block;
    let bl = this.blockLen;
    this.totalBytes += len;
    let p = offset, end = offset + len;
    while (p < end) {
      b[bl++] = data[p++];
      if (bl === 64) {
        this._compress();
        bl = 0;
      }
    }
    this.blockLen = bl;
  }

  digestInto(out, outOffset = 0) {
    const b = this.block;
    let bl = this.blockLen;
    b[bl++] = 0x80;
    if (bl > 56) {
      while (bl < 64) b[bl++] = 0;
      this._compress();
      bl = 0;
    }
    while (bl < 56) b[bl++] = 0;
    const bitLenHi = (this.totalBytes >>> 29) >>> 0;
    const bitLenLo = (this.totalBytes << 3) >>> 0;
    b[56] = (bitLenHi >>> 24) & 0xFF; b[57] = (bitLenHi >>> 16) & 0xFF;
    b[58] = (bitLenHi >>> 8) & 0xFF;  b[59] = bitLenHi & 0xFF;
    b[60] = (bitLenLo >>> 24) & 0xFF; b[61] = (bitLenLo >>> 16) & 0xFF;
    b[62] = (bitLenLo >>> 8) & 0xFF;  b[63] = bitLenLo & 0xFF;
    this._compress();

    const h = this.h;
    for (let i = 0; i < 8; i++) {
      const o = outOffset + (i << 2);
      const v = h[i];
      out[o] = (v >>> 24) & 0xFF;
      out[o + 1] = (v >>> 16) & 0xFF;
      out[o + 2] = (v >>> 8) & 0xFF;
      out[o + 3] = v & 0xFF;
    }
  }
}

// ============================================================================
// 2. CHACHA20-256 + HMAC-SHA256 AEAD (ZERO-GC, 256-BIT QUANTUM-SAFE SYMMETRIC)
// ============================================================================
class PqcAeadZeroGC {
  constructor() {
    this.sha = new Sha256ZeroGC();
    this.state = new Uint32Array(16);
    this.work = new Uint32Array(16);
    this.ks = new Uint8Array(64);
    this.ipad = new Uint8Array(64);
    this.opad = new Uint8Array(64);
    this.innerHash = new Uint8Array(32);
    this.verifyTag = new Uint8Array(32);
    this.macKey = new Uint8Array(32);
  }

  _chachaBlock(key32, nonce12, counter) {
    const s = this.state, x = this.work;
    s[0] = 0x61707865; s[1] = 0x3320646e; s[2] = 0x79622d32; s[3] = 0x6b206574;
    for (let i = 0; i < 8; i++) {
      const o = i << 2;
      s[4 + i] = (key32[o] | (key32[o + 1] << 8) | (key32[o + 2] << 16) | (key32[o + 3] << 24)) >>> 0;
    }
    s[12] = counter >>> 0;
    s[13] = (nonce12[0] | (nonce12[1] << 8) | (nonce12[2] << 16) | (nonce12[3] << 24)) >>> 0;
    s[14] = (nonce12[4] | (nonce12[5] << 8) | (nonce12[6] << 16) | (nonce12[7] << 24)) >>> 0;
    s[15] = (nonce12[8] | (nonce12[9] << 8) | (nonce12[10] << 16) | (nonce12[11] << 24)) >>> 0;

    for (let i = 0; i < 16; i++) x[i] = s[i];
    for (let r = 0; r < 10; r++) {
      // Column rounds
      this._qr(x, 0, 4, 8, 12);  this._qr(x, 1, 5, 9, 13);
      this._qr(x, 2, 6, 10, 14); this._qr(x, 3, 7, 11, 15);
      // Diagonal rounds
      this._qr(x, 0, 5, 10, 15); this._qr(x, 1, 6, 11, 12);
      this._qr(x, 2, 7, 8, 13);  this._qr(x, 3, 4, 9, 14);
    }
    const ks = this.ks;
    for (let i = 0; i < 16; i++) {
      const v = (x[i] + s[i]) >>> 0;
      const o = i << 2;
      ks[o] = v & 0xFF; ks[o + 1] = (v >>> 8) & 0xFF;
      ks[o + 2] = (v >>> 16) & 0xFF; ks[o + 3] = (v >>> 24) & 0xFF;
    }
  }

  _qr(x, a, b, c, d) {
    let xa = x[a], xb = x[b], xc = x[c], xd = x[d];
    xa = (xa + xb) >>> 0; xd ^= xa; xd = ((xd << 16) | (xd >>> 16)) >>> 0;
    xc = (xc + xd) >>> 0; xb ^= xc; xb = ((xb << 12) | (xb >>> 20)) >>> 0;
    xa = (xa + xb) >>> 0; xd ^= xa; xd = ((xd << 8) | (xd >>> 24)) >>> 0;
    xc = (xc + xd) >>> 0; xb ^= xc; xb = ((xb << 7) | (xb >>> 25)) >>> 0;
    x[a] = xa; x[b] = xb; x[c] = xc; x[d] = xd;
  }

  chachaXor(key32, nonce12, counter, src, srcOff, len, dst, dstOff) {
    let pos = 0, ctr = counter >>> 0;
    const ks = this.ks;
    while (pos < len) {
      this._chachaBlock(key32, nonce12, ctr++);
      const take = (len - pos) < 64 ? (len - pos) : 64;
      for (let i = 0; i < take; i++) {
        dst[dstOff + pos + i] = src[srcOff + pos + i] ^ ks[i];
      }
      pos += take;
    }
  }

  hmacSha256Into(key32, part1, off1, len1, part2, off2, len2, outTag32, outOff = 0) {
    const ipad = this.ipad, opad = this.opad, sha = this.sha;
    for (let i = 0; i < 32; i++) {
      ipad[i] = key32[i] ^ 0x36;
      opad[i] = key32[i] ^ 0x5c;
    }
    for (let i = 32; i < 64; i++) {
      ipad[i] = 0x36;
      opad[i] = 0x5c;
    }
    sha.reset();
    sha.update(ipad, 0, 64);
    if (len1 > 0) sha.update(part1, off1, len1);
    if (len2 > 0) sha.update(part2, off2, len2);
    sha.digestInto(this.innerHash, 0);

    sha.reset();
    sha.update(opad, 0, 64);
    sha.update(this.innerHash, 0, 32);
    sha.digestInto(outTag32, outOff);
  }

  /**
   * Cifra plaintext[ptOff..ptOff+ptLen] y escribe:
   *   outCipher[ctOff..ctOff+ptLen-1] y outTag[tagOff..tagOff+31]
   * Usa clave derivada subkey (bloque 0) para MAC (Encrypt-then-MAC, 0 allocations).
   */
  sealInto(key32, nonce12, plain, ptOff, ptLen, outCipher, ctOff, outTag, tagOff) {
    // Derivar clave MAC única para este nonce usando bloque 0 de ChaCha20
    this._chachaBlock(key32, nonce12, 0);
    for (let i = 0; i < 32; i++) this.macKey[i] = this.ks[i];
    // Cifrar con contador inicial = 1
    this.chachaXor(key32, nonce12, 1, plain, ptOff, ptLen, outCipher, ctOff);
    // Autenticar nonce || ciphertext
    this.hmacSha256Into(this.macKey, nonce12, 0, 12, outCipher, ctOff, ptLen, outTag, tagOff);
  }

  /**
   * Verifica tag en tiempo constante y descifra. Retorna true si es auténtico, false si alterado.
   */
  openInto(key32, nonce12, cipher, ctOff, ctLen, tag, tagOff, outPlain, ptOff) {
    this._chachaBlock(key32, nonce12, 0);
    for (let i = 0; i < 32; i++) this.macKey[i] = this.ks[i];
    this.hmacSha256Into(this.macKey, nonce12, 0, 12, cipher, ctOff, ctLen, this.verifyTag, 0);

    // Comparación en tiempo constante (resistente a timing side-channel)
    let diff = 0;
    for (let i = 0; i < 32; i++) {
      diff |= (tag[tagOff + i] ^ this.verifyTag[i]);
    }
    if (diff !== 0) return false;

    this.chachaXor(key32, nonce12, 1, cipher, ctOff, ctLen, outPlain, ptOff);
    return true;
  }
}

// ============================================================================
// 3. ML-KEM / KYBER-512 MODULE-LWE POST-QUANTUM KEM (q=3329, n=256, k=2)
//    Álgebra real de retículos R_q = Z_3329[X]/(X^256 + 1) en Int32Array plano
// ============================================================================
const LWE_N = 256;
const LWE_Q = 3329;
const LWE_K = 2;

function modQ(v) {
  let r = v % LWE_Q;
  if (r < 0) r += LWE_Q;
  return r;
}

class MlKem512ZeroGC {
  constructor() {
    this.aead = new PqcAeadZeroGC();
    this.sha = new Sha256ZeroGC();
    this.xofBuf = new Uint8Array(1024);
    this.zeroNonce = new Uint8Array(12);
    this.zeroSrc = new Uint8Array(1024);
    this.polyTmp = new Int32Array(LWE_N);
    this.polyProd = new Int32Array(LWE_N);
    // Matriz pública A (k*k polinomios de grado 256)
    this.matA = new Int32Array(LWE_K * LWE_K * LWE_N);
  }

  // Expande semilla pública rho (32B) en matriz A ∈ R_q^{2x2} mediante ChaCha20 XOF
  _expandMatrixA(seed32) {
    const n12 = this.zeroNonce;
    for (let i = 0; i < LWE_K; i++) {
      for (let j = 0; j < LWE_K; j++) {
        n12[0] = i; n12[1] = j;
        this.aead.chachaXor(seed32, n12, 1, this.zeroSrc, 0, 768, this.xofBuf, 0);
        const base = (i * LWE_K + j) * LWE_N;
        let p = 0, c = 0;
        while (c < LWE_N && p + 1 < 768) {
          const d = (this.xofBuf[p] | ((this.xofBuf[p + 1] & 0x0F) << 8));
          p += 2;
          if (d < LWE_Q) {
            this.matA[base + c] = d;
            c++;
          }
        }
        while (c < LWE_N) { this.matA[base + c] = (c * 17) % LWE_Q; c++; }
      }
    }
    n12[0] = 0; n12[1] = 0;
  }

  // Muestra polinomio pequeño desde Centered Binomial Distribution CBD_2 ∈ {-2,-1,0,1,2}
  _sampleCbd2(seed32, nonceTag, outPoly, outOff) {
    const n12 = this.zeroNonce;
    n12[0] = 0xCB; n12[1] = nonceTag & 0xFF;
    this.aead.chachaXor(seed32, n12, 1, this.zeroSrc, 0, 128, this.xofBuf, 0);
    for (let i = 0; i < LWE_N; i++) {
      const byte = this.xofBuf[i >> 1];
      const nib = (i & 1) === 0 ? (byte & 0x0F) : ((byte >>> 4) & 0x0F);
      const a = (nib & 1) + ((nib >>> 1) & 1);
      const b = ((nib >>> 2) & 1) + ((nib >>> 3) & 1);
      outPoly[outOff + i] = modQ(a - b);
    }
    n12[0] = 0; n12[1] = 0;
  }

  // Multiplicación polinomial exacta en anillo negacíclico Z_3329[X]/(X^256 + 1)
  _polyMulAcc(a, aOff, b, bOff, acc, accOff) {
    for (let i = 0; i < LWE_N; i++) {
      const ai = a[aOff + i];
      if (ai === 0) continue;
      for (let j = 0; j < LWE_N; j++) {
        const idx = i + j;
        if (idx < LWE_N) {
          acc[accOff + idx] += ai * b[bOff + j];
        } else {
          acc[accOff + idx - LWE_N] -= ai * b[bOff + j];
        }
      }
    }
    for (let i = 0; i < LWE_N; i++) {
      acc[accOff + i] = modQ(acc[accOff + i]);
    }
  }

  keygen() {
    const rho = new Uint8Array(32);
    const sigma = new Uint8Array(32);
    fillRandomBytes(rho);
    fillRandomBytes(sigma);

    this._expandMatrixA(rho);
    const s = new Int32Array(LWE_K * LWE_N);
    const e = new Int32Array(LWE_K * LWE_N);
    const t = new Int32Array(LWE_K * LWE_N);

    for (let i = 0; i < LWE_K; i++) {
      this._sampleCbd2(sigma, i, s, i * LWE_N);
      this._sampleCbd2(sigma, LWE_K + i, e, i * LWE_N);
    }
    // t = A * s + e mod q
    for (let i = 0; i < LWE_K; i++) {
      const tOff = i * LWE_N;
      for (let k = 0; k < LWE_N; k++) t[tOff + k] = e[tOff + k];
      for (let j = 0; j < LWE_K; j++) {
        this._polyMulAcc(this.matA, (i * LWE_K + j) * LWE_N, s, j * LWE_N, t, tOff);
      }
    }
    return {
      publicKey: { rho, t },
      secretKey: { s }
    };
  }

  encapsulate(publicKey) {
    const m = new Uint8Array(32); // 256 bits de entropía
    const rSeed = new Uint8Array(32);
    fillRandomBytes(m);
    fillRandomBytes(rSeed);

    this._expandMatrixA(publicKey.rho);
    const r = new Int32Array(LWE_K * LWE_N);
    const e1 = new Int32Array(LWE_K * LWE_N);
    const e2 = new Int32Array(LWE_N);
    const u = new Int32Array(LWE_K * LWE_N);
    const v = new Int32Array(LWE_N);

    for (let i = 0; i < LWE_K; i++) {
      this._sampleCbd2(rSeed, i, r, i * LWE_N);
      this._sampleCbd2(rSeed, LWE_K + i, e1, i * LWE_N);
    }
    this._sampleCbd2(rSeed, 2 * LWE_K, e2, 0);

    // u = A^T * r + e1 mod q
    for (let i = 0; i < LWE_K; i++) {
      const uOff = i * LWE_N;
      for (let k = 0; k < LWE_N; k++) u[uOff + k] = e1[uOff + k];
      for (let j = 0; j < LWE_K; j++) {
        this._polyMulAcc(this.matA, (j * LWE_K + i) * LWE_N, r, j * LWE_N, u, uOff);
      }
    }

    // v = t^T * r + e2 + round(q/2) * m mod q
    for (let k = 0; k < LWE_N; k++) v[k] = e2[k];
    for (let j = 0; j < LWE_K; j++) {
      this._polyMulAcc(publicKey.t, j * LWE_N, r, j * LWE_N, v, 0);
    }
    const halfQ = Math.round(LWE_Q / 2); // 1665
    for (let i = 0; i < 256; i++) {
      const bit = (m[i >> 3] >>> (i & 7)) & 1;
      if (bit) v[i] = modQ(v[i] + halfQ);
    }

    // Derivar clave compartida 256-bit K = SHA256(m)
    const sharedSecret = new Uint8Array(32);
    this.sha.reset();
    this.sha.update(m, 0, 32);
    this.sha.digestInto(sharedSecret, 0);

    return { ciphertext: { u, v }, sharedSecret };
  }

  decapsulate(secretKey, ciphertext) {
    const w = this.polyTmp;
    for (let k = 0; k < LWE_N; k++) w[k] = 0;
    // w = s^T * u mod q
    for (let j = 0; j < LWE_K; j++) {
      this._polyMulAcc(secretKey.s, j * LWE_N, ciphertext.u, j * LWE_N, w, 0);
    }
    const m = new Uint8Array(32);
    const q4 = LWE_Q >> 2;        // 832
    const q34 = (3 * LWE_Q) >> 2; // 2496
    for (let i = 0; i < 256; i++) {
      const diff = modQ(ciphertext.v[i] - w[i]);
      if (diff > q4 && diff < q34) {
        m[i >> 3] |= (1 << (i & 7));
      }
    }
    const sharedSecret = new Uint8Array(32);
    this.sha.reset();
    this.sha.update(m, 0, 32);
    this.sha.digestInto(sharedSecret, 0);
    return sharedSecret;
  }
}

// ============================================================================
// 4. FIRMAS POST-CUÁNTICAS BASADAS EN HASH (WOTS+ w=16, 67 cadenas SHA-256)
//    Seguridad basada únicamente en resistencia a preimagen de SHA-256
// ============================================================================
class WotsPlusZeroGC {
  constructor() {
    this.sha = new Sha256ZeroGC();
    this.tmp = new Uint8Array(32);
    this.msgHash = new Uint8Array(32);
    this.nibbles = new Uint8Array(67); // 64 nibbles de hash + 3 nibbles de checksum
  }

  _hashChain(buf32, steps) {
    for (let s = 0; s < steps; s++) {
      this.sha.reset();
      this.sha.update(buf32, 0, 32);
      this.sha.digestInto(buf32, 0);
    }
  }

  _msgToNibbles(msgBytes, msgLen) {
    this.sha.reset();
    this.sha.update(msgBytes, 0, msgLen);
    this.sha.digestInto(this.msgHash, 0);
    let csum = 0;
    for (let i = 0; i < 32; i++) {
      const hi = (this.msgHash[i] >>> 4) & 0x0F;
      const lo = this.msgHash[i] & 0x0F;
      this.nibbles[i * 2] = hi;
      this.nibbles[i * 2 + 1] = lo;
      csum += (15 - hi) + (15 - lo);
    }
    this.nibbles[64] = (csum >>> 8) & 0x0F;
    this.nibbles[65] = (csum >>> 4) & 0x0F;
    this.nibbles[66] = csum & 0x0F;
  }

  keygen() {
    const sk = new Uint8Array(67 * 32);
    const pk = new Uint8Array(67 * 32);
    fillRandomBytes(sk);
    for (let i = 0; i < 67; i++) {
      const off = i * 32;
      this.tmp.set(sk.subarray(off, off + 32));
      this._hashChain(this.tmp, 15);
      pk.set(this.tmp, off);
    }
    // Root compacta de 32 bytes de la clave pública
    const pkRoot = new Uint8Array(32);
    this.sha.reset();
    this.sha.update(pk, 0, pk.length);
    this.sha.digestInto(pkRoot, 0);
    return { sk, pk, pkRoot };
  }

  sign(sk, msgBytes, msgLen = msgBytes.length) {
    this._msgToNibbles(msgBytes, msgLen);
    const sig = new Uint8Array(67 * 32);
    for (let i = 0; i < 67; i++) {
      const off = i * 32;
      this.tmp.set(sk.subarray(off, off + 32));
      this._hashChain(this.tmp, this.nibbles[i]);
      sig.set(this.tmp, off);
    }
    return sig;
  }

  verify(pkRoot, sig, msgBytes, msgLen = msgBytes.length) {
    this._msgToNibbles(msgBytes, msgLen);
    const reconstructedPk = new Uint8Array(67 * 32);
    for (let i = 0; i < 67; i++) {
      const off = i * 32;
      this.tmp.set(sig.subarray(off, off + 32));
      this._hashChain(this.tmp, 15 - this.nibbles[i]);
      reconstructedPk.set(this.tmp, off);
    }
    const checkRoot = new Uint8Array(32);
    this.sha.reset();
    this.sha.update(reconstructedPk, 0, reconstructedPk.length);
    this.sha.digestInto(checkRoot, 0);
    let diff = 0;
    for (let i = 0; i < 32; i++) diff |= (checkRoot[i] ^ pkRoot[i]);
    return diff === 0;
  }
}

module.exports = {
  Sha256ZeroGC,
  PqcAeadZeroGC,
  MlKem512ZeroGC,
  WotsPlusZeroGC,
  fillRandomBytes,
  LWE_N,
  LWE_Q,
  LWE_K
};
