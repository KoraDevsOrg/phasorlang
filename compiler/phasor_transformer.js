'use strict';

// ============================================================================
// COMPILER/PHASOR_TRANSFORMER.JS — Motor Transformer Soberano de PhasorLang v2
// [Fase 11: Ejecución 100% Propia de Modelos .PHM (0 llama.cpp, 0 Servidores)]
//
// Arquitectura Zero-Copy + Zero-GC (In-Place WebAssembly.Memory):
//   1. El archivo binario .phm se carga DIRECTAMENTE dentro de una única
//      WebAssembly.Memory plana (sin copias entre JS y WASM, sin subarray(),
//      0.0 B/token de Heap en forward pass!).
//   2. Kernel Binario WebAssembly SIMD 128-bit (`v128`, ~375 bytes emitidos sin
//      dependencias): `i16x8.extmul_{low,high}_i8x16_s` + `i32x4.extadd_pairwise`
//      + tabla LUT `fp16 -> f32` (256 KB en memoria WASM).
//   3. Emisor Shader WebGL2 GPGPU (`RGBA32UI` + `R32F`) que corre directo desde
//      `file://` en GPU integrada (AMD Radeon / Intel / Apple / Móvil).
//   4. Tokenizador BPE Byte-Level exacto (Qwen2 ChatML) + Transformer Completo:
//      RMSNorm + QKV con Bias + RoPE NeoX (half-split) + GQA (12Q/2KV) +
//      KV-Cache preasignado + SwiGLU FFN + Streaming asíncrono por token.
// ============================================================================

const fs = require('fs');
const { fp16ToF32, GPT2_B2C, GPT2_C2B } = require('./gguf_to_phasor');
const { createAdaptiveWasmMemory, PhasorAdaptiveThreadPool, detectAdaptiveHardwareProfile } = require('./phasor_mt_pool');
const _phlDistiller = require('./phasor_lora_distiller');

// ---- Codificador LEB128 mínimo para emitir WASM SIMD binario sin dependencias ----
function uleb(v) {
  const out = [];
  let n = v >>> 0;
  do {
    let b = n & 0x7F;
    n >>>= 7;
    if (n !== 0) b |= 0x80;
    out.push(b);
  } while (n !== 0);
  return out;
}
function wasmSec(id, payload) {
  return [id, ...uleb(payload.length), ...payload];
}
function wasmStr(s) {
  const b = Array.from(s).map(c => c.charCodeAt(0));
  return [...uleb(b.length), ...b];
}

// Offset fijo donde se carga el binario .PHM dentro de WebAssembly.Memory (1 MB exacto)
const PHM_WASM_BASE = 1048576; // 16 páginas de 64 KB -> arena scratch [0..1MB), pesos [1MB..fin)

/**
 * Emite el kernel WebAssembly SIMD 128-bit ganador en A/B (`VPMADDWD_1ROW`, 374 bytes):
 *   - Usa `i32x4.dot_i16x8_s` (instrucción hardware AVX2 VPMADDWD en Zen 3 / NEON)
 *     con activación `x` pre-ensanchada a `Int16Array` en caché L1 (0 register spills!).
 *   - +20% más rápido que extmul y 0.0 B Heap (Zero-GC estricto).
 * Firma exportada:
 *   matvec_q4_simd(rows, nBlocks, scalesOff, quantsOff, qxI16Off, xScalesOff, lutOff, outOff) -> void
 */
function buildPhmQ4SimdWasmBytes(shared = false) {
  const T_I32 = 0x7F, T_F32 = 0x7D, T_V128 = 0x7B;

  const typeSec = wasmSec(1, [
    1, 0x60, 8, T_I32, T_I32, T_I32, T_I32, T_I32, T_I32, T_I32, T_I32, 0
  ]);
  const memFlags = shared ? 0x03 : 0x01; // 0x03 = shared + min + max (Multi-Hilo 1x RAM), 0x01 = 1-Hilo universal
  const impSec = wasmSec(2, [
    1,
    ...wasmStr('env'), ...wasmStr('mem'),
    0x02, memFlags, ...uleb(16), ...uleb(32768)
  ]);
  const funcSec = wasmSec(3, [1, 0]);
  const expSec = wasmSec(7, [
    1, ...wasmStr('matvec_q4_simd'), 0x00, 0
  ]);

  const const0F = new Array(16).fill(0x0F);
  const const8  = new Array(16).fill(0x08);

  const body = [
    3,
    6, T_I32,  // locals 8..13: r, b, qPtr, scPtr, xPtr, xScPtr
    1, T_F32,  // local 14: acc
    6, T_V128, // locals 15..20: cMask0F, cEight, qVec, wLo, wHi, s4 (cabe 100% en XMM!)

    0xFD, 0x0C, ...const0F, 0x21, 15,
    0xFD, 0x0C, ...const8,  0x21, 16,

    0x20, 3, 0x21, 10,
    0x20, 2, 0x21, 11,
    0x41, 0, 0x21, 8,

    0x02, 0x40,
      0x03, 0x40,
        0x20, 8, 0x20, 0, 0x4E, 0x0D, 1,

        0x43, 0, 0, 0, 0, 0x21, 14,
        0x41, 0, 0x21, 9,
        0x20, 4, 0x21, 12,
        0x20, 5, 0x21, 13,

        0x02, 0x40,
          0x03, 0x40,
            0x20, 9, 0x20, 1, 0x4E, 0x0D, 1,

            0x20, 10, 0xFD, 0x00, 0x00, 0x00, 0x21, 17,
            0x20, 17, 0x20, 15, 0xFD, 0x4E, 0x20, 16, 0xFD, 0x71, 0x21, 18,
            0x20, 17, 0x41, 4,  0xFD, 0x6D, 0x20, 16, 0xFD, 0x71, 0x21, 19,

            0x20, 18, 0xFD, ...uleb(135), 0x20, 12, 0xFD, 0x00, 0x00, 0,  0xFD, ...uleb(186),
            0x20, 18, 0xFD, ...uleb(136), 0x20, 12, 0xFD, 0x00, 0x00, 16, 0xFD, ...uleb(186),
            0xFD, ...uleb(174),
            0x20, 19, 0xFD, ...uleb(135), 0x20, 12, 0xFD, 0x00, 0x00, 32, 0xFD, ...uleb(186),
            0x20, 19, 0xFD, ...uleb(136), 0x20, 12, 0xFD, 0x00, 0x00, 48, 0xFD, ...uleb(186),
            0xFD, ...uleb(174),
            0xFD, ...uleb(174), 0x21, 20,

            0x20, 20, 0xFD, 0x1B, 0,
            0x20, 20, 0xFD, 0x1B, 1, 0x6A,
            0x20, 20, 0xFD, 0x1B, 2, 0x6A,
            0x20, 20, 0xFD, 0x1B, 3, 0x6A,
            0xB2,

            0x20, 6, 0x20, 11, 0x2F, 0x01, 0x00, 0x41, 2, 0x74, 0x6A, 0x2A, 0x02, 0x00,
            0x20, 13, 0x2A, 0x02, 0x00,
            0x94,
            0x94,
            0x20, 14, 0x92, 0x21, 14,

            0x20, 10, 0x41, 16, 0x6A, 0x21, 10,
            0x20, 11, 0x41, 2,  0x6A, 0x21, 11,
            0x20, 12, 0x41, 0xC0, 0x00, 0x6A, 0x21, 12, // +64 en SLEB128!
            0x20, 13, 0x41, 4,  0x6A, 0x21, 13,
            0x20, 9,  0x41, 1,  0x6A, 0x21, 9,
            0x0C, 0,
          0x0B,
        0x0B,

        0x20, 7, 0x20, 8, 0x41, 2, 0x74, 0x6A, 0x20, 14, 0x38, 0x02, 0x00,
        0x20, 8, 0x41, 1, 0x6A, 0x21, 8,
        0x0C, 0,
      0x0B,
    0x0B,
    0x0B
  ];

  const codeSec = wasmSec(10, [1, ...uleb(body.length), ...body]);
  return new Uint8Array([
    0x00, 0x61, 0x73, 0x6D, 0x01, 0x00, 0x00, 0x00,
    ...typeSec, ...impSec, ...funcSec, ...expSec, ...codeSec
  ]);
}

