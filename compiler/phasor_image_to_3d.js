'use strict';

// ============================================================================
// COMPILER/PHASOR_IMAGE_TO_3D.JS — Taller de Escultura 3D Simulado (6 Temporadas)
//                                  + Atlas Dual Frente/Espalda (512x256)
//                                  + Pedestal Giratorio + Brazo Robótico de Kora
//
// Resuelve el "Invariante Dorsal" propuesto por el usuario:
//   - Mitad izquierda del atlas (0..W):   Vista FRONTAL HD + Profundidad 3D
//   - Mitad derecha del atlas  (W..2*W):  Vista TRASERA (foto trasera real si se
//     subió, o espalda coherente inferida desde el perímetro de pelaje/cabello/
//     piel -> CERO ojos, boca ni lengua repetidos en la nuca!)
//   - En el mundo simulado, el avatar-robot de Kora esculpe la pieza sobre un
//     torno/pedestal giratorio durante las Temporadas 1..5 y se retira en Temp 6.
// ============================================================================

const SCULPT_3D_SEASONS = [
  { id: 1, name: 'Temp. 3D 1/6 · Armadura y Silueta',       thickScale: 0.16, domePow: 0.25, smoothPasses: 0, shadingAmt: 0.00, clayBlend: 0.82 },
  { id: 2, name: 'Temp. 3D 2/6 · Bloqueo en Arcilla',       thickScale: 0.42, domePow: 0.48, smoothPasses: 1, shadingAmt: 0.03, clayBlend: 0.65 },
  { id: 3, name: 'Temp. 3D 3/6 · Desbaste Orgánico 360°',   thickScale: 0.68, domePow: 0.74, smoothPasses: 3, shadingAmt: 0.06, clayBlend: 0.35 },
  { id: 4, name: 'Temp. 3D 4/6 · Invariante Dorsal',        thickScale: 0.86, domePow: 0.90, smoothPasses: 5, shadingAmt: 0.09, clayBlend: 0.12 },
  { id: 5, name: 'Temp. 3D 5/6 · Relieve y Pintura HD',     thickScale: 0.96, domePow: 1.00, smoothPasses: 7, shadingAmt: 0.14, clayBlend: 0.00 },
  { id: 6, name: 'Temp. 3D 6/6 · Escultura Pulida 360°',    thickScale: 1.00, domePow: 1.00, smoothPasses: 9, shadingAmt: 0.16, clayBlend: 0.00 }
];

function _segmentByPerimeterFloodFill(rgba, W, H) {
  const nPx = W * H;
  const isBg = new Uint8Array(nPx);
  const queue = new Int32Array(nPx);
  let qHead = 0, qTail = 0;

  const oTL = 0, oTR = (W - 1) * 4;
  const oBL = ((H - 1) * W) * 4, oBR = ((H - 1) * W + (W - 1)) * 4;
  const topR = (rgba[oTL] + rgba[oTR]) * 0.5, topG = (rgba[oTL + 1] + rgba[oTR + 1]) * 0.5, topB = (rgba[oTL + 2] + rgba[oTR + 2]) * 0.5;
  const botR = (rgba[oBL] + rgba[oBR]) * 0.5, botG = (rgba[oBL + 1] + rgba[oBR + 1]) * 0.5, botB = (rgba[oBL + 2] + rgba[oBR + 2]) * 0.5;

  const isBgLike = (idx) => {
    const o = idx * 4;
    const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
    const dTop = Math.abs(r - topR) + Math.abs(g - topG) + Math.abs(b - topB);
    const dBot = Math.abs(r - botR) + Math.abs(g - botG) + Math.abs(b - botB);
    return (dTop < 48 || dBot < 48);
  };

  for (let x = 0; x < W; x++) {
    const topIdx = x, botIdx = (H - 1) * W + x;
    if (!isBg[topIdx] && isBgLike(topIdx)) { isBg[topIdx] = 1; queue[qTail++] = topIdx; }
    if (!isBg[botIdx] && isBgLike(botIdx)) { isBg[botIdx] = 1; queue[qTail++] = botIdx; }
  }
  for (let y = 1; y < H - 1; y++) {
    const lIdx = y * W, rIdx = y * W + (W - 1);
    if (!isBg[lIdx] && isBgLike(lIdx)) { isBg[lIdx] = 1; queue[qTail++] = lIdx; }
    if (!isBg[rIdx] && isBgLike(rIdx)) { isBg[rIdx] = 1; queue[qTail++] = rIdx; }
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % W;
    const y = (idx - x) / W;
    if (x > 0) { const n = idx - 1; if (!isBg[n] && isBgLike(n)) { isBg[n] = 1; queue[qTail++] = n; } }
    if (x < W - 1) { const n = idx + 1; if (!isBg[n] && isBgLike(n)) { isBg[n] = 1; queue[qTail++] = n; } }
    if (y > 0) { const n = idx - W; if (!isBg[n] && isBgLike(n)) { isBg[n] = 1; queue[qTail++] = n; } }
    if (y < H - 1) { const n = idx + W; if (!isBg[n] && isBgLike(n)) { isBg[n] = 1; queue[qTail++] = n; } }
  }

  let fgCount = 0;
  for (let i = 0; i < nPx; i++) if (!isBg[i]) fgCount++;
  return { isBg, fgCount };
}

