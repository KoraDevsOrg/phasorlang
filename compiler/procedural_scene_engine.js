'use strict';

// ============================================================================
// COMPILER/PROCEDURAL_SCENE_ENGINE.JS — Motor Texto -> Escena 3D Continua (SDF/PBR)
//                                       + Síntesis de Voz Formántica Zero-GC
// PhasorLang v2 / Kora-IR [Fase 6: Media Procedural Zero-Storage]
//
// Capacidades:
//   1. Compilador Semántico Texto -> Vector de Escena 3D de 128 BYTES (Float32Array(32))
//      + Línea de tiempo de Fonemas/Formantes (F1, F2, F3, apertura bucal, redondeo).
//   2. Sintetizador Acústico Formántico Zero-GC a 44.1 kHz (3 filtros resonantes
//      biquad en paralelo + excitación glotal + Barge-In instantáneo, 0 B Heap).
//   3. Emisor de Shader 3D Raymarching SDF + PBR GLSL ES 3.00 (WebGL2):
//      - Escena 0: Océano Dinámico PBR + dispersión atmosférica + reflejo solar
//      - Escena 1: Montañas Fractales FBM + sombras suaves + nieve/niebla
//      - Escena 2: Planeta Cósmico con continentes FBM + anillos + estrellas
//      - Escena 3: Avatar 3D PBR expresivo con parpadeo y sincronización labial
// ============================================================================

const SCENE_UNIFORM_FLOATS = 32; // 128 bytes exactos para describir una escena 3D continua!
const SCENE_UNIFORM_BYTES = SCENE_UNIFORM_FLOATS * 4;

// Tabla acústica de formantes (F1, F2, F3 en Hz, apertura [0..1], redondeo [0..1], energía)
const FORMANT_TABLE = {
  a: [730, 1090, 2440, 0.95, 0.20, 1.00],
  e: [530, 1840, 2480, 0.65, 0.15, 0.90],
  i: [270, 2290, 3010, 0.35, 0.05, 0.85],
  o: [570,  840, 2410, 0.70, 0.85, 0.95],
  u: [300,  870, 2240, 0.35, 0.95, 0.80],
  cons: [420, 1450, 2500, 0.25, 0.30, 0.35],
  pause: [400, 1200, 2400, 0.04, 0.10, 0.00]
};

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Compila texto natural (español o inglés) a:
 *   - sceneVec: Float32Array(32) [128 bytes] con todos los parámetros físicos/PBR
 *   - phonemes: Float32Array(maxPhones * 6) [F1, F2, F3, open, round, energy]
 */