// ---- Emisor Shader WebGL2 GPGPU para MatVec PHM_Q4_0_SOA (4 filas/píxel + Bias opcional!) ----
function emitWebGL2PhmMatVecShader() {
  return `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;

uniform usampler2D uQuantsTex; // RGBA32UI: 1 texel = 16 bytes = 32 pesos Q4_0!
uniform sampler2D  uScalesTex; // R16F/R32F: 1 texel = 1 escala por bloque de 32 pesos
uniform sampler2D  uVecXTex;   // RGBA32F: vector de entrada x (4 floats por texel, ancho 256)
uniform sampler2D  uBiasTex;   // RGBA32F: bias opcional (1 texel = 4 filas)
uniform int uHasBias;
uniform int uBlocksPerRow;
uniform int uRows;
uniform int uTilesX;
uniform int uOutWidth;

out vec4 fragColor;

float unpackDot4(uint word, vec4 xLo, vec4 xHi) {
  int i0 = int(word & 0xFu) - 8;
  int i1 = int((word >> 4u) & 0xFu) - 8;
  int i2 = int((word >> 8u) & 0xFu) - 8;
  int i3 = int((word >> 12u) & 0xFu) - 8;
  int i4 = int((word >> 16u) & 0xFu) - 8;
  int i5 = int((word >> 20u) & 0xFu) - 8;
  int i6 = int((word >> 24u) & 0xFu) - 8;
  int i7 = int((word >> 28u) & 0xFu) - 8;

  return float(i0) * xLo.x + float(i1) * xHi.x +
         float(i2) * xLo.y + float(i3) * xHi.y +
         float(i4) * xLo.z + float(i5) * xHi.z +
         float(i6) * xLo.w + float(i7) * xHi.w;
}

float evalRowBlock(int row, int b, vec4 xL0, vec4 xH0, vec4 xL1, vec4 xH1, vec4 xL2, vec4 xH2, vec4 xL3, vec4 xH3) {
  int tileX = row % uTilesX;
  int texY  = row / uTilesX;
  ivec2 tc  = ivec2(tileX * uBlocksPerRow + b, texY);
  uvec4 q   = texelFetch(uQuantsTex, tc, 0);
  float sc  = texelFetch(uScalesTex, tc, 0).r;
  float bd  = unpackDot4(q.x, xL0, xH0)
            + unpackDot4(q.y, xL1, xH1)
            + unpackDot4(q.z, xL2, xH2)
            + unpackDot4(q.w, xL3, xH3);
  return bd * sc;
}

void main() {
  int pxIdx = int(gl_FragCoord.x) + int(gl_FragCoord.y) * uOutWidth;
  int baseRow = pxIdx * 4;
  if (baseRow >= uRows) {
    fragColor = vec4(0.0);
    return;
  }
  int r0 = baseRow;
  int r1 = min(baseRow + 1, uRows - 1);
  int r2 = min(baseRow + 2, uRows - 1);
  int r3 = min(baseRow + 3, uRows - 1);
  vec4 acc = vec4(0.0);

  for (int b = 0; b < 320; b++) {
    if (b >= uBlocksPerRow) break;
    int xb = b * 8;
    vec4 xL0 = texelFetch(uVecXTex, ivec2((xb + 0) & 255, (xb + 0) >> 8), 0);
    vec4 xL1 = texelFetch(uVecXTex, ivec2((xb + 1) & 255, (xb + 1) >> 8), 0);
    vec4 xL2 = texelFetch(uVecXTex, ivec2((xb + 2) & 255, (xb + 2) >> 8), 0);
    vec4 xL3 = texelFetch(uVecXTex, ivec2((xb + 3) & 255, (xb + 3) >> 8), 0);
    vec4 xH0 = texelFetch(uVecXTex, ivec2((xb + 4) & 255, (xb + 4) >> 8), 0);
    vec4 xH1 = texelFetch(uVecXTex, ivec2((xb + 5) & 255, (xb + 5) >> 8), 0);
    vec4 xH2 = texelFetch(uVecXTex, ivec2((xb + 6) & 255, (xb + 6) >> 8), 0);
    vec4 xH3 = texelFetch(uVecXTex, ivec2((xb + 7) & 255, (xb + 7) >> 8), 0);

    acc.x += evalRowBlock(r0, b, xL0, xH0, xL1, xH1, xL2, xH2, xL3, xH3);
    acc.y += evalRowBlock(r1, b, xL0, xH0, xL1, xH1, xL2, xH2, xL3, xH3);
    acc.z += evalRowBlock(r2, b, xL0, xH0, xL1, xH1, xL2, xH2, xL3, xH3);
    acc.w += evalRowBlock(r3, b, xL0, xH0, xL1, xH1, xL2, xH2, xL3, xH3);
  }
  if (uHasBias != 0) {
    acc += texelFetch(uBiasTex, ivec2(pxIdx & 255, pxIdx >> 8), 0);
  }
  fragColor = acc;
}
`;
}

// ---- Shaders WebGL2 Auxiliares para Mantener las 28 Capas 100% en GPU (1 solo readPixels/token!) ----
function emitWebGL2SwiGluShader() {
  return `#version 300 es
precision highp float;
uniform sampler2D uGateTex;
uniform sampler2D uUpTex;
out vec4 fragColor;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 g = texelFetch(uGateTex, p, 0);
  vec4 u = texelFetch(uUpTex, p, 0);
  fragColor = (g / (vec4(1.0) + exp(-g))) * u;
}
`;
}

function emitWebGL2RmsNormShader() {
  return `#version 300 es
precision highp float;
uniform sampler2D uXTex;
uniform sampler2D uWeightTex;
uniform int uVec4Count; // D / 4 = 384
uniform float uDimF;
uniform float uEps;
out vec4 fragColor;
void main() {
  int idx = int(gl_FragCoord.x) + int(gl_FragCoord.y) * 256;
  if (idx >= uVec4Count) { fragColor = vec4(0.0); return; }
  float ss = 0.0;
  for (int i = 0; i < 512; i++) {
    if (i >= uVec4Count) break;
    vec4 v = texelFetch(uXTex, ivec2(i & 255, i >> 8), 0);
    ss += dot(v, v);
  }
  float inv = inversesqrt(ss / uDimF + uEps);
  vec4 xv = texelFetch(uXTex, ivec2(idx & 255, idx >> 8), 0);
  vec4 wv = texelFetch(uWeightTex, ivec2(idx & 255, idx >> 8), 0);
  fragColor = xv * inv * wv;
}
`;
}

function emitWebGL2AddShader() {
  return `#version 300 es
precision highp float;
uniform sampler2D uATex;
uniform sampler2D uBTex;
out vec4 fragColor;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  fragColor = texelFetch(uATex, p, 0) + texelFetch(uBTex, p, 0);
}
`;
}

// Aplica RoPE NeoX (half-split) a Q (384 vec4) o K (64 vec4) directo en GPU!
// Si uIsCacheWrite != 0, escribe en la columna (uLayer*64 .. +63, uPos) del KV-Cache.
function emitWebGL2RopeShader() {
  return `#version 300 es
precision highp float;
uniform sampler2D uInTex;
uniform int uPos;
uniform int uHeadVec4;   // headDim / 4 = 32
uniform int uIsCacheWrite;
uniform int uLayerOffsetX; // uLayer * 64
uniform float uRopeTheta;
out vec4 fragColor;
void main() {
  int idx = (uIsCacheWrite != 0)
    ? (int(gl_FragCoord.x) - uLayerOffsetX)
    : (int(gl_FragCoord.x) + int(gl_FragCoord.y) * 256);
  int head = idx / uHeadVec4;
  int d4   = idx - head * uHeadVec4;
  int halfV = uHeadVec4 >> 1; // 16
  int pair = (d4 < halfV) ? d4 : (d4 - halfV);

  int idx0 = head * uHeadVec4 + pair;
  int idx1 = idx0 + halfV;
  vec4 v0 = texelFetch(uInTex, ivec2(idx0 & 255, idx0 >> 8), 0);
  vec4 v1 = texelFetch(uInTex, ivec2(idx1 & 255, idx1 >> 8), 0);

  float baseI = float(pair * 4);
  float headDimF = float(uHeadVec4 * 4);
  vec4 iv = vec4(baseI, baseI + 1.0, baseI + 2.0, baseI + 3.0);
  vec4 ang = float(uPos) * pow(vec4(uRopeTheta), (-2.0 * iv) / headDimF);
  vec4 c = cos(ang);
  vec4 s = sin(ang);
  fragColor = (d4 < halfV) ? (v0 * c - v1 * s) : (v0 * s + v1 * c);
}
`;
}

// Copia V (64 vec4) en la fila uPos del V-Cache GPU sin pasar por CPU
function emitWebGL2CopyCacheShader() {
  return `#version 300 es
precision highp float;
uniform sampler2D uInTex;
uniform int uLayerOffsetX;
out vec4 fragColor;
void main() {
  int idx = int(gl_FragCoord.x) - uLayerOffsetX;
  fragColor = texelFetch(uInTex, ivec2(idx & 255, idx >> 8), 0);
}
`;
}

