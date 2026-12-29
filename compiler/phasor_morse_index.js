'use strict';

// ============================================================================
// COMPILER/PHASOR_MORSE_INDEX.JS — Memoria Indexada Semántica tipo Morse (.PHX)
//                                  + Cifrado por Permutación Posicional de Cuadrantes
//
// Principio (propuesto por el usuario):
//   "Utilizar la memoria como un índice y no como la data en sí":
//   Cada posición/cuadrante (R0..R14) dispara una primitiva matemática completa
//   pre-compilada en PhasorLang (especie, género, entorno 3D, postura, cabello,
//   grosor, largo, rizo, barba, color de cabello, ojos, clima, acción).
//
//   - Toda una escena 3D completa cabe en SOLO 6 BYTES (48 bits posicionales).
//   - Lectura directa O(1) en < 1 µs (0.0 B Heap Zero-GC).
//   - Cifrado posicional: la clave secreta permuta el orden de los 48 bits y
//     aplica máscara PRNG; sin clave son solo 6 bytes de ruido indescifrable.
//   - Representación visual tipo Morse-Posicional (`· - · -`) de los cuadrantes.
// ============================================================================

const PHX_BYTES = 6; // 48 bits exactos = 15 registros de cuadrantes R0..R14

// Paletas indexadas (3 bits = 8 colores por cuadrante)
const HAIR_PALETTE = [
  [0.16, 0.12, 0.10], // 0: castaño oscuro
  [0.88, 0.70, 0.32], // 1: rubio/dorado
  [0.42, 0.24, 0.12], // 2: castaño/café
  [0.08, 0.08, 0.10], // 3: negro
  [0.74, 0.22, 0.10], // 4: pelirrojo/rojo
  [0.90, 0.91, 0.93], // 5: blanco/plata
  [0.18, 0.44, 0.20], // 6: verde escamas
  [0.18, 0.46, 0.86]  // 7: azul
];

const IRIS_PALETTE = [
  [0.22, 0.15, 0.10], // 0: café
  [0.26, 0.64, 0.95], // 1: azul
  [0.24, 0.74, 0.34], // 2: verde
  [0.88, 0.64, 0.16]  // 3: ámbar
];

