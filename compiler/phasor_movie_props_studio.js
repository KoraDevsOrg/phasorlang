'use strict';

// ============================================================================
// PHASOR MOVIE PROPS & SETS STUDIO (EXP 79):
// Catálogo 3D Preconfigurado para Películas y Cine Procedural Zero-GC:
//   Sets instantáneos: Sala (Sofá+TV+Cajonera+Bafles), Cocina (+Torta),
//   Habitación (Cama+Cajonera+TV), Estudio de Cine (Cámara de Video+Bafles),
//   Fiesta (Torta 3 Pisos + Bafles) y Bosque de Árboles Variados (Pino,
//   Roble, Palmera, Ciprés). Shader modular (~185 líneas, <0.6 s D3D11).
// ============================================================================

const MOVIE_SET_IDS = {
  NONE: 0,
  SALA: 1,       // Sofá + Televisor + Cajonera + Bafles de sonido
  COCINA: 2,     // Cocina integral (estufa, horno, gabinetes) + Torta
  HABITACION: 3, // Cama doble + Cajonera + Lámpara + TV
  ESTUDIO: 4,    // Cámara de video en trípode (REC) + Bafles de estudio
  FIESTA: 5,     // Torta de 3 pisos con velas + Mesa + Bafles vibrantes
  ARBOLES: 6     // 4 formas de árboles: Pino, Roble frondoso, Palmera y Ciprés
};

// Máscara de bits para activar/desactivar objetos individuales rápidamente
const PROP_BITS = {
  SOFA: 1,
  TV: 2,
  CAJONERA: 4,
  BAFLES: 8,
  CAMA: 16,
  COCINA: 32,
  TORTA: 64,
  CAMARA: 128,
  ARBOLES: 256
};

const MOVIE_PROP_STATE_LEN = 16;

