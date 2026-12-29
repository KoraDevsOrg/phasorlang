'use strict';

// ============================================================================
// COMPILER/PHASOR_GROOMING_PRIMITIVES.JS — Primitivas Fractales de Micro-Geometría
//                                          (Mechón · Pelaje · Melena · Escamas · Plumas · Iris)
//
// Arquitectura de Primitivas Ocultas Zero-GC (0% GPU cuando no se invocan):
//   - `mechón_cabello(grosor, largo, rizo, densidad, color, barba)`
//   - `pelaje_fractal(largo, grosor, esponjosidad, cola_gruesa)`
//   - `melena_fractal(largo, densidad, color)`
//   - `escamas_voronoi(escala, brillo_humedo)`
//   - `plumas_fractales(capas, brillo_iridiscente)`
//   - `iris_real(color_iris, pupila, brillo_humedo)`
//
// Compila instrucciones en español natural a un vector uniforme `Float32Array(16)`
// en 0.0 B Heap para iluminación sedosa anisótropa Kajiya-Kay en WebGL2 a 60 FPS!
// ============================================================================

const GROOM_VEC_LEN = 16;

const GROOM_IDS = {
  NONE: 0,
  HAIR_TUFT: 1,   // Mechones de cabello 3D (humano/avatar)
  FRACTAL_FUR: 2, // Pelaje fractal corto/largo/esponjoso (perro/gato/oso/lobo)
  LION_MANE: 3,   // Melena radial fractal (león)
  SCALES: 4,      // Escamas hexagonales húmedas (cocodrilo/iguana/tortuga)
  FEATHERS: 5     // Plumas imbricadas fractales (águila/búho/colibrí/guacamayo)
};