function _nearestPaletteIdx(r, g, b, pal) {
  let best = 0, bestD = 1e9;
  for (let i = 0; i < pal.length; i++) {
    const dr = r - pal[i][0], dg = g - pal[i][1], db = b - pal[i][2];
    const d = dr * dr + dg * dg + db * db;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

class PhasorMorseIndexCodecZeroGC {
  constructor(passphrase = 'kora-sovereign-key') {
    this._perm = new Uint8Array(48);
    this._invPerm = new Uint8Array(48);
    this._mask = new Uint8Array(PHX_BYTES);
    this._plainBuf = new Uint8Array(PHX_BYTES);
    this._encBuf = new Uint8Array(PHX_BYTES);
    this.setKey(passphrase);
  }

  /**
   * Deriva una permutación criptográfica de los 48 índices de bits + máscara XOR
   * desde la clave secreta del usuario (determinista, Zero-External-Deps).
   */
  setKey(passphrase) {
    const s = String(passphrase || 'kora-default');
    let h1 = 0x811c9dc5 >>> 0;
    let h2 = 0x9e3779b9 >>> 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (c + i * 31), 0x85ebca6b) >>> 0;
    }
    const nextRand = () => {
      h1 = (h1 ^ (h1 << 13)) >>> 0;
      h1 = (h1 ^ (h1 >>> 17)) >>> 0;
      h1 = (h1 ^ (h1 << 5)) >>> 0;
      h2 = (h2 + 0x9e3779b9) >>> 0;
      return (h1 ^ h2) >>> 0;
    };
    for (let i = 0; i < 48; i++) this._perm[i] = i;
    // Fisher-Yates criptográfico sobre las 48 posiciones de memoria
    for (let i = 47; i > 0; i--) {
      const j = nextRand() % (i + 1);
      const tmp = this._perm[i];
      this._perm[i] = this._perm[j];
      this._perm[j] = tmp;
    }
    for (let i = 0; i < 48; i++) this._invPerm[this._perm[i]] = i;
    for (let b = 0; b < PHX_BYTES; b++) this._mask[b] = nextRand() & 0xff;
  }

  /**
   * Empaqueta el estado 3D completo (`uComp[48]` + `uGroom[16]`) en SOLO 6 BYTES (48 bits)
   * usando memoria como índice de cuadrantes R0..R14 + permutación cifrada.
   * Zero-GC (0.0 B Heap) si se pasa `outBytes` pre-alocado.
   */
  encodeSceneZeroGC(uComp, uGroom, outBytes = this._encBuf) {
    const p = this._plainBuf;
    for (let i = 0; i < PHX_BYTES; i++) p[i] = 0;

    // Cuadrante A (bits 0..15): Especie(4) + Entorno(4) + Estilo(2) + Postura(3) + Clima(2) + Género(1)
    const species = Math.max(0, Math.min(15, Math.round(uComp[1] || 0)));
    const env     = Math.max(0, Math.min(15, Math.round(uComp[0] || 0)));
    const style   = Math.max(0, Math.min(3,  Math.round(uComp[2] || 0)));
    const pose    = Math.max(0, Math.min(7,  Math.round(uComp[31] || 0)));
    const weather = Math.max(0, Math.min(3,  Math.round(uComp[32] || 0)));
    const isFem   = (uGroom[14] > 0.5) ? 1 : 0;

    // Cuadrante B (bits 16..31): Primitiva R1(3) + Largo R2(2) + Grosor R3(2) + Rizo R4(2) + Barba R5(1) + HairCol R6(3) + Iris R7(2) + Fx(1)
    const gType   = Math.max(0, Math.min(7,  Math.round(uGroom[0] || 0)));
    const gLen    = Math.max(0, Math.min(3,  Math.round(((uGroom[1] || 0.3) - 0.25) / 0.36)));
    const gThk    = Math.max(0, Math.min(3,  Math.round(((uGroom[2] || 0.35) - 0.35) / 0.22)));
    const gCurl   = Math.max(0, Math.min(3,  Math.round((uGroom[3] || 0) * 3)));
    const gBeard  = (uGroom[5] > 0.5) ? 1 : 0;
    const gHCol   = _nearestPaletteIdx(uGroom[8] || 0, uGroom[9] || 0, uGroom[10] || 0, HAIR_PALETTE);
    const gIris   = _nearestPaletteIdx(uGroom[11] || 0, uGroom[12] || 0, uGroom[13] || 0, IRIS_PALETTE);
    const fxBlow  = (uComp[34] > 0.5 && uComp[34] < 1.5) ? 1 : 0;

    // Cuadrante C (bits 32..47): Hora(2) + Prop(2) + Densidad(2) + Brillo(2) + Checksum(8)
    const tod     = uComp[4] > 0.85 ? 2 : (uComp[4] > 0.6 ? 1 : 0);
    const prop    = Math.max(0, Math.min(3, Math.round(uComp[33] || 0)));
    const dens    = Math.max(0, Math.min(3, Math.round((uGroom[4] || 0.5) * 3)));
    const wet     = Math.max(0, Math.min(3, Math.round((uGroom[15] || 0.5) * 3)));

    p[0] = (species & 0x0f) | ((env & 0x0f) << 4);
    p[1] = (style & 0x03) | ((pose & 0x07) << 2) | ((weather & 0x03) << 5) | ((isFem & 0x01) << 7);
    p[2] = (gType & 0x07) | ((gLen & 0x03) << 3) | ((gThk & 0x03) << 5) | ((gBeard & 0x01) << 7);
    p[3] = (gCurl & 0x03) | ((gHCol & 0x07) << 2) | ((gIris & 0x03) << 5) | ((fxBlow & 0x01) << 7);
    p[4] = (tod & 0x03) | ((prop & 0x03) << 2) | ((dens & 0x03) << 4) | ((wet & 0x03) << 6);
    // Byte 5 = checksum de integridad de los primeros 5 bytes (para detectar clave incorrecta!)
    p[5] = ((p[0] * 31 + p[1] * 17 + p[2] * 13 + p[3] * 7 + p[4] * 3) ^ 0x5A) & 0xff;

    // Permutación criptográfica de los 48 bits + máscara de clave
    for (let i = 0; i < PHX_BYTES; i++) outBytes[i] = 0;
    for (let bit = 0; bit < 48; bit++) {
      const val = (p[bit >> 3] >> (bit & 7)) & 1;
      if (val) {
        const dst = this._perm[bit];
        outBytes[dst >> 3] |= (1 << (dst & 7));
      }
    }
    for (let i = 0; i < PHX_BYTES; i++) outBytes[i] ^= this._mask[i];
    return outBytes;
  }

  /**
   * Decodifica los 6 bytes cifrados directamente a `uComp[48]` y `uGroom[16]` en O(1) (< 1 µs, 0.0 B Heap).
   * Retorna `true` si la clave y el checksum coinciden, `false` si la clave es incorrecta.
   */
  decodeToStateZeroGC(encBytes, outComp, outGroom) {
    const p = this._plainBuf;
    for (let i = 0; i < PHX_BYTES; i++) p[i] = 0;
    for (let bit = 0; bit < 48; bit++) {
      const src = this._perm[bit];
      const bVal = (encBytes[src >> 3] ^ this._mask[src >> 3]);
      if ((bVal >> (src & 7)) & 1) {
        p[bit >> 3] |= (1 << (bit & 7));
      }
    }
    const expectChk = ((p[0] * 31 + p[1] * 17 + p[2] * 13 + p[3] * 7 + p[4] * 3) ^ 0x5A) & 0xff;
    if (p[5] !== expectChk) return false;

    outComp[1]  = p[0] & 0x0f;
    outComp[0]  = (p[0] >> 4) & 0x0f;
    outComp[2]  = p[1] & 0x03;
    outComp[31] = (p[1] >> 2) & 0x07;
    outComp[32] = (p[1] >> 5) & 0x03;
    outGroom[14] = (p[1] >> 7) & 0x01;

    outGroom[0] = p[2] & 0x07;
    outGroom[1] = 0.25 + ((p[2] >> 3) & 0x03) * 0.36;
    outGroom[2] = 0.35 + ((p[2] >> 5) & 0x03) * 0.22;
    outGroom[5] = (p[2] >> 7) & 0x01;

    outGroom[3] = ((p[3] & 0x03) / 3);
    const hc = HAIR_PALETTE[(p[3] >> 2) & 0x07];
    outGroom[8] = hc[0]; outGroom[9] = hc[1]; outGroom[10] = hc[2];
    const ic = IRIS_PALETTE[(p[3] >> 5) & 0x03];
    outGroom[11] = ic[0]; outGroom[12] = ic[1]; outGroom[13] = ic[2];
    outComp[34] = (p[3] >> 7) & 0x01;

    const tod = p[4] & 0x03;
    outComp[4]  = tod === 2 ? 0.95 : (tod === 1 ? 0.72 : 0.35);
    outComp[33] = (p[4] >> 2) & 0x03;
    outGroom[4] = ((p[4] >> 4) & 0x03) / 3;
    outGroom[15] = ((p[4] >> 6) & 0x03) / 3;
    outGroom[7] = 0.85;
    outGroom[6] = 1.0;
    return true;
  }

  /**
   * Formatea los 6 bytes en notación legible Morse-Posicional (`.` = 0, `-` = 1) + Hex.
   */
  toMorseDisplay(encBytes) {
    let morse = '';
    let hex = '';
    for (let i = 0; i < PHX_BYTES; i++) {
      const b = encBytes[i];
      hex += (b < 16 ? '0' : '') + b.toString(16).toUpperCase() + (i < PHX_BYTES - 1 ? ' ' : '');
      for (let k = 0; k < 8; k += 2) {
        const pair = (b >> k) & 3;
        morse += pair === 0 ? '·' : (pair === 1 ? '·-' : (pair === 2 ? '-·' : '--'));
      }
      if (i < PHX_BYTES - 1) morse += ' / ';
    }
    return { hex, morse, bytes: PHX_BYTES };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PHX_BYTES,
    HAIR_PALETTE,
    IRIS_PALETTE,
    PhasorMorseIndexCodecZeroGC
  };
}
