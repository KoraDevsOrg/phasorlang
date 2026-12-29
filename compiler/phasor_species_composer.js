'use strict';

// ============================================================================
// COMPILER/PHASOR_SPECIES_COMPOSER.JS — Compositor 3D Multi-Objeto + Razas .PHS
//                                       + 3 Estilos GPU (Foto PBR / Caricatura / Manga)
//
// Arquitectura Zero-GC (0.0 B Heap en renderizado y composición):
//   1. Banco Entrenable de Especies y Razas `.PHS` ("PHS1"):
//      Cada animal/raza se almacena en memoria plana SoA (~256 bytes/raza):
//      especie, proporciones anatómicas, paleta RGB (primario/secundario/acento),
//      patrón de pelaje/manchas y firma espectral 16-D extraída de fotos reales.
//   2. Razonador Compositivo (`composeSceneZeroGC`):
//      Separa Entorno + Animal/Raza + Acción + Iluminación + Estilo Visual y los
//      combina en un único vector uniforme `Float32Array(48)` para WebGL2 GPU.
//   3. Shader WebGL2 Multi-Objeto y Multi-Estilo (`emitCompositionalGlsl300`):
//      Dibuja EN EL MISMO ESPACIO 3D el escenario (océano con olas, bosque,
//      pradera, montañas, desierto, cosmos) + el animal articulado (delfín,
//      perros por raza, gato, león, águila) con estilo Realista PBR, Caricatura
//      (Cel-Shading + contorno) o Manga (Tinta B/N + tramas screentone).
// ============================================================================

const PHS_WAVE_DIM = 16;
const PHS_STATE_LEN = 48;

// Catálogo base de entornos
const ENV_IDS = {
  AUTO: 0,
  OCEAN: 1,
  FOREST: 2,
  MOUNTAINS: 3,
  DESERT: 4,
  MEADOW: 5,
  CITY: 6,
  COSMOS: 7,
  FARM: 8,      // Campo / Casa Finca / Granja con techo de teja, cerca de madera y árboles 3D
  CHURCH: 9     // Interior de Iglesia / Catedral 3D con alfombra roja, altar de mármol, arcos, velas y cruz dorada
};

// Catálogo de especies anatómicas 3D
const SPECIES_IDS = {
  NONE: 0,
  DOLPHIN: 1,
  DOG: 2,
  CAT: 3,
  BIRD: 4,
  LION: 5,
  WHALE: 6,
  REPTILE: 7,   // Cocodrilo / Iguana
  ELEPHANT: 8,  // Elefante (trompa + orejas grandes)
  GIRAFFE: 9,   // Jirafa (cuello largo + manchas)
  TURTLE: 10,   // Tortuga marina (caparazón + aletas)
  PIG: 11,      // Cerdito (cuerpo rosado, hocico chato, cola rizada)
  HUMAN: 12,    // Persona / Hombre / Niño (bipedo articulado para acciones genéricas!)
  DRAGON: 13    // Dragón 3D (alas batientes, cuernos, escamas, cola con espinas y fuego!)
};

// Estilos visuales en shader GPU
const STYLE_IDS = {
  REALISTIC: 0, // Foto PBR física
  CARTOON: 1,   // Caricatura (Cel-Shading + contorno)
  MANGA: 2      // Manga japonés (Tinta B/N + tramas screentone)
};

// Patrones de pelaje/piel
const COAT_PATTERNS = {
  SOLID: 0,
  BICOLOR_MASK: 1, // Husky / Orca / Pastor
  SPOTTED: 2,      // Dálmata / Beagle
  STRIPED: 3       // Atigrado / Tigre
};