/**
 * Invariante Dorsal: sintetiza la vista TRASERA coherente de un objeto cuando solo se
 * tiene foto frontal (rellena cada fila desde el color del pelaje/cabello/piel del borde
 * izquierdo y derecho hacia el centro -> CERO ojos, nariz ni lengua en la nuca!).
 */
function synthesizeCoherentBackViewZeroGC(frontRgba, isBg, W, H) {
  const back = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    const row = y * W;
    // Encontrar extremos izquierdo y derecho del primer plano en esta fila
    let xL = -1, xR = -1;
    for (let x = 0; x < W; x++) {
      if (!isBg[row + x]) {
        if (xL < 0) xL = x;
        xR = x;
      }
    }
    if (xL < 0 || xR <= xL) continue;
    // Muestrear color del pelaje/cabello/borde a 3 px hacia adentro de cada costado
    const sampleL = Math.min(xR, xL + 3);
    const sampleR = Math.max(xL, xR - 3);
    const oL = (row + sampleL) * 4;
    const oR = (row + sampleR) * 4;
    const rL = frontRgba[oL], gL = frontRgba[oL + 1], bL = frontRgba[oL + 2];
    const rR = frontRgba[oR], gR = frontRgba[oR + 1], bR = frontRgba[oR + 2];
    const span = Math.max(1, xR - xL);
    for (let x = xL; x <= xR; x++) {
      const t = (x - xL) / span;
      // Interpolación suave de costado a costado + ligera variación de textura orgánica (sin rasgos faciales!)
      const tex = (Math.sin(x * 0.45 + y * 0.35) * 5.0) | 0;
      const oo = (row + x) * 4;
      back[oo]     = Math.max(0, Math.min(255, ((rL * (1 - t) + rR * t) * 0.94 + tex) | 0));
      back[oo + 1] = Math.max(0, Math.min(255, ((gL * (1 - t) + gR * t) * 0.94 + tex) | 0));
      back[oo + 2] = Math.max(0, Math.min(255, ((bL * (1 - t) + bR * t) * 0.94 + tex) | 0));
      back[oo + 3] = 255;
    }
  }
  return back;
}

/**
 * Construye el Atlas Dual Frente + Espalda (2*W x H) para la Temporada `seasonId` (1..6).
 * Si `backRgbaOrNull` es proporcionado (foto trasera real), usa esa vista; si no, aplica
 * el Invariante Dorsal (`synthesizeCoherentBackViewZeroGC`) para evitar cara repetida atrás!
 */