function compileTextToSceneGraph(text, outScene32, outPhonemesF32, maxPhones = 256) {
  const norm = normalizeText(text);
  const s = outScene32 || new Float32Array(SCENE_UNIFORM_FLOATS);
  s.fill(0.0);

  // 1. Selección de Escena 3D (0=Océano, 1=Montañas, 2=Cosmos/Planeta, 3=Avatar 3D)
  let sceneMode = 3.0; // Avatar por defecto si habla o es asistente
  if (/(oceano|ocean|mar|playa|olas|wave|agua|sea)/.test(norm)) sceneMode = 0.0;
  else if (/(montana|mountain|bosque|nieve|valle|cumbre|terreno|paisaje)/.test(norm)) sceneMode = 1.0;
  else if (/(espacio|space|planeta|planet|cosmos|galaxia|estrella|anillo|luna)/.test(norm)) sceneMode = 2.0;
  if (/(avatar|rostro|face|asistente|assistant|hablando|habla|ia|robot|persona)/.test(norm)) sceneMode = 3.0;

  // 2. Hora del día e iluminación atmosférica [0..1]
  let timeOfDay = 0.72; // atardecer suave por defecto
  if (/(noche|night|oscuro|dark|estrellas|cosmos)/.test(norm)) timeOfDay = 0.08;
  else if (/(amanecer|alba|dawn|sunrise|manana)/.test(norm)) timeOfDay = 0.28;
  else if (/(mediodia|dia|day|soleado|brillante|bright)/.test(norm)) timeOfDay = 0.50;
  else if (/(atardecer|ocaso|sunset|dorado|golden|crepusculo)/.test(norm)) timeOfDay = 0.78;

  // 3. Emoción del avatar / atmósfera (0=neutral, 1=feliz, 2=cuántico/analítico, 3=alerta/energético)
  let emotion = 0.0;
  if (/(feliz|alegre|happy|sonrie|optimista|positivo)/.test(norm)) emotion = 1.0;
  else if (/(cuantic|quantum|ciencia|fisica|analiz|pensando|calma|futurista)/.test(norm)) emotion = 2.0;
  else if (/(alerta|peligro|tormenta|fuego|energia|intenso|urgente)/.test(norm)) emotion = 3.0;

  // 4. Parámetros dinámicos de física y cámara
  let waveAmp = /(tormenta|fuerte|storm|gigante)/.test(norm) ? 0.55 : (/(calma|suave|calm|tranquil)/.test(norm) ? 0.14 : 0.28);
  let fogDensity = /(niebla|fog|bruma|mist)/.test(norm) ? 0.048 : 0.018;
  let orbitSpeed = /(lento|calma|slow)/.test(norm) ? 0.12 : (/(rapido|dinamico|fast)/.test(norm) ? 0.45 : 0.22);
  let voicePitch = /(profunda|grave|deep|robot)/.test(norm) ? 112.0 : (/(aguda|clara|alta|high)/.test(norm) ? 205.0 : 148.0);
  let speechRate = /(lento|calma|slow)/.test(norm) ? 6.5 : (/(rapido|fast)/.test(norm) ? 12.5 : 9.2);

  // Empaquetado compacto en 32 floats (128 bytes)
  s[0] = sceneMode;
  s[1] = timeOfDay;
  s[2] = emotion;
  s[3] = waveAmp;
  s[4] = fogDensity;
  s[5] = orbitSpeed;
  s[6] = voicePitch;
  s[7] = speechRate;
  s[8] = 1.0; // quality scale
  s[9] = /(nieve|snow|hielo)/.test(norm) ? 1.0 : 0.35; // snowline factor
  s[10] = /(anillo|ring|saturno)/.test(norm) ? 1.0 : 0.65; // planetary rings

  // 5. Compilar texto a secuencia de formantes/visemas (6 floats por fonema)
  const pBuf = outPhonemesF32 || new Float32Array(maxPhones * 6);
  let pCount = 0;
  for (let i = 0; i < norm.length && pCount < maxPhones; i++) {
    const ch = norm[i];
    let spec = null;
    if (ch === 'a' || ch === 'e' || ch === 'i' || ch === 'o' || ch === 'u') spec = FORMANT_TABLE[ch];
    else if (/[bcdfghjklmnpqrstvwxyz]/.test(ch)) spec = FORMANT_TABLE.cons;
    else if (ch === ' ' || ch === ',' || ch === '.' || ch === ';' || ch === '!' || ch === '?') spec = FORMANT_TABLE.pause;
    if (spec) {
      const off = pCount * 6;
      pBuf[off] = spec[0];     // F1 Hz
      pBuf[off + 1] = spec[1]; // F2 Hz
      pBuf[off + 2] = spec[2]; // F3 Hz
      pBuf[off + 3] = spec[3]; // mouth open
      pBuf[off + 4] = spec[4]; // lip round
      pBuf[off + 5] = spec[5]; // energy
      pCount++;
    }
  }
  if (pCount === 0) {
    const def = FORMANT_TABLE.a;
    for (let k = 0; k < 6; k++) pBuf[k] = def[k];
    pCount = 1;
  }

  const txtStr = String(text || '');
  const textBytes = (typeof Buffer !== 'undefined') ? Buffer.byteLength(txtStr, 'utf8') : txtStr.length;

  return {
    sceneVec: s,
    phonemes: pBuf,
    phonemeCount: pCount,
    sceneBytes: SCENE_UNIFORM_BYTES,
    phonemeBytes: pCount * 6 * 4,
    totalRepresentationBytes: SCENE_UNIFORM_BYTES + textBytes,
    sceneMode,
    timeOfDay,
    emotion,
    voicePitch
  };
}

// ============================================================================
// 2. SINTETIZADOR DE VOZ FORMÁNTICA ZERO-GC (44.1 kHz, 3 Resonadores Biquad)
//    + Soporte nativo Full-Duplex Barge-In (silenciado inmediato sin latencia)
// ============================================================================
class FormantSpeechSynthZeroGC {
  constructor(sampleRate = 44100) {
    this.sampleRate = sampleRate;
    this.phase = 0.0;
    this.timeSec = 0.0;
    this.active = false;
    // Estados z1, z2 para 3 filtros resonantes en paralelo (F1, F2, F3)
    this.y1 = new Float32Array(3);
    this.y2 = new Float32Array(3);
    this.a1 = new Float32Array(3);
    this.a2 = new Float32Array(3);
    this.gain = new Float32Array(3);
    this.curViseme = new Float32Array(3); // [energy, open, round]
  }