function normalizeSpeciesText(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Semillas anatómicas iniciales (se enriquecen con colores y ondas reales de fotos CC)
const DEFAULT_SPECIES_SEEDS = [
  {
    id: 'dog_husky',
    name: 'Perro Husky Siberiano',
    speciesId: SPECIES_IDS.DOG,
    triggers: 'husky siberiano lobo perro nordico nieve',
    defaultEnv: ENV_IDS.MOUNTAINS,
    // [bodyLen, legH, snoutLen, earErect, tailCurl, pattern, scale, furRough]
    anatomy: [1.05, 0.95, 0.85, 1.0, 0.95, COAT_PATTERNS.BICOLOR_MASK, 1.0, 0.75],
    primaryRgb: [0.32, 0.36, 0.42],
    secondaryRgb: [0.94, 0.95, 0.97],
    accentRgb: [0.16, 0.18, 0.22],
    source: 'Base Anatómica Phasor + Wikimedia Commons CC'
  },
  {
    id: 'dog_golden',
    name: 'Perro Golden Retriever',
    speciesId: SPECIES_IDS.DOG,
    triggers: 'golden retriever dorado perro labrador amigable',
    defaultEnv: ENV_IDS.MEADOW,
    anatomy: [1.08, 0.92, 0.88, 0.15, 0.35, COAT_PATTERNS.SOLID, 1.05, 0.82],
    primaryRgb: [0.85, 0.65, 0.30],
    secondaryRgb: [0.94, 0.82, 0.54],
    accentRgb: [0.62, 0.42, 0.16],
    source: 'Base Anatómica Phasor + Wikimedia Commons CC'
  },
  {
    id: 'dog_pastor_aleman',
    name: 'Perro Pastor Alemán',
    speciesId: SPECIES_IDS.DOG,
    triggers: 'pastor aleman german shepherd perro policia ovejero',
    defaultEnv: ENV_IDS.FOREST,
    anatomy: [1.12, 0.98, 0.96, 1.0, 0.25, COAT_PATTERNS.BICOLOR_MASK, 1.08, 0.70],
    primaryRgb: [0.68, 0.46, 0.22],
    secondaryRgb: [0.15, 0.13, 0.12],
    accentRgb: [0.22, 0.16, 0.11],
    source: 'Base Anatómica Phasor + Wikimedia Commons CC'
  },
  {
    id: 'dog_dalmata',
    name: 'Perro Dálmata',
    speciesId: SPECIES_IDS.DOG,
    triggers: 'dalmata dalmatian manchas perro blanco negro',
    defaultEnv: ENV_IDS.MEADOW,
    anatomy: [1.06, 0.96, 0.86, 0.20, 0.30, COAT_PATTERNS.SPOTTED, 1.0, 0.35],
    primaryRgb: [0.95, 0.95, 0.94],
    secondaryRgb: [0.90, 0.90, 0.89],
    accentRgb: [0.08, 0.08, 0.10],
    source: 'Base Anatómica Phasor + Wikimedia Commons CC'
  },
  {
    id: 'dog_labrador',
    name: 'Perro Labrador Retriever',
    speciesId: SPECIES_IDS.DOG,
    triggers: 'labrador retriever perro agua chocolate negro amarillo',
    defaultEnv: ENV_IDS.MEADOW,
    anatomy: [1.04, 0.90, 0.84, 0.15, 0.28, COAT_PATTERNS.SOLID, 1.04, 0.45],
    primaryRgb: [0.84, 0.72, 0.48],
    secondaryRgb: [0.92, 0.84, 0.65],
    accentRgb: [0.46, 0.35, 0.20],
    source: 'Base Anatómica Phasor + Wikimedia Commons CC'
  },
  {
    id: 'dog_beagle',
    name: 'Perro Beagle',
    speciesId: SPECIES_IDS.DOG,
    triggers: 'beagle sabueso perro tricolor orejas largas',
    defaultEnv: ENV_IDS.MEADOW,
    anatomy: [0.92, 0.72, 0.78, 0.05, 0.55, COAT_PATTERNS.SPOTTED, 0.82, 0.40],
    primaryRgb: [0.93, 0.91, 0.88],
    secondaryRgb: [0.68, 0.42, 0.20],
    accentRgb: [0.14, 0.12, 0.12],
    source: 'Base Anatómica Phasor + Wikimedia Commons CC'
  },
  {
    id: 'dog_bulldog_frances',
    name: 'Perro Bulldog Francés',
    speciesId: SPECIES_IDS.DOG,
    triggers: 'bulldog frances frenchie pug chato orejas murcielago',
    defaultEnv: ENV_IDS.CITY,
    anatomy: [0.80, 0.62, 0.35, 0.95, 0.10, COAT_PATTERNS.BICOLOR_MASK, 0.74, 0.35],
    primaryRgb: [0.76, 0.64, 0.48],
    secondaryRgb: [0.92, 0.88, 0.80],
    accentRgb: [0.16, 0.14, 0.14],
    source: 'Base Anatómica Phasor + Wikimedia Commons CC'
  },
  {
    id: 'dog_chihuahua',
    name: 'Perro Chihuahua',
    speciesId: SPECIES_IDS.DOG,
    triggers: 'chihuahua perro pequeno miniatura toy',
    defaultEnv: ENV_IDS.MEADOW,
    anatomy: [0.75, 0.58, 0.52, 1.0, 0.65, COAT_PATTERNS.SOLID, 0.58, 0.38],
    primaryRgb: [0.78, 0.58, 0.36],
    secondaryRgb: [0.93, 0.84, 0.68],
    accentRgb: [0.35, 0.22, 0.12],
    source: 'Base Anatómica Phasor + Wikimedia Commons CC'
  },
  {
    id: 'marine_delfin',
    name: 'Delfín Nariz de Botella',
    speciesId: SPECIES_IDS.DOLPHIN,
    triggers: 'delfin delfines dolphin nariz botella marino cetaceo',
    defaultEnv: ENV_IDS.OCEAN,
    anatomy: [1.35, 0.0, 0.95, 0.0, 0.85, COAT_PATTERNS.BICOLOR_MASK, 1.15, 0.12],
    primaryRgb: [0.36, 0.48, 0.58],
    secondaryRgb: [0.82, 0.87, 0.91],
    accentRgb: [0.22, 0.32, 0.42],
    source: 'Base Anatómica Phasor + Wikimedia Commons CC'
  },
  {
    id: 'marine_orca',
    name: 'Orca Marina',
    speciesId: SPECIES_IDS.WHALE,
    triggers: 'orca ballena asesina cetaceo mar',
    defaultEnv: ENV_IDS.OCEAN,
    anatomy: [1.55, 0.0, 0.55, 0.0, 0.90, COAT_PATTERNS.BICOLOR_MASK, 1.38, 0.10],
    primaryRgb: [0.08, 0.10, 0.13],
    secondaryRgb: [0.95, 0.96, 0.98],
    accentRgb: [0.18, 0.22, 0.28],
    source: 'Base Anatómica Phasor + Wikimedia Commons CC'
  },
  {
    id: 'cat_siames',
    name: 'Gato Siamés',
    speciesId: SPECIES_IDS.CAT,
    triggers: 'gato siames felino gatito minino',
    defaultEnv: ENV_IDS.MEADOW,
    anatomy: [0.94, 0.76, 0.48, 0.95, 0.90, COAT_PATTERNS.BICOLOR_MASK, 0.76, 0.50],
    primaryRgb: [0.91, 0.86, 0.76],
    secondaryRgb: [0.96, 0.93, 0.86],
    accentRgb: [0.28, 0.20, 0.16],
    source: 'Base Anatómica Phasor'
  },
  {
    id: 'cat_leon',
    name: 'León Africano',
    speciesId: SPECIES_IDS.LION,
    triggers: 'leon leona sabana felino rey selva',
    defaultEnv: ENV_IDS.DESERT,
    anatomy: [1.18, 0.95, 0.72, 0.65, 0.85, COAT_PATTERNS.BICOLOR_MASK, 1.25, 0.88],
    primaryRgb: [0.82, 0.64, 0.34],
    secondaryRgb: [0.92, 0.80, 0.52],
    accentRgb: [0.42, 0.24, 0.10],
    source: 'Base Anatómica Phasor'
  },
  {
    id: 'bird_aguila',
    name: 'Águila Real',
    speciesId: SPECIES_IDS.BIRD,
    triggers: 'aguila ave pajaro halcon volando cielo',
    defaultEnv: ENV_IDS.MOUNTAINS,
    anatomy: [1.0, 0.3, 0.65, 0.0, 0.80, COAT_PATTERNS.BICOLOR_MASK, 1.0, 0.55],
    primaryRgb: [0.32, 0.22, 0.14],
    secondaryRgb: [0.92, 0.88, 0.78],
    accentRgb: [0.92, 0.72, 0.18],
    source: 'Base Anatómica Phasor'
  },
  {
    id: 'farm_cerdito',
    name: 'Cerdito Rosado',
    speciesId: SPECIES_IDS.PIG,
    triggers: 'cerdito cerditos cerdo cochinito puerquito chanchito pig',
    defaultEnv: ENV_IDS.FARM,
    anatomy: [0.95, 0.65, 0.45, 0.25, 0.95, COAT_PATTERNS.SOLID, 0.94, 0.22],
    primaryRgb: [0.94, 0.67, 0.69],
    secondaryRgb: [0.98, 0.78, 0.80],
    accentRgb: [0.76, 0.42, 0.48],
    source: 'Escultura Orgánica Phasor + iNaturalist CC'
  },
  {
    id: 'wolf_feroz',
    name: 'Lobo Gris',
    speciesId: SPECIES_IDS.DOG,
    triggers: 'lobo lobos feroz manada aullando wolf gris',
    defaultEnv: ENV_IDS.FOREST,
    anatomy: [1.18, 1.08, 1.18, 1.0, 0.15, COAT_PATTERNS.BICOLOR_MASK, 1.12, 0.88],
    primaryRgb: [0.38, 0.40, 0.43],
    secondaryRgb: [0.84, 0.83, 0.79],
    accentRgb: [0.16, 0.17, 0.19],
    source: 'Escultura Orgánica Lobo Phasor + iNaturalist CC'
  },
  {
    id: 'human_persona',
    name: 'Persona',
    speciesId: SPECIES_IDS.HUMAN,
    triggers: 'hombre mujer nino nina persona humano senor chico chica personaje',
    defaultEnv: ENV_IDS.MEADOW,
    anatomy: [1.0, 1.0, 0.5, 0.0, 0.0, COAT_PATTERNS.BICOLOR_MASK, 1.0, 0.20],
    primaryRgb: [0.22, 0.46, 0.78],
    secondaryRgb: [0.92, 0.76, 0.64],
    accentRgb: [0.24, 0.18, 0.14],
    source: 'Base Anatómica Humana Phasor'
  },
  {
    id: 'reptile_cocodrilo',
    name: 'Cocodrilo',
    speciesId: SPECIES_IDS.REPTILE,
    triggers: 'cocodrilo caiman lagarto reptil cocodrilos pantano',
    defaultEnv: ENV_IDS.OCEAN,
    anatomy: [1.35, 0.45, 1.35, 0.0, 0.0, COAT_PATTERNS.SOLID, 1.05, 0.30],
    primaryRgb: [0.20, 0.36, 0.18],
    secondaryRgb: [0.42, 0.50, 0.28],
    accentRgb: [0.10, 0.18, 0.09],
    source: 'Base Anatómica Orgánica Phasor'
  },
  {
    id: 'dragon_fuego',
    name: 'Dragón de Fuego',
    speciesId: SPECIES_IDS.DRAGON,
    triggers: 'dragon dragones dragon de fuego bestia alada wyvern fuego llamas escamas',
    defaultEnv: ENV_IDS.MOUNTAINS,
    anatomy: [1.35, 0.85, 1.15, 0.85, 0.85, COAT_PATTERNS.BICOLOR_MASK, 1.15, 0.35],
    primaryRgb: [0.68, 0.12, 0.09],
    secondaryRgb: [0.92, 0.58, 0.14],
    accentRgb: [0.18, 0.06, 0.05],
    source: 'Escultura 3D Dragón Phasor'
  },
  {
    id: 'dragon_esmeralda',
    name: 'Dragón Esmeralda',
    speciesId: SPECIES_IDS.DRAGON,
    triggers: 'dragon verde dragon esmeralda dragon del bosque',
    defaultEnv: ENV_IDS.FOREST,
    anatomy: [1.35, 0.85, 1.15, 0.85, 0.85, COAT_PATTERNS.BICOLOR_MASK, 1.15, 0.35],
    primaryRgb: [0.10, 0.48, 0.22],
    secondaryRgb: [0.85, 0.72, 0.22],
    accentRgb: [0.06, 0.20, 0.10],
    source: 'Escultura 3D Dragón Phasor'
  },
  {
    id: 'dragon_hielo',
    name: 'Dragón de Hielo',
    speciesId: SPECIES_IDS.DRAGON,
    triggers: 'dragon de hielo dragon azul dragon blanco nieve',
    defaultEnv: ENV_IDS.MOUNTAINS,
    anatomy: [1.35, 0.85, 1.15, 0.85, 0.85, COAT_PATTERNS.BICOLOR_MASK, 1.15, 0.35],
    primaryRgb: [0.22, 0.54, 0.84],
    secondaryRgb: [0.86, 0.94, 0.99],
    accentRgb: [0.08, 0.22, 0.42],
    source: 'Escultura 3D Dragón Phasor'
  }
];

/**
 * Extrae paleta RGB (primario, secundario, acento) y firma espectral 16-D
 * desde los píxeles RGBA reales de una fotografía (Zero-External-Deps).
 */
function extractVisualFeaturesFromRgba(rgba, width, height) {
  const nPx = Math.max(1, width * height);
  // Muestrear región central (donde suele estar el animal) para color primario/secundario/acento
  const x0 = Math.floor(width * 0.18);
  const x1 = Math.max(x0 + 1, Math.floor(width * 0.82));
  const y0 = Math.floor(height * 0.18);
  const y1 = Math.max(y0 + 1, Math.floor(height * 0.82));

  let darkR = 0, darkG = 0, darkB = 0, darkN = 0;
  let midR = 0, midG = 0, midB = 0, midN = 0;
  let lightR = 0, lightG = 0, lightB = 0, lightN = 0;
  let lumSum = 0, lumSqSum = 0, edgeSum = 0, sampleN = 0;
  const grid = new Float32Array(PHS_WAVE_DIM);
  const gridCnt = new Float32Array(PHS_WAVE_DIM);

  const stepX = Math.max(1, Math.floor((x1 - x0) / 48));
  const stepY = Math.max(1, Math.floor((y1 - y0) / 48));

  for (let y = y0; y < y1; y += stepY) {
    const gy = Math.min(3, Math.floor(((y - y0) / Math.max(1, y1 - y0)) * 4));
    for (let x = x0; x < x1; x += stepX) {
      const idx = (y * width + x) * 4;
      const r = rgba[idx] / 255;
      const g = rgba[idx + 1] / 255;
      const b = rgba[idx + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      lumSum += lum;
      lumSqSum += lum * lum;
      sampleN++;

      if (x + stepX < x1) {
        const idx2 = (y * width + (x + stepX)) * 4;
        const lum2 = (0.299 * rgba[idx2] + 0.587 * rgba[idx2 + 1] + 0.114 * rgba[idx2 + 2]) / 255;
        edgeSum += Math.abs(lum - lum2);
      }

      if (lum < 0.34) { darkR += r; darkG += g; darkB += b; darkN++; }
      else if (lum > 0.68) { lightR += r; lightG += g; lightB += b; lightN++; }
      else { midR += r; midG += g; midB += b; midN++; }

      const gx = Math.min(3, Math.floor(((x - x0) / Math.max(1, x1 - x0)) * 4));
      const bin = gy * 4 + gx;
      grid[bin] += lum;
      gridCnt[bin] += 1;
    }
  }

  for (let i = 0; i < PHS_WAVE_DIM; i++) {
    grid[i] = gridCnt[i] > 0 ? grid[i] / gridCnt[i] : 0.5;
  }
  // Transformada Walsh-Hadamard 16-D in-place para firma espectral invariante
  for (let len = 1; len < PHS_WAVE_DIM; len <<= 1) {
    for (let i = 0; i < PHS_WAVE_DIM; i += (len << 1)) {
      for (let j = 0; j < len; j++) {
        const u = grid[i + j];
        const v = grid[i + j + len];
        grid[i + j] = u + v;
        grid[i + j + len] = u - v;
      }
    }
  }
  const invNorm = 1 / Math.sqrt(PHS_WAVE_DIM);
  for (let i = 0; i < PHS_WAVE_DIM; i++) grid[i] *= invNorm;

  const avgLum = lumSum / Math.max(1, sampleN);
  const variance = Math.max(0, (lumSqSum / Math.max(1, sampleN)) - avgLum * avgLum);
  const contrast = Math.sqrt(variance);
  const edgeDensity = edgeSum / Math.max(1, sampleN);

  const avgOf = (r, g, b, n, fb) => n > 0 ? [r / n, g / n, b / n] : fb;
  const midRgb = avgOf(midR, midG, midB, midN, [avgLum, avgLum * 0.92, avgLum * 0.82]);
  const lightRgb = avgOf(lightR, lightG, lightB, lightN, [Math.min(1, midRgb[0] + 0.18), Math.min(1, midRgb[1] + 0.18), Math.min(1, midRgb[2] + 0.18)]);
  const darkRgb = avgOf(darkR, darkG, darkB, darkN, [midRgb[0] * 0.45, midRgb[1] * 0.45, midRgb[2] * 0.45]);

  // Elegir primario según proporción dominante (ej. Dálmata -> claro primario, oscuro acento)
  let primaryRgb = midRgb;
  let secondaryRgb = lightRgb;
  let accentRgb = darkRgb;
  if (lightN > midN * 1.15 && darkN > sampleN * 0.08) {
    primaryRgb = lightRgb;
    secondaryRgb = midRgb;
    accentRgb = darkRgb;
  } else if (darkN > midN * 1.25) {
    primaryRgb = darkRgb;
    secondaryRgb = lightRgb;
    accentRgb = midRgb;
  }

  // Inferir patrón de pelaje desde contraste y densidad de bordes
  let inferredPattern = COAT_PATTERNS.SOLID;
  if (contrast > 0.24 && edgeDensity > 0.095) inferredPattern = COAT_PATTERNS.SPOTTED;
  else if (contrast > 0.19) inferredPattern = COAT_PATTERNS.BICOLOR_MASK;

  return {
    primaryRgb,
    secondaryRgb,
    accentRgb,
    contrast: Number(contrast.toFixed(4)),
    edgeDensity: Number(edgeDensity.toFixed(4)),
    inferredPattern,
    wave16: grid,
    pixelsAnalyzed: nPx
  };
}

class PhasorSpeciesBankZeroGC {
  constructor(loadDefaults = true) {
    this.breeds = [];
    this.waveMatrix = new Float32Array(64 * PHS_WAVE_DIM);
    this.cap = 64;
    // Buffers preasignados Zero-GC para composición
    this.lastState = new Float32Array(PHS_STATE_LEN);
    this._scoreBuf = new Float32Array(64);
    if (loadDefaults) {
      for (let i = 0; i < DEFAULT_SPECIES_SEEDS.length; i++) {
        this.upsertBreed(DEFAULT_SPECIES_SEEDS[i]);
      }
    }
  }

  _ensureCap(needed) {
    if (needed <= this.cap) return;
    const next = Math.max(needed, this.cap * 2);
    const wm = new Float32Array(next * PHS_WAVE_DIM);
    wm.set(this.waveMatrix.subarray(0, this.breeds.length * PHS_WAVE_DIM));
    this.waveMatrix = wm;
    this._scoreBuf = new Float32Array(next);
    this.cap = next;
  }

  upsertBreed(entry) {
    const id = entry.id || ('breed_' + normalizeSpeciesText(entry.name).replace(/\s+/g, '_'));
    const existingIdx = this.breeds.findIndex(b => b.id === id);
    const record = {
      id,
      name: entry.name || id,
      speciesId: entry.speciesId !== undefined ? entry.speciesId : SPECIES_IDS.DOG,
      triggers: normalizeSpeciesText((entry.triggers || '') + ' ' + (entry.name || '')),
      defaultEnv: entry.defaultEnv !== undefined ? entry.defaultEnv : ENV_IDS.MEADOW,
      anatomy: Array.from(entry.anatomy || [1.0, 0.85, 0.78, 0.5, 0.4, 0, 1.0, 0.5]),
      primaryRgb: Array.from(entry.primaryRgb || [0.7, 0.55, 0.35]),
      secondaryRgb: Array.from(entry.secondaryRgb || [0.9, 0.85, 0.75]),
      accentRgb: Array.from(entry.accentRgb || [0.2, 0.16, 0.12]),
      source: entry.source || 'Entrenado por Usuario',
      license: entry.license || 'CC / Abierta',
      imageUrl: entry.imageUrl || '',
      sampleCount: entry.sampleCount || 1
    };
    const wave = entry.wave16 || new Float32Array(PHS_WAVE_DIM);
    if (existingIdx >= 0) {
      // Promedio incremental suave con datos previos si viene de entrenamiento visual real
      const prev = this.breeds[existingIdx];
      if (entry._blendWithExisting) {
        const wNew = 0.65;
        const wOld = 1.0 - wNew;
        for (let c = 0; c < 3; c++) {
          record.primaryRgb[c] = prev.primaryRgb[c] * wOld + record.primaryRgb[c] * wNew;
          record.secondaryRgb[c] = prev.secondaryRgb[c] * wOld + record.secondaryRgb[c] * wNew;
          record.accentRgb[c] = prev.accentRgb[c] * wOld + record.accentRgb[c] * wNew;
        }
        record.anatomy = prev.anatomy.slice();
        record.sampleCount = (prev.sampleCount || 1) + (entry.sampleCount || 1);
      }
      this.breeds[existingIdx] = record;
      this.waveMatrix.set(wave, existingIdx * PHS_WAVE_DIM);
      return existingIdx;
    }
    const idx = this.breeds.length;
    this._ensureCap(idx + 1);
    this.breeds.push(record);
    this.waveMatrix.set(wave, idx * PHS_WAVE_DIM);
    return idx;
  }

  /**
   * Entrena una nueva raza (o afina una existente) a partir de los píxeles RGBA de una foto real!
   */
  trainBreedFromRgba(name, speciesId, rgba, width, height, meta = {}) {
    const feat = extractVisualFeaturesFromRgba(rgba, width, height);
    const id = meta.id || ('breed_' + normalizeSpeciesText(name).replace(/\s+/g, '_'));
    const existing = this.breeds.find(b => b.id === id);
    const defaultAnatomy = existing
      ? existing.anatomy.slice()
      : (speciesId === SPECIES_IDS.DOLPHIN ? [1.35, 0.0, 0.95, 0.0, 0.85, feat.inferredPattern, 1.15, 0.14]
        : speciesId === SPECIES_IDS.CAT ? [0.94, 0.76, 0.48, 0.95, 0.90, feat.inferredPattern, 0.78, 0.50]
        : speciesId === SPECIES_IDS.BIRD ? [1.0, 0.3, 0.65, 0.0, 0.80, feat.inferredPattern, 1.0, 0.55]
        : [1.0, 0.88, 0.82, 0.55, 0.45, feat.inferredPattern, 1.0, 0.58]);

    const idx = this.upsertBreed({
      id,
      name,
      speciesId,
      triggers: (meta.triggers || '') + ' ' + name + (speciesId === SPECIES_IDS.DOG ? ' perro canino raza' : ''),
      defaultEnv: meta.defaultEnv !== undefined ? meta.defaultEnv : (speciesId === SPECIES_IDS.DOLPHIN ? ENV_IDS.OCEAN : ENV_IDS.MEADOW),
      anatomy: defaultAnatomy,
      primaryRgb: feat.primaryRgb,
      secondaryRgb: feat.secondaryRgb,
      accentRgb: feat.accentRgb,
      wave16: feat.wave16,
      source: meta.source || 'Foto Real Analizada (FWHT 16-D)',
      license: meta.license || 'CC / Dominio Público',
      imageUrl: meta.imageUrl || '',
      sampleCount: 1,
      _blendWithExisting: Boolean(existing && meta.blend !== false)
    });
    return { index: idx, breed: this.breeds[idx], features: feat };
  }

  /**
   * Empaqueta el banco completo de razas a binario soberano `.PHS` ("PHS1").
   */
  exportPhsBinary() {
    const metaJson = JSON.stringify({ version: 1, waveDim: PHS_WAVE_DIM, breeds: this.breeds });
    const metaBytes = typeof TextEncoder !== 'undefined'
      ? new TextEncoder().encode(metaJson)
      : Uint8Array.from(Buffer.from(metaJson, 'utf8'));
    const waveBytesLen = this.breeds.length * PHS_WAVE_DIM * 4;
    const total = 16 + metaBytes.length + waveBytesLen;
    const out = new Uint8Array(total);
    const dv = new DataView(out.buffer);
    out[0] = 80; out[1] = 72; out[2] = 83; out[3] = 49; // "PHS1"
    dv.setUint16(4, 1, true);
    dv.setUint16(6, PHS_WAVE_DIM, true);
    dv.setUint32(8, this.breeds.length, true);
    dv.setUint32(12, metaBytes.length, true);
    out.set(metaBytes, 16);
    const waveSrc = new Uint8Array(this.waveMatrix.buffer, 0, waveBytesLen);
    out.set(waveSrc, 16 + metaBytes.length);
    return out;
  }

  /**
   * Carga un archivo `.PHS` ("PHS1") de forma segura (compatible con SharedArrayBuffer).
   */
  importPhsBinary(uint8) {
    const dv = new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
    if (uint8.length < 16 || uint8[0] !== 80 || uint8[1] !== 72 || uint8[2] !== 83 || uint8[3] !== 49) {
      throw new Error('Archivo inválido: se esperaba cabecera PHS1 (.phs).');
    }
    const count = dv.getUint32(8, true);
    const metaLen = dv.getUint32(12, true);
    const dec = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null;
    const metaStr = dec
      ? dec.decode(uint8.slice(16, 16 + metaLen))
      : Buffer.from(uint8.subarray(16, 16 + metaLen)).toString('utf8');
    const meta = JSON.parse(metaStr);
    this.breeds = Array.isArray(meta.breeds) ? meta.breeds : [];
    // Garantizar que las primitivas clave (Humano, Lobo Gris, Cocodrilo, Dragones) estén siempre disponibles
    for (const reqId of ['human_persona', 'wolf_feroz', 'reptile_cocodrilo', 'dragon_fuego', 'dragon_esmeralda', 'dragon_hielo']) {
      if (!this.breeds.some(b => b.id === reqId)) {
        const seed = DEFAULT_SPECIES_SEEDS.find(s => s.id === reqId);
        if (seed) this.breeds.push({ ...seed, triggers: normalizeSpeciesText(seed.triggers + ' ' + seed.name) });
      }
    }
    this._ensureCap(this.breeds.length);
    const waveOff = 16 + metaLen;
    const waveLen = count * PHS_WAVE_DIM * 4;
    new Uint8Array(this.waveMatrix.buffer, 0, waveLen).set(uint8.subarray(waveOff, waveOff + waveLen));
    return { count: this.breeds.length };
  }

  /**
   * Razonador Compositivo Zero-GC:
   * Separa y combina ENTORNO + ANIMAL/RAZA + ACCIÓN + ILUMINACIÓN + ESTILO VISUAL.
   * Escribe directamente en `outState` (Float32Array(48)) sin alocar en rutas críticas.
   */
  composeSceneZeroGC(promptText, outState = this.lastState, forcedStyle = -1) {
    const norm = normalizeSpeciesText(promptText);

    // 1. Detectar Estilo Visual (Foto PBR / Caricatura / Manga)
    let styleId = forcedStyle >= 0 ? forcedStyle : STYLE_IDS.REALISTIC;
    if (forcedStyle < 0) {
      if (/\b(manga|anime|comic blanco y negro|tinta|blanco y negro|trama|japones)\b/.test(norm)) {
        styleId = STYLE_IDS.MANGA;
      } else if (/\b(caricatura|cartoon|dibujo animado|toon|pixar|animado|ilustracion)\b/.test(norm)) {
        styleId = STYLE_IDS.CARTOON;
      } else {
        styleId = STYLE_IDS.REALISTIC;
      }
    }

    // 2. Detectar Entorno Explícito
    let envId = ENV_IDS.AUTO;
    if (/\b(iglesia|catedral|templo|capilla|altar|misa)\b/.test(norm)) envId = ENV_IDS.CHURCH;
    else if (/\b(finca|casa finca|granja|campo|rancho|hacienda|pueblo|rural)\b/.test(norm)) envId = ENV_IDS.FARM;
    else if (/\b(ciudad|calle|calles|avenida|urbano|edificio|edificios|rascacielos|futurista|cyber)\b/.test(norm)) envId = ENV_IDS.CITY;
    else if (/\b(mar|oceano|playa|agua|ola|olas|costa|arrecife)\b/.test(norm)) envId = ENV_IDS.OCEAN;
    else if (/\b(bosque|selva|arboles|pino|pinos)\b/.test(norm)) envId = ENV_IDS.FOREST;
    else if (/\b(montana|montanas|nieve|nevado|alpes|cumbre)\b/.test(norm)) envId = ENV_IDS.MOUNTAINS;
    else if (/\b(desierto|duna|dunas|sabana|arena)\b/.test(norm)) envId = ENV_IDS.DESERT;
    else if (/\b(pradera|parque|jardin|cesped|pasto|verde)\b/.test(norm)) envId = ENV_IDS.MEADOW;
    else if (/\b(espacio|cosmos|galaxia|planeta|estrellas)\b/.test(norm)) envId = ENV_IDS.COSMOS;

    // 3. Detectar Sujeto 1 y Sujeto 2 (Interacción Multi-Personaje: "el lobo sopla al cerdito", "un hombre con un perro")
    let bestIdx = -1, bestScore = 0;
    let secIdx = -1, secScore = 0;
    const words = norm.split(' ');
    for (let i = 0; i < this.breeds.length; i++) {
      const b = this.breeds[i];
      const paddedTrig = ' ' + b.triggers + ' ';
      let sc = 0;
      let firstPos = 999;
      for (let w = 0; w < words.length; w++) {
        const tok = words[w];
        if (tok.length < 3) continue;
        if (paddedTrig.includes(' ' + tok + ' ')) {
          const isGeneric = (tok === 'perro' || tok === 'animal' || tok === 'gato' || tok === 'mar' || tok === 'verde' || tok === 'gris' || tok === 'azul' || tok === 'sabana' || tok === 'bosque' || tok === 'salvaje' || tok === 'largo' || tok === 'larga' || tok === 'corto' || tok === 'dorado' || tok === 'dorada' || tok === 'negro' || tok === 'blanco' || tok === 'rojo' || tok === 'pequeno');
          sc += isGeneric ? 0.6 : 4.0;
          if (w < firstPos) firstPos = w;
        }
      }
      if (sc > 0) {
        // Priorizar orden gramatical (Sujeto 1 aparece antes del verbo; Sujeto 2 después!)
        const weighted = sc + (firstPos < 999 ? (1.0 / (firstPos + 1)) : 0);
        if (weighted > bestScore) {
          if (bestIdx >= 0 && this.breeds[bestIdx].speciesId !== b.speciesId) {
            secScore = bestScore; secIdx = bestIdx;
          }
          bestScore = weighted; bestIdx = i;
        } else if (weighted > secScore && (bestIdx < 0 || this.breeds[bestIdx].speciesId !== b.speciesId)) {
          secScore = weighted; secIdx = i;
        }
      }
    }

    const breed = bestIdx >= 0 ? this.breeds[bestIdx] : null;
    const breed2 = (secIdx >= 0 && secScore >= 3.5) ? this.breeds[secIdx] : null;
    if (envId === ENV_IDS.AUTO) {
      envId = breed ? breed.defaultEnv : ENV_IDS.OCEAN;
    }

    // 4. Detectar Verbo / Acción Genérica (soplar, jugar, perseguir, saludar) + Postura + Clima + Utilería
    let actionId = 0;
    let poseId = 0;
    let fxActionId = 0; // 0=ninguno, 1=SOPLAR (viento 3D), 2=INTERACCIÓN/JUEGO, 4=FUEGO 3D (llamarada de dragón!)
    if (/\b(fuego|llamas|echando fuego|escupe fuego|escupiendo fuego|lanzando fuego|lanzan fuego|lanza fuego|incendia|arder|ardiendo|volcan|lava)\b/.test(norm)) { fxActionId = 4; actionId = 1; }
    else if (/\b(sopla|soplo|soplando|soplar|viento fuerte)\b/.test(norm)) { fxActionId = 1; actionId = 1; }
    else if (/\b(juega|jugando|persigue|persiguiendo|conversan|hablan|juntos)\b/.test(norm)) { fxActionId = 2; }

    if (/\b(sentado|sentada|sienta|sientate|siente)\b/.test(norm)) { poseId = 1; }
    else if (/\b(corriendo|corre|corra|correr|galopando|persigue|persiguiendo)\b/.test(norm)) { poseId = 2; actionId = 2; }
    else if (/\b(saltando|salta|salte|brincando|volando)\b/.test(norm)) { poseId = 3; actionId = 1; }
    else if (/\b(acostado|acostada|acueste|echado|durmiendo|descansando|tumbado)\b/.test(norm)) { poseId = 4; }
    else if (/\b(saludando|saluda|salude|pata arriba|dando la pata)\b/.test(norm)) { poseId = 5; }
    else if (/\b(nadando|nada)\b/.test(norm)) { actionId = 2; }

    let timeOfDay = 0.35; // 0.35=día soleado, 0.72=atardecer dorado, 0.95=noche estrellada
    if (/\b(atardecer|ocaso|dorado|puesta de sol|amanecer)\b/.test(norm)) timeOfDay = 0.72;
    else if (/\b(noche|nocturno|luna|estrellas|oscuro)\b/.test(norm)) timeOfDay = 0.95;

    let weatherId = 0; // 0=soleado, 1=nubes / tormenta, 2=nieve
    if (/\b(lluvia|lloviendo|tormenta|nubes|nuves|nublado)\b/.test(norm)) weatherId = 1;
    else if (/\b(nevando|nieve|nevado)\b/.test(norm)) weatherId = 2;

    let propId = 0; // 0=ninguno, 1=casita paja, 2=casita madera, 3=casita ladrillos / aldea / castillo
    if (/\b(paja)\b/.test(norm)) propId = 1;
    else if (/\b(madera|cabana)\b/.test(norm)) propId = 2;
    else if (/\b(ladrillo|ladrillos|casa|casas|casita|aldea|pueblo|castillo)\b/.test(norm)) propId = 3;

    // 4b. Escenas Multi-Personaje Interactivas (2-3 humanos) + Director de Cámara (Primer Plano / Entero / Paisaje)
    let interactionMode = 0; // 0=normal, 1=Primer Plano Manos 5 Dedos + Anillo, 2=2 Personas dándose la mano, 3=Boda 3 personajes (Novios + Cura + Biblia)
    let camMode = 0;         // 0=plano entero, 1=primer plano macro, 2=cámara paisaje/lejos
    if (/\b(primer plano|de cerca|cinco dedos|5 dedos|dedos|arrugas)\b/.test(norm)) camMode = 1;
    else if (/\b(paisaje|de lejos|panoramica|plano general|lejos)\b/.test(norm)) camMode = 2;

    if (/\b(cura|sacerdote|padre|biblia|casandose|casando|boda|matrimonio|altar|novios)\b/.test(norm)) {
      if (camMode === 1 && /\b(anillo|anillos|dedos|mano|manos)\b/.test(norm)) {
        interactionMode = 1; // Primer plano macro: manos con 5 dedos poniéndose el anillo!
      } else {
        interactionMode = 3; // 3 personajes: Novia + Novio + Cura sosteniendo la Biblia!
        if (camMode === 0 && /\b(cura|sacerdote|biblia|lejos|paisaje|iglesia|catedral)\b/.test(norm)) camMode = 2;
      }
      if (envId === ENV_IDS.OCEAN || envId === ENV_IDS.AUTO) envId = ENV_IDS.CHURCH;
    } else if (/\b(anillo|anillos|cinco dedos|5 dedos|arrugas)\b/.test(norm) || (camMode === 1 && /\b(mano|manos)\b/.test(norm))) {
      interactionMode = 1;
      camMode = 1;
    } else if (/\b(dandose las manos|dandose la mano|darse la mano|apreton de manos|tomados de la mano|de la mano)\b/.test(norm)) {
      interactionMode = (camMode === 1) ? 1 : 2;
      if (envId === ENV_IDS.OCEAN) envId = ENV_IDS.MEADOW;
    }

    // 5. Escribir en buffer plano `Float32Array(48)` Zero-GC
    for (let k = 0; k < PHS_STATE_LEN; k++) outState[k] = 0;
    outState[0] = envId;
    outState[1] = breed ? breed.speciesId : SPECIES_IDS.NONE;
    outState[2] = styleId;
    outState[3] = actionId;
    outState[4] = timeOfDay;
    outState[5] = bestIdx;
    outState[31] = poseId; // Postura corporal articulada (0..5)
    outState[32] = weatherId; // Clima vivo (0=sol, 1=lluvia/nubes grises, 2=nieve)
    outState[33] = propId;    // Escenografía 3D de cuentos (casita paja/madera/ladrillos)
    outState[34] = fxActionId; // Verbo genérico activo (1=SOPLAR viento 3D, 2=INTERACCIÓN)
    if (breed2) {
      outState[35] = breed2.speciesId;
      outState[36] = breed2.primaryRgb[0];
      outState[37] = breed2.primaryRgb[1];
      outState[38] = breed2.primaryRgb[2];
      outState[39] = fxActionId === 1 ? 3 : 5; // Reacción del 2do personaje (salta si le soplan, saluda si juegan!)
    }
    // Paleta cielo/agua/terreno (o interior cálido dorado/marfil para Iglesia/Catedral!)
    if (envId === ENV_IDS.CHURCH) {
      outState[6] = 0.86; outState[7] = 0.78; outState[8] = 0.64; // bóveda marfil cálida
      outState[9] = 0.96; outState[10] = 0.90; outState[11] = 0.78; // luz dorada del altar
    } else if (weatherId === 1) {
      // Cielo nublado gris de lluvia!
      outState[6] = 0.28; outState[7] = 0.32; outState[8] = 0.38;
      outState[9] = 0.56; outState[10] = 0.60; outState[11] = 0.65;
    } else if (timeOfDay > 0.85) {
      outState[6] = 0.04; outState[7] = 0.07; outState[8] = 0.16;  // sky top
      outState[9] = 0.10; outState[10] = 0.16; outState[11] = 0.30; // sky horizon
    } else if (timeOfDay > 0.6) {
      outState[6] = 0.24; outState[7] = 0.22; outState[8] = 0.44;
      outState[9] = 0.96; outState[10] = 0.56; outState[11] = 0.26;
    } else {
      outState[6] = 0.16; outState[7] = 0.46; outState[8] = 0.84;
      outState[9] = 0.68; outState[10] = 0.85; outState[11] = 0.97;
    }

    if (breed) {
      // [12..19] = 8 proporciones anatómicas
      for (let a = 0; a < 8; a++) outState[12 + a] = breed.anatomy[a] || 0;
      // [20..22] primary RGB, [23..25] secondary RGB, [26..28] accent RGB
      outState[20] = breed.primaryRgb[0]; outState[21] = breed.primaryRgb[1]; outState[22] = breed.primaryRgb[2];
      outState[23] = breed.secondaryRgb[0]; outState[24] = breed.secondaryRgb[1]; outState[25] = breed.secondaryRgb[2];
      outState[26] = breed.accentRgb[0]; outState[27] = breed.accentRgb[1]; outState[28] = breed.accentRgb[2];
      // [40..44] = resumen espectral 5-D; [45]=exprId (1=guiño,2=boca cerrada,3=sonrisa), [46]=camMode, [47]=interactionMode
      const wOff = bestIdx * PHS_WAVE_DIM;
      for (let w = 0; w < 5; w++) outState[40 + w] = this.waveMatrix[wOff + w];
    }
    let exprId = 0;
    if (/\b(mata el ojo|mate el ojo|matar el ojo|matando el ojo|guina|guine|guinando|guino|cierra un ojo)\b/.test(norm)) exprId = 1;
    else if (/\b(boca cerrada|cierra la boca|serio|seria)\b/.test(norm)) exprId = 2;
    else if (/\b(sonrie|sonria|sonriendo|sonrisa|feliz|alegre)\b/.test(norm)) exprId = 3;
    let dragonCount = 1;
    let dragonFlightMode = 0; // 0=formación V, 1=gallinazo en giros horario/antihorario, 2=picada aleatoria baja y sube, 3=mixto (giros + picadas)
    if (breed && breed.speciesId === SPECIES_IDS.DRAGON) {
      const hasCircle = /\b(gallinazo|buitre|circulo|circulos|giro|giros|girando|planeando|planean|horario|antihorario|contra horario|en redondo|sobrevolando)\b/.test(norm);
      const hasDive = /\b(baja|bajan|bajando|picada|desciende|sube|suben|subiendo|baja y sube|baja y luego sube)\b/.test(norm);
      dragonFlightMode = (hasCircle && hasDive) ? 3 : (hasCircle ? 1 : (hasDive ? 2 : 0));
      if (/\b(3|tres|varios|manada|escuadron|dragones|unos.*otros)\b/.test(norm) || (dragonFlightMode > 0 && /\b(algun|algunos|otros)\b/.test(norm))) dragonCount = 3;
      else if (/\b(2|dos)\b/.test(norm)) dragonCount = 2;
      if (dragonCount >= 2 || dragonFlightMode > 0) camMode = 2;
      outState[3] = dragonFlightMode;
      // Fuego aleatorio orgánico por defecto (5=ráfagas aleatorias independientes por dragón, 0=sin fuego, 4=continuo)
      if (/\b(sin fuego|sin llamas|no tiren fuego|no lancen fuego)\b/.test(norm)) { fxActionId = 0; outState[34] = 0; }
      else if (/\b(fuego constante|siempre fuego|todo el tiempo fuego)\b/.test(norm)) { fxActionId = 4; outState[34] = 4; }
      else if (fxActionId === 4 || /\b(aleatorio|a veces|no siempre|tiran fuego)\b/.test(norm)) { fxActionId = 5; outState[34] = 5; }
    }
    outState[45] = exprId;
    outState[46] = camMode;
    outState[47] = (breed && breed.speciesId === SPECIES_IDS.DRAGON) ? dragonCount : interactionMode;

    const dragonModeLabel = dragonFlightMode === 3 ? ' · Gallinazo + Picada'
      : (dragonFlightMode === 1 ? ' · Vuelo Gallinazo (Giros)'
      : (dragonFlightMode === 2 ? ' · Picada Aleatoria' : ''));
    return {
      envId,
      speciesId: breed ? breed.speciesId : (interactionMode > 0 ? SPECIES_IDS.HUMAN : SPECIES_IDS.NONE),
      breedId: breed ? breed.id : null,
      breedName: interactionMode === 1 ? 'Manos 5 Dedos + Anillo (Macro)'
        : (interactionMode === 2 ? 'Pareja Dándose las Manos'
        : (interactionMode === 3 ? 'Boda: Novios + Cura y Biblia'
        : (breed && breed.speciesId === SPECIES_IDS.DRAGON
          ? ((dragonCount > 1 ? (dragonCount + ' Dragones Volando') : breed.name) + dragonModeLabel)
          : (breed ? breed.name : null)))),
      dragonCount,
      dragonFlightMode,
      breed2Id: breed2 ? breed2.id : null,
      breed2Name: breed2 ? breed2.name : null,
      styleId,
      actionId,
      poseId,
      weatherId,
      propId,
      fxActionId,
      camMode,
      interactionMode,
      timeOfDay
    };
  }

  /**
   * Editor Conversacional Vivo + Aprendizaje Continuo (.PHS):
   * Permite decir "pinta el perro de color café", "ponle manchas", "al atardecer",
   * "cambia a estilo manga", "hazlo más grande", "que ladre" o "que diga hola".
   * Modifica la escena activa en-lugar (Zero-GC) y actualiza los pesos de la raza.
   */
  editActiveSceneZeroGC(commandText, state = this.lastState, activeMeta = {}) {
    const norm = normalizeSpeciesText(commandText);
    const changes = [];
    const colorMap = [
      ['cafe',    [0.46, 0.28, 0.14], [0.68, 0.48, 0.28], [0.22, 0.12, 0.06], 'café'],
      ['marron',  [0.46, 0.28, 0.14], [0.68, 0.48, 0.28], [0.22, 0.12, 0.06], 'marrón'],
      ['castano', [0.52, 0.30, 0.15], [0.74, 0.52, 0.30], [0.24, 0.13, 0.07], 'castaño'],
      ['negro',   [0.10, 0.10, 0.12], [0.24, 0.24, 0.27], [0.04, 0.04, 0.05], 'negro'],
      ['blanco',  [0.95, 0.95, 0.94], [0.88, 0.89, 0.91], [0.62, 0.64, 0.68], 'blanco'],
      ['dorado',  [0.86, 0.66, 0.28], [0.96, 0.84, 0.52], [0.58, 0.40, 0.14], 'dorado'],
      ['amarillo',[0.88, 0.72, 0.30], [0.96, 0.86, 0.55], [0.56, 0.42, 0.14], 'amarillo'],
      ['gris',    [0.46, 0.49, 0.53], [0.82, 0.84, 0.87], [0.22, 0.24, 0.28], 'gris'],
      ['naranja', [0.86, 0.45, 0.16], [0.96, 0.78, 0.56], [0.46, 0.20, 0.08], 'naranja'],
      ['roj',     [0.72, 0.22, 0.16], [0.92, 0.64, 0.52], [0.36, 0.10, 0.08], 'rojizo'],
      ['azul',    [0.24, 0.48, 0.78], [0.72, 0.86, 0.96], [0.12, 0.24, 0.44], 'azul'],
      ['crema',   [0.92, 0.84, 0.68], [0.97, 0.93, 0.84], [0.62, 0.52, 0.38], 'crema']
    ];

    const breedIdx = Math.round(state[5]);
    const breed = (breedIdx >= 0 && breedIdx < this.breeds.length) ? this.breeds[breedIdx] : null;

    // 1. Cambios de color (pinta/colorea) + actualización de pesos en el banco .PHS
    for (const [kw, c1, c2, c3, label] of colorMap) {
      if (norm.includes(kw)) {
        state[20] = c1[0]; state[21] = c1[1]; state[22] = c1[2];
        state[23] = c2[0]; state[24] = c2[1]; state[25] = c2[2];
        state[26] = c3[0]; state[27] = c3[1]; state[28] = c3[2];
        if (breed) {
          breed.primaryRgb = c1.slice();
          breed.secondaryRgb = c2.slice();
          breed.accentRgb = c3.slice();
          breed.sampleCount = (breed.sampleCount || 1) + 1;
        }
        changes.push('color ' + label);
        break;
      }
    }

    // 2. Patrón de pelaje y textura
    if (/\b(manchas|manchado|puntos)\b/.test(norm)) { state[17] = COAT_PATTERNS.SPOTTED; changes.push('patrón manchado'); }
    else if (/\b(rayas|atigrado|rayado)\b/.test(norm)) { state[17] = COAT_PATTERNS.STRIPED; changes.push('patrón atigrado'); }
    else if (/\b(liso|solido)\b/.test(norm)) { state[17] = COAT_PATTERNS.SOLID; changes.push('pelaje liso'); }
    if (/\b(peludo|mas pelo|esponjoso)\b/.test(norm)) { state[19] = Math.min(1.0, (state[19] || 0.5) + 0.25); changes.push('pelaje más denso'); }

    // 3. Tamaño y proporciones
    if (/\b(mas grande|grande|enorme)\b/.test(norm)) { state[18] = Math.min(1.6, (state[18] || 1.0) * 1.22); changes.push('tamaño mayor'); }
    else if (/\b(mas pequeno|pequeno|chico|cachorro)\b/.test(norm)) { state[18] = Math.max(0.55, (state[18] || 1.0) * 0.8); changes.push('tamaño más pequeño'); }

    // 4. Entorno e iluminación
    if (/\b(iglesia|catedral|templo|capilla|altar)\b/.test(norm)) { state[0] = ENV_IDS.CHURCH; changes.push('entorno iglesia/catedral'); }
    else if (/\b(finca|casa finca|granja|campo|rancho|hacienda|pueblo)\b/.test(norm)) { state[0] = ENV_IDS.FARM; changes.push('entorno campo/casa finca'); }
    else if (/\b(ciudad|calle|calles|avenida|urbano|edificio)\b/.test(norm)) { state[0] = ENV_IDS.CITY; changes.push('entorno ciudad'); }
    else if (/\b(mar|oceano|playa)\b/.test(norm)) { state[0] = ENV_IDS.OCEAN; changes.push('entorno océano'); }
    else if (/\b(bosque|selva)\b/.test(norm)) { state[0] = ENV_IDS.FOREST; changes.push('entorno bosque'); }
    else if (/\b(pradera|parque|pasto)\b/.test(norm)) { state[0] = ENV_IDS.MEADOW; changes.push('entorno pradera'); }
    else if (/\b(montana|nieve)\b/.test(norm)) { state[0] = ENV_IDS.MOUNTAINS; changes.push('entorno montañas'); }
    else if (/\b(desierto|arena)\b/.test(norm)) { state[0] = ENV_IDS.DESERT; changes.push('entorno desierto'); }

    if (/\b(atardecer|ocaso|dorado)\b/.test(norm) && !changes.includes('color dorado')) {
      state[4] = 0.72;
      state[6] = 0.24; state[7] = 0.22; state[8] = 0.44;
      state[9] = 0.96; state[10] = 0.56; state[11] = 0.26;
      changes.push('luz de atardecer');
    } else if (/\b(noche|nocturno|estrellas)\b/.test(norm)) {
      state[4] = 0.95;
      state[6] = 0.04; state[7] = 0.07; state[8] = 0.16;
      state[9] = 0.10; state[10] = 0.16; state[11] = 0.30;
      changes.push('iluminación nocturna');
    } else if (/\b(dia|soleado)\b/.test(norm)) {
      state[4] = 0.35;
      state[6] = 0.16; state[7] = 0.46; state[8] = 0.84;
      state[9] = 0.68; state[10] = 0.85; state[11] = 0.97;
      changes.push('luz de día');
    }

    // 5. Estilo visual
    if (/\b(manga|tinta|blanco y negro)\b/.test(norm)) { state[2] = STYLE_IDS.MANGA; changes.push('estilo Manga'); }
    else if (/\b(caricatura|cartoon|toon)\b/.test(norm)) { state[2] = STYLE_IDS.CARTOON; changes.push('estilo Caricatura'); }
    else if (/\b(realista|foto)\b/.test(norm)) { state[2] = STYLE_IDS.REALISTIC; changes.push('estilo Realista'); }

    // 6. Acciones, Expresiones Faciales Vivas (uComp[45]: 1=guiñar/matar ojo, 2=boca cerrada, 3=sonreír) y Cámara
    if (/\b(mata el ojo|mate el ojo|matar el ojo|matando el ojo|guina|guine|guinando|guino|cierra un ojo)\b/.test(norm)) { state[45] = 1; changes.push('guiño de ojo vivo'); }
    else if (/\b(boca cerrada|cierra la boca|serio|seria)\b/.test(norm)) { state[45] = 2; state[29] = 0; changes.push('boca cerrada'); }
    else if (/\b(sonrie|sonria|sonriendo|sonrisa|feliz|alegre)\b/.test(norm)) { state[45] = 3; changes.push('sonrisa viva'); }
    if (/\b(primer plano|de cerca|acerca)\b/.test(norm)) { state[46] = 1; changes.push('cámara primer plano'); }
    else if (/\b(paisaje|de lejos|aleja|panoramica)\b/.test(norm)) { state[46] = 2; changes.push('cámara paisaje'); }
    else if (/\b(plano entero|todo el personaje)\b/.test(norm)) { state[46] = 0; changes.push('plano entero'); }
    let triggerSound = null;
    if (/\b(sopla|soplo|soplando|soplar|sople)\b/.test(norm)) { state[34] = 1; triggerSound = 'blow'; changes.push('acción soplar viento 3D'); }
    else if (/\b(ladre|ladra|ladrar|guau)\b/.test(norm)) { triggerSound = 'bark'; changes.push('ladrido vivo'); }
    else if (/\b(maulle|maulla|miau)\b/.test(norm)) { triggerSound = 'meow'; changes.push('maullido vivo'); }
    else if (/\b(ruja|ruge|rugir)\b/.test(norm)) { triggerSound = 'roar'; changes.push('rugido vivo'); }
    else if (/\b(silbe|silba|cante)\b/.test(norm)) { triggerSound = 'chirp'; changes.push('canto marino/ave'); }
    if (/\b(sentado|sentada|sienta|siente|sientate)\b/.test(norm)) { state[31] = 1; state[3] = 0; changes.push('postura sentado'); }
    else if (/\b(corriendo|corre|corra|correr|galopando)\b/.test(norm)) { state[31] = 2; state[3] = 2; changes.push('postura corriendo'); }
    else if (/\b(salte|salta|saltando|brinque)\b/.test(norm)) { state[31] = 3; state[3] = 1; changes.push('postura saltando'); }
    else if (/\b(acostado|acostada|acueste|acuestate|echado|descansando|duerma)\b/.test(norm)) { state[31] = 4; state[3] = 0; changes.push('postura acostado'); }
    else if (/\b(saludando|saluda|salude|pata arriba|dando la pata)\b/.test(norm)) { state[31] = 5; state[3] = 0; changes.push('postura saludando'); }
    else if (/\b(de pie|parado|levantate|levante)\b/.test(norm)) { state[31] = 0; state[3] = 0; changes.push('postura de pie'); }
    else if (/\b(nade|nadando)\b/.test(norm)) { state[3] = 2; changes.push('acción nadar'); }

    // Extraer frase si pide que el animal hable ("que diga hola amigo" / "di buenos días")
    let speakPhrase = null;
    const mSay = String(commandText || '').match(/(?:que\s+(?:el\s+\w+\s+)?diga|diga|di)\s+["'«]?([^"'»]+)["'»]?$/i);
    if (mSay && mSay[1] && mSay[1].trim().length > 0) {
      speakPhrase = mSay[1].trim();
      changes.push('diálogo hablado');
    }

    return {
      edited: changes.length > 0,
      changes,
      triggerSound,
      speakPhrase,
      breedName: breed ? breed.name : (activeMeta.breedName || 'Animal'),
      speciesId: Math.round(state[1]),
      styleId: Math.round(state[2]),
      poseId: Math.round(state[31])
    };
  }
}

/**
 * Emite el Shader WebGL2 Compositivo Multi-Objeto y Multi-Estilo (300 es):
 *   - Combina Entorno 3D (Océano / Bosque / Pradera / Montañas / Desierto / Ciudad / Cosmos)
 *     CON el Animal/Raza articulado 3D (Delfín, Orca, Perros por raza, Gato, León, Águila).
 *   - Renderiza en tiempo real en 3 estilos: Foto PBR (0), Caricatura Toon (1), Manga B/N + Screentone (2).
 */
function emitCompositionalGlsl300() {
  return `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uOrbit;
uniform vec2 uPan;
uniform float uZoom;
uniform float uComp[48];
uniform float uGroom[16];
uniform sampler2D uNeuralTex;
uniform float uHasNeuralTex;
out vec4 fragColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1,0)), f.x),
             mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { v += a * noise2(p); p *= 2.03; a *= 0.5; }
  return v;
}
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
float sdTaperedCapsule(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - mix(r1, r2, h);
}
float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}
float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}
float sdEllipsoid(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}
mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// ---- SDF del Entorno (1=Océano, 2=Bosque 3D, 3=Montañas, 4=Desierto, 5=Pradera, 6=Ciudad 3D, 7=Cosmos, 8=Campo/Casa Finca 3D) ----
float sdEnvironment(vec3 p, float envId) {
  if (envId > 6.5 && envId < 7.5) return 1e5;
  if (envId < 1.5) {
    float w = sin(p.x * 1.4 + uTime * 1.8) * 0.08 + cos(p.z * 1.2 - uTime * 1.5) * 0.07;
    return p.y + 0.55 - w;
  }
  if (envId > 5.5 && envId < 6.5) {
    // CIUDAD 3D: Avenida asfaltada + aceras elevadas + bloques de edificios con variación de altura
    float curb = (abs(p.x) > 1.38 && abs(p.z) > 1.38) ? 0.06 : 0.0;
    float ground = p.y + 0.55 - curb;
    if (abs(p.x) > 1.95 && abs(p.z) > 1.95) {
      vec2 cid = floor(p.xz / 2.2);
      vec2 rep = mod(p.xz, 2.2) - 1.1;
      float bh = 1.15 + hash21(cid) * 2.65;
      float bldg = sdBox(vec3(rep.x, p.y + 0.55 - bh * 0.5, rep.y), vec3(0.76, bh * 0.5, 0.76));
      return min(ground, bldg);
    }
    return ground;
  }
  if (envId > 7.5) {
    // CAMPO + CASA FINCA 3D: Colinas suaves, camino rural, Casa Finca con techo a dos aguas, cerca de madera y árboles
    float path = smoothstep(0.45, 0.95, abs(p.x - 0.15));
    float ground = p.y + 0.55 - fbm(p.xz * 0.25) * 0.28 * path;
    // Casa Finca (atrás-izquierda para enmarcar al sujeto)
    vec3 fh = p - vec3(-1.95, 0.08, -2.85);
    float fWalls = sdBox(fh, vec3(0.95, 0.62, 0.72));
    vec3 fr = fh - vec3(0.0, 0.80, 0.0);
    float fRoof = max(max(abs(fr.z) * 0.85 + fr.y * 0.90 - 0.56, -fr.y - 0.18), abs(fr.x) - 1.08);
    // Cerca de madera rural (z = -1.75)
    vec3 fp = vec3(mod(p.x + 0.4, 0.8) - 0.4, p.y + 0.26, p.z + 1.75);
    float fence = min(sdBox(fp, vec3(0.04, 0.30, 0.04)),
                      sdBox(vec3(p.x, abs(p.y + 0.22) - 0.12, p.z + 1.75), vec3(8.0, 0.032, 0.025)));
    // Árboles del campo (repetidos en el fondo z < -2.1)
    float dTree = 1e5;
    if (p.z < -2.0 && p.x > 0.35) {
      vec2 tid = floor(p.xz / 2.4);
      vec2 tr = mod(p.xz, 2.4) - 1.2;
      float th = 0.75 + hash21(tid) * 0.45;
      float trunk = sdTaperedCapsule(vec3(tr.x, p.y + 0.55, tr.y), vec3(0.0, 0.0, 0.0), vec3(0.0, th, 0.0), 0.10, 0.05);
      float crown = sdEllipsoid(vec3(tr.x, p.y + 0.55 - th - 0.22, tr.y), vec3(0.55, 0.42, 0.55)) - fbm(p.xz * 2.5) * 0.06;
      dTree = min(trunk, crown);
    }
    return min(min(ground, min(fWalls, fRoof)), min(fence, dTree));
  }
  if (envId < 2.5) {
    // BOSQUE 3D con árboles y troncos alrededor del claro central
    float ground = p.y + 0.55 - fbm(p.xz * 0.42) * 0.30;
    if (length(p.xz) > 1.95) {
      vec2 tid = floor(p.xz / 2.2);
      vec2 tr = mod(p.xz, 2.2) - 1.1;
      float th = 0.85 + hash21(tid) * 0.65;
      float trunk = sdTaperedCapsule(vec3(tr.x, p.y + 0.55, tr.y), vec3(0.0, 0.0, 0.0), vec3(0.0, th, 0.0), 0.09, 0.04);
      float pine = sdTaperedCapsule(vec3(tr.x, p.y + 0.55, tr.y), vec3(0.0, th * 0.65, 0.0), vec3(0.0, th + 0.95, 0.0), 0.48, 0.03);
      return min(ground, min(trunk, pine));
    }
    return ground;
  }
  if (envId < 3.5) {
    float ring = smoothstep(1.6, 4.5, length(p.xz));
    return p.y + 0.55 - fbm(p.xz * 0.42) * (0.25 + 2.0 * ring);
  }
  if (envId < 4.5) return p.y + 0.55 - sin(p.x * 0.65 + sin(p.z * 0.4)) * 0.22;
  return p.y + 0.55 - fbm(p.xz * 0.32) * 0.20;
}

// ---- SDF Articulado Unificado Ultra-Rápido para D3D11/ANGLE (compila en <1s!) ----
float sdAnimal(vec3 p, float speciesId, float actionId) {
  if (speciesId < 0.5) return 1e5;
  float bodyLen = max(0.55, uComp[12]);
  float legH    = max(0.35, uComp[13]);
  float snoutL  = max(0.25, uComp[14]);
  float earUp   = uComp[15];
  float tailC   = uComp[16];
  float sc      = max(0.45, uComp[18]);
  vec3 q = p;

  // 1. MARINOS (Delfín=1, Orca/Ballena=6, Tortuga=10)
  if (speciesId < 1.5 || (speciesId > 5.5 && speciesId < 6.5) || (speciesId > 9.5 && speciesId < 10.5)) {
    float cyc = mod(uTime * (actionId > 0.5 ? 1.5 : 1.0), 6.28318);
    q.y -= sin(cyc) * 0.40 + 0.12;
    q.xy = rot2(-cos(cyc) * 0.38) * q.xy;
    q /= sc;
    float torso = sdEllipsoid(q, vec3(0.75 * bodyLen * 0.72, 0.24, 0.24));
    float beak  = sdCapsule(q, vec3(0.45, -0.02, 0.0), vec3(0.45 + 0.36 * snoutL, -0.04, 0.0), 0.075);
    float dorsal = sdEllipsoid(q - vec3(-0.04, 0.24, 0.0), vec3(0.11, 0.18, 0.035));
    float fins = sdEllipsoid(vec3(q.x - 0.14, q.y + 0.12, abs(q.z) - 0.24), vec3(0.18, 0.03, 0.12));
    float fluke = sdEllipsoid(q - vec3(-0.68, 0.0, 0.0), vec3(0.12, 0.025, 0.26));
    return smin(smin(torso, beak, 0.07), min(dorsal, min(fins, fluke)), 0.05) * sc;
  }

  // 2. AVES (Águila/Colibrí/Búho/Guacamayo=4)
  if (speciesId > 3.5 && speciesId < 4.5) {
    q.y -= 0.72 + sin(uTime * 2.2) * 0.12;
    q /= sc;
    float flap = sin(uTime * 6.5) * 0.35;
    float body = sdEllipsoid(q, vec3(0.40, 0.14, 0.14));
    float head = length(q - vec3(0.38, 0.08, 0.0)) - 0.12;
    vec3 wp = vec3(q.x, q.y - 0.04, abs(q.z) - 0.12);
    wp.yz = rot2(flap) * wp.yz;
    float wings = sdEllipsoid(wp - vec3(0.0, 0.0, 0.40), vec3(0.20, 0.025, 0.45));
    return smin(smin(body, head, 0.05), wings, 0.04) * sc;
  }

  // (Dragones 1..3 se renderizan en su shader modular ultra-rápido emitDragonFlightGlsl300!)

  // 3. HUMANO / PERSONA (12) — Anatomía orgánica diferenciada Mujer (uGroom[14]=1) vs Hombre + rostro esculpido
  if (speciesId > 11.5) {
    float isFem  = uGroom[14];
    float isBlow = (uComp[34] > 0.5 && uComp[34] < 1.5) ? 1.0 : 0.0;
    float isWave = (uComp[31] > 4.5) ? 1.0 : 0.0;
    float lean = isBlow * 0.14 * sin(uTime * 5.0);
    q.y -= (-0.05);
    q /= sc;
    // Silueta diferenciada: Mujer (hombros delicados, busto, cintura estrecha, caderas curvas) vs Hombre (hombros anchos)
    float shR = mix(0.155, 0.118, isFem);
    float wstR = mix(0.122, 0.086, isFem);
    float chest = sdTaperedCapsule(q, vec3(0.0, 0.01, 0.0), vec3(lean, 0.24, 0.0), wstR, shR);
    if (isFem > 0.5) {
      float bust = sdEllipsoid(vec3(q.x - (lean * 0.7 + 0.068), q.y - 0.155, abs(q.z) - 0.052), vec3(0.064, 0.056, 0.058));
      chest = smin(chest, bust, 0.045);
    }
    float hips  = sdEllipsoid(q - vec3(0.0, -0.10, 0.0), vec3(mix(0.115, 0.118, isFem), 0.115, mix(0.132, 0.152, isFem)));
    float neck  = sdTaperedCapsule(q, vec3(lean, 0.25, 0.0), vec3(lean * 1.25, 0.375, 0.0), mix(0.056, 0.044, isFem), mix(0.048, 0.039, isFem));
    vec3 hc = vec3(lean * 1.35, 0.48, 0.0);
    float head = smin(sdEllipsoid(q - hc, vec3(0.118, 0.140, 0.108)),
                      sdTaperedCapsule(q, hc + vec3(0.02, -0.04, 0.0), hc + vec3(0.055, -0.118, 0.0), mix(0.072, 0.062, isFem), mix(0.040, 0.032, isFem)), 0.035);
    float nose = sdTaperedCapsule(q, hc + vec3(0.098, 0.012, 0.0), hc + vec3(0.118, -0.018, 0.0), 0.014, 0.009);
    vec3 qp = vec3(q.x, q.y, abs(q.z));
    float stride = sin(uTime * 3.0) * 0.04;
    float hipZ = mix(0.082, 0.086, isFem);
    float legs = smin(sdTaperedCapsule(qp, vec3(0.0, -0.12, hipZ), vec3(stride * 0.5, -0.32, hipZ * 0.94), mix(0.072, 0.068, isFem), mix(0.050, 0.044, isFem)),
                      sdTaperedCapsule(qp, vec3(stride * 0.5, -0.32, hipZ * 0.94), vec3(stride, -0.50, hipZ * 0.88), mix(0.048, 0.042, isFem), mix(0.034, 0.028, isFem)), 0.025);
    float feet = sdEllipsoid(qp - vec3(stride + 0.038, -0.515, hipZ * 0.88), vec3(0.072, 0.026, 0.038));
    float shZ = mix(0.165, 0.138, isFem);
    // Brazo izquierdo relajado al costado; brazo derecho saluda con gracia cuando isWave > 0.5 (NO ambos brazos arriba!)
    vec3 handL = vec3(lean + 0.02, -0.12, -shZ - 0.035);
    vec3 elbL  = vec3(lean - 0.02, 0.05, -shZ - 0.035);
    float armL = smin(sdTaperedCapsule(q, vec3(lean, 0.22, -shZ), elbL, mix(0.050, 0.039, isFem), mix(0.038, 0.030, isFem)),
                      sdTaperedCapsule(q, elbL, handL, mix(0.036, 0.028, isFem), mix(0.025, 0.020, isFem)), 0.020);
    vec3 handR = (isWave > 0.5) ? vec3(lean + 0.10, 0.36 + sin(uTime * 6.0) * 0.05, shZ + 0.09) : vec3(lean + 0.02, -0.12, shZ + 0.035);
    vec3 elbR  = (isWave > 0.5) ? vec3(lean + 0.05, 0.16, shZ + 0.09) : vec3(lean - 0.02, 0.05, shZ + 0.035);
    float armR = smin(sdTaperedCapsule(q, vec3(lean, 0.22, shZ), elbR, mix(0.050, 0.039, isFem), mix(0.038, 0.030, isFem)),
                      sdTaperedCapsule(q, elbR, handR, mix(0.036, 0.028, isFem), mix(0.025, 0.020, isFem)), 0.020);
    float arms = min(armL, armR);
    return smin(smin(smin(chest, hips, 0.055), smin(neck, min(head, nose), 0.03), 0.035), min(min(legs, feet), arms), 0.028) * sc;
  }

  // 4. COCODRILO / REPTIL ESCULPIDO ORGÁNICO (7) — Cola látigo ahusada con osteodermos, hocico plano en V con dientes, patas reptilianas
  if (speciesId > 6.5 && speciesId < 7.5) {
    float mouth = clamp(uComp[29], 0.0, 1.0);
    float baseH = 0.14 * legH;
    q.y -= (-0.52 + baseH);
    q /= sc;
    // Cuerpo muscular bajo y ancho + doble cresta dorsal serrada (osteodermos)
    vec3 bq = vec3(q.x, q.y * 1.48, q.z * 0.86);
    float body = sdTaperedCapsule(bq, vec3(-0.48, 0.0, 0.0), vec3(0.46, 0.02, 0.0), 0.145, 0.175);
    float scutes = (q.y > 0.04 && abs(q.z) < 0.11 && q.x > -1.35 && q.x < 0.42) ? (sin(q.x * 28.0) * 0.011 * smoothstep(0.11, 0.02, abs(q.z))) : 0.0;
    // Cráneo plano con arcos superciliares y hocico ancho en V (NO cilindro!)
    vec3 hq = q - vec3(0.56, 0.04, 0.0);
    float skull = sdEllipsoid(hq, vec3(0.17, 0.085, 0.135));
    float brow  = sdEllipsoid(vec3(hq.x - 0.04, hq.y - 0.065, abs(hq.z) - 0.065), vec3(0.055, 0.032, 0.032));
    // Hocico superior aplanado en V + fosas nasales elevadas en la punta
    vec3 sq = vec3(hq.x, (hq.y - 0.01) * 1.68, hq.z * 0.86);
    float upperJaw = sdTaperedCapsule(sq, vec3(0.06, 0.0, 0.0), vec3(0.44, -0.01, 0.0), 0.112, 0.052);
    float nostrils = sdEllipsoid(hq - vec3(0.42, 0.032, 0.0), vec3(0.032, 0.022, 0.042));
    // Mandíbula inferior separada + dientes triangulares serrados
    float jawOpen = 0.02 + mouth * 0.08;
    vec3 lq = vec3(hq.x, (hq.y + 0.045) * 1.75, hq.z * 0.90);
    float lowerJaw = sdTaperedCapsule(lq, vec3(0.04, 0.0, 0.0), vec3(0.41, -jawOpen, 0.0), 0.095, 0.042);
    float teeth = (hq.x > 0.10 && hq.x < 0.40 && abs(hq.y + 0.02) < 0.035 && abs(hq.z) > 0.03) ? (sin(hq.x * 62.0) * 0.008) : 0.0;
    // Cola látigo ondulada en S, comprimida lateralmente, ahusada hasta punta fina (r2=0.008, CERO bola!)
    float tailWave = sin(q.x * 3.0 + uTime * 1.8) * 0.14 * smoothstep(-0.35, -1.35, q.x);
    vec3 tq = vec3(q.x, q.y * 1.15, (q.z - tailWave) * 1.55);
    float tail1 = sdTaperedCapsule(tq, vec3(-0.42, 0.01, 0.0), vec3(-0.96, -0.01, 0.0), 0.135, 0.058);
    float tail2 = sdTaperedCapsule(tq, vec3(-0.94, -0.01, 0.0), vec3(-1.46, -0.02, 0.0), 0.058, 0.008);
    // Patas reptilianas dobladas hacia afuera (muslo + antebrazo + garra)
    vec3 qp = vec3(q.x, q.y, abs(q.z));
    float fLeg = smin(sdTaperedCapsule(qp, vec3(0.28, -0.02, 0.12), vec3(0.32, -0.06, 0.25), 0.052, 0.038),
                      sdTaperedCapsule(qp, vec3(0.32, -0.06, 0.25), vec3(0.38, -0.14, 0.27), 0.038, 0.024), 0.02);
    float bLeg = smin(sdTaperedCapsule(qp, vec3(-0.28, -0.02, 0.12), vec3(-0.32, -0.06, 0.25), 0.058, 0.042),
                      sdTaperedCapsule(qp, vec3(-0.32, -0.06, 0.25), vec3(-0.28, -0.14, 0.27), 0.042, 0.026), 0.02);
    float d = smin(body, smin(tail1, tail2, 0.05), 0.06) - scutes;
    d = smin(d, smin(min(skull, brow), min(min(upperJaw, nostrils), lowerJaw) - teeth, 0.025), 0.045);
    d = smin(d, min(fLeg, bLeg), 0.03);
    return d * sc;
  }

  // 4b. CERDITO ORGÁNICO ESCULPIDO (11) — Cuerpo regordete real, hocico plano en disco con 2 fosas nasales, orejas caídas, pezuñas y cola rizada!
  if (speciesId > 10.5 && speciesId < 11.5) {
    float pose = uComp[31];
    float isJump = (pose > 2.5 && pose < 3.5) ? 1.0 : 0.0;
    float isRun  = (pose > 1.5 && pose < 2.5) ? 1.0 : 0.0;
    float isWave = (pose > 4.5) ? 1.0 : 0.0;
    float walk = sin(uTime * (isRun > 0.5 ? 9.0 : 3.2)) * (isRun > 0.5 ? 0.14 : 0.025);
    float hop = (isJump > 0.5 ? abs(sin(uTime * 4.2)) * 0.22 : 0.0) + uComp[30] * 0.06;
    q.y -= (-0.52 + 0.30 + hop);
    q /= sc;
    // Cuerpo porcino redondo con barriga baja y cuartos traseros llenos
    float body = smin(sdEllipsoid(q - vec3(-0.02, 0.02, 0.0), vec3(0.42, 0.23, 0.24)),
                      sdEllipsoid(q - vec3(0.18, 0.03, 0.0), vec3(0.24, 0.21, 0.22)), 0.08);
    // Cabeza ancha con mejillas redondas + hocico plano en disco ovalado con 2 fosas nasales hundidas!
    vec3 hp = vec3(0.42, 0.10, 0.0);
    float head = smin(sdEllipsoid(q - hp, vec3(0.175, 0.165, 0.165)),
                      sdEllipsoid(q - (hp + vec3(0.05, -0.05, 0.0)), vec3(0.14, 0.11, 0.14)), 0.05);
    vec3 snP = q - (hp + vec3(0.175, -0.025, 0.0));
    float snout = max(sdEllipsoid(snP, vec3(0.075, 0.068, 0.082)), snP.x - 0.052);
    // 2 fosas nasales hundidas en la cara frontal del disco del hocico
    float nostrils = length(vec3(snP.x - 0.055, snP.y - 0.005, abs(snP.z) - 0.028)) - 0.017;
    snout = max(snout, -nostrils);
    // Orejas anchas triangulares inclinadas hacia adelante sobre los ojos
    vec3 qp = vec3(q.x, q.y, abs(q.z));
    float ears = sdTaperedCapsule(qp, hp + vec3(-0.03, 0.12, 0.11), hp + vec3(0.09, 0.09, 0.16), 0.058, 0.018);
    // 4 patas cortas porcinas ahusadas + pezuñas hendidas
    float fLeg = sdTaperedCapsule(qp, vec3(0.22, -0.10, 0.12), vec3(0.22 + walk, -0.30, 0.12), 0.064, 0.032);
    if (isWave > 0.5) {
      fLeg = min(sdTaperedCapsule(q, vec3(0.22, -0.10, -0.12), vec3(0.22, -0.30, -0.12), 0.064, 0.032),
                 sdTaperedCapsule(q, vec3(0.22, -0.05, 0.12), vec3(0.42, 0.06 + sin(uTime * 7.0) * 0.05, 0.15), 0.058, 0.030));
    }
    float bLeg = sdTaperedCapsule(qp, vec3(-0.24, -0.08, 0.13), vec3(-0.26 - walk, -0.30, 0.13), 0.072, 0.032);
    // Cola rizada en espiral real en la parte trasera!
    float tail = smin(sdTaperedCapsule(q, vec3(-0.40, 0.06, 0.0), vec3(-0.49, 0.11, 0.03), 0.024, 0.016),
                      sdTaperedCapsule(q, vec3(-0.49, 0.11, 0.03), vec3(-0.46, 0.06, -0.02), 0.016, 0.010), 0.012);
    float d = smin(smin(body, head, 0.07), snout, 0.03);
    d = smin(d, min(ears, tail), 0.025);
    d = smin(d, min(fLeg, bLeg), 0.035);
    return d * sc;
  }

  // 5. CUADRÚPEDO UNIFICADO PARAMÉTRICO ORGÁNICO (Lobo Realista, Perros, Gatos, León, ELEFANTE=8, JIRAFA=9)
  float isElef = (speciesId > 7.5 && speciesId < 8.5) ? 1.0 : 0.0;
  float isJir  = (speciesId > 8.5 && speciesId < 9.5) ? 1.0 : 0.0;
  float isWolf = (speciesId > 1.5 && speciesId < 2.5 && snoutL > 1.05) ? 1.0 : 0.0;

  float pose = uComp[31];
  float isSit  = (pose > 0.5 && pose < 1.5) ? 1.0 : 0.0;
  float isRun  = (pose > 1.5 && pose < 2.5) ? 1.0 : 0.0;
  float isJump = (pose > 2.5 && pose < 3.5) ? 1.0 : 0.0;
  float isLie  = (pose > 3.5 && pose < 4.5) ? 1.0 : 0.0;
  float isWave = (pose > 4.5) ? 1.0 : 0.0;

  float walk = sin(uTime * (isRun > 0.5 ? 9.0 : 2.4)) * (isRun > 0.5 ? 0.22 : (isSit + isLie + isWave > 0.5 ? 0.0 : 0.03));
  float hop  = (isJump > 0.5 ? abs(sin(uTime * 4.2)) * 0.30 : 0.0) + uComp[30] * 0.09;
  float mouth = clamp(uComp[29], 0.0, 1.0);
  float baseH = (isLie > 0.5 ? 0.18 : (isSit > 0.5 ? 0.30 : 0.40)) * legH;
  q.y -= (-0.52 + baseH + hop);
  q /= sc;

  float spinePitch = isSit * 0.46 + isWave * 0.40 + isJump * 0.20 - isRun * 0.08;
  vec3 sq = q;
  sq.xy = rot2(-spinePitch) * sq.xy;

  float halfL = 0.36 * bodyLen;
  float rChest = 0.205 + isElef * 0.12 + isWolf * 0.02;
  float rWaist = 0.155 + isElef * 0.11 - isWolf * 0.02;
  float torso = sdTaperedCapsule(sq, vec3(-halfL, -0.01, 0.0), vec3(halfL, 0.03, 0.0), rWaist, rChest);

  float neckH = 0.28 + isJir * 0.58;
  vec3 headPos = vec3(halfL + 0.18 - isSit * 0.07, neckH + isSit * 0.12 - isLie * 0.08 + uComp[30] * 0.04, 0.0);
  float neck = sdTaperedCapsule(q, vec3(halfL * 0.65, 0.05, 0.0), headPos, 0.125 - isJir * 0.03 + isElef * 0.07 + isWolf * 0.028, 0.092 - isJir * 0.02 + isElef * 0.06 + isWolf * 0.015);
  // Collarín de pelaje espeso en el cuello del Lobo!
  if (isWolf > 0.5) {
    float ruff = sdEllipsoid(q - vec3(halfL * 0.82, 0.14, 0.0), vec3(0.14, 0.15, 0.155));
    neck = smin(neck, ruff, 0.05);
  }
  float head = sdEllipsoid(q - headPos, vec3(0.155 + isElef * 0.08 + isWolf * 0.015, 0.145 + isElef * 0.08 - isWolf * 0.012, 0.135 + isElef * 0.08));
  // Hocico ahusado orgánico (o Trompa ahusada de Elefante / Hocico largo y afilado de Lobo) + mandíbula inferior
  vec3 snoutTip = headPos + vec3(0.10 + (0.18 * snoutL + isElef * 0.16), -0.035 - isElef * 0.36, 0.0);
  float upperSnout = sdTaperedCapsule(q, headPos + vec3(0.07, -0.015, 0.0), snoutTip, 0.078, 0.036 - isWolf * 0.005);
  float jawDrop = mouth * 0.085 + (isWolf > 0.5 && uComp[34] > 0.5 ? 0.045 : 0.0);
  float lowerJaw = sdTaperedCapsule(q, headPos + vec3(0.05, -0.055, 0.0), headPos + vec3(0.06 + 0.16 * snoutL, -0.068 - jawDrop, 0.0), 0.048, 0.022);

  // Orejas triangulares ahusadas (NO bolas ovaladas!)
  vec3 earBase = vec3(headPos.x - 0.04, headPos.y + mix(0.05, 0.10, earUp), mix(0.12, 0.07, earUp) + isElef * 0.09);
  vec3 earTip  = earBase + vec3(-0.02, mix(-0.14, 0.14, earUp), mix(0.04, 0.02, earUp) + isElef * 0.14);
  vec3 qp = vec3(q.x, q.y, abs(q.z));
  float ears = sdTaperedCapsule(qp, earBase, earTip, 0.048 + isElef * 0.08, 0.012 + isElef * 0.05);

  // Patas articuladas de 2 segmentos ahusados (muslo grueso -> tobillo fino -> zarpa)
  float legLen = (isLie > 0.5 ? 0.14 : (isSit > 0.5 ? 0.27 : 0.38)) * legH;
  float fTopX = halfL * 0.60 - isSit * 0.07;
  float fBotX = fTopX + walk + isLie * 0.24;
  vec3 fKnee = vec3(mix(fTopX, fBotX, 0.5) - 0.02, -legLen * 0.52, 0.11);
  float fLeg = smin(sdTaperedCapsule(qp, vec3(fTopX, isSit * 0.08 - 0.02, 0.11), fKnee, 0.064 + isElef * 0.04, 0.044 + isElef * 0.03),
                    sdTaperedCapsule(qp, fKnee, vec3(fBotX, -legLen, 0.11), 0.043 + isElef * 0.03, 0.031 + isElef * 0.025), 0.02);
  if (isWave > 0.5) {
    float waveY = 0.16 + sin(uTime * 7.5) * 0.08;
    fLeg = min(sdTaperedCapsule(q, vec3(fTopX, 0.06, -0.11), vec3(fTopX + 0.03, -legLen, -0.11), 0.060, 0.032),
               sdTaperedCapsule(q, vec3(fTopX, 0.08, 0.11), vec3(fTopX + 0.26, waveY, 0.14), 0.055, 0.030));
  }
  float fPaw = sdEllipsoid(qp - vec3(fBotX + 0.025, -legLen, 0.11), vec3(0.064, 0.030, 0.046));
  float bBotX = (isSit + isWave > 0.5) ? (-halfL * 0.22) : (-halfL * 0.68 - walk);
  vec3 bKnee = vec3(mix(-halfL * 0.60, bBotX, 0.48) - 0.04, -legLen * 0.48, 0.11);
  float bLeg = smin(sdTaperedCapsule(qp, vec3(-halfL * 0.60, -0.01 - isSit * 0.12, 0.11), bKnee, 0.072 + isElef * 0.04, 0.046 + isElef * 0.03),
                    sdTaperedCapsule(qp, bKnee, vec3(bBotX, -legLen, 0.11), 0.044 + isElef * 0.03, 0.032 + isElef * 0.025), 0.02);
  float bPaw = sdEllipsoid(qp - vec3(bBotX + 0.02, -legLen, 0.11), vec3(0.060, 0.028, 0.044));

  // Cola ahusada hasta punta fina unida orgánicamente a la pelvis (sq) en las 6 posturas (en Lobo: cola larga y muy esponjosa!)
  float wag = sin(uTime * (mouth > 0.05 || isWave > 0.5 ? 14.0 : 5.0)) * 0.08;
  float tFluff = max(1.0, uGroom[6]) * (isWolf > 0.5 ? 1.48 : 1.0);
  float tail = sdTaperedCapsule(sq, vec3(-halfL + 0.04, 0.01, 0.0),
                                    vec3(-halfL - 0.30 - isWolf * 0.14 + 0.16 * tailC, 0.12 - isWolf * 0.22 + 0.18 * tailC, wag),
                                    0.052 * tFluff, 0.014 * tFluff);

  float d = smin(smin(torso, neck, 0.07), head, 0.05);
  d = smin(d, min(upperSnout, lowerJaw), 0.035);
  d = smin(d, min(ears, tail), 0.03);
  d = smin(d, min(min(fLeg, fPaw), min(bLeg, bPaw)), 0.04);
  return d * sc;
}

// Escenografía 3D de Cuentos: Casitas (1=Paja, 2=Madera, 3=Ladrillos)
float sdStoryHouse(vec3 p, float propId) {
  if (propId < 0.5) return 1e5;
  vec3 h = p - vec3(1.25, -0.02, -0.75);
  if (propId < 2.5 && (uComp[32] > 0.5 || uComp[34] > 0.5)) h.x += sin(uTime * 22.0) * 0.05;
  vec3 b = abs(h) - vec3(0.52, 0.45, 0.48);
  float walls = length(max(b, 0.0)) + min(max(b.x, max(b.y, b.z)), 0.0);
  vec3 r = h - vec3(0.0, 0.58, 0.0);
  float roof = max(max(abs(r.x) * 0.85 + r.y * 0.78 - 0.42, -r.y - 0.14), abs(r.z) - 0.56);
  return min(walls, roof);
}

// Efecto 3D Genérico de SOPLAR (uComp[34]==1)
float sdWindGusts(vec3 p) {
  if (uComp[34] < 0.5 || uComp[34] > 1.5) return 1e5;
  float phase = fract(uTime * 1.6);
  vec3 w = p - vec3(0.25 + phase * 1.1, 0.18, 0.0);
  return min(sdCapsule(w, vec3(-0.20, 0.08, 0.0), vec3(0.26, 0.12, 0.06), 0.024),
             sdCapsule(w, vec3(-0.18, -0.04, 0.0), vec3(0.30, -0.04, -0.05), 0.026));
}

// Segundo Personaje 3D Interactivo (uComp[35]>0): SDF compacto ultra-rápido
float sdSecondActor(vec3 p) {
  if (uComp[35] < 0.5) return 1e5;
  float hop2 = (uComp[39] > 2.5) ? abs(sin(uTime * 5.2)) * 0.22 : 0.04;
  vec3 q = p - vec3(0.95, -0.22 + hop2, 0.12);
  q.x = -q.x;
  float body = sdEllipsoid(q, vec3(0.34, 0.22, 0.22));
  float head = length(q - vec3(0.32, 0.14, 0.0)) - 0.16;
  vec3 qp = vec3(q.x, q.y, abs(q.z));
  float legs = min(sdCapsule(qp, vec3(0.16, -0.10, 0.10), vec3(0.18, -0.30, 0.10), 0.046),
                   sdCapsule(qp, vec3(-0.18, -0.10, 0.10), vec3(-0.20, -0.30, 0.10), 0.046));
  return smin(smin(body, head, 0.06), legs, 0.03);
}

// Primitiva Oculta 3D: Mechones Fractales de Cabello + Barba / Melena de León (0% costo si uGroom[0]==0!)
float sdHairTufts(vec3 p) {
  float gt = uGroom[0];
  if (gt < 0.5 || (gt > 1.5 && gt < 2.5) || gt > 3.5) return 1e5;
  float len = max(0.25, uGroom[1]);
  float thk = max(0.30, uGroom[2]);
  float curl = uGroom[3];
  if (gt < 1.5 && uComp[1] > 11.5 && uComp[1] < 12.5) {
    // Cabello humano en coronilla, lados y espalda (-X, +Y, ±Z) — NUNCA tapando el rostro frontal (+X)!
    vec3 h = p - vec3(0.0, 0.43, 0.0);
    float ang = atan(h.z, h.x);
    float strandWave = sin(ang * (14.0 + uGroom[4] * 10.0) + h.y * (10.0 + curl * 22.0)) * (0.008 + thk * 0.012);
    // Casquete superior y trasero que envuelve el cráneo sin tapar la cara
    float crown = sdEllipsoid(h - vec3(-0.025, 0.045, 0.0), vec3(0.145 + strandWave, 0.145 + strandWave, 0.132 + strandWave));
    // Caída de mechones traseros y laterales según largo (corto=nuca/bob, largo=hombros/espalda)
    float dropH = max(0.06, (len - 0.18) * 0.42);
    float fall = sdTaperedCapsule(h, vec3(-0.055, 0.03, 0.0), vec3(-0.085 - curl * 0.035, 0.03 - dropH, 0.0), 0.128 + strandWave, 0.095 + len * 0.03 + strandWave);
    // Despejar COMPLETAMENTE el rostro frontal (+X): cortar todo lo que pase por delante de la frente/pómulos!
    float faceCut = h.x - (0.042 + smoothstep(0.04, 0.11, h.y) * 0.055);
    float dHair = max(smin(crown, fall, 0.035), faceCut);
    if (uGroom[5] > 0.5) {
      // Primitiva Barba 3D esculpida solo en mentón y mandíbula inferior
      float beard = sdEllipsoid(h - vec3(0.075, -0.095, 0.0), vec3(0.068, 0.072 + thk * 0.025, 0.082)) + strandWave * 0.4;
      dHair = min(dHair, beard);
    }
    return dHair;
  }
  if (gt > 2.5 && gt < 3.5) {
    // Melena fractal radial de León
    vec3 m = p - vec3(0.52, 0.18, 0.0);
    float ang = atan(m.z, m.y);
    float tuft = sin(ang * 18.0 + m.x * 14.0) * 0.022;
    return sdEllipsoid(m, vec3(0.24 * len, 0.27 + tuft, 0.26 + tuft));
  }
  return 1e5;
}

vec2 mapScene(vec3 p) {
  float hasTwo = uComp[35] > 0.5 ? 1.0 : 0.0;
  vec3 p1 = hasTwo > 0.5 ? (p - vec3(-0.62, 0.0, 0.0)) : p;
  float dEnv  = sdEnvironment(p, uComp[0]);
  float dAni  = sdAnimal(p1, uComp[1], uComp[3]);
  float dHair = sdHairTufts(p1);
  float dAni2 = sdSecondActor(p);
  float dProp = sdStoryHouse(p, uComp[33]);
  float dWind = sdWindGusts(p1);
  if (dWind < dAni && dWind < dHair && dWind < dAni2 && dWind < dEnv && dWind < dProp) return vec2(dWind, 6.0);
  if (dHair < dAni && dHair < dAni2 && dHair < dEnv && dHair < dProp) return vec2(dHair, 8.0);
  if (dAni2 < dAni && dAni2 < dEnv && dAni2 < dProp) return vec2(dAni2, 7.0);
  if (dProp < dAni && dProp < dEnv) return vec2(dProp, 5.0);
  // Ojos (dEyes) y nariz (dNose) alineados EXACTAMENTE con la postura y cráneo de cada especie (¡CERO ojos flotantes!)
  if (uComp[1] > 11.5 && uComp[1] < 12.5) {
    float sc = max(0.45, uComp[18]);
    vec3 q = p1; q.y -= (-0.05); q /= sc;
    float isWink = (uComp[45] > 0.5 && uComp[45] < 1.5) ? 1.0 : 0.0;
    // Si guiña/mata el ojo (isWink==1), ocultamos el globo ocular derecho (q.z > 0) para que cierre el párpado!
    float eyeR = (isWink > 0.5 && q.z > 0.0) ? 0.001 : 0.018;
    float dEyes = (length(vec3(q.x, q.y, abs(q.z)) - vec3(0.102, 0.502, 0.044)) - eyeR) * sc;
    if (dEyes < dAni && dEyes < dEnv) return vec2(dEyes, 3.0);
  } else if (uComp[1] > 10.5 && uComp[1] < 11.5) {
    // Ojos exactos del Cerdito encajados en su cabeza (0.42, 0.10, 0.0)
    float sc = max(0.45, uComp[18]);
    float isJump = (uComp[31] > 2.5 && uComp[31] < 3.5) ? 1.0 : 0.0;
    float hop = (isJump > 0.5 ? abs(sin(uTime * 4.2)) * 0.22 : 0.0) + uComp[30] * 0.06;
    vec3 q = p1; q.y -= (-0.52 + 0.30 + hop); q /= sc;
    float dEyes = (length(vec3(q.x, q.y, abs(q.z)) - vec3(0.545, 0.155, 0.095)) - 0.022) * sc;
    if (dEyes < dAni && dEyes < dEnv) return vec2(dEyes, 3.0);
  } else if (uComp[1] > 6.5 && uComp[1] < 7.5) {
    float sc = max(0.45, uComp[18]);
    vec3 q = p1; q.y -= (-0.52 + 0.14 * max(0.35, uComp[13])); q /= sc;
    float dEyes = (length(vec3(q.x, q.y, abs(q.z)) - vec3(0.56, 0.105, 0.068)) - 0.022) * sc;
    if (dEyes < dAni && dEyes < dEnv) return vec2(dEyes, 3.0);
  } else if (uComp[1] > 1.5 && uComp[1] < 10.5 && abs(uComp[1] - 4.0) > 0.5 && abs(uComp[1] - 6.0) > 0.5) {
    float sc = max(0.45, uComp[18]);
    float legH = max(0.35, uComp[13]);
    float pose = uComp[31];
    float isSit = (pose > 0.5 && pose < 1.5) ? 1.0 : 0.0;
    float isJump = (pose > 2.5 && pose < 3.5) ? 1.0 : 0.0;
    float isLie = (pose > 3.5 && pose < 4.5) ? 1.0 : 0.0;
    float isJir = (uComp[1] > 8.5 && uComp[1] < 9.5) ? 1.0 : 0.0;
    float hop = (isJump > 0.5 ? abs(sin(uTime * 4.2)) * 0.30 : 0.0) + uComp[30] * 0.09;
    float baseH = (isLie > 0.5 ? 0.18 : (isSit > 0.5 ? 0.30 : 0.40)) * legH;
    vec3 q = p1; q.y -= (-0.52 + baseH + hop); q /= sc;
    vec3 hp = vec3(0.36 * max(0.55, uComp[12]) + 0.18 - isSit * 0.07, 0.28 + isJir * 0.58 + isSit * 0.12 - isLie * 0.08 + uComp[30] * 0.04, 0.0);
    float dEyes = (length(vec3(q.x, q.y, abs(q.z)) - (hp + vec3(0.11, 0.04, 0.08))) - 0.024) * sc;
    float dNose = (length(q - (hp + vec3(0.10 + 0.18 * max(0.25, uComp[14]), -0.028, 0.0))) - 0.028) * sc;
    if (dEyes < dAni && dEyes < dEnv) return vec2(dEyes, 3.0);
    if (dNose < dAni && dNose < dEnv) return vec2(dNose, 4.0);
  }
  return (dAni < dEnv) ? vec2(dAni, 2.0) : vec2(dEnv, 1.0);
}

vec3 calcNormal(vec3 p) {
  vec3 n = vec3(0.0);
  for (int i = min(0, int(uTime * 0.0)); i < 4; i++) {
    vec3 e = 0.5773 * (2.0 * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.0);
    n += e * mapScene(p + 0.003 * e).x;
  }
  return normalize(n);
}

vec3 getAnimalAlbedo(vec3 p, vec3 n) {
  // Material Realista Humano (Piel natural, cejas, labios, rubor y ropa con tela real — CERO manchas de perro!)
  if (uComp[1] > 11.5 && uComp[1] < 12.5) {
    float isFem = uGroom[14];
    float y = p.y + 0.05;
    vec3 skin = vec3(0.91, 0.72, 0.59) - vec3(0.04, 0.03, 0.02) * noise2(p.xy * 18.0);
    // Cabeza, cuello y manos/brazos -> piel cálida natural (recorte ovalado limpio en rostro HD sin borde gris!)
    if (y > 0.275 || (abs(p.z) > 0.145 && y < 0.14 && y > -0.15)) {
      if (uHasNeuralTex > 1.5 && y > 0.34 && p.x > 0.045) {
        vec2 fuv = clamp(vec2(0.5 + p.z * 2.2, 0.5 - (y - 0.475) * 2.1), 0.15, 0.85);
        float ovalMask = smoothstep(0.105, 0.055, length(vec2(p.z * 1.15, (y - 0.475) * 0.85)));
        skin = mix(skin, texture(uNeuralTex, fuv).rgb, 0.55 * ovalMask);
      }
      if (y > 0.32 && p.x > 0.055) {
        float expr = uComp[45];
        // Cejas curvadas sobre los ojos (baja ligeramente la ceja derecha si guiña!)
        float browDrop = (expr > 0.5 && expr < 1.5 && p.z > 0.01) ? 0.014 : 0.0;
        float brow = smoothstep(0.015, 0.004, abs(y - (0.532 - browDrop - abs(abs(p.z) - 0.044) * 0.22))) * step(abs(abs(p.z) - 0.044), 0.030);
        skin = mix(skin, vec3(uGroom[8], uGroom[9], uGroom[10]) * 0.55, brow * 0.90);
        // Párpado cerrado bien marcado en guiño ("mata el ojo" -> expr == 1 en ojo derecho p.z > 0.01!)
        if (expr > 0.5 && expr < 1.5 && p.z > 0.012) {
          float winkArch = 0.502 - pow((p.z - 0.044) * 8.0, 2.0) * 0.018;
          float winkLine = smoothstep(0.012, 0.003, abs(y - winkArch)) * step(abs(p.z - 0.044), 0.030);
          skin = mix(skin, vec3(0.10, 0.07, 0.06), winkLine * 0.96);
        }
        // Labios expresivos: sonrisa alegre con dientes (expr==3), boca cerrada fina (expr==2), neutral
        float smileCurve = (expr > 2.5) ? (p.z * p.z * 14.0) : 0.0;
        float lipThick = (expr > 1.5 && expr < 2.5) ? 0.006 : ((expr > 2.5) ? 0.018 : 0.013);
        float lip = smoothstep(lipThick, 0.003, abs(y - (0.412 + smileCurve))) * smoothstep(0.042, 0.012, abs(p.z));
        vec3 lipCol = isFem > 0.5 ? vec3(0.80, 0.24, 0.32) : vec3(0.72, 0.42, 0.38);
        if (expr > 2.5 && abs(y - (0.412 + smileCurve)) < 0.007 && abs(p.z) < 0.026) lipCol = vec3(0.96, 0.95, 0.93);
        skin = mix(skin, lipCol, lip * 0.92);
        // Rubor suave en mejillas
        float blush = smoothstep(0.055, 0.015, length(vec2(y - 0.455, abs(p.z) - 0.058)));
        skin = mix(skin, vec3(0.92, 0.58, 0.54), blush * (isFem > 0.5 ? 0.24 : 0.10));
      }
      return skin;
    }
    // Calzado
    if (y < -0.475) return vec3(0.14, 0.12, 0.13);
    // Ropa con micro-trama textil
    float weave = (noise2(p.xy * 42.0 + p.z * 32.0) - 0.5) * 0.05;
    if (isFem > 0.5) {
      // Vestido/blusa elegante vino/coral + falda/pantalón estilizado
      vec3 topCol = vec3(0.68, 0.16, 0.26) + weave;
      vec3 botCol = (y > -0.22) ? vec3(0.62, 0.14, 0.24) + weave : skin;
      return (y > -0.02) ? topCol : botCol;
    }
    // Hombre: camiseta azul marino + pantalón gris/denim oscuro
    return (y > -0.04) ? (vec3(0.16, 0.30, 0.52) + weave) : (vec3(0.18, 0.20, 0.25) + weave);
  }
  // Material Orgánico Cerdito (piel rosada con micro-poros, hocico rosado vivo y pezuñas oscuras)
  if (uComp[1] > 10.5 && uComp[1] < 11.5) {
    if (p.y < -0.45) return vec3(0.16, 0.13, 0.12); // Pezuñas oscuras
    float pore = (noise2(p.xy * 65.0 + p.z * 55.0) - 0.5) * 0.05;
    vec3 pigCol = mix(vec3(0.93, 0.66, 0.68), vec3(0.97, 0.78, 0.79), smoothstep(-0.1, 0.4, -n.y));
    if (p.x > 0.52) pigCol = mix(pigCol, vec3(0.92, 0.50, 0.56), smoothstep(0.52, 0.60, p.x)); // Hocico más rosado
    return clamp(pigCol + pore, 0.05, 1.0);
  }
  vec3 c1 = vec3(uComp[20], uComp[21], uComp[22]);
  vec3 c2 = vec3(uComp[23], uComp[24], uComp[25]);
  vec3 c3 = vec3(uComp[26], uComp[27], uComp[28]);
  float pat = uComp[17];
  float gt = uGroom[0];
  float furAmp = uComp[19] * (gt > 1.5 && gt < 2.5 ? (0.24 + uGroom[4] * 0.16) : 0.24);
  float anisoFur = (fbm(vec2(p.x * (28.0 + uGroom[3] * 18.0), p.y * 14.0 + p.z * 24.0)) - 0.5) * furAmp;
  vec3 col = c1;
  if (gt > 3.5 && gt < 4.5) {
    // Primitiva ESCAMAS Voronoi/Diamante con relieve para Cocodrilo/Iguana/Tortuga!
    vec2 scUv = fract(vec2(p.x * 16.0 + p.z * 8.0, p.y * 16.0 - p.z * 8.0)) - 0.5;
    float scaleCell = smoothstep(0.18, 0.44, length(scUv));
    col = mix(vec3(uGroom[8], uGroom[9], uGroom[10]), c3, scaleCell * 0.55);
  } else if (gt > 4.5) {
    // Primitiva PLUMAS imbricadas fractales para Aves!
    float fLayer = smoothstep(0.2, 0.8, fract(p.x * 18.0 + sin(p.z * 22.0) * 0.25));
    col = mix(c1, c2, fLayer * 0.42);
  } else if (pat > 0.5 && pat < 1.5) {
    float whiteMix = clamp(max(smoothstep(0.12, -0.22, n.y), smoothstep(0.08, 0.35, p.x) * smoothstep(0.15, -0.20, p.y)), 0.0, 1.0);
    col = mix(c1, c2, whiteMix);
    col = mix(col, c3, smoothstep(0.28, 0.78, n.y) * 0.65);
  } else if (pat > 1.5 && pat < 2.5) {
    col = mix(c1, c3, smoothstep(0.60, 0.68, noise2(p.xy * 9.5 + p.z * 7.0)));
  } else if (pat > 2.5) {
    col = mix(c1, c3, smoothstep(0.38, 0.66, sin(p.x * 24.0 + fbm(p.yz * 7.0) * 3.0) * 0.5 + 0.5) * 0.78);
  }
  if (uHasNeuralTex > 0.5) {
    vec3 w = pow(abs(n), vec3(3.0)); w /= max(w.x + w.y + w.z, 1e-4);
    vec3 tCol = texture(uNeuralTex, clamp(p.xy * 0.55 + 0.5, 0.04, 0.96)).rgb * w.z
              + texture(uNeuralTex, clamp(p.zy * 0.55 + 0.5, 0.04, 0.96)).rgb * w.x
              + texture(uNeuralTex, clamp(p.xz * 0.55 + 0.5, 0.04, 0.96)).rgb * w.y;
    col = mix(col, tCol, uHasNeuralTex > 1.5 ? 0.68 : 0.28);
  }
  return clamp(col + anisoFur, 0.02, 1.0);
}

vec3 getEnvAlbedo(vec3 p, vec3 n, float envId) {
  if (envId < 1.5) return mix(vec3(0.04, 0.26, 0.46), vec3(0.86, 0.94, 0.98), smoothstep(0.10, 0.18, p.y + 0.55) * 0.65);
  if (envId > 5.5 && envId < 6.5) {
    // CIUDAD: Asfalto con líneas amarillas viales, aceras de concreto y edificios con ventanas iluminadas
    if (p.y > -0.45) {
      vec2 win = fract(vec2((p.x + p.z) * 3.2, p.y * 4.2));
      float isWin = step(0.18, win.x) * step(win.x, 0.82) * step(0.22, win.y) * step(win.y, 0.78) * step(0.2, 1.0 - abs(n.y));
      float lit = step(0.45, hash21(floor(vec2((p.x + p.z) * 3.2, p.y * 4.2))));
      vec3 facade = mix(vec3(0.26, 0.29, 0.34), vec3(0.42, 0.46, 0.52), hash21(floor(p.xz / 2.2)));
      vec3 glass = mix(vec3(0.16, 0.24, 0.34), vec3(0.95, 0.84, 0.56), lit * (0.35 + uComp[4] * 0.65));
      return mix(facade, glass, isWin);
    }
    if (abs(p.x) > 1.38 && abs(p.z) > 1.38) return vec3(0.56, 0.58, 0.60) * (0.94 + 0.06 * noise2(p.xz * 8.0));
    float dashX = step(0.45, fract(p.z * 0.8)) * step(abs(p.x), 0.045);
    float dashZ = step(0.45, fract(p.x * 0.8)) * step(abs(p.z), 0.045);
    float edgeLine = step(1.26, abs(p.x)) * step(abs(p.x), 1.33);
    vec3 road = vec3(0.14, 0.15, 0.17) + (noise2(p.xz * 18.0) - 0.5) * 0.03;
    road = mix(road, vec3(0.92, 0.76, 0.16), max(dashX, dashZ));
    return mix(road, vec3(0.86, 0.88, 0.90), edgeLine);
  }
  if (envId > 7.5) {
    // CAMPO + CASA FINCA: Tejas terracota, paredes blancas con ventanas/puerta, cerca de madera, árboles y camino rural
    vec3 fh = p - vec3(-1.95, 0.08, -2.85);
    if (abs(fh.x) < 1.15 && abs(fh.z) < 0.90 && fh.y > -0.65) {
      if (fh.y > 0.58) return vec3(0.68, 0.24, 0.14) * (0.90 + 0.15 * sin(fh.x * 24.0)); // Tejas rojas
      // Puerta de madera y ventanas cálidas en la fachada frontal
      float door = step(abs(fh.x), 0.18) * step(fh.y, 0.08) * step(-0.62, fh.y);
      float win = step(abs(abs(fh.x) - 0.52), 0.16) * step(abs(fh.y - 0.12), 0.16);
      vec3 wall = vec3(0.93, 0.90, 0.84);
      wall = mix(wall, vec3(0.42, 0.24, 0.12), door);
      return mix(wall, vec3(0.96, 0.84, 0.52), win);
    }
    if (abs(p.z + 1.75) < 0.12 && p.y > -0.52) return vec3(0.48, 0.30, 0.16); // Cerca de madera
    if (p.z < -1.9 && p.x > 0.35 && p.y > -0.35) {
      return (p.y > 0.18) ? vec3(0.14, 0.42, 0.14) * (0.85 + 0.25 * noise2(p.xz * 4.0)) : vec3(0.36, 0.23, 0.13);
    }
    float isPath = 1.0 - smoothstep(0.42, 0.85, abs(p.x - 0.15));
    vec3 grass = mix(vec3(0.18, 0.48, 0.16), vec3(0.28, 0.58, 0.20), noise2(p.xz * 1.4));
    vec3 dirt = vec3(0.56, 0.42, 0.26) * (0.90 + 0.15 * noise2(p.xz * 9.0));
    return mix(grass, dirt, isPath);
  }
  if (envId < 2.5) {
    if (p.y > -0.25 && length(p.xz) > 1.85) return (p.y > 0.15) ? vec3(0.08, 0.30, 0.12) : vec3(0.32, 0.20, 0.11);
    return mix(vec3(0.12, 0.34, 0.14), vec3(0.20, 0.42, 0.16), noise2(p.xz * 2.0));
  }
  if (envId < 3.5) return mix(vec3(0.34, 0.36, 0.40), vec3(0.92, 0.95, 0.98), smoothstep(0.25, 0.75, p.y));
  if (envId < 4.5) return vec3(0.84, 0.66, 0.38);
  if (envId < 5.5) return vec3(0.20, 0.50, 0.22);
  return vec3(0.24, 0.28, 0.36);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float envId = uComp[0], styleId = uComp[2], tod = uComp[4];
  vec3 skyTop = vec3(uComp[6], uComp[7], uComp[8]);
  vec3 skyHor = vec3(uComp[9], uComp[10], uComp[11]);

  float camMode = uComp[46];
  float baseDist = (camMode > 1.5) ? 4.45 : ((camMode > 0.5) ? 1.02 : 2.85);
  float dist = baseDist / max(0.35, uZoom);
  float camH = (camMode > 1.5) ? 0.85 : ((camMode > 0.5) ? 0.28 : 0.55);
  // Punto de mira libre con desplazamiento horizontal/vertical (uPan.x, uPan.y) en el mundo 3D!
  vec3 target = vec3(0.0, ((camMode > 0.5 && camMode < 1.5) ? 0.08 : 0.02) + uPan.y, 0.0);
  vec3 camDir = vec3(sin(uOrbit.x), 0.0, cos(uOrbit.x));
  vec3 camRight = vec3(cos(uOrbit.x), 0.0, -sin(uOrbit.x));
  target += camRight * uPan.x;
  vec3 ro = target + vec3(camDir.x * dist, camH * 0.45 + uOrbit.y * dist * 0.75, camDir.z * dist);
  vec3 ww = normalize(target - ro);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 rd = normalize(uv.x * uu + uv.y * cross(uu, ww) + 1.55 * ww);
  vec3 lightDir = normalize(vec3(0.65, mix(0.85, 0.22, tod), 0.55));
  vec3 col = mix(skyHor, skyTop, clamp(rd.y * 1.4 + 0.15, 0.0, 1.0));

  float t = 0.0, matId = 0.0;
  for (int i = min(0, int(uTime * 0.0)); i < 56; i++) {
    vec2 h = mapScene(ro + rd * t);
    if (h.x < 0.003) { matId = h.y; break; }
    t += h.x * 0.90;
    if (t > 22.0) break;
  }

  if (matId > 0.5) {
    vec3 p = ro + rd * t;
    vec3 n = calcNormal(p);
    float diff = max(dot(n, lightDir), 0.0);
    float fresnel = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
    vec3 propAlb = (uComp[33] < 1.5) ? vec3(0.90, 0.76, 0.34)
      : ((uComp[33] < 2.5) ? vec3(0.52, 0.32, 0.16) : vec3(0.74, 0.24, 0.18));
    vec3 hairAlb = vec3(uGroom[8], uGroom[9], uGroom[10]) * (0.85 + 0.30 * noise2(vec2(p.x * 35.0, p.y * 18.0 + p.z * 35.0)));
    // Iris Real (matId==3): esclerótica blanca + iris de color (uGroom[11..13]) + pupila negra!
    float eyeFront = (uComp[1] > 11.5) ? max(n.x, 0.0) : max(dot(n, -rd), 0.0);
    vec3 irisCol = (uComp[1] > 11.5)
      ? mix(vec3(0.95, 0.94, 0.93), mix(vec3(uGroom[11], uGroom[12], uGroom[13]), vec3(0.02, 0.02, 0.03), smoothstep(0.88, 0.95, eyeFront)), smoothstep(0.68, 0.78, eyeFront))
      : mix(vec3(0.03, 0.03, 0.04), vec3(uGroom[11], uGroom[12], uGroom[13]), smoothstep(0.45, 0.85, eyeFront));
    vec3 alb = (matId > 7.5) ? hairAlb
      : ((matId > 6.5) ? vec3(uComp[36], uComp[37], uComp[38])
      : ((matId > 5.5) ? (uComp[34] > 3.5 ? vec3(1.0, 0.42 + 0.34 * sin(uTime * 16.0 + p.x * 6.0), 0.05) * 1.9 : vec3(0.88, 0.96, 1.0))
      : ((matId > 4.5) ? propAlb
      : ((matId > 3.5) ? vec3(0.05, 0.05, 0.07)
      : ((matId > 2.5) ? irisCol
      : ((matId > 1.5) ? getAnimalAlbedo(p, n) : getEnvAlbedo(p, n, envId)))))));
    float contactShadow = (matId < 1.5 && uComp[1] > 0.5) ? smoothstep(0.15, 0.95, length(p.xz)) * 0.45 + 0.55 : 1.0;

    if (styleId < 0.5) {
      vec3 amb = mix(skyHor, skyTop, 0.5) * 0.34;
      // LOD Fractal de Piel y Micro-Poros al hacer ZOOM (aparecen poros, arrugas finas y Subsurface Scattering!)
      float microLod = smoothstep(2.2, 0.35, t);
      float isHumanSkin = (uComp[1] > 11.5 && matId > 1.5 && matId < 2.5 && (p.y + 0.05) > 0.275) ? 1.0 : 0.0;
      if (isHumanSkin > 0.5 && microLod > 0.02) {
        float pore1 = noise2(p.xy * 190.0 + p.z * 170.0) - 0.5;
        float pore2 = noise2(p.zy * 340.0 + p.x * 260.0) - 0.5;
        n = normalize(n + vec3(pore1, pore2, pore1 - pore2) * (0.085 * microLod));
        diff = max(dot(n, lightDir), 0.0);
        alb *= (1.0 + pore1 * 0.055 * microLod);
      }
      // Subsurface Scattering (SSS) cálido rojizo en bordes de piel humana!
      vec3 sss = vec3(0.95, 0.34, 0.18) * pow(clamp(dot(rd, lightDir) * 0.5 + 0.5, 0.0, 1.0), 2.2) * fresnel * (0.32 * isHumanSkin);
      // Iluminación Anisótropa Sedosa Kajiya-Kay para cabello/pelaje/melena!
      vec3 halfVec = normalize(lightDir - rd);
      vec3 tangent = normalize(cross(n, vec3(0.0, 0.0, 1.0) + vec3(0.01)));
      float tDotH = dot(tangent, halfVec);
      float kajiyaSpec = pow(sqrt(max(0.0, 1.0 - tDotH * tDotH)), 28.0) * uGroom[7] * (matId > 7.5 || (matId > 1.5 && matId < 2.5) ? 0.42 : 0.0);
      float spec = pow(max(dot(reflect(-lightDir, n), -rd), 0.0), matId > 2.5 ? 88.0 : 26.0);
      float specAmt = (matId > 2.5 && matId < 4.5) ? 0.95 : (uGroom[0] > 3.5 && uGroom[0] < 4.5 && matId > 1.5 ? 0.55 * uGroom[15] : (isHumanSkin > 0.5 ? 0.14 : 0.24));
      vec3 shaded = alb * (amb + diff * vec3(1.05, 0.98, 0.90)) * contactShadow + sss + vec3(0.95) * (spec * specAmt + kajiyaSpec);
      col = mix(shaded, skyHor, 1.0 - exp(-0.004 * t * t));
    } else if (styleId < 1.5) {
      float band = (diff > 0.62) ? 1.0 : ((diff > 0.22) ? 0.68 : 0.38);
      float outline = smoothstep(0.18, 0.32, max(dot(n, -rd), 0.0));
      col = pow(alb, vec3(0.85)) * 1.12 * band * (matId > 1.5 ? mix(0.10, 1.0, outline) : 1.0);
    } else {
      // Manga 45° screentone + olas en tinta (inkWave)
      float inkOutline = smoothstep(0.16, 0.30, max(dot(n, -rd), 0.0));
      vec2 cell = mod(rot2(0.785398) * gl_FragCoord.xy, 5.0) - 2.5;
      float dDot = length(cell);
      if (matId > 1.5) {
        float shade = 0.25 + 0.75 * diff;
        float tone = (shade > 0.76) ? 0.98 : ((shade < 0.22) ? 0.12 : mix(0.97, 0.20, step(dDot, mix(1.9, 0.0, shade))));
        col = vec3(tone * mix(0.04, 1.0, inkOutline));
      } else if (envId < 1.5) {
        float inkWave = smoothstep(0.025, 0.06, abs(fract(p.z * 0.9 + sin(p.x * 1.4 + uTime) * 0.35) - 0.5));
        col = vec3(0.96 * mix(0.12, 1.0, inkWave));
      } else {
        col = vec3(mix(0.95, 0.45, step(dDot, 1.0) * (1.0 - contactShadow)));
      }
    }
  } else if (styleId > 1.5) {
    col = vec3(0.96);
  }

  float weatherId = uComp[32];
  if (weatherId > 0.5 && weatherId < 1.5) {
    vec2 ruv = gl_FragCoord.xy * vec2(0.32, 0.016) + vec2(uTime * 1.8 + gl_FragCoord.y * 0.04, -uTime * 12.0);
    col = mix(col, vec3(0.84, 0.90, 0.96), step(0.978, hash21(floor(ruv))) * 0.48);
  } else if (weatherId > 1.5) {
    vec2 suv = gl_FragCoord.xy * 0.045 + vec2(sin(uTime) * 0.5, -uTime * 1.8);
    col = mix(col, vec3(0.97, 0.98, 1.0), step(0.982, hash21(floor(suv))) * 0.7);
  }
  if (styleId < 0.5) col = pow(clamp(col / (col + vec3(0.45)) * 1.28, 0.0, 1.0), vec3(0.92));
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
}

/**
 * Shader Modular Ultra-Ligero (~9 KB, compila en < 300 ms en ANGLE/D3D11!)
 * Exclusivo para Interacciones Multi-Humano y Macro:
 *   - imode=1: Primer Plano Macro Manos 5 Dedos + Arrugas + Anillo de Oro y Diamante
 *   - imode=2: 2 Personas Dándose las Manos (Plano Entero)
 *   - imode=3: Interior de Iglesia/Catedral 3D + Novia con Velo + Novio + Cura con Biblia Abierta
 */
function emitInteractionGlsl300() {
  return `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uOrbit;
uniform vec2 uPan;
uniform float uZoom;
uniform float uComp[48];
out vec4 fragColor;

float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);}
float smin(float a,float b,float k){float h=clamp(0.5+0.5*(b-a)/k,0.0,1.0);return mix(b,a,h)-k*h*(1.0-h);}
float sdTaperedCapsule(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-5),0.0,1.0);return length(pa-ba*h)-mix(r1,r2,h);}
float sdBox(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0);}
float sdTorus(vec3 p,vec2 t){return length(vec2(length(p.xz)-t.x,p.y))-t.y;}
float sdEllipsoid(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.0)/max(k1,1e-5);}