// FlashAttention GQA Online Softmax 100% en GPU (cero buffers de scores, cero CPU!)
function emitWebGL2GqaAttentionShader() {
  return `#version 300 es
precision highp float;
uniform sampler2D uQTex;
uniform sampler2D uKCacheTex; // ancho = nLayers * 64, alto = maxSeqLen
uniform sampler2D uVCacheTex;
uniform int uPos;
uniform int uLayerOffsetX;    // uLayer * 64
uniform int uHeadVec4;        // 32
uniform int uKvMul;           // 6 (12 / 2)
uniform int uVec4Count;       // 384
uniform float uInvSqrtHead;
out vec4 fragColor;
void main() {
  int idx = int(gl_FragCoord.x) + int(gl_FragCoord.y) * 256;
  if (idx >= uVec4Count) { fragColor = vec4(0.0); return; }
  int head = idx / uHeadVec4;
  int d4   = idx - head * uHeadVec4;
  int kvHead = head / uKvMul;
  int qHeadBase = head * uHeadVec4;
  int kvXBase = uLayerOffsetX + kvHead * uHeadVec4;

  float m = -1e30;
  float sumExp = 0.0;
  vec4 acc = vec4(0.0);

  for (int t = 0; t < 512; t++) {
    if (t > uPos) break;
    float sc = 0.0;
    for (int k = 0; k < 32; k++) {
      int qi = qHeadBase + k;
      vec4 qv = texelFetch(uQTex, ivec2(qi & 255, qi >> 8), 0);
      vec4 kv = texelFetch(uKCacheTex, ivec2(kvXBase + k, t), 0);
      sc += dot(qv, kv);
    }
    sc *= uInvSqrtHead;
    float mNew = max(m, sc);
    float eOld = exp(m - mNew);
    float eNew = exp(sc - mNew);
    vec4 vv = texelFetch(uVCacheTex, ivec2(kvXBase + d4, t), 0);
    acc = acc * eOld + vv * eNew;
    sumExp = sumExp * eOld + eNew;
    m = mNew;
  }
  fragColor = acc / max(sumExp, 1e-12);
}
`;
}

/**
 * Backend WebGL2 GPGPU 100% Residente (0 stalls entre capas 0..27!):
 * Ejecuta RMSNorm -> QKV+Bias -> RoPE NeoX -> KV-Cache -> FlashAttention GQA ->
 * wo -> Residual -> RMSNorm -> SwiGLU FFN -> Residual -> OutputNorm -> lm_head
 * en UN SOLO flujo de comandos GPU sin readPixels intermedios!
 * - Prefill de N tokens: 0 readPixels en tokens 0..N-2, 1 solo readPixels al final!
 * - Generación: 1 solo readPixels por token (en vez de 84)!
 */
class PhasorWebGL2GpuBackend {
  constructor(engine, opts = {}) {
    this.engine = engine;
    this.ready = false;
    this.gpuName = 'Desconocida';
    this.vramMB = 0;
    this.activeVocab = opts.activeVocab || Math.min(32768, engine.arch.vocabSize);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 no disponible');
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('EXT_color_buffer_float no soportado');
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rawGpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    this.gpuName = String(rawGpu).replace(/^ANGLE \([^,]+,\s*/, '').replace(/\s*\(0x[^)]+\).*/, '').slice(0, 44);
    this.gl = gl;

    const vsSrc = '#version 300 es\nin vec2 p; void main(){ gl_Position=vec4(p,0.0,1.0); }';
    this.progMat  = this._linkProgram(vsSrc, emitWebGL2PhmMatVecShader());
    this.progSwi  = this._linkProgram(vsSrc, emitWebGL2SwiGluShader());
    this.progRms  = this._linkProgram(vsSrc, emitWebGL2RmsNormShader());
    this.progAdd  = this._linkProgram(vsSrc, emitWebGL2AddShader());
    this.progRope = this._linkProgram(vsSrc, emitWebGL2RopeShader());
    this.progCopy = this._linkProgram(vsSrc, emitWebGL2CopyCacheShader());
    this.progGqa  = this._linkProgram(vsSrc, emitWebGL2GqaAttentionShader());

    this.uMat = {
      q: gl.getUniformLocation(this.progMat, 'uQuantsTex'),
      s: gl.getUniformLocation(this.progMat, 'uScalesTex'),
      x: gl.getUniformLocation(this.progMat, 'uVecXTex'),
      bias: gl.getUniformLocation(this.progMat, 'uBiasTex'),
      hasBias: gl.getUniformLocation(this.progMat, 'uHasBias'),
      b: gl.getUniformLocation(this.progMat, 'uBlocksPerRow'),
      r: gl.getUniformLocation(this.progMat, 'uRows'),
      t: gl.getUniformLocation(this.progMat, 'uTilesX'),
      w: gl.getUniformLocation(this.progMat, 'uOutWidth')
    };
    this.uSwi  = { g: gl.getUniformLocation(this.progSwi, 'uGateTex'), u: gl.getUniformLocation(this.progSwi, 'uUpTex') };
    this.uRms  = {
      x: gl.getUniformLocation(this.progRms, 'uXTex'),
      w: gl.getUniformLocation(this.progRms, 'uWeightTex'),
      n: gl.getUniformLocation(this.progRms, 'uVec4Count'),
      d: gl.getUniformLocation(this.progRms, 'uDimF'),
      e: gl.getUniformLocation(this.progRms, 'uEps')
    };
    this.uAdd  = { a: gl.getUniformLocation(this.progAdd, 'uATex'), b: gl.getUniformLocation(this.progAdd, 'uBTex') };
    this.uRope = {
      inp: gl.getUniformLocation(this.progRope, 'uInTex'),
      pos: gl.getUniformLocation(this.progRope, 'uPos'),
      hv:  gl.getUniformLocation(this.progRope, 'uHeadVec4'),
      cw:  gl.getUniformLocation(this.progRope, 'uIsCacheWrite'),
      lx:  gl.getUniformLocation(this.progRope, 'uLayerOffsetX'),
      th:  gl.getUniformLocation(this.progRope, 'uRopeTheta')
    };
    this.uCopy = { inp: gl.getUniformLocation(this.progCopy, 'uInTex'), lx: gl.getUniformLocation(this.progCopy, 'uLayerOffsetX') };
    this.uGqa  = {
      q: gl.getUniformLocation(this.progGqa, 'uQTex'),
      kc: gl.getUniformLocation(this.progGqa, 'uKCacheTex'),
      vc: gl.getUniformLocation(this.progGqa, 'uVCacheTex'),
      pos: gl.getUniformLocation(this.progGqa, 'uPos'),
      lx: gl.getUniformLocation(this.progGqa, 'uLayerOffsetX'),
      hv: gl.getUniformLocation(this.progGqa, 'uHeadVec4'),
      km: gl.getUniformLocation(this.progGqa, 'uKvMul'),
      n:  gl.getUniformLocation(this.progGqa, 'uVec4Count'),
      isq: gl.getUniformLocation(this.progGqa, 'uInvSqrtHead')
    };

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const D = engine.arch.dim;
    const H = engine.arch.hiddenDim;
    const L = engine.arch.nLayers;
    const kvVec4 = (engine.arch.nKvHeads * engine.arch.headDim) / 4; // 64
    const xRowsD = Math.ceil((D / 4) / 256); // 2
    const xRowsH = Math.ceil((H / 4) / 256); // 9
    const lmRows = Math.ceil((this.activeVocab / 4) / 256); // 32

    this.kvVec4 = kvVec4;
    this.xUploadD = new Float32Array(256 * xRowsD * 4);
    this.outReadD = new Float32Array(256 * xRowsD * 4);
    this.outReadLm = new Float32Array(256 * lmRows * 4);

    // Ping-pong X + buffers de activación 100% en GPU (Zero-GC!)
    this.fboXA    = this._createFloatFbo(256, xRowsD);
    this.fboXB    = this._createFloatFbo(256, xRowsD);
    this.fboXb    = this._createFloatFbo(256, xRowsD);
    this.fboXb2   = this._createFloatFbo(256, xRowsD);
    this.fboQ     = this._createFloatFbo(256, xRowsD);
    this.fboQRope = this._createFloatFbo(256, xRowsD);
    this.fboK     = this._createFloatFbo(kvVec4, 1);
    this.fboV     = this._createFloatFbo(kvVec4, 1);
    this.fboGate  = this._createFloatFbo(256, xRowsH);
    this.fboUp    = this._createFloatFbo(256, xRowsH);
    this.fboSwi   = this._createFloatFbo(256, xRowsH);
    this.fboLm    = this._createFloatFbo(256, lmRows);

    // KV-Cache 100% residente en GPU: ancho = L * 64 (1792), alto = maxSeqLen (512) -> 14.7 MB c/u!
    this.fboKCache = this._createFloatFbo(L * kvVec4, engine.maxSeqLen);
    this.fboVCache = this._createFloatFbo(L * kvVec4, engine.maxSeqLen);
    this.vramMB += (2 * L * kvVec4 * engine.maxSeqLen * 16) / (1024 * 1024);

    this.dummyBiasTex = this._createFloatTex(1, 1);
    this.gpuLayers = [];
    this.gpuOutNorm = null;
    this.gpuLmHead = null;
  }

  _compile(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }

  _linkProgram(vs, fs) {
    const gl = this.gl;
    const p = gl.createProgram();
    gl.attachShader(p, this._compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, this._compile(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  _createFloatTex(w, h) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null);
    return tex;
  }

  _createFloatFbo(w, h) {
    const gl = this.gl;
    const tex = this._createFloatTex(w, h);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error('FBO WebGL2 incompleto');
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, tex, w, h };
  }