function buildSculpt3DSeasonZeroGC(rgba, W = 256, H = 256, seasonId = 6, backRgbaOrNull = null) {
  const cfg = SCULPT_3D_SEASONS[Math.max(0, Math.min(SCULPT_3D_SEASONS.length - 1, seasonId - 1))];
  const nPx = W * H;
  const dist = new Float32Array(nPx);
  const tmp = new Float32Array(nPx);

  const { isBg, fgCount } = _segmentByPerimeterFloodFill(rgba, W, H);
  const isFullFrame = (fgCount / nPx) > 0.94;
  const INF = 1e6;

  if (isFullFrame) {
    for (let y = 0; y < H; y++) {
      const ny = (y / (H - 1)) * 2 - 1;
      for (let x = 0; x < W; x++) {
        const nx = (x / (W - 1)) * 2 - 1;
        const edge = Math.max(0, 1 - Math.max(Math.abs(nx), Math.abs(ny)));
        dist[y * W + x] = Math.min(1, Math.sqrt(Math.min(1, edge * 4.5))) * (W * 0.25);
      }
    }
  } else {
    for (let i = 0; i < nPx; i++) dist[i] = isBg[i] ? 0 : INF;
    for (let y = 1; y < H - 1; y++) {
      const row = y * W, prev = (y - 1) * W;
      for (let x = 1; x < W - 1; x++) {
        const idx = row + x;
        let d = dist[idx];
        if (d > 0) {
          const d1 = dist[idx - 1] + 1.0, d2 = dist[prev + x] + 1.0;
          const d3 = dist[prev + x - 1] + 1.414, d4 = dist[prev + x + 1] + 1.414;
          if (d1 < d) d = d1; if (d2 < d) d = d2; if (d3 < d) d = d3; if (d4 < d) d = d4;
          dist[idx] = d;
        }
      }
    }
    for (let y = H - 2; y >= 1; y--) {
      const row = y * W, next = (y + 1) * W;
      for (let x = W - 2; x >= 1; x--) {
        const idx = row + x;
        let d = dist[idx];
        if (d > 0) {
          const d1 = dist[idx + 1] + 1.0, d2 = dist[next + x] + 1.0;
          const d3 = dist[next + x - 1] + 1.414, d4 = dist[next + x + 1] + 1.414;
          if (d1 < d) d = d1; if (d2 < d) d = d2; if (d3 < d) d = d3; if (d4 < d) d = d4;
          dist[idx] = d;
        }
      }
    }
  }

  let maxD = 1.0;
  for (let i = 0; i < nPx; i++) if (dist[i] > maxD) maxD = dist[i];
  const invMax = 1.0 / Math.max(4.0, maxD);

  for (let i = 0; i < nPx; i++) {
    if (dist[i] <= 0.4) { dist[i] = 0; continue; }
    const t = Math.min(1.0, dist[i] * invMax);
    const dome = Math.pow(Math.sqrt(Math.max(0.0, 1.0 - (1.0 - t) * (1.0 - t))), cfg.domePow);
    const o = i * 4;
    const lum = (0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2]) / 255;
    dist[i] = Math.min(1.0, (dome * (1.0 - cfg.shadingAmt) + lum * cfg.shadingAmt * t) * cfg.thickScale);
  }

  for (let pass = 0; pass < cfg.smoothPasses; pass++) {
    for (let y = 1; y < H - 1; y++) {
      const r0 = (y - 1) * W, r1 = y * W, r2 = (y + 1) * W;
      for (let x = 1; x < W - 1; x++) {
        const idx = r1 + x;
        if (!isFullFrame && isBg[idx]) { tmp[idx] = 0; continue; }
        tmp[idx] = (dist[r0 + x] + dist[r2 + x] + dist[idx - 1] + dist[idx + 1] + dist[idx] * 2.0) / 6.0;
      }
    }
    dist.set(tmp);
  }

  // Vista trasera: foto real si la subió el usuario, o espalda coherente inferida (CERO rostro atrás!)
  const backRgba = backRgbaOrNull || synthesizeCoherentBackViewZeroGC(rgba, isBg, W, H);
  const atlasW = W * 2;
  const atlas = new Uint8Array(atlasW * H * 4);
  const frontOnly = new Uint8Array(nPx * 4);

  // En Temp 1..3 la pieza se ve parcialmente en arcilla de escultor gris-terracota y se va pintando en Temp 4..6!
  const cb = cfg.clayBlend, icb = 1.0 - cb;
  let gradSum = 0, fgPix = 0;
  for (let y = 0; y < H; y++) {
    const row = y * W;
    const aRow = y * atlasW;
    for (let x = 0; x < W; x++) {
      const idx = row + x;
      const o = idx * 4;
      const h = dist[idx];
      const aByte = (h <= 0.015) ? 0 : Math.max(8, Math.min(255, Math.round(h * 255)));
      if (aByte > 0) {
        fgPix++;
        if (idx > W) gradSum += Math.abs(h - dist[idx - 1]) + Math.abs(h - dist[idx - W]);
      }
      // Mitad izquierda del atlas: FRENTE
      const fr = (rgba[o] * icb + 188 * cb) | 0;
      const fg = (rgba[o + 1] * icb + 174 * cb) | 0;
      const fb = (rgba[o + 2] * icb + 162 * cb) | 0;
      const fOff = (aRow + x) * 4;
      atlas[fOff] = fr; atlas[fOff + 1] = fg; atlas[fOff + 2] = fb; atlas[fOff + 3] = aByte;
      frontOnly[o] = fr; frontOnly[o + 1] = fg; frontOnly[o + 2] = fb; frontOnly[o + 3] = aByte;

      // Mitad derecha del atlas: ESPALDA COHERENTE (sin cara repetida!)
      const br = (backRgba[o] * icb + 188 * cb) | 0;
      const bg = (backRgba[o + 1] * icb + 174 * cb) | 0;
      const bb = (backRgba[o + 2] * icb + 162 * cb) | 0;
      const bOff = (aRow + W + x) * 4;
      atlas[bOff] = br; atlas[bOff + 1] = bg; atlas[bOff + 2] = bb; atlas[bOff + 3] = aByte;
    }
  }

  const avgGrad = (gradSum / Math.max(1, fgPix)) / Math.max(0.1, cfg.thickScale);
  const smoothnessPct = Number(Math.max(25, Math.min(99.5, (1.0 - avgGrad * 6.5) * 100 + cfg.smoothPasses * 2.2)).toFixed(1));
  const volumePct = Number((cfg.thickScale * 100).toFixed(1));
  const overall3dPct = Number((volumePct * 0.45 + smoothnessPct * 0.55).toFixed(1));

  return {
    seasonId: cfg.id,
    seasonName: cfg.name,
    rgbaDepth: frontOnly,     // Compatibilidad Exp 54/55
    atlasRgba: atlas,         // Atlas Dual 512x256 (Frente | Espalda)
    atlasWidth: atlasW,
    width: W,
    height: H,
    hasRealBackPhoto: Boolean(backRgbaOrNull),
    foregroundPct: Number(((fgCount / nPx) * 100).toFixed(1)),
    maxDepthPx: Number(maxD.toFixed(1)),
    smoothnessPct,
    volumePct,
    overall3dPct
  };
}