  reset() {
    this.phase = 0.0;
    this.timeSec = 0.0;
    this.y1.fill(0);
    this.y2.fill(0);
    this.curViseme.fill(0);
    this.active = true;
  }

  // Interrupción instantánea Full-Duplex (Barge-In)
  bargeInStop() {
    this.active = false;
    this.curViseme[0] = 0.0;
    this.curViseme[1] = 0.0;
    this.curViseme[2] = 0.0;
  }

  _setResonator(idx, freqHz, bwHz, amp) {
    const sr = this.sampleRate;
    const r = Math.exp(-Math.PI * bwHz / sr);
    const omega = 2.0 * Math.PI * freqHz / sr;
    this.a1[idx] = -2.0 * r * Math.cos(omega);
    this.a2[idx] = r * r;
    this.gain[idx] = (1.0 - r) * amp;
  }

  /**
   * Sintetiza un bloque PCM en outPcmF32[0..blockLen-1] con 0 bytes en Heap!
   * Actualiza curViseme[0..2] (energía, apertura bucal, redondeo) para el Avatar 3D.
   */
  synthesizeBlockZeroGC(outPcmF32, blockLen, phonemesF32, phonemeCount, basePitchHz, ratePhonemesPerSec) {
    if (!this.active || phonemeCount <= 0) {
      for (let i = 0; i < blockLen; i++) outPcmF32[i] = 0.0;
      this.curViseme[0] = 0.0;
      this.curViseme[1] = 0.0;
      this.curViseme[2] = 0.0;
      return 0;
    }

    const posFloat = this.timeSec * ratePhonemesPerSec;
    const idx = Math.floor(posFloat);
    if (idx >= phonemeCount) {
      this.bargeInStop();
      for (let i = 0; i < blockLen; i++) outPcmF32[i] = 0.0;
      return 0;
    }

    const nextIdx = (idx + 1 < phonemeCount) ? idx + 1 : idx;
    const frac = posFloat - idx;
    const o0 = idx * 6, o1 = nextIdx * 6;

    // Interpolación continua de formantes y visemas (coarticulación suave)
    const f1 = phonemesF32[o0] + (phonemesF32[o1] - phonemesF32[o0]) * frac;
    const f2 = phonemesF32[o0 + 1] + (phonemesF32[o1 + 1] - phonemesF32[o0 + 1]) * frac;
    const f3 = phonemesF32[o0 + 2] + (phonemesF32[o1 + 2] - phonemesF32[o0 + 2]) * frac;
    const open = phonemesF32[o0 + 3] + (phonemesF32[o1 + 3] - phonemesF32[o0 + 3]) * frac;
    const round = phonemesF32[o0 + 4] + (phonemesF32[o1 + 4] - phonemesF32[o0 + 4]) * frac;
    const env = phonemesF32[o0 + 5] + (phonemesF32[o1 + 5] - phonemesF32[o0 + 5]) * frac;

    this._setResonator(0, f1, 75.0, 0.85);
    this._setResonator(1, f2, 110.0, 0.55);
    this._setResonator(2, f3, 160.0, 0.30);

    // Prosodia / entonación natural suave sobre el pitch base
    const pitchNow = basePitchHz * (1.0 + 0.07 * Math.sin(this.timeSec * 3.1));
    const phaseInc = pitchNow / this.sampleRate;

    const a10 = this.a1[0], a20 = this.a2[0], g0 = this.gain[0];
    const a11 = this.a1[1], a21 = this.a2[1], g1 = this.gain[1];
    const a12 = this.a1[2], a22 = this.a2[2], g2 = this.gain[2];
    let y10 = this.y1[0], y20 = this.y2[0];
    let y11 = this.y1[1], y21 = this.y2[1];
    let y12 = this.y1[2], y22 = this.y2[2];
    let ph = this.phase;
    let rmsAcc = 0.0;

    for (let i = 0; i < blockLen; i++) {
      // Excitación glotal rica en armónicos (pulso tipo Rosenberg simplificado)
      ph += phaseInc;
      if (ph >= 1.0) ph -= 1.0;
      const glottal = (ph < 0.4) ? Math.sin(Math.PI * (ph / 0.4)) - 0.35 : -0.35 + (ph - 0.4) * 0.25;
      const src = glottal * env;

      // 3 resonadores formánticos en paralelo
      const oR0 = g0 * src - a10 * y10 - a20 * y20; y20 = y10; y10 = oR0;
      const oR1 = g1 * src - a11 * y11 - a21 * y21; y21 = y11; y11 = oR1;
      const oR2 = g2 * src - a12 * y12 - a22 * y22; y22 = y12; y12 = oR2;

      let sample = (oR0 + oR1 + oR2) * 0.42;
      if (sample > 0.98) sample = 0.98;
      else if (sample < -0.98) sample = -0.98;
      outPcmF32[i] = sample;
      rmsAcc += sample * sample;
    }

    this.y1[0] = y10; this.y2[0] = y20;
    this.y1[1] = y11; this.y2[1] = y21;
    this.y1[2] = y12; this.y2[2] = y22;
    this.phase = ph;
    this.timeSec += blockLen / this.sampleRate;

    const rms = Math.sqrt(rmsAcc / blockLen);
    this.curViseme[0] = Math.min(1.0, rms * 3.2);
    this.curViseme[1] = open;
    this.curViseme[2] = round;
    return 1;
  }
}