  _uploadVec1DTex(f32Arr) {
    if (!f32Arr) return null;
    const gl = this.gl;
    const vec4s = Math.ceil(f32Arr.length / 4);
    const w = Math.min(256, vec4s);
    const h = Math.ceil(vec4s / 256);
    const pad = new Float32Array(w * h * 4);
    pad.set(f32Arr, 0);
    const tex = this._createFloatTex(w, h);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.FLOAT, pad);
    return tex;
  }

  _uploadQ4Matrix(tensor, rowLimit = 0) {
    const gl = this.gl;
    const rows = (rowLimit > 0 && rowLimit < tensor.rows) ? rowLimit : tensor.rows;
    const blocks = tensor.blocksPerRow;
    const tilesX = Math.max(1, Math.min(rows, Math.floor(4096 / blocks)));
    const texW = blocks * tilesX;
    const texH = Math.ceil(rows / tilesX);
    const totalTexels = texW * texH;

    const activeBlocks = rows * blocks;
    let qU32;
    if (totalTexels === activeBlocks && (tensor.quantsU8.byteOffset & 3) === 0) {
      qU32 = new Uint32Array(tensor.quantsU8.buffer, tensor.quantsU8.byteOffset, totalTexels * 4);
    } else {
      const qPad = new Uint8Array(totalTexels * 16);
      qPad.set(tensor.quantsU8.subarray(0, activeBlocks * 16), 0);
      qU32 = new Uint32Array(qPad.buffer);
    }

    let sU16;
    if (totalTexels === activeBlocks) {
      sU16 = tensor.scalesU16.subarray(0, activeBlocks);
    } else {
      sU16 = new Uint16Array(totalTexels);
      sU16.set(tensor.scalesU16.subarray(0, activeBlocks), 0);
    }

    const texQ = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texQ);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32UI, texW, texH, 0, gl.RGBA_INTEGER, gl.UNSIGNED_INT, qU32);

    const texS = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texS);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, texW, texH, 0, gl.RED, gl.HALF_FLOAT, sU16);

    this.vramMB += (totalTexels * 18) / (1024 * 1024);
    return { texQ, texS, rows, blocks, tilesX };
  }

  async uploadAllWeights(onProgress) {
    const L = this.engine.layers.length;
    this.gpuLayers = new Array(L);
    for (let l = 0; l < L; l++) {
      const lay = this.engine.layers[l];
      this.gpuLayers[l] = {
        attnNorm: this._uploadVec1DTex(lay.attnNorm),
        ffnNorm:  this._uploadVec1DTex(lay.ffnNorm),
        wq: this._uploadQ4Matrix(lay.wq),
        wk: this._uploadQ4Matrix(lay.wk),
        wv: this._uploadQ4Matrix(lay.wv),
        wo: this._uploadQ4Matrix(lay.wo),
        bq: this._uploadVec1DTex(lay.bq),
        bk: this._uploadVec1DTex(lay.bk),
        bv: this._uploadVec1DTex(lay.bv),
        wGate: this._uploadQ4Matrix(lay.wGate),
        wUp:   this._uploadQ4Matrix(lay.wUp),
        wDown: this._uploadQ4Matrix(lay.wDown)
      };
      if (onProgress && ((l & 3) === 3 || l === L - 1)) {
        onProgress((l + 1) / (L + 1), l + 1, L);
        await new Promise(r => setTimeout(r, 0));
      }
    }
    this.gpuOutNorm = this._uploadVec1DTex(this.engine.outputNorm);
    this.gpuLmHead = this._uploadQ4Matrix(this.engine.outputWeight, this.activeVocab);
    if (onProgress) onProgress(1.0, L, L);
    this.gl.finish();
    this.ready = true;
  }

  _drawMatVec(gpuMat, vecTex, dstFbo, biasTex = null) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dstFbo.fbo);
    gl.viewport(0, 0, dstFbo.w, dstFbo.h);
    gl.useProgram(this.progMat);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gpuMat.texQ);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gpuMat.texS);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, vecTex);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, biasTex || this.dummyBiasTex);
    gl.uniform1i(this.uMat.q, 0);
    gl.uniform1i(this.uMat.s, 1);
    gl.uniform1i(this.uMat.x, 2);
    gl.uniform1i(this.uMat.bias, 3);
    gl.uniform1i(this.uMat.hasBias, biasTex ? 1 : 0);
    gl.uniform1i(this.uMat.b, gpuMat.blocks);
    gl.uniform1i(this.uMat.r, gpuMat.rows);
    gl.uniform1i(this.uMat.t, gpuMat.tilesX);
    gl.uniform1i(this.uMat.w, dstFbo.w);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  _drawRmsNorm(xTex, wTex, dstFbo) {
    const gl = this.gl;
    const D = this.engine.arch.dim;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dstFbo.fbo);
    gl.viewport(0, 0, dstFbo.w, dstFbo.h);
    gl.useProgram(this.progRms);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, xTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, wTex);
    gl.uniform1i(this.uRms.x, 0);
    gl.uniform1i(this.uRms.w, 1);
    gl.uniform1i(this.uRms.n, D >> 2);
    gl.uniform1f(this.uRms.d, D);
    gl.uniform1f(this.uRms.e, this.engine.arch.rmsEps);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  _drawAdd(aTex, bTex, dstFbo) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dstFbo.fbo);
    gl.viewport(0, 0, dstFbo.w, dstFbo.h);
    gl.useProgram(this.progAdd);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, aTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bTex);
    gl.uniform1i(this.uAdd.a, 0);
    gl.uniform1i(this.uAdd.b, 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /**
   * Ejecuta TODAS las 28 capas del Transformer 100% EN GPU SIN NINGÚN readPixels INTERMEDIO!
   * - Si computeLogits === false (prefill): 0 readPixels! (encola directo en la GPU!)
   * - Si computeLogits === true: 1 solo readPixels al final de la capa 28!
   */
  forwardTokenFullGpu(xInitF32, pos, computeLogits, logitsDst) {
    const gl = this.gl;
    const arch = this.engine.arch;
    const L = arch.nLayers;
    const headVec4 = arch.headDim >> 2;
    const kvMul = arch.nHeads / arch.nKvHeads;
    const invSqrtHead = 1.0 / Math.sqrt(arch.headDim);

    // 1. Subir embedding inicial x (6 KB) a fboXA
    this.xUploadD.set(xInitF32, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fboXA.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.fboXA.w, this.fboXA.h, gl.RGBA, gl.FLOAT, this.xUploadD);

    let curX = this.fboXA;
    let nxtX = this.fboXB;

    // 2. Bucle de 28 capas 100% residente en GPU (0 readPixels!)
    for (let l = 0; l < L; l++) {
      const g = this.gpuLayers[l];
      const lx = l * this.kvVec4;

      // Attn RMSNorm -> fboXb
      this._drawRmsNorm(curX.tex, g.attnNorm, this.fboXb);

      // Q, K, V + Biases Qwen2
      this._drawMatVec(g.wq, this.fboXb.tex, this.fboQ, g.bq);
      this._drawMatVec(g.wk, this.fboXb.tex, this.fboK, g.bk);
      this._drawMatVec(g.wv, this.fboXb.tex, this.fboV, g.bv);

      // RoPE NeoX sobre Q -> fboQRope
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboQRope.fbo);
      gl.viewport(0, 0, this.fboQRope.w, this.fboQRope.h);
      gl.useProgram(this.progRope);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fboQ.tex);
      gl.uniform1i(this.uRope.inp, 0);
      gl.uniform1i(this.uRope.pos, pos);
      gl.uniform1i(this.uRope.hv, headVec4);
      gl.uniform1i(this.uRope.cw, 0);
      gl.uniform1i(this.uRope.lx, 0);
      gl.uniform1f(this.uRope.th, arch.ropeTheta);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // RoPE NeoX sobre K -> directo a fboKCache en (lx..lx+63, pos)
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboKCache.fbo);
      gl.viewport(lx, pos, this.kvVec4, 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fboK.tex);
      gl.uniform1i(this.uRope.cw, 1);
      gl.uniform1i(this.uRope.lx, lx);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // Copiar V -> directo a fboVCache en (lx..lx+63, pos)
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboVCache.fbo);
      gl.viewport(lx, pos, this.kvVec4, 1);
      gl.useProgram(this.progCopy);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fboV.tex);
      gl.uniform1i(this.uCopy.inp, 0);
      gl.uniform1i(this.uCopy.lx, lx);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // FlashAttention GQA Online Softmax -> fboXb
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboXb.fbo);
      gl.viewport(0, 0, this.fboXb.w, this.fboXb.h);
      gl.useProgram(this.progGqa);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fboQRope.tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fboKCache.tex);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.fboVCache.tex);
      gl.uniform1i(this.uGqa.q, 0);
      gl.uniform1i(this.uGqa.kc, 1);
      gl.uniform1i(this.uGqa.vc, 2);
      gl.uniform1i(this.uGqa.pos, pos);
      gl.uniform1i(this.uGqa.lx, lx);
      gl.uniform1i(this.uGqa.hv, headVec4);
      gl.uniform1i(this.uGqa.km, kvMul);
      gl.uniform1i(this.uGqa.n, arch.dim >> 2);
      gl.uniform1f(this.uGqa.isq, invSqrtHead);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // wo + Residual -> nxtX = curX + wo(xb)
      this._drawMatVec(g.wo, this.fboXb.tex, this.fboXb2, null);
      this._drawAdd(curX.tex, this.fboXb2.tex, nxtX);
      let tmp = curX; curX = nxtX; nxtX = tmp;

      // FFN RMSNorm + SwiGLU (wGate + wUp + SiLU + wDown) + Residual -> nxtX
      this._drawRmsNorm(curX.tex, g.ffnNorm, this.fboXb);
      this._drawMatVec(g.wGate, this.fboXb.tex, this.fboGate, null);
      this._drawMatVec(g.wUp,   this.fboXb.tex, this.fboUp, null);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboSwi.fbo);
      gl.viewport(0, 0, this.fboSwi.w, this.fboSwi.h);
      gl.useProgram(this.progSwi);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fboGate.tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fboUp.tex);
      gl.uniform1i(this.uSwi.g, 0);
      gl.uniform1i(this.uSwi.u, 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      this._drawMatVec(g.wDown, this.fboSwi.tex, this.fboXb2, null);
      this._drawAdd(curX.tex, this.fboXb2.tex, nxtX);
      tmp = curX; curX = nxtX; nxtX = tmp;
    }

    if (!computeLogits) {
      gl.flush(); // Enviar comandos al GPU sin frenar el CPU!
      return;
    }

    // 3. Output RMSNorm + lm_head (Top 32k) -> 1 ÚNICO readPixels por token!
    this._drawRmsNorm(curX.tex, this.gpuOutNorm, this.fboXb);
    this._drawMatVec(this.gpuLmHead, this.fboXb.tex, this.fboLm, null);
    gl.readPixels(0, 0, this.fboLm.w, this.fboLm.h, gl.RGBA, gl.FLOAT, this.outReadLm);
    logitsDst.set(this.outReadLm.subarray(0, this.activeVocab), 0);

    // Leer también fboXb (6 KB, sin stall porque la GPU ya sincronizó arriba) para puntuar <|im_end|>
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboXb.fbo);
    gl.readPixels(0, 0, this.fboXb.w, this.fboXb.h, gl.RGBA, gl.FLOAT, this.outReadD);
    this.engine.xb.set(this.outReadD.subarray(0, arch.dim), 0);
  }

  // Autoprueba de paridad COMPLETA de las 28 capas GPU vs 28 capas CPU en token 0!
  verifyParityAgainstCpu() {
    const savedGpu = this.engine.gpu;
    this.engine.gpu = null;
    this.engine.activeVocabLimit = this.activeVocab;
    this.engine.forwardToken(this.engine.arch.imStartId, 0, true);
    const cpuLogits = new Float32Array(this.activeVocab);
    cpuLogits.set(this.engine.logits.subarray(0, this.activeVocab));

    this.engine._dequantTokenEmbedding(this.engine.arch.imStartId, this.engine.x);
    const gpuLogits = new Float32Array(this.activeVocab);
    this.forwardTokenFullGpu(this.engine.x, 0, true, gpuLogits);
    this.engine.gpu = savedGpu;

    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < this.activeVocab; i++) {
      dot += cpuLogits[i] * gpuLogits[i];
      na += cpuLogits[i] * cpuLogits[i];
      nb += gpuLogits[i] * gpuLogits[i];
    }
    return dot / (Math.sqrt(na * nb) + 1e-12);
  }
}