float sdHand5(vec3 p, float side) {
  vec3 q = p; if (side < 0.0) q.x = -q.x;
  float wrist = sdTaperedCapsule(q, vec3(-0.55,-0.02,0.0), vec3(-0.18,0.0,0.0), 0.115, 0.095);
  float palm  = sdEllipsoid(q - vec3(-0.04,0.0,0.0), vec3(0.165,0.048,0.145));
  float f1 = smin(sdTaperedCapsule(q, vec3(0.10,0.0,-0.092), vec3(0.22,-0.01,-0.100), 0.024, 0.019), sdTaperedCapsule(q, vec3(0.22,-0.01,-0.100), vec3(0.32,-0.035,-0.104), 0.019, 0.014), 0.008);
  float f2 = smin(sdTaperedCapsule(q, vec3(0.11,0.005,-0.030), vec3(0.26,-0.005,-0.032), 0.026, 0.021), sdTaperedCapsule(q, vec3(0.26,-0.005,-0.032), vec3(0.39,-0.025,-0.034), 0.021, 0.015), 0.008);
  float f3 = smin(sdTaperedCapsule(q, vec3(0.11,0.008,0.032), vec3(0.28,-0.004,0.034), 0.027, 0.022), sdTaperedCapsule(q, vec3(0.28,-0.004,0.034), vec3(0.42,-0.022,0.036), 0.022, 0.016), 0.008);
  float f4 = smin(sdTaperedCapsule(q, vec3(0.10,0.004,0.092), vec3(0.25,-0.008,0.098), 0.026, 0.020), sdTaperedCapsule(q, vec3(0.25,-0.008,0.098), vec3(0.37,-0.030,0.102), 0.020, 0.015), 0.008);
  float thumb = smin(sdTaperedCapsule(q, vec3(-0.04,-0.01,0.12), vec3(0.08,-0.035,0.195), 0.034, 0.026), sdTaperedCapsule(q, vec3(0.08,-0.035,0.195), vec3(0.19,-0.055,0.225), 0.026, 0.019), 0.010);
  float crease = sin(q.x * 115.0) * 0.0018 * smoothstep(0.05, 0.18, q.x) * smoothstep(0.36, 0.24, q.x);
  return smin(smin(wrist, palm, 0.035), min(min(f1, f2), min(min(f3, f4), thumb)), 0.014) + crease;
}