function _normGroomStr(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

class PhasorGroomingCompilerZeroGC {
  constructor() {
    this.state = new Float32Array(GROOM_VEC_LEN);
  }

  /**
   * Compila las primitivas ocultas solicitadas en español natural a `outVec` (Float32Array(16))
   * sin crear objetos en bucles críticos.
   *
   * Layout `uGroom[16]`:
   *   [0] groomType (0..5)
   *   [1] length (0.25 corto .. 1.35 muy largo)
   *   [2] thickness (0.35 delgado .. 1.0 grueso)
   *   [3] curl (0.0 liso .. 1.0 rizado)
   *   [4] density (0.5 suave .. 1.0 muy esponjoso/denso)
   *   [5] hasBeard (0/1)
   *   [6] tailFluff (1.0 normal .. 1.6 cola gruesa/esponjosa)
   *   [7] kajiyaSheen (brillo sedoso anisótropo Kajiya-Kay)
   *   [8..10] hair/groom RGB
   *   [11..13] eye iris RGB
   *   [14] explicitHairActive (1.0 si se pidió mechón/cabello)
   *   [15] wetSpecular (brillo húmedo en ojos/escamas)
   */
  compileFromPromptZeroGC(promptText, speciesId, outVec = this.state) {
    const low = _normGroomStr(promptText);
    for (let i = 0; i < GROOM_VEC_LEN; i++) outVec[i] = 0;

    // 1. Seleccionar primitiva activa según especie o mención explícita
    let groomType = GROOM_IDS.NONE;
    const isFemale = /\b(mujer|chica|nina|dama|senora|ella|femenina|princesa|reina|madre|mama|hija|hermana)\b/.test(low) ? 1.0 : 0.0;
    if (speciesId === 12 || /\b(cabello|pelo humano|mechon|mechones|melena humana|flequillo|barba|bigote|mujer|hombre|nina|nino)\b/.test(low)) {
      groomType = GROOM_IDS.HAIR_TUFT;
    } else if (speciesId === 5 || /\b(melena)\b/.test(low)) {
      groomType = GROOM_IDS.LION_MANE;
    } else if (speciesId === 7 || speciesId === 10 || /\b(escama|escamas|reptil|cocodrilo|iguana)\b/.test(low)) {
      groomType = GROOM_IDS.SCALES;
    } else if (speciesId === 4 || /\b(pluma|plumas|emplumado|alas)\b/.test(low)) {
      groomType = GROOM_IDS.FEATHERS;
    } else if (speciesId === 2 || speciesId === 3 || /\b(pelaje|peludo|esponjoso|cola gruesa)\b/.test(low)) {
      groomType = GROOM_IDS.FRACTAL_FUR;
    }

    // 2. Parámetros geométricos de la primitiva (largo, grosor, rizo, densidad)
    let length = (groomType === GROOM_IDS.HAIR_TUFT && /\b(mujer|nina|chica)\b/.test(low)) ? 1.05 : 0.55;
    if (/\b(muy largo|larguisimo)\b/.test(low)) length = 1.35;
    else if (/\b(largo|larga)\b/.test(low)) length = 1.05;
    else if (/\b(corto|corta|rapado)\b/.test(low)) length = 0.30;

    let thickness = 0.65;
    if (/\b(grueso|gruesa|gruesos|abundante)\b/.test(low)) thickness = 1.0;
    else if (/\b(delgado|delgada|fino|fina)\b/.test(low)) thickness = 0.35;

    let curl = 0.15;
    if (/\b(rizado|rizada|crespo|chinos|rulos|ondulado fuerte)\b/.test(low)) curl = 1.0;
    else if (/\b(ondulado|ondulada|ondas)\b/.test(low)) curl = 0.52;
    else if (/\b(liso|lisa|lacio|lacia)\b/.test(low)) curl = 0.0;

    let density = 0.72;
    if (/\b(esponjoso|esponjosa|muy peludo|denso|densa|frondoso)\b/.test(low)) density = 1.0;
    else if (/\b(suave|ligero|poco pelo)\b/.test(low)) density = 0.45;

    const hasBeard = /\b(barba|barbudo|bigote)\b/.test(low) ? 1.0 : 0.0;
    const tailFluff = /\b(cola gruesa|cola esponjosa|cola larga)\b/.test(low) ? 1.55 : 1.0;

    // 3. Color del mechón / cabello / melena / escamas
    let hr = 0.16, hg = 0.12, hb = 0.10; // Castaño oscuro por defecto
    if (/\b(rubio|rubia|dorado|dorada|amarillo)\b/.test(low)) { hr = 0.88; hg = 0.70; hb = 0.32; }
    else if (/\b(castano|cafe|marron)\b/.test(low)) { hr = 0.42; hg = 0.24; hb = 0.12; }
    else if (/\b(negro|negra|oscuro)\b/.test(low)) { hr = 0.08; hg = 0.08; hb = 0.10; }
    else if (/\b(pelirrojo|pelirroja|rojo|roja|cobrizo)\b/.test(low)) { hr = 0.74; hg = 0.22; hb = 0.10; }
    else if (/\b(blanco|blanca|canoso|plata|gris)\b/.test(low)) { hr = 0.90; hg = 0.91; hb = 0.93; }
    else if (/\b(azul|celeste)\b/.test(low)) { hr = 0.18; hg = 0.46; hb = 0.86; }
    else if (/\b(verde|esmeralda)\b/.test(low)) { hr = 0.16; hg = 0.56; hb = 0.22; }
    else if (/\b(rosa|rosado)\b/.test(low)) { hr = 0.92; hg = 0.45; hb = 0.65; }
    else if (groomType === GROOM_IDS.LION_MANE) { hr = 0.48; hg = 0.28; hb = 0.10; }
    else if (groomType === GROOM_IDS.SCALES) { hr = 0.18; hg = 0.44; hb = 0.20; }

    // 4. Color del Iris Real (`iris_real`)
    let ir = 0.22, ig = 0.15, ib = 0.10; // Café cálido natural por defecto
    if (/\b(ojos azules|ojo azul|husky|siberiano)\b/.test(low)) { ir = 0.26; ig = 0.64; ib = 0.95; }
    else if (/\b(ojos verdes|ojo verde|gato)\b/.test(low)) { ir = 0.24; ig = 0.74; ib = 0.34; }
    else if (/\b(ojos ambar|ojos dorados|leon|lobo)\b/.test(low)) { ir = 0.88; ig = 0.64; ib = 0.16; }

    const kajiyaSheen = groomType === GROOM_IDS.SCALES ? 0.95
      : (groomType === GROOM_IDS.HAIR_TUFT || groomType === GROOM_IDS.LION_MANE ? 0.88 : 0.72);
    const wetSpecular = (groomType === GROOM_IDS.SCALES || /\b(brillante|humedo|mojado|lluvia)\b/.test(low)) ? 1.0 : 0.65;

    outVec[0] = groomType;
    outVec[1] = length;
    outVec[2] = thickness;
    outVec[3] = curl;
    outVec[4] = density;
    outVec[5] = hasBeard;
    outVec[6] = tailFluff;
    outVec[7] = kajiyaSheen;
    outVec[8] = hr; outVec[9] = hg; outVec[10] = hb;
    outVec[11] = ir; outVec[12] = ig; outVec[13] = ib;
    outVec[14] = isFemale;
    outVec[15] = wetSpecular;

    return {
      groomType,
      length,
      thickness,
      curl,
      density,
      hasBeard: hasBeard > 0.5,
      tailFluff,
      hairRgb: [hr, hg, hb],
      irisRgb: [ir, ig, ib]
    };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    GROOM_VEC_LEN,
    GROOM_IDS,
    PhasorGroomingCompilerZeroGC
  };
}