// ---- Tokenizador BPE Byte-Level Exacto para Modelos .PHM (Qwen2) ----
class PhasorBpeTokenizer {
  constructor(tokens, merges, arch) {
    this.tokens = tokens;
    this.arch = arch;
    this.tokenToId = new Map();
    for (let i = 0; i < tokens.length; i++) {
      this.tokenToId.set(tokens[i], i);
    }
    this.mergeRanks = new Map();
    for (let i = 0; i < merges.length; i++) {
      this.mergeRanks.set(merges[i], i);
    }
    this.specialMap = new Map();
    for (const sp of ['<|im_start|>', '<|im_end|>', '<|endoftext|>']) {
      const id = this.tokenToId.get(sp);
      if (id !== undefined) this.specialMap.set(sp, id);
    }
    this._enc = new TextEncoder();
    this._dec = new TextDecoder('utf-8', { fatal: false });
    this._preRe = /(?:'s|'t|'re|'ve|'m|'ll|'d)|[^\r\n\p{L}\p{N}]?\p{L}+|\p{N}| ?[^\s\p{L}\p{N}]+[\r\n]*|\s*[\r\n]+|\s+(?!\S)|\s+/gu;
  }

  _bpeWord(wordStr) {
    const bytes = this._enc.encode(wordStr);
    const syms = new Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) syms[i] = GPT2_B2C[bytes[i]];

    while (syms.length > 1) {
      let bestRank = 0x7FFFFFFF;
      let bestIdx = -1;
      for (let i = 0; i < syms.length - 1; i++) {
        const r = this.mergeRanks.get(syms[i] + ' ' + syms[i + 1]);
        if (r !== undefined && r < bestRank) {
          bestRank = r;
          bestIdx = i;
        }
      }
      if (bestIdx === -1) break;
      syms[bestIdx] = syms[bestIdx] + syms[bestIdx + 1];
      syms.splice(bestIdx + 1, 1);
    }

    const ids = [];
    for (let i = 0; i < syms.length; i++) {
      const id = this.tokenToId.get(syms[i]);
      if (id !== undefined) {
        ids.push(id);
      } else {
        for (let c = 0; c < syms[i].length; c++) {
          const bid = this.tokenToId.get(syms[i][c]);
          if (bid !== undefined) ids.push(bid);
        }
      }
    }
    return ids;
  }

  encode(text) {
    const out = [];
    const parts = String(text || '').split(/(<\|im_start\|>|<\|im_end\|>|<\|endoftext\|>)/g);
    for (const part of parts) {
      if (!part) continue;
      const spId = this.specialMap.get(part);
      if (spId !== undefined) {
        out.push(spId);
        continue;
      }
      const chunks = part.match(this._preRe);
      if (!chunks) continue;
      for (let i = 0; i < chunks.length; i++) {
        const wIds = this._bpeWord(chunks[i]);
        for (let j = 0; j < wIds.length; j++) out.push(wIds[j]);
      }
    }
    return out;
  }

  decode(ids) {
    const byteList = [];
    for (let i = 0; i < ids.length; i++) {
      const tk = this.tokens[ids[i]];
      if (!tk || (tk.startsWith('<|') && tk.endsWith('|>'))) continue;
      for (let c = 0; c < tk.length; c++) {
        const b = GPT2_C2B.get(tk[c]);
        if (b !== undefined) byteList.push(b);
      }
    }
    return this._dec.decode(new Uint8Array(byteList));
  }
}

// ---- Constructor Zero-Copy de WebAssembly.Memory con .PHM cargado In-Place ----
function parsePhmInWasmMemory(wasmMemory, phmByteLength) {
  const ab = wasmMemory.buffer;
  const u8 = new Uint8Array(ab);
  const dv = new DataView(ab);
  const magic = String.fromCharCode(
    u8[PHM_WASM_BASE], u8[PHM_WASM_BASE + 1], u8[PHM_WASM_BASE + 2], u8[PHM_WASM_BASE + 3]
  );
  if (magic !== 'PHM1') {
    throw new Error(`Formato .phm inválido (magic=${magic})`);
  }
  const headerLen = dv.getUint32(PHM_WASM_BASE + 4, true);
  // Usar .slice() (copia no compartida) para cumplir la spec WHATWG TextDecoder con SharedArrayBuffer en navegadores
  const headerStr = new TextDecoder('utf-8').decode(
    u8.slice(PHM_WASM_BASE + 8, PHM_WASM_BASE + 8 + headerLen)
  );
  const header = JSON.parse(headerStr);
  const dataStart = PHM_WASM_BASE + Math.ceil((8 + headerLen) / 16) * 16;

  const tensorMap = new Map();
  for (const t of header.tensors) {
    if (t.kind === 'f32') {
      const f32 = new Float32Array(ab, dataStart + t.dataOffset, t.cols * t.rows);
      tensorMap.set(t.name, { name: t.name, kind: 'f32', rows: t.rows, cols: t.cols, f32 });
    } else {
      const scalesWasmOff = dataStart + t.scalesOffset;
      const quantsWasmOff = dataStart + t.quantsOffset;
      const scalesU16 = new Uint16Array(ab, scalesWasmOff, t.rows * t.blocksPerRow);
      const quantsU8 = new Uint8Array(ab, quantsWasmOff, t.quantsBytes);
      tensorMap.set(t.name, {
        name: t.name, kind: 'q4_0_soa', rows: t.rows, cols: t.cols,
        blocksPerRow: t.blocksPerRow,
        scalesWasmOff, quantsWasmOff, scalesU16, quantsU8
      });
    }
  }

  let embeddedPhlBytes = null;
  if (header.embeddedPhl && header.embeddedPhl.byteLength > 0) {
    const phlOff = dataStart + header.embeddedPhl.dataOffset;
    embeddedPhlBytes = u8.slice(phlOff, phlOff + header.embeddedPhl.byteLength);
  }
  let embeddedPhbBytes = null;
  if (header.embeddedPhb && header.embeddedPhb.byteLength > 0) {
    const phbOff = dataStart + header.embeddedPhb.dataOffset;
    embeddedPhbBytes = u8.slice(phbOff, phbOff + header.embeddedPhb.byteLength);
  }

  return { header, tensorMap, wasmMemory, byteLength: phmByteLength, embeddedPhlBytes, embeddedPhbBytes };
}