float sdMiniHuman(vec3 p, float isFem, float armReach, float isGown) {
  float torso = sdTaperedCapsule(p, vec3(0.0,0.01,0.0), vec3(0.0,0.24,0.0), mix(0.115,0.082,isFem), mix(0.145,0.112,isFem));
  float skirt = (isGown > 0.5)
    ? sdTaperedCapsule(p, vec3(0.0,-0.49,0.0), vec3(0.0,0.02,0.0), 0.23, 0.095)
    : sdTaperedCapsule(vec3(p.x,p.y,abs(p.z)), vec3(0.0,-0.06,0.075), vec3(0.0,-0.49,0.075), 0.066, 0.034);
  float head = sdEllipsoid(p - vec3(0.0,0.44,0.0), vec3(0.105,0.125,0.100));
  float neck = sdTaperedCapsule(p, vec3(0.0,0.24,0.0), vec3(0.0,0.35,0.0), 0.046, 0.040);
  float aOut = sdTaperedCapsule(p, vec3(0.0,0.21,0.13), vec3(armReach,0.04,0.08), 0.042, 0.026);
  float aIn  = sdTaperedCapsule(p, vec3(0.0,0.21,-0.13), vec3(armReach*0.65,0.02,-0.09), 0.042, 0.026);
  return smin(smin(smin(torso, skirt, 0.04), smin(neck, head, 0.025), 0.03), min(aOut, aIn), 0.025);
}