function buildRgbaDepthVolumeZeroGC(rgba, W = 256, H = 256) {
  return buildSculpt3DSeasonZeroGC(rgba, W, H, 6, null);
}

/**
 * Shader WebGL2 del Taller de Escultura 3D (~125 líneas, compila en < 300 ms en ANGLE/D3D11!):
 *   - Muestrea Atlas Dual (mitad izquierda = Frente, mitad derecha = Espalda coherente)
 *   - Pedestal giratorio de escultor (torno)
 *   - Brazo robótico del Avatar Kora esculpiendo activamente mientras uSculptActive > 0.5!
 */
function emitImageTo3dGlsl300() {
  return `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uOrbit;
uniform vec2 uPan;
uniform float uZoom;
uniform float uSculptActive;
uniform sampler2D uImg3dTex;
out vec4 fragColor;

float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);}
float sdCapsule(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-5),0.0,1.0);return length(pa-ba*h)-r;}
float sdCyl(vec3 p,float h,float r){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.0)+length(max(d,0.0));}

// Lee profundidad desde la mitad izquierda del atlas (0..0.5) con suavizado 5-tap
float sampleDepth(vec2 uv) {
  if (uv.x < 0.01 || uv.x > 0.99 || uv.y < 0.01 || uv.y > 0.99) return 0.0;
  float e = 0.004;
  vec2 auv = vec2(uv.x * 0.5, uv.y);
  float c = texture(uImg3dTex, auv).a;
  if (c < 0.02) return 0.0;
  return (c * 2.0
    + texture(uImg3dTex, auv + vec2(e, 0.0)).a
    + texture(uImg3dTex, auv - vec2(e, 0.0)).a
    + texture(uImg3dTex, auv + vec2(0.0, e * 2.0)).a
    + texture(uImg3dTex, auv - vec2(0.0, e * 2.0)).a) / 6.0;
}

float sdImgVolume(vec3 p) {
  float breath = 1.0 + sin(uTime * 2.2) * 0.010;
  vec3 q = p;
  q.y -= 0.14;
  q /= breath;
  vec2 uv = vec2(q.x / 1.36 + 0.5, 0.5 - q.y / 1.36);
  vec3 b = abs(q) - vec3(0.68, 0.68, 0.46);
  float boxD = length(max(b, 0.0));
  if (boxD > 0.04) return boxD + 0.01;
  float h = sampleDepth(uv);
  if (h < 0.03) return max(boxD, 0.025);
  float thick = h * 0.44;
  return (abs(q.z) - thick) * 0.55;
}

vec2 mapScene(vec3 p) {
  float dFloor = p.y + 0.58;
  // Pedestal/torno de escultor
  float dPed = sdCyl(p - vec3(0.0, -0.50, 0.0), 0.08, 0.62);
  float dObj = sdImgVolume(p);
  // Brazo robótico del Avatar Kora esculpiendo en el taller mientras uSculptActive > 0.5!
  float dArm = 1e5;
  if (uSculptActive > 0.5) {
    vec3 tip = vec3(sin(uTime * 3.4) * 0.36, 0.12 + cos(uTime * 2.7) * 0.28, 0.46);
    vec3 elb = vec3(0.82, 0.48, 0.62);
    dArm = min(sdCapsule(p, vec3(1.15, -0.45, 0.72), elb, 0.055),
               min(sdCapsule(p, elb, tip, 0.042), length(p - tip) - 0.055));
  }
  float dBest = dFloor; float mId = 1.0;
  if (dPed < dBest) { dBest = dPed; mId = 3.0; }
  if (dArm < dBest) { dBest = dArm; mId = 4.0; }
  if (dObj < dBest) { dBest = dObj; mId = 2.0; }
  return vec2(dBest, mId);
}

vec3 calcNormal(vec3 p) {
  vec3 n = vec3(0.0);
  for (int i = min(0, int(uTime * 0.0)); i < 4; i++) {
    vec3 e = 0.5773 * (2.0 * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.0);
    n += e * mapScene(p + 0.004 * e).x;
  }
  return normalize(n);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float dist = 2.45 / max(0.35, uZoom);
  vec3 target = vec3(0.0, 0.12 + uPan.y, 0.0);
  vec3 camRight = vec3(cos(uOrbit.x), 0.0, -sin(uOrbit.x));
  target += camRight * uPan.x;
  vec3 ro = target + vec3(sin(uOrbit.x) * dist, 0.22 + uOrbit.y * dist * 0.75, cos(uOrbit.x) * dist);
  vec3 ww = normalize(target - ro);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 rd = normalize(uv.x * uu + uv.y * cross(uu, ww) + 1.55 * ww);
  vec3 lightDir = normalize(vec3(0.55, 0.82, 0.68));
  vec3 skyTop = vec3(0.14, 0.22, 0.34);
  vec3 skyHor = vec3(0.42, 0.50, 0.62);
  vec3 col = mix(skyHor, skyTop, clamp(rd.y * 1.4 + 0.15, 0.0, 1.0));

  float t = 0.0, matId = 0.0;
  for (int i = min(0, int(uTime * 0.0)); i < 72; i++) {
    vec2 h = mapScene(ro + rd * t);
    if (h.x < 0.002) { matId = h.y; break; }
    t += max(0.003, h.x * 0.65);
    if (t > 14.0) break;
  }

  if (matId > 0.5) {
    vec3 p = ro + rd * t;
    vec3 n = calcNormal(p);
    float diff = max(dot(n, lightDir), 0.0);
    float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
    if (matId > 3.5) {
      // Brazo robótico metálico de Kora con punta luminosa cian
      col = vec3(0.24, 0.34, 0.46) * (0.45 + 0.65 * diff) + vec3(0.35, 0.85, 1.0) * fres * 0.65;
    } else if (matId > 2.5) {
      // Pedestal giratorio de madera/mármol de taller
      col = vec3(0.36, 0.28, 0.22) * (0.45 + 0.60 * diff);
    } else if (matId > 1.5) {
      float breath = 1.0 + sin(uTime * 2.2) * 0.010;
      vec3 q = (p - vec3(0.0, 0.14, 0.0)) / breath;
      vec2 tuv = clamp(vec2(q.x / 1.36 + 0.5, 0.5 - q.y / 1.36), 0.005, 0.995);
      // Invariante Dorsal: Frente (mitad izquierda 0..0.5) cuando q.z >= 0; Espalda coherente (0.5..1.0) cuando q.z < 0!
      vec3 cFront = texture(uImg3dTex, vec2(tuv.x * 0.5, tuv.y)).rgb;
      vec3 cBack  = texture(uImg3dTex, vec2(0.5 + tuv.x * 0.5, tuv.y)).rgb;
      float backMix = smoothstep(0.04, -0.04, q.z);
      vec3 alb = mix(cFront, cBack, backMix);
      float microGrain = (noise2(p.xy * 110.0 + p.z * 95.0) - 0.5) * 0.045;
      vec3 nSoft = normalize(n + vec3(microGrain, -microGrain, microGrain * 0.5));
      float dSoft = max(dot(nSoft, lightDir), 0.0);
      float satinSpec = pow(max(dot(reflect(-lightDir, nSoft), -rd), 0.0), 14.0) * 0.065;
      col = (alb + microGrain * 0.35) * (0.46 + 0.58 * dSoft) + vec3(1.0, 0.96, 0.90) * (satinSpec + fres * 0.035);
    } else {
      float sh = smoothstep(0.18, 0.95, length(p.xz));
      vec3 ground = vec3(0.24, 0.27, 0.32) * (0.94 + 0.06 * sin(p.x * 4.0) * cos(p.z * 4.0));
      col = ground * (0.45 + 0.55 * diff) * (0.58 + 0.42 * sh);
    }
    col = pow(clamp(col / (col + vec3(0.45)) * 1.28, 0.0, 1.0), vec3(0.94));
  }
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    SCULPT_3D_SEASONS,
    synthesizeCoherentBackViewZeroGC,
    buildSculpt3DSeasonZeroGC,
    buildRgbaDepthVolumeZeroGC,
    emitImageTo3dGlsl300
  };
}