/**
 * Carga un archivo .PHM desde disco (Node.js) DIRECTAMENTE en una única WebAssembly.Memory
 * (0 duplicación de RAM, 0 copias durante inferencia!).
 */
function loadPhmFileNode(phmPath, opts = {}) {
  const fd = fs.openSync(phmPath, 'r');
  const size = fs.fstatSync(fd).size;
  const pages = Math.ceil((PHM_WASM_BASE + size) / 65536);
  const preferShared = opts.preferShared === true; // Opt-in en Node para compatibilidad estricta con exp12/13 y activar en MT!
  const memInfo = createAdaptiveWasmMemory(pages, 32768, preferShared);
  const wasmMemory = memInfo.wasmMemory;
  const u8 = new Uint8Array(wasmMemory.buffer);

  const CHUNK = 64 * 1024 * 1024;
  let pos = 0;
  while (pos < size) {
    const toRead = Math.min(CHUNK, size - pos);
    const read = fs.readSync(fd, u8, PHM_WASM_BASE + pos, toRead, pos);
    if (read <= 0) break;
    pos += read;
  }
  fs.closeSync(fd);
  const parsed = parsePhmInWasmMemory(wasmMemory, size);
  parsed.isSharedMemory = memInfo.isShared;
  return parsed;
}

/**
 * Carga un File/Blob de navegador (en file:// o localhost COOP/COEP!) directamente en
 * WebAssembly.Memory adaptativa (compartida si hay multi-hilo, normal si es 1-core o file://).
 */
async function loadPhmBlobBrowser(blob, onProgress, opts = {}) {
  const size = blob.size;
  const pages = Math.ceil((PHM_WASM_BASE + size) / 65536);
  const memInfo = createAdaptiveWasmMemory(pages, 32768, opts.preferShared !== false);
  const wasmMemory = memInfo.wasmMemory;
  const u8 = new Uint8Array(wasmMemory.buffer);

  const CHUNK = 32 * 1024 * 1024;
  let pos = 0;
  while (pos < size) {
    const slice = blob.slice(pos, Math.min(size, pos + CHUNK));
    const buf = await slice.arrayBuffer();
    u8.set(new Uint8Array(buf), PHM_WASM_BASE + pos);
    pos += buf.byteLength;
    if (onProgress) onProgress(Math.min(1, pos / size), pos, size);
  }
  const parsed = parsePhmInWasmMemory(wasmMemory, size);
  parsed.isSharedMemory = memInfo.isShared;
  return parsed;
}

// ---- Motor Transformer Completo Zero-Copy + Zero-GC (Qwen2 sobre .PHM) ----
class PhasorTransformerEngine {
  constructor(parsedPhm, opts = {}) {
    this.header = parsedPhm.header;
    this.arch = parsedPhm.header.arch;
    this.tensors = parsedPhm.tensorMap;
    this.wasmMemory = parsedPhm.wasmMemory;
    this.maxSeqLen = opts.maxSeqLen || 512;

    this.tokenizer = new PhasorBpeTokenizer(
      parsedPhm.header.tokenizer.tokens,
      parsedPhm.header.tokenizer.merges,
      this.arch
    );

    // Instanciar kernel binario WASM SIMD 128-bit sobre la MISMA WebAssembly.Memory (compartida o 1-hilo)!
    this.isSharedMemory = typeof SharedArrayBuffer !== 'undefined' && (this.wasmMemory.buffer instanceof SharedArrayBuffer);
    this.wasmBytes = buildPhmQ4SimdWasmBytes(this.isSharedMemory);
    const mod = new WebAssembly.Module(this.wasmBytes);
    const inst = new WebAssembly.Instance(mod, { env: { mem: this.wasmMemory } });
    this.matvecSimd = inst.exports.matvec_q4_simd;
    this.mtPool = null;
    this.mtThreads = 1;
    this.hardwareProfile = detectAdaptiveHardwareProfile({ forceThreads: this.isSharedMemory ? undefined : 1 });

    // Arena scratch fija en el primer 1 MB [0..PHM_WASM_BASE) (Zero-GC!)
    this.OFF_LUT     = 0;        // 256 KB (65536 * f32)
    this.OFF_QX      = 262144;   // 32 KB  (hasta 16384 int16 para VPMADDWD)
    this.OFF_XSCALES = 294912;   // 4 KB   (f32 escalas por bloque de 32)
    this.OFF_OUT     = 299008;   // 640 KB (hasta 163,840 logits f32!)

    const ab = this.wasmMemory.buffer;
    this.memI16 = new Int16Array(ab);
    this.memF32 = new Float32Array(ab);
    this.lutF32 = new Float32Array(ab, this.OFF_LUT, 65536);
    this.outF32 = new Float32Array(ab, this.OFF_OUT, 163840);
    for (let h = 0; h < 65536; h++) this.lutF32[h] = fp16ToF32(h);

    const D = this.arch.dim;
    const H = this.arch.hiddenDim;
    const L = this.arch.nLayers;
    const nHeads = this.arch.nHeads;
    const nKv = this.arch.nKvHeads;
    const headDim = this.arch.headDim;
    const kvDim = nKv * headDim;
    const V = this.arch.vocabSize;

    this.tokenEmbd = this.tensors.get('token_embd.weight');
    this.outputNorm = this.tensors.get('output_norm.weight').f32;
    this.outputWeight = this.tensors.get('output.weight') || this.tokenEmbd;

    this.layers = new Array(L);
    for (let l = 0; l < L; l++) {
      const p = `blk.${l}.`;
      this.layers[l] = {
        attnNorm: this.tensors.get(p + 'attn_norm.weight').f32,
        wq: this.tensors.get(p + 'attn_q.weight'),
        wk: this.tensors.get(p + 'attn_k.weight'),
        wv: this.tensors.get(p + 'attn_v.weight'),
        wo: this.tensors.get(p + 'attn_output.weight'),
        bq: this.tensors.get(p + 'attn_q.bias') ? this.tensors.get(p + 'attn_q.bias').f32 : null,
        bk: this.tensors.get(p + 'attn_k.bias') ? this.tensors.get(p + 'attn_k.bias').f32 : null,
        bv: this.tensors.get(p + 'attn_v.bias') ? this.tensors.get(p + 'attn_v.bias').f32 : null,
        ffnNorm: this.tensors.get(p + 'ffn_norm.weight').f32,
        wGate: this.tensors.get(p + 'ffn_gate.weight'),
        wUp: this.tensors.get(p + 'ffn_up.weight'),
        wDown: this.tensors.get(p + 'ffn_down.weight')
      };
    }

    // Buffers de activación y sampling preasignados (0 B Heap/token!)
    this.x = new Float32Array(D);
    this.xb = new Float32Array(D);
    this.xb2 = new Float32Array(D);
    this.q = new Float32Array(D);
    this.k = new Float32Array(kvDim);
    this.v = new Float32Array(kvDim);
    this.att = new Float32Array(this.maxSeqLen);
    this.hb = new Float32Array(H);
    this.hb2 = new Float32Array(H);
    this.logits = new Float32Array(V);
    this.topIds = new Int32Array(32);
    this.topVals = new Float32Array(32);

    this.kCache = new Float32Array(L * this.maxSeqLen * kvDim);
    this.vCache = new Float32Array(L * this.maxSeqLen * kvDim);

    const half = headDim >> 1;
    this.ropeCos = new Float32Array(this.maxSeqLen * half);
    this.ropeSin = new Float32Array(this.maxSeqLen * half);
    const invFreq = new Float64Array(half);
    for (let i = 0; i < half; i++) {
      invFreq[i] = 1.0 / Math.pow(this.arch.ropeTheta, (2 * i) / headDim);
    }
    for (let pos = 0; pos < this.maxSeqLen; pos++) {
      const base = pos * half;
      for (let i = 0; i < half; i++) {
        const ang = pos * invFreq[i];
        this.ropeCos[base + i] = Math.cos(ang);
        this.ropeSin[base + i] = Math.sin(ang);
      }
    }

    this.pos = 0;
    this.cachedTokenIds = [];
    this.gpu = null; // Instancia opcional de PhasorWebGL2GpuBackend (20.9 GB/s en Radeon!)
    this.loraAdapter = null; // Adaptador Soberano Phasor-LoRA (.PHL) Zero-GC
    if (parsedPhm.embeddedPhlBytes) {
      const PhlCls = (typeof PhasorLoraAdapterZeroGC === 'function')
        ? PhasorLoraAdapterZeroGC
        : (typeof _phlDistiller !== 'undefined' && _phlDistiller ? _phlDistiller.PhasorLoraAdapterZeroGC : null);
      if (PhlCls) {
        this.attachLoraAdapter(PhlCls.importPhlBinary(parsedPhm.embeddedPhlBytes));
      }
    }
  }