// IGLESIA / CATEDRAL 3D: Piso mármol + alfombra roja + escalinatas + mesa del altar + retablo + columnas + cruz dorada + flores + velas + bancas
float sdChurch3d(vec3 p) {
  float stepH = (p.z < -0.58) ? 0.24 : ((p.z < -0.32) ? 0.12 : 0.0);
  float floorD = p.y + 0.55 - stepH;
  float altar = sdBox(p - vec3(0.0, -0.02, -0.82), vec3(0.95, 0.32, 0.26));
  float backWall = sdBox(p - vec3(0.0, 0.95, -1.78), vec3(3.4, 2.2, 0.14));
  float cols = sdTaperedCapsule(vec3(abs(p.x) - 1.08, p.y, p.z + 1.58), vec3(0.0,-0.55,0.0), vec3(0.0,2.25,0.0), 0.13, 0.11);
  float crossD = min(sdBox(p - vec3(0.0, 1.18, -1.56), vec3(0.038, 0.34, 0.035)),
                     sdBox(p - vec3(0.0, 1.30, -1.56), vec3(0.20, 0.038, 0.035)));
  float flowers = sdEllipsoid(vec3(abs(p.x) - 0.85, p.y - 0.36, p.z + 0.88), vec3(0.24, 0.20, 0.22));
  float candles = sdTaperedCapsule(vec3(abs(p.x) - 1.18, p.y, p.z + 0.92), vec3(0.0,-0.30,0.0), vec3(0.0,0.55,0.0), 0.045, 0.032);
  float pews = 1e5;
  if (abs(p.x) > 1.02 && p.z > 0.35 && p.z < 3.6) {
    float pz = mod(p.z, 0.78) - 0.39;
    pews = min(sdBox(vec3(abs(p.x) - 1.65, p.y + 0.24, pz), vec3(0.62, 0.24, 0.16)),
               sdBox(vec3(abs(p.x) - 1.65, p.y + 0.04, pz + 0.13), vec3(0.62, 0.20, 0.04)));
  }
  return min(min(min(floorD, altar), min(backWall, cols)), min(min(crossD, flowers), min(candles, pews)));
}