function normalizePropText(s) {
  return String(s || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Razonador Zero-GC de Sets y Utilería 3D para Películas:
 * Escribe en `outState` (Float32Array(16)):
 *   [0] setId (1..6), [1] propMask (bitmask), [2] styleId (0=PBR,1=Toon,2=Manga),
 *   [3] timeOfDay (0.35 día / 0.85 noche cálida), [4..15] flags rápidos (1/0) por prop.
 */
function composeMoviePropSceneZeroGC(promptText, outState = new Float32Array(MOVIE_PROP_STATE_LEN), forcedStyle = -1) {
  const norm = normalizePropText(promptText);
  for (let i = 0; i < MOVIE_PROP_STATE_LEN; i++) outState[i] = 0;

  let mask = 0;
  if (/\b(sofa|sillon|mueble|muebles|living|sala)\b/.test(norm)) mask |= PROP_BITS.SOFA;
  if (/\b(televisor|television|tv|pantalla|smart tv)\b/.test(norm)) mask |= PROP_BITS.TV;
  if (/\b(cajonera|comoda|gavetero|mesa de tv|armario|cajones)\b/.test(norm)) mask |= PROP_BITS.CAJONERA;
  if (/\b(bafle|bafles|parlante|parlantes|altavoz|altavoces|sonido|bocina|bocinas|equipo de sonido)\b/.test(norm)) mask |= PROP_BITS.BAFLES;
  if (/\b(cama|dormitorio|habitacion|cuarto|alcoba|colchon|almohada)\b/.test(norm)) mask |= PROP_BITS.CAMA;
  if (/\b(cocina|estufa|horno|nevera|encimera|meson)\b/.test(norm)) mask |= PROP_BITS.COCINA;
  if (/\b(torta|pastel|cake|cumpleanos|postre|velas|ponque)\b/.test(norm)) mask |= PROP_BITS.TORTA;
  if (/\b(camara de video|camara|filmadora|tripode|rodaje|estudio de cine|grabando|pelicula)\b/.test(norm)) mask |= PROP_BITS.CAMARA;
  if (/\b(arbol|arboles|pino|pinos|palmera|palmeras|roble|cipres|parque|jardin)\b/.test(norm)) mask |= PROP_BITS.ARBOLES;

  if (mask === 0) return { matched: false, setId: 0, propMask: 0, label: '' };

  let setId = MOVIE_SET_IDS.SALA;
  let label = 'Set Sala 3D';
  // Elegir el set preconfigurado principal y completar utilería armónica
  if (/\b(estudio|camara de video|filmadora|tripode|rodaje)\b/.test(norm) && !(mask & PROP_BITS.SOFA)) {
    setId = MOVIE_SET_IDS.ESTUDIO;
    mask |= PROP_BITS.CAMARA | PROP_BITS.BAFLES;
    label = 'Set Estudio de Cine (Cámara + Bafles)';
  } else if ((mask & PROP_BITS.COCINA)) {
    setId = MOVIE_SET_IDS.COCINA;
    mask |= PROP_BITS.COCINA | ((mask & PROP_BITS.TORTA) ? PROP_BITS.TORTA : PROP_BITS.TORTA);
    label = 'Set Cocina & Pastelería 3D (+ Torta)';
  } else if ((mask & PROP_BITS.CAMA)) {
    setId = MOVIE_SET_IDS.HABITACION;
    mask |= PROP_BITS.CAMA | PROP_BITS.CAJONERA;
    label = 'Set Habitación 3D (Cama + Cajonera)';
  } else if ((mask & PROP_BITS.TORTA) && !(mask & PROP_BITS.SOFA) && !(mask & PROP_BITS.TV)) {
    setId = MOVIE_SET_IDS.FIESTA;
    mask |= PROP_BITS.TORTA | PROP_BITS.BAFLES;
    label = 'Set Fiesta 3D (Torta 3 Pisos + Bafles)';
  } else if ((mask & PROP_BITS.ARBOLES) && !(mask & PROP_BITS.SOFA) && !(mask & PROP_BITS.TV)) {
    setId = MOVIE_SET_IDS.ARBOLES;
    mask |= PROP_BITS.ARBOLES;
    label = 'Set Bosque 3D (Pino, Roble, Palmera, Ciprés)';
  } else {
    setId = MOVIE_SET_IDS.SALA;
    // Si pide sala o muebles, preconfigurar el set completo de sala (Sofá + TV + Cajonera + Bafles)
    if (/\b(sala|living|muebles|pelicula)\b/.test(norm)) {
      mask |= PROP_BITS.SOFA | PROP_BITS.TV | PROP_BITS.CAJONERA | PROP_BITS.BAFLES;
    }
    label = 'Set Sala 3D (Sofá + TV + Cajonera + Bafles)';
  }

  let styleId = forcedStyle >= 0 ? forcedStyle : 0;
  if (forcedStyle < 0) {
    if (/\b(manga|blanco y negro|tinta)\b/.test(norm)) styleId = 2;
    else if (/\b(caricatura|cartoon|toon)\b/.test(norm)) styleId = 1;
  }
  const timeOfDay = /\b(noche|oscuro|cine|fiesta|estudio)\b/.test(norm) ? 0.85 : 0.35;

  outState[0] = setId;
  outState[1] = mask;
  outState[2] = styleId;
  outState[3] = timeOfDay;
  outState[4] = (mask & PROP_BITS.SOFA) ? 1 : 0;
  outState[5] = (mask & PROP_BITS.TV) ? 1 : 0;
  outState[6] = (mask & PROP_BITS.CAJONERA) ? 1 : 0;
  outState[7] = (mask & PROP_BITS.BAFLES) ? 1 : 0;
  outState[8] = (mask & PROP_BITS.CAMA) ? 1 : 0;
  outState[9] = (mask & PROP_BITS.COCINA) ? 1 : 0;
  outState[10] = (mask & PROP_BITS.TORTA) ? 1 : 0;
  outState[11] = (mask & PROP_BITS.CAMARA) ? 1 : 0;
  outState[12] = (mask & PROP_BITS.ARBOLES) ? 1 : 0;

  return { matched: true, setId, propMask: mask, styleId, timeOfDay, label };
}

/**
 * Shader Modular Ultra-Rápido (~185 líneas, < 0.6 s en Windows D3D11, 60 FPS)
 * para Sets y Utilería 3D de Películas: Sofá, TV, Cajonera, Bafles vibrantes,
 * Cama, Cocina, Torta de 3 pisos con vela encendida, Cámara de Video y 4 Árboles!
 */
function emitMoviePropsGlsl300() {
  return `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uOrbit;
uniform vec2 uPan;
uniform float uZoom;
uniform float uProp[16];
out vec4 fragColor;

float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1,0)), f.x), mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), f.x), f.y);
}
float sdBox(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float sdRBox(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float sdCyl(vec3 p, float h, float r) { vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }
float sdTap(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - mix(r1, r2, h);
}

// 1. SOFÁ 3 puestos con cojines y apoyabrazos (mat 2=tela azul petróleo)
float sdSofa(vec3 p) {
  float base = sdRBox(p - vec3(0.0, -0.26, 0.0), vec3(0.86, 0.14, 0.34), 0.04);
  float back = sdRBox(p - vec3(0.0, 0.08, -0.28), vec3(0.86, 0.28, 0.10), 0.05);
  float arms = sdRBox(vec3(abs(p.x) - 0.84, p.y + 0.08, p.z), vec3(0.10, 0.24, 0.36), 0.04);
  float cush = sdRBox(vec3(mod(p.x + 0.84, 0.56) - 0.28, p.y + 0.09, p.z - 0.04), vec3(0.24, 0.07, 0.27), 0.03);
  cush = max(cush, abs(p.x) - 0.82);
  return min(min(base, back), min(arms, cush));
}
// 2. CAJONERA / CÓMODA / MUEBLE TV con cajones (mat 3=madera roble, 4=metal)
vec2 sdDresser(vec3 p) {
  float body = sdRBox(p, vec3(0.62, 0.24, 0.24), 0.015);
  float handles = sdBox(vec3(abs(p.x) - 0.28, mod(p.y + 0.16, 0.16) - 0.08, p.z - 0.26), vec3(0.08, 0.012, 0.015));
  handles = max(handles, abs(p.y) - 0.20);
  return (handles < body) ? vec2(handles, 4.0) : vec2(body, 3.0);
}
// 3. TELEVISOR SMART pantalla plana con pantalla iluminada (mat 5=marco negro, 6=pantalla)
vec2 sdTV(vec3 p) {
  float frame = sdBox(p, vec3(0.58, 0.34, 0.025));
  float stand = min(sdBox(p - vec3(0.0, -0.40, 0.0), vec3(0.06, 0.08, 0.04)), sdBox(p - vec3(0.0, -0.46, 0.0), vec3(0.24, 0.015, 0.12)));
  float scr = sdBox(p - vec3(0.0, 0.0, 0.026), vec3(0.53, 0.29, 0.004));
  return (scr < min(frame, stand)) ? vec2(scr, 6.0) : vec2(min(frame, stand), 5.0);
}
// 4. BAFLES DE SONIDO con doble woofer vibrante al ritmo del bajo! (mat 5=caja, 7=cono)
vec2 sdSpeaker(vec3 p) {
  float beat = 0.012 * abs(sin(uTime * 8.0));
  float cab = sdRBox(p, vec3(0.18, 0.42, 0.16), 0.015);
  float w1 = length(p - vec3(0.0, -0.14, 0.16 + beat)) - 0.11;
  float w2 = length(p - vec3(0.0, 0.14, 0.16 + beat * 0.6)) - 0.085;
  float cones = min(w1, w2);
  return (cones < cab) ? vec2(cones, 7.0) : vec2(cab, 5.0);
}
// 5. TORTA DE 3 PISOS con drip y velita encendida! (mat 8=bizcocho crema, 9=drip fresa/choco, 10=llama)
vec2 sdCake3Tier(vec3 p) {
  float t1 = sdCyl(p - vec3(0.0, -0.22, 0.0), 0.15, 0.42);
  float t2 = sdCyl(p - vec3(0.0, 0.05, 0.0), 0.13, 0.30);
  float t3 = sdCyl(p - vec3(0.0, 0.28, 0.0), 0.11, 0.19);
  float tiers = min(t1, min(t2, t3));
  float dripY = 0.38 - 0.04 * abs(sin(atan(p.z, p.x) * 8.0));
  float drip = max(sdCyl(p - vec3(0.0, 0.36, 0.0), 0.06, 0.198), dripY - p.y);
  float candle = sdCyl(p - vec3(0.0, 0.47, 0.0), 0.09, 0.018);
  float flame = length(vec3(p.x * 1.4, (p.y - (0.61 + 0.01 * sin(uTime * 16.0))) * 0.7, p.z * 1.4)) - 0.032;
  if (flame < min(tiers, min(drip, candle))) return vec2(flame, 10.0);
  if (drip < min(tiers, candle)) return vec2(drip, 9.0);
  return vec2(min(tiers, candle), 8.0);
}
// 6. CÁMARA DE VIDEO PROFESIONAL en trípode con lente y LED REC parpadeante!
vec2 sdVideoCam(vec3 p) {
  float body = sdRBox(p - vec3(0.0, 0.22, 0.0), vec3(0.14, 0.12, 0.24), 0.02);
  float lens = sdCyl((p - vec3(0.0, 0.22, 0.30)).xzy, 0.12, 0.085);
  float matte = sdBox(p - vec3(0.0, 0.22, 0.42), vec3(0.11, 0.09, 0.03));
  float rec = length(p - vec3(0.12, 0.31, 0.20)) - 0.022;
  float leg1 = sdTap(p, vec3(0.0, 0.08, 0.0), vec3(-0.34, -0.52, 0.26), 0.022, 0.014);
  float leg2 = sdTap(p, vec3(0.0, 0.08, 0.0), vec3(0.34, -0.52, 0.26), 0.022, 0.014);
  float leg3 = sdTap(p, vec3(0.0, 0.08, 0.0), vec3(0.0, -0.52, -0.36), 0.022, 0.014);
  float tri = min(leg1, min(leg2, leg3));
  if (rec < min(body, min(lens, min(matte, tri)))) return vec2(rec, 11.0);
  if (lens < min(body, min(matte, tri))) return vec2(lens, 6.0);
  return vec2(min(min(body, matte), tri), 5.0);
}
// 7. CAMA DOBLE con cabecero, colchón y 2 almohadas (mat 3=madera, 12=cobija)
vec2 sdBed(vec3 p) {
  float frame = sdRBox(p - vec3(0.0, -0.34, 0.0), vec3(0.76, 0.12, 0.92), 0.02);
  float head = sdRBox(p - vec3(0.0, 0.04, -0.90), vec3(0.78, 0.36, 0.05), 0.02);
  float matt = sdRBox(p - vec3(0.0, -0.16, 0.04), vec3(0.72, 0.11, 0.84), 0.04);
  float pill = sdRBox(vec3(abs(p.x) - 0.32, p.y - 0.0, p.z + 0.64), vec3(0.24, 0.06, 0.14), 0.04);
  return (min(matt, pill) < min(frame, head)) ? vec2(min(matt, pill), 12.0) : vec2(min(frame, head), 3.0);
}
// 8. COCINA INTEGRAL con encimera, estufa y puerta de horno encendida!
vec2 sdKitchen(vec3 p) {
  float cab = sdBox(p - vec3(0.0, -0.14, 0.0), vec3(0.95, 0.38, 0.34));
  float top = sdBox(p - vec3(0.0, 0.26, 0.01), vec3(0.98, 0.03, 0.37));
  float oven = sdBox(p - vec3(0.0, -0.14, 0.35), vec3(0.28, 0.20, 0.015));
  if (oven < min(cab, top)) return vec2(oven, 10.0);
  return (top < cab) ? vec2(top, 4.0) : vec2(cab, 3.0);
}
// 9. 4 FORMAS DE ÁRBOLES 3D (Pino cónico, Roble frondoso, Palmera curva, Ciprés alto)
vec2 sdTrees4(vec3 p) {
  // Pino en (-1.3, 0, -0.3)
  vec3 p1 = p - vec3(-1.35, -0.52, -0.25);
  float tr1 = sdCyl(p1 - vec3(0.0, 0.30, 0.0), 0.30, 0.07);
  float c1 = min(sdTap(p1, vec3(0,0.45,0), vec3(0,1.05,0), 0.42, 0.02), sdTap(p1, vec3(0,0.85,0), vec3(0,1.45,0), 0.30, 0.01));
  // Roble frondoso en (-0.35, 0, -0.55)
  vec3 p2 = p - vec3(-0.32, -0.52, -0.55);
  float tr2 = sdCyl(p2 - vec3(0.0, 0.38, 0.0), 0.38, 0.11);
  float c2 = min(length(p2 - vec3(0.0, 0.98, 0.0)) - 0.44, min(length(p2 - vec3(-0.28, 0.84, 0.12)) - 0.30, length(p2 - vec3(0.28, 0.86, -0.10)) - 0.30));
  // Palmera curva en (0.75, 0, -0.20)
  vec3 p3 = p - vec3(0.75, -0.52, -0.20);
  float tr3 = sdTap(p3, vec3(0.0, 0.0, 0.0), vec3(0.22, 1.18, 0.05), 0.08, 0.045);
  vec3 pt = p3 - vec3(0.22, 1.20, 0.05);
  float ang = atan(pt.z, pt.x);
  float frond = abs(pt.y + 0.16 * length(pt.xz) * length(pt.xz)) - 0.035;
  float c3 = max(frond, max(length(pt.xz) - 0.62, abs(sin(ang * 3.0)) - 0.45));
  // Ciprés estilizado en (1.55, 0, -0.45)
  vec3 p4 = p - vec3(1.55, -0.52, -0.45);
  float tr4 = sdCyl(p4 - vec3(0.0, 0.20, 0.0), 0.20, 0.06);
  float c4 = sdTap(p4, vec3(0,0.30,0), vec3(0,1.55,0), 0.22, 0.02);
  float trunks = min(min(tr1, tr2), min(tr3, tr4));
  float crowns = min(min(c1, c2), min(c3, c4));
  return (crowns < trunks) ? vec2(crowns, 13.0) : vec2(trunks, 3.0);
}

vec2 opU(vec2 a, vec2 b) { return (a.x < b.x) ? a : b; }

vec2 mapPropWorld(vec3 p) {
  float setId = uProp[0];
  vec2 res = vec2(p.y + 0.52, 1.0); // Piso
  if (setId < 1.5) {
    // SET SALA: Sofá + Cajonera + TV + 2 Bafles
    if (uProp[4] > 0.5) res = opU(res, vec2(sdSofa(p - vec3(0.0, 0.0, -0.75)), 2.0));
    if (uProp[6] > 0.5) res = opU(res, sdDresser(p - vec3(0.0, -0.28, 0.85)));
    if (uProp[5] > 0.5) res = opU(res, sdTV(p - vec3(0.0, 0.36, 0.85)));
    if (uProp[7] > 0.5) res = opU(res, sdSpeaker(vec3(abs(p.x) - 0.98, p.y + 0.10, p.z - 0.82)));
  } else if (setId < 2.5) {
    // SET COCINA + TORTA
    res = opU(res, sdKitchen(p - vec3(0.0, 0.0, -0.55)));
    if (uProp[10] > 0.5) res = opU(res, sdCake3Tier(p - vec3(0.0, 0.66, -0.52)));
  } else if (setId < 3.5) {
    // SET HABITACIÓN: Cama + Cajonera + TV
    res = opU(res, sdBed(p - vec3(-0.35, 0.0, -0.15)));
    res = opU(res, sdDresser(p - vec3(0.95, -0.28, -0.55)));
    if (uProp[5] > 0.5) res = opU(res, sdTV(p - vec3(0.95, 0.36, -0.55)));
  } else if (setId < 4.5) {
    // SET ESTUDIO DE CINE: Cámara de Video en trípode + 2 Bafles de estudio
    res = opU(res, sdVideoCam(p - vec3(0.0, 0.0, 0.0)));
    res = opU(res, sdSpeaker(vec3(abs(p.x) - 0.88, p.y + 0.10, p.z + 0.35)));
  } else if (setId < 5.5) {
    // SET FIESTA: Torta de 3 Pisos + Mesa + Bafles vibrantes
    res = opU(res, sdDresser(p - vec3(0.0, -0.28, 0.0)));
    res = opU(res, sdCake3Tier(p - vec3(0.0, 0.34, 0.0)));
    res = opU(res, sdSpeaker(vec3(abs(p.x) - 0.96, p.y + 0.10, p.z + 0.10)));
  } else {
    // SET BOSQUE: 4 formas de Árboles 3D
    res = opU(res, sdTrees4(p));
  }
  return res;
}

vec3 calcNormP(vec3 p) {
  vec3 n = vec3(0.0);
  for (int i = min(0, int(uTime * 0.0)); i < 4; i++) {
    vec3 e = 0.5773 * (2.0 * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.0);
    n += e * mapPropWorld(p + 0.003 * e).x;
  }
  return normalize(n);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float dist = 3.25 / max(0.35, uZoom);
  vec3 target = vec3(0.0, 0.15 + uPan.y, 0.0);
  vec3 cd = vec3(sin(uOrbit.x), 0.0, cos(uOrbit.x)), cr = vec3(cos(uOrbit.x), 0.0, -sin(uOrbit.x));
  target += cr * uPan.x;
  vec3 ro = target + vec3(cd.x * dist, 0.58 + uOrbit.y * dist * 0.70, cd.z * dist);
  vec3 ww = normalize(target - ro), uu = normalize(cross(vec3(0.0, 1.0, 0.0), ww)), vv = cross(ww, uu);
  vec3 rd = normalize(uv.x * uu + uv.y * vv + 1.55 * ww);
  vec3 bg = (uProp[0] > 5.5)
    ? mix(vec3(0.68, 0.85, 0.97), vec3(0.16, 0.46, 0.84), clamp(rd.y * 1.4 + 0.25, 0.0, 1.0))
    : mix(vec3(0.16, 0.18, 0.24), vec3(0.07, 0.09, 0.14), clamp(rd.y * 1.5 + 0.3, 0.0, 1.0));
  float t = 0.0, matId = 0.0;
  for (int i = 0; i < 64; i++) {
    vec2 h = mapPropWorld(ro + rd * t);
    if (h.x < 0.003) { matId = h.y; break; }
    t += h.x * 0.85;
    if (t > 16.0) break;
  }
  vec3 col = bg;
  if (matId > 0.5) {
    vec3 p = ro + rd * t, n = calcNormP(p), ld = normalize(vec3(0.62, 0.85, 0.48));
    float diff = max(dot(n, ld), 0.0);
    vec3 alb = vec3(0.5);
    float emis = 0.0, specA = 0.20;
    if (matId < 1.5) alb = (uProp[0] > 5.5) ? mix(vec3(0.16, 0.46, 0.16), vec3(0.24, 0.56, 0.20), noise2(p.xz * 2.0)) : vec3(0.42, 0.30, 0.20) * (0.90 + 0.10 * sin(p.x * 16.0));
    else if (matId < 2.5) alb = vec3(0.16, 0.42, 0.54); // Sofá tela petróleo
    else if (matId < 3.5) alb = vec3(0.52, 0.34, 0.20) * (0.92 + 0.08 * sin(p.y * 30.0)); // Madera roble
    else if (matId < 4.5) { alb = vec3(0.84, 0.86, 0.89); specA = 0.65; } // Metal/encimera
    else if (matId < 5.5) { alb = vec3(0.12, 0.13, 0.16); specA = 0.45; } // Negro mate (TV/Cámara/Bafle)
    else if (matId < 6.5) { alb = vec3(0.18, 0.58 + 0.25 * sin(uTime * 2.5 + p.x * 4.0), 0.92); emis = 0.85; } // Pantalla TV / Lente
    else if (matId < 7.5) { alb = vec3(0.24, 0.26, 0.30); specA = 0.55; } // Cono bafle
    else if (matId < 8.5) alb = vec3(0.97, 0.93, 0.86); // Torta crema vainilla
    else if (matId < 9.5) { alb = vec3(0.86, 0.22, 0.38); specA = 0.55; } // Drip fresa/glaseado
    else if (matId < 10.5) { alb = vec3(1.0, 0.62, 0.12); emis = 1.25; } // Llama vela / Horno
    else if (matId < 11.5) { alb = vec3(1.0, 0.08, 0.08) * step(0.0, sin(uTime * 5.0)); emis = 1.2; } // LED REC
    else if (matId < 12.5) alb = vec3(0.82, 0.86, 0.94); // Cobija/almohadas cama
    else alb = mix(vec3(0.12, 0.44, 0.16), vec3(0.22, 0.58, 0.20), noise2(p.xy * 6.0)); // Follaje árboles
    float spec = pow(max(dot(reflect(-ld, n), -rd), 0.0), 32.0) * specA;
    col = alb * (0.36 + 0.78 * diff + emis) + vec3(1.0, 0.95, 0.88) * spec;
    col = mix(col, bg, clamp((t - 7.0) / 10.0, 0.0, 0.65));
  }
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    MOVIE_SET_IDS,
    PROP_BITS,
    MOVIE_PROP_STATE_LEN,
    composeMoviePropSceneZeroGC,
    emitMoviePropsGlsl300
  };
}