  attachLoraAdapter(adapter) {
    if (adapter && adapter.dim !== this.arch.dim) {
      throw new Error(`Adaptador .PHL incompatible: dim=${adapter.dim}, modelo=${this.arch.dim}`);
    }
    this.loraAdapter = adapter || null;
  }

  detachLoraAdapter() {
    this.loraAdapter = null;
  }

  resetCache() {
    this.pos = 0;
    this.cachedTokenIds.length = 0;
  }

  /**
   * Calcula el prefijo común más largo con el KV-Cache ya calculado en memoria
   * para NO recalcular el system prompt ni los turnos anteriores (Prefill 10x más rápido!).
   */
  commonPrefixLength(newIds) {
    const prev = this.cachedTokenIds;
    const limit = Math.min(prev.length, newIds.length - 1); // siempre evaluar al menos el último token
    let i = 0;
    while (i < limit && prev[i] === newIds[i]) i++;
    return i;
  }

  _quantizeInputZeroGC(xF32, cols) {
    const nBlocks = cols >> 5;
    const qxBaseI16 = this.OFF_QX >> 1;
    const xScBase = this.OFF_XSCALES >> 2;
    const memI16 = this.memI16;
    const memF32 = this.memF32;

    for (let b = 0; b < nBlocks; b++) {
      const off = b << 5;
      let amax = 0;
      for (let i = 0; i < 32; i++) {
        const a = Math.abs(xF32[off + i]);
        if (a > amax) amax = a;
      }
      const scale = amax / 127.0;
      const inv = scale > 1e-12 ? (1.0 / scale) : 0.0;
      memF32[xScBase + b] = scale;
      const dst = qxBaseI16 + off;
      for (let i = 0; i < 32; i++) {
        const v = xF32[off + i] * inv;
        let q = v >= 0 ? ((v + 0.5) | 0) : ((v - 0.5) | 0);
        if (q > 127) q = 127; else if (q < -127) q = -127;
        memI16[dst + i] = q;
      }
    }
  }

  /**
   * Activa el pool dinámico multi-hilo WASM SIMD según los núcleos físicos reales.
   * En 1-core o `file://` degrada sin errores a 1 hilo (0 Workers).
   */
  async initMultiThread(opts = {}) {
    if (!this.isSharedMemory) {
      this.mtThreads = 1;
      return 1;
    }
    this.destroyMultiThread();
    this.mtPool = new PhasorAdaptiveThreadPool(this.wasmMemory, this.wasmBytes, opts);
    this.mtThreads = await this.mtPool.init();
    this.hardwareProfile = this.mtPool.profile;
    return this.mtThreads;
  }

  destroyMultiThread() {
    if (this.mtPool) {
      this.mtPool.destroy();
      this.mtPool = null;
    }
    this.mtThreads = 1;
  }

  // Zero-Copy In-Place MatVec (0 memcpy de pesos, 0 subarray, 0 B Heap! Escala 1..32 núcleos)
  _matvecQ4InPlace(tensor, xF32, dstF32, skipQuantize = false, rowLimit = 0) {
    if (!skipQuantize) this._quantizeInputZeroGC(xF32, tensor.cols);
    const rows = (rowLimit > 0 && rowLimit < tensor.rows) ? rowLimit : tensor.rows;
    if (this.mtPool && this.mtPool.activeThreads > 1 && rows >= this.mtPool.minRowsForMt) {
      this.mtPool.dispatchMatVecZeroGC(
        rows, tensor.blocksPerRow,
        tensor.scalesWasmOff, tensor.quantsWasmOff,
        this.OFF_QX, this.OFF_XSCALES,
        this.OFF_LUT, this.OFF_OUT,
        this.matvecSimd
      );
    } else {
      this.matvecSimd(
        rows, tensor.blocksPerRow,
        tensor.scalesWasmOff, tensor.quantsWasmOff,
        this.OFF_QX, this.OFF_XSCALES,
        this.OFF_LUT, this.OFF_OUT
      );
    }
    const out = this.outF32;
    for (let i = 0; i < rows; i++) dstF32[i] = out[i];
  }

  _evalSingleRowQ4(tensor, rowIdx) {
    const nBlocks = tensor.blocksPerRow;
    const scOff = tensor.scalesWasmOff + (rowIdx * nBlocks << 1);
    const qOff = tensor.quantsWasmOff + (rowIdx * nBlocks << 4);
    this.matvecSimd(1, nBlocks, scOff, qOff, this.OFF_QX, this.OFF_XSCALES, this.OFF_LUT, this.OFF_OUT);
    return this.outF32[0];
  }

  _dequantTokenEmbedding(tokenId, outF32) {
    const emb = this.tokenEmbd;
    const nBlocks = emb.blocksPerRow;
    const sBase = tokenId * nBlocks;
    const qBase = sBase << 4;
    const scales = emb.scalesU16;
    const quants = emb.quantsU8;
    const lut = this.lutF32;

    for (let b = 0; b < nBlocks; b++) {
      const sc = lut[scales[sBase + b]];
      const qb = qBase + (b << 4);
      const ob = b << 5;
      for (let i = 0; i < 16; i++) {
        const byte = quants[qb + i];
        outF32[ob + i] = ((byte & 0x0F) - 8) * sc;
        outF32[ob + i + 16] = ((byte >> 4) - 8) * sc;
      }
    }
  }

  _rmsNorm(out, inp, w, n) {
    let ss = 0.0;
    for (let i = 0; i < n; i++) {
      const v = inp[i];
      ss += v * v;
    }
    const inv = 1.0 / Math.sqrt(ss / n + this.arch.rmsEps);
    for (let i = 0; i < n; i++) out[i] = inp[i] * inv * w[i];
  }

  _applyRopeNeoX(vec, nHeads, headDim, pos) {
    const half = headDim >> 1;
    const rBase = pos * half;
    const cos = this.ropeCos;
    const sin = this.ropeSin;
    for (let h = 0; h < nHeads; h++) {
      const hOff = h * headDim;
      for (let i = 0; i < half; i++) {
        const x0 = vec[hOff + i];
        const x1 = vec[hOff + i + half];
        const c = cos[rBase + i];
        const s = sin[rBase + i];
        vec[hOff + i] = x0 * c - x1 * s;
        vec[hOff + i + half] = x0 * s + x1 * c;
      }
    }
  }