vec2 mapScene(vec3 p) {
  float imode = uComp[47];
  if (imode < 1.5) {
    float slide = 0.04 * sin(uTime * 1.4);
    float dHands = min(sdHand5(p - vec3(-0.22, 0.06, 0.0), 1.0), sdHand5(p - vec3(0.28 + slide, 0.10, -0.02), -1.0));
    vec3 rp = p - vec3(-0.02 + slide * 0.65, 0.055, -0.032);
    float ring = sdTorus(vec3(rp.y, rp.x, rp.z), vec2(0.029, 0.0085));
    float gem  = length(rp - vec3(0.0, 0.035, 0.0)) - 0.014;
    if (gem < ring && gem < dHands) return vec2(gem, 11.0);
    if (ring < dHands) return vec2(ring, 10.0);
    return vec2(dHands, 9.0);
  }
  if (imode < 2.5) {
    float dEnv = p.y + 0.55;
    float shakeY = sin(uTime * 3.8) * 0.028;
    float pMan = smin(sdMiniHuman(p - vec3(-0.36, -0.04, 0.0), 0.0, 0.36, 0.0),
                      sdEllipsoid(p - vec3(0.0, shakeY, 0.08), vec3(0.065, 0.045, 0.055)), 0.02);
    vec3 qw = p - vec3(0.36, -0.04, 0.0); qw.x = -qw.x;
    float pWom = sdMiniHuman(qw, 1.0, 0.36, 1.0);
    if (pMan < pWom && pMan < dEnv) return vec2(pMan, 12.0);
    if (pWom < dEnv) return vec2(pWom, 13.0);
    return vec2(dEnv, 1.0);
  }
  float dEnv = (uComp[0] > 8.5) ? sdChurch3d(p) : (p.y + 0.55);
  float dVeil = sdTaperedCapsule(p, vec3(-0.34, 0.44, 0.12), vec3(-0.36, -0.50, 0.72), 0.11, 0.28);
  float dBride = min(sdMiniHuman(p - vec3(-0.34, -0.02, 0.06), 1.0, 0.28, 1.0), dVeil);
  vec3 qg = p - vec3(0.34, -0.02, 0.06); qg.x = -qg.x;
  float dGroom = sdMiniHuman(qg, 0.0, 0.28, 0.0);
  vec3 qp = p - vec3(0.0, 0.20, -1.08);
  float dPriest = sdMiniHuman(vec3(qp.z, qp.y, -qp.x), 0.0, 0.24, 1.0);
  vec3 bp = p - vec3(0.0, 0.34, -0.80);
  float dBible = min(sdBox(vec3(bp.x + 0.075, bp.y - abs(bp.x)*0.25, bp.z), vec3(0.085, 0.018, 0.105)),
                     sdBox(vec3(bp.x - 0.075, bp.y - abs(bp.x)*0.25, bp.z), vec3(0.085, 0.018, 0.105)));
  float dBest = dEnv; float mId = 1.0;
  if (dPriest < dBest) { dBest = dPriest; mId = 15.0; }
  if (dBible < dBest)  { dBest = dBible;  mId = 10.0; }
  if (dGroom < dBest)  { dBest = dGroom;  mId = 12.0; }
  if (dBride < dBest)  { dBest = dBride;  mId = 14.0; }
  return vec2(dBest, mId);
}