// ============================================================================
// 3. EMISOR DE SHADER 3D CONTINUO RAYMARCHING SDF + PBR (GLSL ES 3.00 / WebGL2)
//    Renderiza 4 mundos 3D realistas en tiempo real desde 128 BYTES de escena!
// ============================================================================
function emitContinuous3DSceneShader() {
  return `#version 300 es
precision highp float;

uniform vec2 u_res;
uniform float u_time;
uniform vec4 u_sceneA; // x=sceneMode(0..3), y=timeOfDay(0..1), z=emotion(0..3), w=waveAmp
uniform vec4 u_sceneB; // x=fogDensity, y=orbitSpeed, z=snowFactor, w=ringFactor
uniform vec4 u_voice;  // x=audioEnergy(0..1), y=mouthOpen(0..1), z=lipRound(0..1), w=camYawOffset
uniform vec2 u_cam;    // x=camPitchOffset, y=zoomScale

out vec4 outColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise2(p);
    p = rot * p * 2.03;
    a *= 0.5;
  }
  return v;
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdSphere(vec3 p, float r) { return length(p) - r; }
float sdEllipsoid(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(1e-4, k1);
}
float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

// Paleta de cielo físico Rayleigh/Mie según hora del día
vec3 skyColor(vec3 rd, vec3 sunDir, float tod) {
  float sunAmt = max(dot(rd, sunDir), 0.0);
  vec3 nightSky = vec3(0.02, 0.04, 0.09);
  vec3 sunsetZenith = vec3(0.10, 0.16, 0.34);
  vec3 sunsetHoriz = vec3(0.95, 0.42, 0.18);
  vec3 dayZenith = vec3(0.12, 0.42, 0.82);
  vec3 dayHoriz = vec3(0.62, 0.80, 0.96);

  float dayMix = smoothstep(0.12, 0.48, tod) * (1.0 - smoothstep(0.62, 0.92, tod));
  float warmMix = smoothstep(0.15, 0.30, tod) * (1.0 - smoothstep(0.32, 0.50, tod))
                + smoothstep(0.58, 0.78, tod) * (1.0 - smoothstep(0.84, 0.98, tod));

  vec3 zenith = mix(nightSky, dayZenith, dayMix);
  zenith = mix(zenith, sunsetZenith, warmMix);
  vec3 horiz = mix(vec3(0.04, 0.07, 0.15), dayHoriz, dayMix);
  horiz = mix(horiz, sunsetHoriz, warmMix);

  vec3 col = mix(horiz, zenith, pow(clamp(rd.y, 0.0, 1.0), 0.55));
  vec3 sunCol = mix(vec3(1.0, 0.95, 0.85), vec3(1.0, 0.58, 0.22), warmMix);
  col += sunCol * pow(sunAmt, 12.0) * (0.35 + 0.5 * warmMix);
  col += sunCol * pow(sunAmt, 280.0) * 2.2;

  // Estrellas procedurales en noche
  if (dayMix < 0.35 && rd.y > 0.02) {
    vec2 starUv = floor(rd.xz / (rd.y + 0.15) * 90.0);
    float st = step(0.992, hash21(starUv));
    col += vec3(0.85, 0.92, 1.0) * st * (1.0 - dayMix * 2.8) * smoothstep(0.02, 0.25, rd.y);
  }
  return col;
}

// =========================================================================
// ESCENA 0: OCÉANO PBR CON OLEAJE GERSTNER + FBM CONTINUO
// =========================================================================
float waveHeight(vec2 p, float t, float amp) {
  float w = 0.0;
  w += sin(p.x * 0.85 + t * 1.4) * 0.45;
  w += cos(p.y * 0.65 - t * 1.1 + p.x * 0.3) * 0.35;
  w += (fbm(p * 0.55 + vec2(t * 0.35, -t * 0.22)) - 0.5) * 1.15;
  return w * amp;
}

vec3 renderOcean(vec3 ro, vec3 rd, vec3 sunDir, float tod) {
  vec3 sky = skyColor(rd, sunDir, tod);
  if (rd.y >= -0.002) return sky;

  float tPlane = -ro.y / rd.y;
  if (tPlane > 90.0) return sky;

  // Refinamiento raymarch 6 pasos sobre altura continua de ola
  float t = tPlane * 0.82;
  float amp = u_sceneA.w;
  for (int i = 0; i < 16; i++) {
    vec3 p = ro + rd * t;
    float h = waveHeight(p.xz, u_time, amp);
    float d = p.y - h;
    if (abs(d) < 0.015 || t > 85.0) break;
    t += d * 0.65;
  }
  vec3 hit = ro + rd * t;
  vec2 e = vec2(0.04, 0.0);
  float hC = waveHeight(hit.xz, u_time, amp);
  vec3 n = normalize(vec3(
    hC - waveHeight(hit.xz + e.xy, u_time, amp),
    0.09,
    hC - waveHeight(hit.xz + e.yx, u_time, amp)
  ));

  vec3 reflDir = reflect(rd, n);
  vec3 reflCol = skyColor(max(reflDir, vec3(-1.0, 0.01, -1.0)), sunDir, tod);
  float fresnel = 0.04 + 0.96 * pow(1.0 - max(dot(n, -rd), 0.0), 5.0);
  vec3 deepWater = mix(vec3(0.01, 0.05, 0.11), vec3(0.02, 0.14, 0.26), smoothstep(0.1, 0.5, tod));
  vec3 water = mix(deepWater, reflCol, fresnel);

  // Especular solar realista sobre las crestas
  vec3 halfVec = normalize(sunDir - rd);
  float spec = pow(max(dot(n, halfVec), 0.0), 180.0);
  water += vec3(1.0, 0.85, 0.62) * spec * 1.9;

  // Niebla atmosférica continua
  float fog = 1.0 - exp(-t * u_sceneB.x);
  return mix(water, sky, clamp(fog, 0.0, 1.0));
}

// =========================================================================
// ESCENA 1: MONTAÑAS FRACTALES FBM + ILUMINACIÓN PBR + NIEVE
// =========================================================================
float terrainH(vec2 p) {
  float base = fbm(p * 0.18) * 4.4;
  float ridge = abs(fbm(p * 0.42 + 4.2) - 0.5) * 2.2;
  return base - ridge - 1.5;
}

vec3 renderMountains(vec3 ro, vec3 rd, vec3 sunDir, float tod) {
  vec3 sky = skyColor(rd, sunDir, tod);
  float t = 0.5;
  bool hit = false;
  for (int i = 0; i < 64; i++) {
    vec3 p = ro + rd * t;
    float h = terrainH(p.xz);
    float d = p.y - h;
    if (d < 0.02 * t) { hit = true; break; }
    t += max(0.08, d * 0.55);
    if (t > 65.0) break;
  }
  if (!hit) return sky;

  vec3 p = ro + rd * t;
  vec2 e = vec2(0.05, 0.0);
  vec3 n = normalize(vec3(
    terrainH(p.xz - e.xy) - terrainH(p.xz + e.xy),
    0.1,
    terrainH(p.xz - e.yx) - terrainH(p.xz + e.yx)
  ));

  float diff = max(dot(n, sunDir), 0.0);
  vec3 rock = vec3(0.22, 0.21, 0.23);
  vec3 grass = vec3(0.11, 0.24, 0.14);
  vec3 snow = vec3(0.92, 0.95, 1.0);

  vec3 albedo = mix(grass, rock, smoothstep(0.3, 0.72, 1.0 - n.y));
  float snowMask = smoothstep(1.3 - u_sceneB.z * 0.9, 2.2 - u_sceneB.z * 0.6, p.y) * smoothstep(0.45, 0.8, n.y);
  albedo = mix(albedo, snow, snowMask);

  vec3 amb = mix(vec3(0.05, 0.08, 0.14), vec3(0.22, 0.28, 0.38), smoothstep(0.1, 0.5, tod));
  vec3 col = albedo * (amb + diff * vec3(1.15, 0.98, 0.82));
  float fog = 1.0 - exp(-t * (u_sceneB.x * 1.4));
  return mix(col, sky, clamp(fog, 0.0, 1.0));
}

// =========================================================================
// ESCENA 2: PLANETA CÓSMICO PBR + ANILLOS + ATMÓSFERA FRESNEL
// =========================================================================
vec3 renderCosmos(vec3 ro, vec3 rd, vec3 sunDir) {
  // Estrellas de fondo 3D
  vec3 col = vec3(0.012, 0.018, 0.038);
  // Estrellas circulares suaves (sin píxeles cuadrados) en espacio profundo
  vec2 starGrid = rd.xy / (abs(rd.z) + 0.35) * 95.0;
  vec2 starCell = floor(starGrid);
  vec2 starFrac = fract(starGrid) - 0.5;
  float starSeed = hash21(starCell);
  float starMask = step(0.986, starSeed);
  vec2 starJitter = (vec2(hash21(starCell + 13.7), hash21(starCell + 71.3)) - 0.5) * 0.5;
  float starGlow = smoothstep(0.26, 0.03, length(starFrac - starJitter));
  col += mix(vec3(0.78, 0.88, 1.0), vec3(1.0, 0.94, 0.82), fract(starSeed * 43.1)) * starMask * starGlow * 1.15;

  // Intersección analítica exacta con esfera planetaria (radio 1.35)
  float R = 1.35;
  float b = dot(ro, rd);
  float c = dot(ro, ro) - R * R;
  float h = b * b - c;

  float tPlanet = 1e6;
  vec3 planetCol = col;
  if (h > 0.0) {
    tPlanet = -b - sqrt(h);
    if (tPlanet > 0.0) {
      vec3 p = ro + rd * tPlanet;
      vec3 n = normalize(p);
      float ang = u_time * u_sceneB.y;
      vec2 sphUv = vec2(atan(n.z, n.x) + ang, n.y * 2.2);
      float cont = fbm(sphUv * 1.8);
      float clouds = smoothstep(0.54, 0.78, fbm(sphUv * 3.1 - vec2(u_time * 0.08, 0.0)));
      vec3 oceanC = vec3(0.04, 0.18, 0.44);
      vec3 landC = mix(vec3(0.14, 0.38, 0.18), vec3(0.65, 0.58, 0.42), smoothstep(0.55, 0.8, cont));
      vec3 surf = mix(oceanC, landC, smoothstep(0.47, 0.53, cont));
      surf = mix(surf, vec3(0.95, 0.97, 1.0), clouds * 0.72);

      float diff = max(dot(n, sunDir), 0.0);
      float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.2);
      planetCol = surf * (0.06 + diff * 1.15) + vec3(0.28, 0.62, 1.0) * fres * (0.35 + 0.75 * diff);
    }
  }

  // Intersección con plano inclinado de anillos planetarios
  vec3 ringN = normalize(vec3(0.18, 0.94, 0.28));
  float denom = dot(rd, ringN);
  col = planetCol;
  if (abs(denom) > 1e-4 && u_sceneB.w > 0.2) {
    float tRing = -dot(ro, ringN) / denom;
    if (tRing > 0.0 && tRing < tPlanet) {
      vec3 rp = ro + rd * tRing;
      float rDist = length(rp);
      if (rDist > 1.65 && rDist < 2.85) {
        float bands = 0.55 + 0.45 * sin(rDist * 28.0) * cos(rDist * 11.0);
        float alpha = clamp(smoothstep(1.65, 1.75, rDist) * (1.0 - smoothstep(2.70, 2.85, rDist)) * (0.35 + bands * 0.65), 0.0, 0.94);
        // Sombra del planeta sobre el anillo
        float sB = dot(rp, sunDir);
        float sC = dot(rp, rp) - R * R;
        float shadow = (sB < 0.0 && (sB * sB - sC) > 0.0) ? 0.15 : 1.0;
        vec3 ringCol = mix(vec3(0.75, 0.68, 0.58), vec3(0.48, 0.74, 0.98), bands * 0.4) * shadow;
        // Ocluir estrellas detrás del anillo al mezclar
        col = mix(col * (1.0 - alpha * 0.85), ringCol, alpha);
      }
    }
  }
  return col;
}

// =========================================================================
// ESCENA 3: AVATAR 3D SDF PBR EXPRESIVO + SINCRONIZACIÓN LABIAL FORMÁNTICA
// =========================================================================
vec2 mapAvatar(vec3 p) {
  // Respiración y asentimiento sutil continuo
  p.y -= sin(u_time * 1.6) * 0.025;
  float head = sdEllipsoid(p - vec3(0.0, 0.18, 0.0), vec3(0.56, 0.70, 0.58));
  // Mandíbula / mentón esculpido
  float jaw = sdEllipsoid(p - vec3(0.0, -0.24 - u_voice.y * 0.06, 0.10), vec3(0.36, 0.28, 0.44));
  head = smin(head, jaw, 0.18);
  // Cuello y hombros
  float neck = sdCapsule(p, vec3(0.0, -0.45, -0.04), vec3(0.0, -0.88, -0.06), 0.20);
  float shoulders = sdEllipsoid(p - vec3(0.0, -1.12, -0.06), vec3(0.95, 0.42, 0.42));
  float body = smin(smin(head, neck, 0.12), shoulders, 0.18);

  // Cavidad bucal reactiva sincronizada con formantes de voz (u_voice.x=energía, y=open, z=round)
  float mouthW = mix(0.18, 0.09, u_voice.z);
  float mouthH = 0.018 + u_voice.y * 0.10 * (0.35 + 0.65 * u_voice.x);
  float mouthCut = sdEllipsoid(p - vec3(0.0, -0.17, 0.52), vec3(mouthW, mouthH, 0.14));
  body = max(body, -mouthCut);

  float matId = 1.0; // Piel/carcasa PBR
  float d = body;

  // Ojos luminosos con parpadeo procedural periódico
  float blink = step(3.65, mod(u_time, 3.85));
  float eyeH = mix(0.062, 0.012, blink);
  vec3 pe = vec3(abs(p.x) - 0.21, p.y - 0.22, p.z - 0.50);
  float eyes = sdEllipsoid(pe, vec3(0.095, eyeH, 0.06));
  if (eyes < d) { d = eyes; matId = 2.0; }

  // Cejas expresivas según emoción
  float browTilt = (u_sceneA.z > 2.5) ? -0.05 : ((u_sceneA.z > 0.5 && u_sceneA.z < 1.5) ? 0.04 : 0.0);
  vec3 pb = vec3(abs(p.x), p.y, p.z);
  float brows = sdCapsule(pb, vec3(0.11, 0.34 + browTilt, 0.51), vec3(0.31, 0.36 - browTilt, 0.47), 0.022);
  if (brows < d) { d = brows; matId = 2.0; }

  // Anillo halo cuántico orbital alrededor del avatar
  vec3 pr = p - vec3(0.0, 0.12, 0.0);
  float ca = cos(u_time * 0.7), sa = sin(u_time * 0.7);
  pr.xz = mat2(ca, -sa, sa, ca) * pr.xz;
  pr.yz = mat2(0.86, -0.5, 0.5, 0.86) * pr.yz;
  float halo = sdTorus(pr, vec2(1.08 + u_voice.x * 0.08, 0.016));
  if (halo < d) { d = halo; matId = 3.0; }

  return vec2(d, matId);
}

vec3 calcAvatarNormal(vec3 p) {
  vec2 e = vec2(0.0025, -0.0025);
  return normalize(
    e.xyy * mapAvatar(p + e.xyy).x +
    e.yyx * mapAvatar(p + e.yyx).x +
    e.yxy * mapAvatar(p + e.yxy).x +
    e.xxx * mapAvatar(p + e.xxx).x
  );
}

vec3 renderAvatar(vec3 ro, vec3 rd) {
  // Fondo de estudio holográfico con gradiente suave
  vec3 accent = vec3(0.28, 0.68, 1.0); // Neutral cian
  if (u_sceneA.z > 0.5 && u_sceneA.z < 1.5) accent = vec3(0.24, 0.86, 0.48);      // Feliz esmeralda
  else if (u_sceneA.z >= 1.5 && u_sceneA.z < 2.5) accent = vec3(0.72, 0.50, 1.0); // Cuántico violeta
  else if (u_sceneA.z >= 2.5) accent = vec3(0.98, 0.36, 0.30);                    // Alerta rojo

  vec3 bg = mix(vec3(0.03, 0.045, 0.08), accent * 0.14, smoothstep(-0.6, 0.8, rd.y));
  float t = 0.0;
  float matId = 0.0;
  bool hit = false;
  for (int i = 0; i < 72; i++) {
    vec3 p = ro + rd * t;
    vec2 res = mapAvatar(p);
    if (res.x < 0.002) { hit = true; matId = res.y; break; }
    t += res.x;
    if (t > 12.0) break;
  }
  if (!hit) return bg;

  vec3 p = ro + rd * t;
  vec3 n = calcAvatarNormal(p);
  vec3 keyDir = normalize(vec3(0.65, 0.75, 0.8));
  vec3 fillDir = normalize(vec3(-0.75, 0.25, 0.55));
  float diffKey = max(dot(n, keyDir), 0.0);
  float diffFill = max(dot(n, fillDir), 0.0);
  float fresnel = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
  vec3 halfV = normalize(keyDir - rd);
  float spec = pow(max(dot(n, halfV), 0.0), 48.0);

  if (matId > 2.5) {
    return accent * (1.2 + u_voice.x * 1.1);
  }
  if (matId > 1.5) {
    return accent * (1.35 + 0.45 * u_voice.x);
  }
  // Material orgánico-sintético PBR con dispersión subsuperficial (SSS) y luz de borde
  vec3 baseAlb = vec3(0.18, 0.22, 0.29);
  vec3 sss = accent * 0.28 * pow(clamp(dot(-rd, keyDir) * 0.5 + 0.5, 0.0, 1.0), 2.0);
  vec3 col = baseAlb * (0.15 + diffKey * 0.95 + diffFill * 0.35) + sss + vec3(0.85, 0.92, 1.0) * spec * 0.45 + accent * fresnel * 0.72;
  // Brillo interior sutil en la boca al hablar
  float mouthGlow = exp(-length(p - vec3(0.0, -0.17, 0.48)) * 9.0) * u_voice.x;
  col += accent * mouthGlow * 0.85;
  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  float mode = u_sceneA.x;
  float tod = u_sceneA.y;

  // Dirección del sol según hora del día
  float sunElev = mix(-0.15, 0.72, sin(clamp(tod, 0.0, 1.0) * 3.14159));
  vec3 sunDir = normalize(vec3(cos(tod * 3.14159 - 1.2), sunElev, -0.85));

  // Cámara orbital interactiva
  float yaw = u_voice.w + ((mode < 2.5) ? u_time * u_sceneB.y * 0.35 : sin(u_time * 0.5) * 0.18);
  float pitch = clamp(u_cam.x, -0.55, 0.55);
  float dist = (mode > 2.5) ? 3.35 : ((mode > 1.5) ? 5.65 : 4.2);
  dist *= clamp(u_cam.y, 0.5, 2.2);

  vec3 target = (mode < 0.5) ? vec3(0.0, 0.35, -8.0) : ((mode < 1.5) ? vec3(0.0, 0.8, -8.0) : vec3(0.0, 0.0, 0.0));
  vec3 ro;
  if (mode < 1.5) {
    ro = vec3(sin(yaw) * 2.5, 1.85 + pitch * 2.0, 4.0 - u_time * u_sceneB.y * 1.4);
    target = ro + vec3(sin(yaw * 0.4), -0.14 - pitch * 0.5, -1.0);
  } else {
    ro = vec3(sin(yaw) * cos(pitch) * dist, sin(pitch) * dist + 0.12, cos(yaw) * cos(pitch) * dist);
  }

  vec3 fw = normalize(target - ro);
  vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(rt, fw);
  vec3 rd = normalize(fw * 1.45 + rt * uv.x + up * uv.y);

  vec3 col;
  if (mode < 0.5) col = renderOcean(ro, rd, sunDir, tod);
  else if (mode < 1.5) col = renderMountains(ro, rd, sunDir, tod);
  else if (mode < 2.5) col = renderCosmos(ro, rd, sunDir);
  else col = renderAvatar(ro, rd);

  // Tone mapping ACES filmic + corrección gamma
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  outColor = vec4(col, 1.0);
}
`;
}

module.exports = {
  SCENE_UNIFORM_FLOATS,
  SCENE_UNIFORM_BYTES,
  FORMANT_TABLE,
  compileTextToSceneGraph,
  FormantSpeechSynthZeroGC,
  emitContinuous3DSceneShader
};