  forwardToken(tokenId, pos, computeLogits = true) {
    const D = this.arch.dim;
    const H = this.arch.hiddenDim;
    const L = this.arch.nLayers;
    const nHeads = this.arch.nHeads;
    const nKv = this.arch.nKvHeads;
    const headDim = this.arch.headDim;
    const kvDim = nKv * headDim;
    const kvMul = nHeads / nKv;
    const invSqrtHead = 1.0 / Math.sqrt(headDim);

    const x = this.x, xb = this.xb, xb2 = this.xb2;
    const q = this.q, k = this.k, v = this.v;
    const hb = this.hb, hb2 = this.hb2, att = this.att;

    this._dequantTokenEmbedding(tokenId, x);

    // RUTA ULTRA-RÁPIDA 100% RESIDENTE EN GPU WEBGL2 (0 readPixels entre capas 0..27!)
    if (this.gpu && this.gpu.ready) {
      if (computeLogits) this.logits.fill(-1e9);
      this.gpu.forwardTokenFullGpu(x, pos, computeLogits, this.logits);
      if (!computeLogits) return -1;
      this._quantizeInputZeroGC(this.xb, D);
      if (this.arch.imEndId >= this.gpu.activeVocab) this.logits[this.arch.imEndId] = this._evalSingleRowQ4(this.outputWeight, this.arch.imEndId);
      if (this.arch.eosId >= this.gpu.activeVocab) this.logits[this.arch.eosId] = this._evalSingleRowQ4(this.outputWeight, this.arch.eosId);
      return this._argmaxLogits();
    }

    for (let l = 0; l < L; l++) {
      const lay = this.layers[l];

      this._rmsNorm(xb, x, lay.attnNorm, D);

      this._matvecQ4InPlace(lay.wq, xb, q, false);
      this._matvecQ4InPlace(lay.wk, xb, k, true);
      this._matvecQ4InPlace(lay.wv, xb, v, true);
      if (lay.bq) for (let i = 0; i < D; i++) q[i] += lay.bq[i];
      if (lay.bk) for (let i = 0; i < kvDim; i++) k[i] += lay.bk[i];
      if (lay.bv) for (let i = 0; i < kvDim; i++) v[i] += lay.bv[i];

      this._applyRopeNeoX(q, nHeads, headDim, pos);
      this._applyRopeNeoX(k, nKv, headDim, pos);

      const layerCacheBase = l * this.maxSeqLen * kvDim;
      const kvPosOff = layerCacheBase + pos * kvDim;
      for (let i = 0; i < kvDim; i++) {
        this.kCache[kvPosOff + i] = k[i];
        this.vCache[kvPosOff + i] = v[i];
      }

      for (let h = 0; h < nHeads; h++) {
        const qOff = h * headDim;
        const kvHead = (h / kvMul) | 0;
        const kvHeadOff = kvHead * headDim;

        let maxScore = -1e30;
        for (let t = 0; t <= pos; t++) {
          const kOff = layerCacheBase + t * kvDim + kvHeadOff;
          let dot = 0.0;
          for (let i = 0; i < headDim; i++) {
            dot += q[qOff + i] * this.kCache[kOff + i];
          }
          dot *= invSqrtHead;
          att[t] = dot;
          if (dot > maxScore) maxScore = dot;
        }

        let sumExp = 0.0;
        for (let t = 0; t <= pos; t++) {
          const e = Math.exp(att[t] - maxScore);
          att[t] = e;
          sumExp += e;
        }
        const invSum = 1.0 / sumExp;
        for (let t = 0; t <= pos; t++) att[t] *= invSum;

        for (let i = 0; i < headDim; i++) {
          let acc = 0.0;
          for (let t = 0; t <= pos; t++) {
            acc += att[t] * this.vCache[layerCacheBase + t * kvDim + kvHeadOff + i];
          }
          xb[qOff + i] = acc;
        }
      }

      this._matvecQ4InPlace(lay.wo, xb, xb2, false);
      for (let i = 0; i < D; i++) x[i] += xb2[i];

      this._rmsNorm(xb, x, lay.ffnNorm, D);
      this._matvecQ4InPlace(lay.wGate, xb, hb, false);
      this._matvecQ4InPlace(lay.wUp, xb, hb2, true);
      for (let i = 0; i < H; i++) {
        const g = hb[i];
        hb[i] = (g / (1.0 + Math.exp(-g))) * hb2[i];
      }
      this._matvecQ4InPlace(lay.wDown, hb, xb2, false);
      for (let i = 0; i < D; i++) x[i] += xb2[i];
    }

    if (!computeLogits) return -1;

    this._rmsNorm(xb, x, this.outputNorm, D);
    const activeV = (this.activeVocabLimit > 0 && this.activeVocabLimit < this.outputWeight.rows)
      ? this.activeVocabLimit : this.outputWeight.rows;
    if (activeV < this.outputWeight.rows) {
      this.logits.fill(-1e9);
      this._matvecQ4InPlace(this.outputWeight, xb, this.logits, false, activeV);
      if (this.arch.imEndId >= activeV) this.logits[this.arch.imEndId] = this._evalSingleRowQ4(this.outputWeight, this.arch.imEndId);
      if (this.arch.eosId >= activeV) this.logits[this.arch.eosId] = this._evalSingleRowQ4(this.outputWeight, this.arch.eosId);
    } else {
      this._matvecQ4InPlace(this.outputWeight, xb, this.logits, false);
    }
    if (this.loraAdapter) {
      this.loraAdapter.applyLogitDeltaZeroGC(xb, this.logits);
    }
    return this._argmaxLogits();
  }

  _argmaxLogits() {
    const logits = this.logits;
    let bestId = 0;
    let bestVal = logits[0];
    for (let i = 1; i < logits.length; i++) {
      if (logits[i] > bestVal) {
        bestVal = logits[i];
        bestId = i;
      }
    }
    return bestId;
  }

  sampleNextToken(temperature = 0.0, recentIds = null, repeatPenalty = 1.1) {
    const logits = this.logits;
    if (recentIds && repeatPenalty > 1.0) {
      for (let i = 0; i < recentIds.length; i++) {
        const id = recentIds[i];
        if (logits[id] > 0) logits[id] /= repeatPenalty;
        else logits[id] *= repeatPenalty;
      }
    }
    if (temperature <= 0.05) return this._argmaxLogits();

    const K = 32;
    const topIds = this.topIds;
    const topVals = this.topVals;
    topVals.fill(-1e30);
    for (let i = 0; i < logits.length; i++) {
      const v = logits[i];
      if (v > topVals[K - 1]) {
        let j = K - 1;
        while (j > 0 && v > topVals[j - 1]) {
          topVals[j] = topVals[j - 1];
          topIds[j] = topIds[j - 1];
          j--;
        }
        topVals[j] = v;
        topIds[j] = i;
      }
    }
    const maxV = topVals[0];
    let sum = 0;
    for (let i = 0; i < K; i++) {
      topVals[i] = Math.exp((topVals[i] - maxV) / temperature);
      sum += topVals[i];
    }
    let r = Math.random() * sum;
    for (let i = 0; i < K; i++) {
      r -= topVals[i];
      if (r <= 0) return topIds[i];
    }
    return topIds[0];
  }

  generateChat(systemPrompt, userPrompt, opts = {}) {
    const maxTokens = opts.maxTokens || 32;
    const temperature = opts.temperature !== undefined ? opts.temperature : 0.0;
    const onToken = opts.onToken || null;

    this.resetCache();
    const prompt =
      `<|im_start|>system\n${systemPrompt}<|im_end|>\n` +
      `<|im_start|>user\n${userPrompt}<|im_end|>\n` +
      `<|im_start|>assistant\n`;

    const promptIds = this.tokenizer.encode(prompt);
    const tPrefill0 = Date.now();
    let nextId = 0;
    for (let i = 0; i < promptIds.length; i++) {
      const isLast = (i === promptIds.length - 1);
      this.forwardToken(promptIds[i], i, isLast);
      if (isLast) nextId = this.sampleNextToken(temperature, promptIds, 1.08);
    }
    const prefillMs = Date.now() - tPrefill0;

    const genIds = [];
    const tGen0 = Date.now();
    let pos = promptIds.length;
    for (let step = 0; step < maxTokens && pos < this.maxSeqLen; step++) {
      if (nextId === this.arch.eosId || nextId === this.arch.imEndId) break;
      genIds.push(nextId);
      if (onToken) onToken(this.tokenizer.decode([nextId]), nextId);
      this.forwardToken(nextId, pos, true);
      pos++;
      nextId = this.sampleNextToken(temperature, genIds, 1.12);
    }
    const genMs = Math.max(1, Date.now() - tGen0);
    const text = this.tokenizer.decode(genIds).trim();

    return {
      text,
      promptTokens: promptIds.length,
      generatedTokens: genIds.length,
      prefillMs,
      genMs,
      tokensPerSec: Number(((genIds.length * 1000) / genMs).toFixed(2)),
      threadsUsed: this.mtThreads
    };
  }

  /**
   * Generación asíncrona con streaming + KV-Cache Incremental + Top-32k BPE Shortlist
   * + aceleración Multi-Hilo WASM SIMD adaptativa (para navegador UI fluida).
   */
  async generateStream(fullPrompt, opts = {}) {
    const maxNewTokens = opts.maxNewTokens || 96;
    const temperature = opts.temperature !== undefined ? opts.temperature : 0.3;
    const onToken = opts.onToken || null;
    const prevLimit = this.activeVocabLimit || 0;
    if (opts.turboShortlist && this.arch.vocabSize > 32768) {
      this.activeVocabLimit = 32768;
    }

    const promptIds = this.tokenizer.encode(fullPrompt);
    const reuse = this.commonPrefixLength(promptIds);
    const tPrefill0 = Date.now();
    let nextId = 0;
    for (let i = reuse; i < promptIds.length; i++) {
      const isLast = (i === promptIds.length - 1);
      this.forwardToken(promptIds[i], i, isLast);
      if (isLast) nextId = this.sampleNextToken(temperature, promptIds, 1.08);
      if ((i & 7) === 7) await new Promise(r => setTimeout(r, 0));
    }
    const prefillMs = Date.now() - tPrefill0;

    const genIds = [];
    const tGen0 = Date.now();
    let pos = promptIds.length;
    for (let step = 0; step < maxNewTokens && pos < this.maxSeqLen; step++) {
      if (nextId === this.arch.eosId || nextId === this.arch.imEndId) break;
      genIds.push(nextId);
      if (onToken) onToken(this.tokenizer.decode([nextId]), nextId);
      if ((step & 1) === 1) await new Promise(r => setTimeout(r, 0));
      this.forwardToken(nextId, pos, true);
      pos++;
      nextId = this.sampleNextToken(temperature, genIds, 1.12);
    }
    this.cachedTokenIds = promptIds.concat(genIds);
    this.activeVocabLimit = prevLimit;
    const genMs = Math.max(1, Date.now() - tGen0);
    return {
      text: this.tokenizer.decode(genIds).trim(),
      reusedTokens: reuse,
      prefillMs,
      genMs,
      tokensPerSec: Number(((genIds.length * 1000) / genMs).toFixed(2)),
      threadsUsed: this.mtThreads
    };
  }
}

module.exports = {
  PHM_WASM_BASE,
  buildPhmQ4SimdWasmBytes,
  emitWebGL2PhmMatVecShader,
  emitWebGL2SwiGluShader,
  PhasorWebGL2GpuBackend,
  PhasorBpeTokenizer,
  parsePhmInWasmMemory,
  loadPhmFileNode,
  loadPhmBlobBrowser,
  PhasorTransformerEngine
};