vec3 calcNormal(vec3 p) {
  vec3 n = vec3(0.0);
  for (int i = min(0, int(uTime * 0.0)); i < 4; i++) {
    vec3 e = 0.5773 * (2.0 * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.0);
    n += e * mapScene(p + 0.003 * e).x;
  }
  return normalize(n);
}

vec3 getChurchAlbedo(vec3 p) {
  if (uComp[0] < 8.5) return mix(vec3(0.18, 0.48, 0.18), vec3(0.26, 0.56, 0.22), noise2(p.xz * 2.0));
  if (p.z < -1.48 && abs(p.x) < 0.24 && p.y > 0.80) return vec3(0.96, 0.78, 0.24);
  if (abs(abs(p.x) - 1.18) < 0.08 && abs(p.z + 0.92) < 0.08 && p.y > -0.32)
    return (p.y > 0.48) ? vec3(1.0, 0.88, 0.45) : ((p.y > 0.15) ? vec3(0.96, 0.94, 0.88) : vec3(0.76, 0.60, 0.22));
  if (abs(abs(p.x) - 0.85) < 0.30 && abs(p.z + 0.88) < 0.28 && p.y > 0.14)
    return mix(vec3(0.18, 0.40, 0.18), vec3(0.97, 0.94, 0.92), step(0.45, noise2(p.xy * 18.0 + p.z * 14.0)));
  if (abs(p.x) < 0.98 && abs(p.z + 0.82) < 0.28 && p.y > -0.34 && p.y < 0.33)
    return (p.y > 0.22) ? vec3(0.98, 0.97, 0.95) : mix(vec3(0.90, 0.88, 0.84), vec3(0.84, 0.68, 0.26), step(abs(p.x), 0.18) * step(abs(p.y + 0.02), 0.16));
  if (abs(p.x) > 1.00 && p.z > 0.32 && p.y > -0.50 && p.y < 0.26) return vec3(0.42, 0.23, 0.11);
  if (p.z < -1.42) {
    float archGold = smoothstep(0.06, 0.01, abs(length(vec2(p.x, p.y - 0.70)) - 1.12));
    return mix(vec3(0.93, 0.89, 0.80), vec3(0.84, 0.68, 0.28), archGold * 0.85 + step(0.92, abs(p.x)) * step(abs(p.x), 1.24) * 0.28);
  }
  if (abs(p.x) < 0.52 && p.z > -0.60) return vec3(0.72, 0.11, 0.12) * (0.94 + 0.06 * noise2(p.xz * 12.0));
  return vec3(0.88, 0.85, 0.80) * (0.94 + 0.06 * sin(p.x * 6.0 + p.z * 4.0));
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float camMode = uComp[46];
  float baseDist = (camMode > 1.5) ? 3.85 : ((camMode > 0.5) ? 1.02 : 2.65);
  float dist = baseDist / max(0.35, uZoom);
  float camH = (camMode > 1.5) ? 0.78 : ((camMode > 0.5) ? 0.28 : 0.48);
  vec3 target = vec3(0.0, ((camMode > 0.5 && camMode < 1.5) ? 0.08 : 0.14) + uPan.y, (uComp[47] > 2.5 ? -0.45 : 0.0));
  vec3 camRight = vec3(cos(uOrbit.x), 0.0, -sin(uOrbit.x));
  target += camRight * uPan.x;
  vec3 ro = target + vec3(sin(uOrbit.x) * dist, camH * 0.45 + uOrbit.y * dist * 0.75, cos(uOrbit.x) * dist);
  vec3 ww = normalize(target - ro);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 rd = normalize(uv.x * uu + uv.y * cross(uu, ww) + 1.55 * ww);
  vec3 skyTop = vec3(uComp[6], uComp[7], uComp[8]);
  vec3 skyHor = vec3(uComp[9], uComp[10], uComp[11]);
  vec3 lightDir = normalize(vec3(0.45, 0.88, 0.55));
  vec3 col = mix(skyHor, skyTop, clamp(rd.y * 1.4 + 0.15, 0.0, 1.0));

  float t = 0.0, matId = 0.0;
  for (int i = min(0, int(uTime * 0.0)); i < 56; i++) {
    vec2 h = mapScene(ro + rd * t);
    if (h.x < 0.0025) { matId = h.y; break; }
    t += h.x * 0.90;
    if (t > 18.0) break;
  }
  if (matId > 0.5) {
    vec3 p = ro + rd * t;
    vec3 n = calcNormal(p);
    // LOD Microscópico por Distancia (al hacer ZOOM 2x..12x aparecen poros reales, arrugas en nudillos, uñas y SSS de piel!)
    float microLod = smoothstep(2.2, 0.28, t);
    float isSkin = (matId > 8.5 && matId < 9.5) ? 1.0 : ((matId > 11.5 && matId < 15.5 && p.y > 0.30) ? 0.85 : 0.0);
    float isNail = (matId > 8.5 && matId < 9.5 && n.y > 0.55 && abs(p.x) < 0.22 && abs(p.x) > 0.11) ? smoothstep(0.55, 0.85, n.y) : 0.0;
    if (isSkin > 0.5 && microLod > 0.02) {
      float poreA = noise2(p.xz * 220.0 + p.y * 180.0) - 0.5;
      float poreB = noise2(p.xy * 420.0 + p.z * 320.0) - 0.5;
      float wrinkle = sin(p.x * 135.0 + poreA * 3.0) * smoothstep(0.02, 0.14, abs(p.x));
      n = normalize(n + vec3(poreA * 0.10 + wrinkle * 0.09, poreB * 0.09, (poreA - poreB) * 0.08) * microLod * (1.0 - isNail));
    }
    float diff = max(dot(n, lightDir), 0.0);
    float fresnel = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
    float ao = clamp(0.48 + 0.52 * (mapScene(p + n * 0.035).x / 0.035), 0.40, 1.0);
    vec3 skinBase = vec3(0.90, 0.71, 0.58)
      - vec3(0.07, 0.06, 0.05) * smoothstep(0.35, 0.92, sin(p.x * 135.0) * 0.5 + 0.5) * (0.45 + 0.55 * microLod)
      - vec3(0.04, 0.03, 0.02) * (noise2(p.xz * 220.0) - 0.5) * microLod;
    skinBase = mix(skinBase, vec3(0.96, 0.82, 0.78), isNail * 0.72);
    vec3 alb = (matId > 14.5) ? ((p.y > 0.48) ? vec3(0.90,0.72,0.58) : ((abs(p.x)<0.065 && p.y<0.44) ? vec3(0.86,0.70,0.24) : vec3(0.96,0.95,0.92)))
      : ((matId > 13.5) ? ((p.y > 0.34 && p.z < 0.12) ? ((p.y > 0.42) ? vec3(0.28,0.18,0.12) : vec3(0.91,0.73,0.60)) : (vec3(0.98,0.97,0.99) - vec3(0.03)*noise2(p.xy*120.0)*microLod))
      : ((matId > 12.5) ? ((p.y > 0.24) ? vec3(0.91,0.73,0.60) : vec3(0.68,0.16,0.26))
      : ((matId > 11.5) ? ((p.y > 0.34) ? ((p.y > 0.44) ? vec3(0.10,0.09,0.10) : vec3(0.89,0.70,0.56)) : ((abs(p.x-0.34)<0.04 && p.y>0.08 && p.y<0.26) ? vec3(0.96) : vec3(0.11,0.15,0.24)))
      : ((matId > 10.5) ? vec3(0.95,0.98,1.0)
      : ((matId > 9.5)  ? (uComp[47] > 2.5 ? ((p.y > 0.35) ? vec3(0.96,0.93,0.85) : vec3(0.24,0.14,0.10)) : vec3(0.95,0.78,0.26))
      : ((matId > 8.5)  ? skinBase
      : getChurchAlbedo(p)))))));
    vec3 amb = mix(skyHor, skyTop, 0.5) * 0.42;
    vec3 sss = vec3(0.96, 0.36, 0.20) * pow(clamp(dot(rd, lightDir) * 0.5 + 0.5, 0.0, 1.0), 2.2) * fresnel * (0.34 * isSkin);
    float spec = pow(max(dot(reflect(-lightDir, n), -rd), 0.0), (matId > 9.5 && matId < 11.5) ? 96.0 : (isNail > 0.3 ? 64.0 : 28.0));
    float specAmt = (matId > 9.5 && matId < 11.5) ? 0.95 : (isNail > 0.3 ? 0.55 : (isSkin > 0.5 ? 0.16 : 0.20));
    col = alb * (amb + diff * vec3(1.04, 0.98, 0.90)) * ao + sss + vec3(1.0, 0.96, 0.88) * spec * specAmt;
    col = pow(clamp(col / (col + vec3(0.42)) * 1.28, 0.0, 1.0), vec3(0.92));
  }
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
}

/**
 * Shader Modular Esculpido de Alta Calidad (~215 líneas) para 1..3 Dragones Volando:
 *  - Anatomía orgánica estilo cocodrilo: cresta dorsal de espinas, orejas/aletas auriculares,
 *    cuernos curvados, ojos de reptil brillantes, alas con 3 falanges y membrana festoneada translúcida,
 *    patas articuladas y cola látigo ahusada con punta en lanza (spade).
 *  - Micro-LOD al acercarse: escamas diamante con relieve, placas ventrales segmentadas y venas en alas.
 *  - uComp[3] (flightMode): 0=Formación V, 1=Gallinazo (horario/antihorario), 2=Picada, 3=Mixto.
 *  - uComp[34] (fireMode):  0=Sin fuego, 4=Continuo, 5=Aleatorio intermitente por dragón.
 */
function emitDragonFlightGlsl300() {
  return `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uOrbit;
uniform vec2 uPan;
uniform float uZoom;
uniform float uComp[48];
out vec4 fragColor;

float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1,0)), f.x), mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), f.x), f.y);
}
mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float sdTap(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - mix(r1, r2, h);
}
float sdEll(vec3 p, vec3 r) {
  float k0 = length(p / r), k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}
float dragonFireBurst(float id, float fireMode) {
  if (fireMode < 3.5) return 0.0;
  if (fireMode < 4.5) return 1.0;
  float slot = floor((uTime + id * 1.73) / 3.4);
  float fracT = fract((uTime + id * 1.73) / 3.4);
  float rnd = hash21(vec2(slot + 11.3, id * 7.1 + 3.7));
  float fireOn = step(0.52, rnd);
  float env = smoothstep(0.05, 0.22, fracT) * (1.0 - smoothstep(0.58, 0.80, fracT));
  return fireOn * env;
}
vec3 toDragonLocal(vec3 p, float id, float sc, float fMode, out float glideAmt) {
  vec3 pos = vec3(-0.18, 0.22 + 0.05 * sin(uTime * 3.0), 0.0);
  float yaw = 0.0, pitch = 0.0, bank = 0.0;
  glideAmt = 1.0;
  if (id > 0.5 && id < 1.5) pos = vec3(-0.98, 0.64 + 0.06 * sin(uTime * 3.3 + 2.1), -0.92);
  else if (id > 1.5) pos = vec3(-0.92, 0.54 + 0.06 * sin(uTime * 2.8 + 4.2), 0.92);
  if (fMode > 0.5 && (fMode < 1.5 || fMode > 2.5)) {
    float dir = (id > 0.5 && id < 1.5) ? 1.0 : -1.0;
    float spd = (id < 0.5) ? 0.68 : ((id < 1.5) ? 0.58 : 0.50);
    float rad = (id < 0.5) ? 1.25 : ((id < 1.5) ? 1.58 : 1.05);
    float ang = dir * uTime * spd + id * 2.094;
    float baseY = (id < 0.5) ? 0.38 : ((id < 1.5) ? 0.68 : 0.92);
    pos = vec3(cos(ang) * rad, baseY + 0.10 * sin(uTime * 1.4 + id * 2.0), sin(ang) * rad);
    yaw = atan(dir * cos(ang), -dir * sin(ang));
    bank = dir * 0.42;
    glideAmt = 0.28 + 0.72 * smoothstep(0.55, 0.95, sin(uTime * 0.8 + id * 2.5));
  }
  if (fMode > 1.5) {
    float dSlot = floor(uTime / 4.8), dFrac = fract(uTime / 4.8);
    float chosen = floor(hash21(vec2(dSlot + 5.1, 19.7)) * max(1.0, uComp[47]));
    if (abs(id - chosen) < 0.4) {
      float tD = clamp((dFrac - 0.10) / 0.80, 0.0, 1.0);
      pos.y -= sin(tD * 3.1415926) * 0.76;
      pitch = -cos(tD * 3.1415926) * 0.48 * step(0.10, dFrac) * step(dFrac, 0.90);
      glideAmt = mix(glideAmt, 1.0, sin(tD * 3.1415926));
    }
  }
  vec3 dq = p - pos;
  dq.xz = rot2(-yaw) * dq.xz;
  dq.xy = rot2(-pitch) * dq.xy;
  dq.yz = rot2(-bank) * dq.yz;
  return dq / sc;
}
// Anatomía Esculpida del Dragón (retorna vec2(dist, subPart): 0=cuerpo/escamas, 1=membrana ala, 2=cuerno/garra, 3=ojo)
vec2 sdDragonSculpt(vec3 dq, float tOff, float glideAmt, float burst) {
  float fl = sin(uTime * 5.2 + tOff) * glideAmt + 0.16 * (1.0 - glideAmt);
  float wag = sin(uTime * 4.2 + tOff);
  // Pecho musculoso + abdomen estilizado + cuello sinuoso en S
  float chest = sdEll(dq - vec3(0.06, 0.03, 0.0), vec3(0.28, 0.155, 0.145));
  float waist = sdTap(dq, vec3(-0.34, -0.01, 0.0), vec3(0.12, 0.03, 0.0), 0.105, 0.135);
  float neck1 = sdTap(dq, vec3(0.20, 0.06, 0.0), vec3(0.38, 0.21, 0.0), 0.095, 0.068);
  float neck2 = sdTap(dq, vec3(0.38, 0.21, 0.0), vec3(0.52, 0.26, 0.0), 0.068, 0.062);
  // Cráneo reptiliano con arcos superciliares, hocico en V, fosas nasales y mandíbula articulada
  vec3 hq = dq - vec3(0.54, 0.25, 0.0);
  float skull = sdEll(hq, vec3(0.115, 0.072, 0.078));
  float snout = sdTap(hq, vec3(0.05, 0.005, 0.0), vec3(0.24, -0.022, 0.0), 0.058, 0.024);
  float jawAng = 0.05 + 0.06 * burst;
  float jaw = sdTap(hq, vec3(0.02, -0.035, 0.0), vec3(0.22, -0.055 - jawAng, 0.0), 0.038, 0.016);
  vec3 hs = vec3(dq.x, dq.y, abs(dq.z));
  float brow = sdEll(hs - vec3(0.58, 0.295, 0.048), vec3(0.052, 0.024, 0.026));
  float nostril = length(hs - vec3(0.755, 0.242, 0.018)) - 0.013;
  // Orejas / aletas auriculares puntiagudas detrás de las mejillas + 2 pares de cuernos curvados!
  float ears = sdTap(hs, vec3(0.50, 0.245, 0.062), vec3(0.35, 0.255, 0.145), 0.024, 0.004);
  float horn1 = sdTap(hs, vec3(0.50, 0.30, 0.036), vec3(0.33, 0.44, 0.105), 0.022, 0.009);
  float horn2 = sdTap(hs, vec3(0.33, 0.44, 0.105), vec3(0.18, 0.51, 0.135), 0.009, 0.003);
  float dHorns = min(horn1, horn2);
  // Ojos de reptil encajados bajo el arco superciliar
  float dEyes = length(hs - vec3(0.605, 0.268, 0.052)) - 0.019;
  // Cresta dorsal de espinas/osteodermos desde la nuca hasta la cola!
  float dorsalRidge = (dq.x > -1.05 && dq.x < 0.48 && abs(dq.z) < 0.045 && dq.y > -0.18)
    ? (sin(dq.x * 36.0) * 0.014 * smoothstep(0.045, 0.008, abs(dq.z))) : 0.0;
  // Cola látigo sinuosa en 2 tramos ahusados + punta en forma de lanza (spade)!
  vec3 tMid = vec3(-0.74, -0.07 + 0.06 * wag, 0.09 * sin(uTime * 3.2 + tOff));
  vec3 tTip = vec3(-1.26, -0.12 + 0.13 * wag, -0.11 * sin(uTime * 3.2 + tOff + 1.2));
  float tail1 = sdTap(dq, vec3(-0.32, -0.01, 0.0), tMid, 0.088, 0.042);
  float tail2 = sdTap(dq, tMid, tTip, 0.042, 0.012);
  vec3 spq = dq - (tTip + vec3(-0.07, 0.0, 0.0));
  float tailSpade = sdEll(vec3(spq.x, spq.y * 2.4, spq.z * 1.1), vec3(0.105, 0.032, 0.062));
  // Patas traseras y delanteras articuladas (muslo + tobillo + garra) recogidas en vuelo
  float bLeg = smin(sdTap(hs, vec3(-0.18, -0.05, 0.10), vec3(-0.26, -0.22, 0.14), 0.056, 0.032),
                    sdTap(hs, vec3(-0.26, -0.22, 0.14), vec3(-0.38, -0.29, 0.13), 0.030, 0.018), 0.02);
  float fLeg = smin(sdTap(hs, vec3(0.14, -0.06, 0.10), vec3(0.08, -0.21, 0.13), 0.044, 0.026),
                    sdTap(hs, vec3(0.08, -0.21, 0.13), vec3(0.14, -0.29, 0.12), 0.024, 0.015), 0.02);
  // ALAS DE DRAGÓN REALISTAS: brazo + codo con garra + 3 falanges radiales + membrana delgada festoneada!
  vec3 sh = vec3(0.08, 0.10, 0.12);
  vec3 el = vec3(0.16, 0.34 + 0.26 * fl, 0.54);
  vec3 wt = vec3(-0.06, 0.28 + 0.42 * fl, 1.18);
  vec3 f2 = vec3(-0.38, 0.16 + 0.34 * fl, 0.96);
  vec3 f3 = vec3(-0.46, 0.06 + 0.20 * fl, 0.56);
  float wBones = min(min(sdTap(hs, sh, el, 0.036, 0.022), sdTap(hs, el, wt, 0.022, 0.008)),
                     min(sdTap(hs, el, f2, 0.016, 0.006), sdTap(hs, el, f3, 0.014, 0.005)));
  float wClaw = sdTap(hs, el, el + vec3(0.08, 0.06, 0.02), 0.012, 0.003);
  dHorns = min(dHorns, wClaw);
  // Membrana alar delgada entre falanges con borde trasero festoneado
  float zNorm = clamp((hs.z - 0.14) / 0.98, 0.0, 1.0);
  float wingY = mix(0.08, 0.24 + 0.34 * fl, zNorm) + sin(zNorm * 3.14159) * 0.06 * (1.0 - fl * 0.3);
  float leadX = mix(0.12, -0.02, zNorm);
  float trailX = mix(-0.34, -0.44, zNorm) + 0.06 * abs(sin(zNorm * 9.4)); // Borde festoneado!
  float dMem = max(max(abs(hs.y - wingY) - 0.014, hs.x - leadX), max(trailX - hs.x, max(0.14 - hs.z, hs.z - 1.14)));

  float dBody = smin(smin(chest, waist, 0.05), smin(neck1, neck2, 0.04), 0.04);
  dBody = smin(dBody, smin(skull, min(snout, jaw), 0.022), 0.028);
  dBody = smin(dBody, min(brow, nostril), 0.015);
  dBody = min(dBody, min(ears, smin(min(tail1, tail2), tailSpade, 0.02)));
  dBody = smin(dBody, min(bLeg, fLeg), 0.025);
  dBody = min(dBody - dorsalRidge, wBones);

  if (dEyes < dBody && dEyes < dHorns && dEyes < dMem) return vec2(dEyes, 3.0);
  if (dHorns < dBody && dHorns < dMem) return vec2(dHorns, 2.0);
  if (dMem < dBody) return vec2(dMem, 1.0);
  return vec2(dBody, 0.0);
}
float sdLocalFire(vec3 dq, float burst, float ph) {
  if (burst < 0.05) return 1e5;
  vec3 a = vec3(0.74, 0.21, 0.0);
  vec3 b = vec3(0.74 + 1.10 * burst, 0.21 - 0.32 * burst + 0.04 * sin(uTime * 14.0), 0.04 * cos(uTime * 11.0));
  float j = sdTap(dq, a, b, 0.036, (0.20 + 0.04 * sin(uTime * 18.0)) * burst);
  float orb = length(dq - mix(a, b, ph)) - (0.07 + 0.11 * ph) * burst;
  return smin(j, orb, 0.06);
}
float sdHouse(vec3 p, vec3 pos) {
  vec3 h = p - pos;
  vec3 b = abs(h) - vec3(0.36, 0.30, 0.34);
  float w = length(max(b, 0.0)) + min(max(b.x, max(b.y, b.z)), 0.0);
  vec3 r = h - vec3(0.0, 0.39, 0.0);
  float rf = max(max(abs(r.x) * 0.85 + r.y * 0.78 - 0.30, -r.y - 0.10), abs(r.z) - 0.40);
  return min(w, rf);
}
// matCode: 1=montañas, 5=casas, 6=fuego, 10..13=Dragón0(cuerpo/ala/cuerno/ojo), 20..23=Dragón1, 30..33=Dragón2
vec2 mapDragonScene(vec3 p) {
  float cnt = max(1.0, uComp[47]), fMode = uComp[3], fireM = uComp[34];
  float mH = -0.95 + max(0.0, length(p.xz) - 1.55) * 0.40 * (0.45 + 0.55 * noise2(p.xz * 0.65));
  float dEnv = p.y - mH;
  float dProp = (uComp[33] > 0.5) ? min(sdHouse(p, vec3(0.55, -0.65, -0.35)), sdHouse(p, vec3(-0.65, -0.68, 0.45))) : 1e5;
  float ph = fract(uTime * 2.4), g0 = 1.0, g1 = 1.0, g2 = 1.0;
  float b0 = dragonFireBurst(0.0, fireM);
  vec3 q0 = toDragonLocal(p, 0.0, 0.98, fMode, g0);
  vec2 s0 = sdDragonSculpt(q0, 0.0, g0, b0);
  float dD = s0.x * 0.98, matD = 10.0 + s0.y;
  float dF = sdLocalFire(q0, b0, ph) * 0.98;
  if (cnt > 1.5) {
    float b1 = dragonFireBurst(1.0, fireM);
    vec3 q1 = toDragonLocal(p, 1.0, 0.85, fMode, g1);
    vec2 s1 = sdDragonSculpt(q1, 2.1, g1, b1);
    if (s1.x * 0.85 < dD) { dD = s1.x * 0.85; matD = 20.0 + s1.y; }
    dF = min(dF, sdLocalFire(q1, b1, fract(ph + 0.33)) * 0.85);
  }
  if (cnt > 2.5) {
    float b2 = dragonFireBurst(2.0, fireM);
    vec3 q2 = toDragonLocal(p, 2.0, 0.83, fMode, g2);
    vec2 s2 = sdDragonSculpt(q2, 4.2, g2, b2);
    if (s2.x * 0.83 < dD) { dD = s2.x * 0.83; matD = 30.0 + s2.y; }
    dF = min(dF, sdLocalFire(q2, b2, fract(ph + 0.66)) * 0.83);
  }
  if (dF < dD && dF < dEnv && dF < dProp) return vec2(dF, 6.0);
  if (dProp < dD && dProp < dEnv) return vec2(dProp, 5.0);
  return (dD < dEnv) ? vec2(dD, matD) : vec2(dEnv, 1.0);
}
vec3 calcNormD(vec3 p) {
  vec3 n = vec3(0.0);
  for (int i = min(0, int(uTime * 0.0)); i < 4; i++) {
    vec3 e = 0.5773 * (2.0 * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.0);
    n += e * mapDragonScene(p + 0.003 * e).x;
  }
  return normalize(n);
}
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float dist = ((uComp[47] > 1.5 || uComp[3] > 0.5 || uComp[46] > 1.5) ? 4.65 : 2.95) / max(0.35, uZoom);
  vec3 target = vec3(0.0, 0.24 + uPan.y, 0.0);
  vec3 cd = vec3(sin(uOrbit.x), 0.0, cos(uOrbit.x)), cr = vec3(cos(uOrbit.x), 0.0, -sin(uOrbit.x));
  target += cr * uPan.x;
  vec3 ro = target + vec3(cd.x * dist, 0.58 + uOrbit.y * dist * 0.70, cd.z * dist);
  vec3 ww = normalize(target - ro), uu = normalize(cross(vec3(0.0, 1.0, 0.0), ww)), vv = cross(ww, uu);
  vec3 rd = normalize(uv.x * uu + uv.y * vv + 1.55 * ww);
  vec3 sky = mix(vec3(uComp[9], uComp[10], uComp[11]), vec3(uComp[6], uComp[7], uComp[8]), clamp(rd.y * 1.4 + 0.25, 0.0, 1.0));
  if (rd.y > 0.0) {
    float cl = smoothstep(0.46, 0.78, noise2(rd.xz / (rd.y + 0.22) * 1.4 + vec2(uTime * 0.04, 0.0)));
    sky = mix(sky, vec3(0.90, 0.92, 0.96), cl * 0.55);
  }
  float t = 0.0, matId = 0.0;
  for (int i = 0; i < 68; i++) {
    vec2 h = mapDragonScene(ro + rd * t);
    if (h.x < 0.003) { matId = h.y; break; }
    t += h.x * 0.82;
    if (t > 18.0) break;
  }
  vec3 col = sky;
  if (matId > 0.5) {
    vec3 p = ro + rd * t, n = calcNormD(p), ld = normalize(vec3(0.65, 0.82, 0.45));
    float microLod = smoothstep(5.5, 1.1, t); // Micro-relieve al hacer zoom/acercarse!
    if (matId > 5.5 && matId < 6.5) {
      float fl = noise2(p.xy * 14.0 - vec2(uTime * 10.0, uTime * 4.0));
      col = mix(vec3(1.0, 0.24, 0.02), vec3(1.0, 0.94, 0.34), clamp(0.45 + 0.55 * fl, 0.0, 1.0)) * 1.45;
    } else {
      vec3 alb = vec3(0.32, 0.36, 0.42);
      float specPow = 24.0, specAmt = 0.12, sssAmt = 0.0;
      if (matId < 1.5) {
        alb = mix(vec3(0.28, 0.34, 0.38), vec3(0.92, 0.95, 0.98), smoothstep(-0.1, 0.45, p.y));
      } else if (matId > 4.5 && matId < 5.5) {
        alb = (p.y > -0.35) ? vec3(0.72, 0.24, 0.14) : vec3(0.86, 0.78, 0.66);
      } else {
        float dIdx = floor(matId / 10.0);
        float subP = mod(matId, 10.0);
        vec3 baseC = (dIdx > 2.5) ? vec3(0.16, 0.46, 0.74) : ((dIdx > 1.5) ? vec3(0.14, 0.54, 0.26) : vec3(uComp[20], uComp[21], uComp[22]));
        if (subP > 2.5) {
          // Ojos de reptil incandescentes dorados con pupila vertical!
          float slit = smoothstep(0.004, 0.012, abs(fract(p.x * 28.0) - 0.5));
          col = vec3(1.0, 0.78, 0.16) * (0.45 + 0.95 * slit);
          fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
          return;
        } else if (subP > 1.5) {
          // Cuernos y garras de marfil/hueso oscuro con anillos de crecimiento al acercarse!
          float rings = 0.85 + 0.15 * sin(length(p) * 95.0) * microLod;
          alb = vec3(0.76, 0.68, 0.54) * rings;
          specPow = 48.0; specAmt = 0.42;
        } else if (subP > 0.5) {
          // Membrana alar coriácea con venas y translucidez cálida al trasluz (SSS)!
          float veins = smoothstep(0.38, 0.50, abs(sin(p.x * 26.0 + noise2(p.xz * 12.0) * 3.0))) * microLod;
          alb = mix(baseC * 0.65 + vec3(0.24, 0.10, 0.04), baseC * 0.35, veins * 0.45);
          sssAmt = 0.48; specPow = 18.0; specAmt = 0.18;
        } else {
          // Escamas diamante Voronoi con micro-relieve normal al acercarse + placas ventrales claras!
          vec2 scUv = fract(vec2(p.x * 24.0 + p.z * 12.0, p.y * 24.0 - p.z * 12.0)) - 0.5;
          float scCell = smoothstep(0.14, 0.46, length(scUv));
          float belly = smoothstep(-0.10, -0.55, n.y);
          float plates = 0.90 + 0.10 * sin(p.x * 52.0) * microLod;
          vec3 scCol = mix(baseC * 1.08, baseC * 0.42, scCell * (0.42 + 0.35 * microLod));
          alb = mix(scCol, vec3(0.86, 0.72, 0.46) * plates, belly * 0.68);
          // Micro-perturbación de normal para relieve táctil de escamas al hacer zoom!
          n = normalize(n + vec3(scUv.x, scUv.y, 0.0) * (0.26 * microLod));
          specPow = 36.0; specAmt = 0.38;
        }
      }
      float diff = max(dot(n, ld), 0.0);
      float spec = pow(max(dot(reflect(-ld, n), -rd), 0.0), specPow) * specAmt;
      vec3 sss = vec3(0.95, 0.38, 0.12) * pow(clamp(dot(rd, ld) * 0.5 + 0.5, 0.0, 1.0), 2.5) * sssAmt;
      col = alb * (0.32 + 0.82 * diff) + vec3(1.0, 0.94, 0.82) * spec + sss;
      col = mix(col, sky, clamp((t - 7.0) / 11.0, 0.0, 0.72));
    }
  }
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
}

/**
 * Mejora #1 (Propuesta por Kora en su Auto-Evaluación):
 * Shader Modular Ultra-Rápido (~165 líneas, < 0.5 s en Windows D3D11) para Animales 3D
 * (Perros/Lobos, Gatos/Leones, Delfín/Orca, Aves, Cocodrilo, Cerdito) + Entornos + Estilos PBR/Toon/Manga!
 */
function emitFastAnimalGlsl300() {
  return `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uOrbit;
uniform vec2 uPan;
uniform float uZoom;
uniform float uComp[48];
out vec4 fragColor;

float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1,0)), f.x), mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), f.x), f.y);
}
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float sdTap(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - mix(r1, r2, h);
}
float sdEll(vec3 p, vec3 r) {
  float k0 = length(p / r), k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}
vec2 mapFastScene(vec3 p) {
  float envId = uComp[0], sp = uComp[1], sc = max(0.48, uComp[18]);
  float groundY = -0.52;
  if (envId < 1.5) groundY = -0.52 + 0.06 * sin(p.x * 2.2 + uTime * 2.6) * cos(p.z * 1.8 + uTime * 1.9);
  else if (envId > 2.5 && envId < 3.5) groundY = -0.52 + max(0.0, length(p.xz) - 1.3) * 0.42 * (0.4 + 0.6 * noise2(p.xz * 0.7));
  else if (envId > 3.5 && envId < 4.5) groundY = -0.52 + 0.14 * sin(p.x * 0.9 + p.z * 0.6);
  float dEnv = p.y - groundY;

  vec3 q = p;
  float dAni = 1e5, dEye = 1e5, dNose = 1e5;
  if (sp > 0.5 && sp < 1.5) {
    // Delfín / Orca nadando y saltando
    float jump = sin(uTime * 2.6) * 0.34;
    q -= vec3(0.0, -0.04 + jump, 0.0); q /= sc;
    float body = sdEll(q, vec3(0.58, 0.16, 0.15));
    float beak = sdTap(q, vec3(0.48, -0.02, 0.0), vec3(0.76, -0.04, 0.0), 0.065, 0.022);
    float dFin = sdTap(q, vec3(-0.04, 0.12, 0.0), vec3(-0.22, 0.34, 0.0), 0.055, 0.012);
    float tail = sdTap(q, vec3(-0.46, 0.0, 0.0), vec3(-0.84, 0.04 * sin(uTime * 7.0), 0.0), 0.065, 0.018);
    float fluke = sdEll(q - vec3(-0.84, 0.04 * sin(uTime * 7.0), 0.0), vec3(0.08, 0.018, 0.22));
    dAni = smin(smin(body, beak, 0.04), min(dFin, smin(tail, fluke, 0.03)), 0.03) * sc;
    dEye = (length(vec3(q.x, q.y, abs(q.z)) - vec3(0.42, 0.04, 0.095)) - 0.022) * sc;
  } else if (sp > 5.5 && sp < 6.5) {
    // Ave / Águila volando
    q -= vec3(0.0, 0.24 + 0.10 * sin(uTime * 3.8), 0.0); q /= sc;
    float fl = sin(uTime * 6.5);
    float body = sdEll(q, vec3(0.32, 0.12, 0.12));
    float head = length(q - vec3(0.30, 0.09, 0.0)) - 0.10;
    float beak = sdTap(q, vec3(0.38, 0.09, 0.0), vec3(0.50, 0.05, 0.0), 0.032, 0.008);
    vec3 hs = vec3(q.x, q.y, abs(q.z));
    float wing = sdTap(hs, vec3(0.04, 0.05, 0.10), vec3(-0.10, 0.24 + 0.28 * fl, 0.85), 0.065, 0.018);
    dAni = smin(smin(body, head, 0.04), min(beak, wing), 0.03) * sc;
    dEye = (length(hs - vec3(0.35, 0.11, 0.065)) - 0.018) * sc;
  } else if (sp > 6.5 && sp < 7.5) {
    // Cocodrilo esculpido con cresta dorsal
    q.y -= (-0.52 + 0.14); q /= sc;
    float body = sdTap(vec3(q.x, q.y * 1.4, q.z * 0.88), vec3(-0.48, 0.0, 0.0), vec3(0.46, 0.02, 0.0), 0.14, 0.17);
    float scutes = (q.y > 0.04 && abs(q.z) < 0.10 && q.x > -1.2 && q.x < 0.42) ? sin(q.x * 28.0) * 0.011 : 0.0;
    float snout = sdTap(q, vec3(0.46, 0.02, 0.0), vec3(0.92, -0.01, 0.0), 0.10, 0.045);
    float tail = sdTap(q, vec3(-0.46, 0.0, 0.0), vec3(-1.30, -0.04, 0.12 * sin(uTime * 3.0)), 0.11, 0.016);
    vec3 hs = vec3(q.x, q.y, abs(q.z));
    float legs = min(sdTap(hs, vec3(0.24, -0.04, 0.14), vec3(0.28, -0.15, 0.24), 0.05, 0.03),
                     sdTap(hs, vec3(-0.28, -0.04, 0.14), vec3(-0.32, -0.15, 0.24), 0.05, 0.03));
    dAni = (smin(smin(body, snout, 0.04), min(tail, legs), 0.04) - scutes) * sc;
    dEye = (length(hs - vec3(0.56, 0.105, 0.068)) - 0.022) * sc;
  } else {
    // Cuadrúpedos articulados (Perros, Lobos, Gatos, Leones, Cerdos, Elefantes, Osos)
    float bodyL = max(0.55, uComp[12]), legH = max(0.35, uComp[13]), snoutL = max(0.25, uComp[14]), earH = max(0.15, uComp[15]);
    float pose = uComp[31], isSit = step(0.5, pose) * step(pose, 1.5), isRun = step(1.5, pose) * step(pose, 2.5);
    float isJump = step(2.5, pose) * step(pose, 3.5), isWave = step(4.5, pose);
    float hop = isJump * abs(sin(uTime * 4.2)) * 0.26 + uComp[30] * 0.06;
    float baseH = (isSit > 0.5 ? 0.30 : 0.40) * legH;
    q.y -= (-0.52 + baseH + hop); q /= sc;
    float halfL = 0.36 * bodyL;
    float torso = sdTap(q, vec3(-halfL, -isSit * 0.08, 0.0), vec3(halfL, isSit * 0.08, 0.0), 0.16, 0.19);
    vec3 hp = vec3(halfL + 0.18 - isSit * 0.06, 0.28 + isSit * 0.10, 0.0);
    float neck = sdTap(q, vec3(halfL - 0.04, 0.06 + isSit * 0.06, 0.0), hp - vec3(0.05, 0.04, 0.0), 0.12, 0.10);
    float head = sdEll(q - hp, vec3(0.16, 0.145, 0.135));
    float snout = sdTap(q, hp + vec3(0.10, -0.02, 0.0), hp + vec3(0.10 + 0.18 * snoutL, -0.04, 0.0), 0.068, 0.036);
    vec3 hs = vec3(q.x, q.y, abs(q.z));
    float ears = sdTap(hs, hp + vec3(-0.02, 0.11, 0.08), hp + vec3(-0.05, 0.11 + 0.16 * earH, 0.11), 0.042, 0.012);
    float walk = sin(uTime * (isRun > 0.5 ? 11.0 : 4.0)) * (isRun > 0.5 ? 0.18 : 0.02);
    float legL = (isSit > 0.5 ? 0.27 : 0.38) * legH;
    float fLeg = isWave > 0.5
      ? min(sdTap(q, vec3(halfL * 0.6, 0.04, -0.11), vec3(halfL * 0.6, -legL, -0.11), 0.055, 0.032),
            sdTap(q, vec3(halfL * 0.6, 0.06, 0.11), vec3(halfL * 0.6 + 0.26, 0.18 + 0.08 * sin(uTime * 7.5), 0.14), 0.052, 0.030))
      : sdTap(hs, vec3(halfL * 0.6, 0.0, 0.11), vec3(halfL * 0.6 + walk, -legL, 0.11), 0.058, 0.032);
    float bLeg = sdTap(hs, vec3(-halfL * 0.6, -isSit * 0.10, 0.11), vec3(-halfL * 0.6 - walk + isSit * 0.16, -legL, 0.11), 0.064, 0.032);
    float tail = sdTap(q, vec3(-halfL, 0.02 - isSit * 0.08, 0.0), vec3(-halfL - 0.30, 0.16, 0.08 * sin(uTime * 7.0)), 0.048, 0.016);
    dAni = smin(smin(torso, smin(neck, head, 0.04), 0.05), min(snout, min(ears, min(tail, min(fLeg, bLeg)))), 0.03) * sc;
    dEye = (length(hs - (hp + vec3(0.11, 0.04, 0.08))) - 0.024) * sc;
    dNose = (length(q - (hp + vec3(0.10 + 0.18 * snoutL, -0.028, 0.0))) - 0.028) * sc;
  }
  if (dEye < dAni && dEye < dEnv) return vec2(dEye, 3.0);
  if (dNose < dAni && dNose < dEnv) return vec2(dNose, 4.0);
  return (dAni < dEnv) ? vec2(dAni, 2.0) : vec2(dEnv, 1.0);
}
vec3 calcNormF(vec3 p) {
  vec3 n = vec3(0.0);
  for (int i = min(0, int(uTime * 0.0)); i < 4; i++) {
    vec3 e = 0.5773 * (2.0 * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.0);
    n += e * mapFastScene(p + 0.003 * e).x;
  }
  return normalize(n);
}
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float dist = (uComp[46] > 1.5 ? 4.2 : 2.75) / max(0.35, uZoom);
  vec3 target = vec3(0.0, 0.04 + uPan.y, 0.0);
  vec3 cd = vec3(sin(uOrbit.x), 0.0, cos(uOrbit.x)), cr = vec3(cos(uOrbit.x), 0.0, -sin(uOrbit.x));
  target += cr * uPan.x;
  vec3 ro = target + vec3(cd.x * dist, 0.34 + uOrbit.y * dist * 0.70, cd.z * dist);
  vec3 ww = normalize(target - ro), uu = normalize(cross(vec3(0.0, 1.0, 0.0), ww)), vv = cross(ww, uu);
  vec3 rd = normalize(uv.x * uu + uv.y * vv + 1.55 * ww);
  vec3 sky = mix(vec3(uComp[9], uComp[10], uComp[11]), vec3(uComp[6], uComp[7], uComp[8]), clamp(rd.y * 1.4 + 0.25, 0.0, 1.0));
  float t = 0.0, matId = 0.0;
  for (int i = 0; i < 64; i++) {
    vec2 h = mapFastScene(ro + rd * t);
    if (h.x < 0.003) { matId = h.y; break; }
    t += h.x * 0.85;
    if (t > 16.0) break;
  }
  vec3 col = sky;
  if (matId > 0.5) {
    vec3 p = ro + rd * t, n = calcNormF(p), ld = normalize(vec3(0.65, 0.82, 0.45));
    float diff = max(dot(n, ld), 0.0);
    vec3 alb = vec3(0.20, 0.48, 0.22);
    if (matId < 1.5) {
      if (uComp[0] < 1.5) alb = vec3(0.05, 0.30, 0.52);
      else if (uComp[0] > 2.5 && uComp[0] < 3.5) alb = mix(vec3(0.32, 0.35, 0.40), vec3(0.92, 0.95, 0.98), smoothstep(0.15, 0.65, p.y));
      else if (uComp[0] > 3.5 && uComp[0] < 4.5) alb = vec3(0.84, 0.66, 0.38);
      else if (uComp[0] > 5.5 && uComp[0] < 6.5) alb = vec3(0.18, 0.20, 0.24);
    } else if (matId > 3.5) alb = vec3(0.09, 0.08, 0.09);
    else if (matId > 2.5) alb = vec3(0.05, 0.05, 0.07);
    else {
      vec3 c1 = vec3(uComp[20], uComp[21], uComp[22]), c2 = vec3(uComp[23], uComp[24], uComp[25]), c3 = vec3(uComp[26], uComp[27], uComp[28]);
      float fur = (noise2(p.xy * 26.0 + p.z * 20.0) - 0.5) * 0.16 * smoothstep(5.0, 1.0, t);
      alb = mix(c1, c2, smoothstep(0.15, -0.25, n.y)) + fur;
      if (uComp[17] > 1.5) alb = mix(alb, c3, smoothstep(0.58, 0.68, noise2(p.xy * 9.0 + p.z * 7.0)));
    }
    float styleId = uComp[2];
    if (styleId > 1.5) {
      float lum = dot(alb * (0.35 + 0.75 * diff), vec3(0.3, 0.59, 0.11));
      col = vec3(step(0.42, lum + 0.12 * sin(gl_FragCoord.x * 1.4) * sin(gl_FragCoord.y * 1.4)));
    } else if (styleId > 0.5) {
      col = alb * (floor(diff * 3.0) / 3.0 * 0.75 + 0.35);
    } else {
      float spec = pow(max(dot(reflect(-ld, n), -rd), 0.0), 28.0) * (matId > 2.5 ? 0.65 : 0.16);
      col = alb * (0.34 + 0.80 * diff) + vec3(1.0, 0.94, 0.86) * spec;
      col = mix(col, sky, clamp((t - 6.0) / 10.0, 0.0, 0.72));
    }
  }
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PHS_WAVE_DIM,
    PHS_STATE_LEN,
    ENV_IDS,
    SPECIES_IDS,
    STYLE_IDS,
    COAT_PATTERNS,
    DEFAULT_SPECIES_SEEDS,
    normalizeSpeciesText,
    extractVisualFeaturesFromRgba,
    PhasorSpeciesBankZeroGC,
    emitCompositionalGlsl300,
    emitInteractionGlsl300,
    emitDragonFlightGlsl300,
    emitFastAnimalGlsl300
  };
}
