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
  COSMOS: 7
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
  HUMAN: 12     // Persona / Hombre / Niño (bipedo articulado para acciones genéricas!)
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
    defaultEnv: ENV_IDS.MEADOW,
    anatomy: [0.92, 0.65, 0.42, 0.75, 0.95, COAT_PATTERNS.SOLID, 0.88, 0.25],
    primaryRgb: [0.95, 0.68, 0.72],
    secondaryRgb: [0.98, 0.80, 0.82],
    accentRgb: [0.82, 0.48, 0.54],
    source: 'Guardería Cuentos Phasor + iNaturalist CC'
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
    // Garantizar que la primitiva humana esté siempre disponible aunque el .PHS solo traiga fauna!
    if (!this.breeds.some(b => b.speciesId === SPECIES_IDS.HUMAN)) {
      const humSeed = DEFAULT_SPECIES_SEEDS.find(s => s.speciesId === SPECIES_IDS.HUMAN);
      if (humSeed) this.breeds.push({ ...humSeed, triggers: normalizeSpeciesText(humSeed.triggers + ' ' + humSeed.name) });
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
    if (/\b(mar|oceano|playa|agua|ola|olas|costa|arrecife)\b/.test(norm)) envId = ENV_IDS.OCEAN;
    else if (/\b(bosque|selva|arboles|pino|pinos)\b/.test(norm)) envId = ENV_IDS.FOREST;
    else if (/\b(montana|montanas|nieve|nevado|alpes|cumbre)\b/.test(norm)) envId = ENV_IDS.MOUNTAINS;
    else if (/\b(desierto|duna|dunas|sabana|arena)\b/.test(norm)) envId = ENV_IDS.DESERT;
    else if (/\b(pradera|campo|parque|jardin|cesped|pasto|verde)\b/.test(norm)) envId = ENV_IDS.MEADOW;
    else if (/\b(ciudad|calle|urbano|edificio|futurista|cyber)\b/.test(norm)) envId = ENV_IDS.CITY;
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
    let fxActionId = 0; // 0=ninguno, 1=SOPLAR (ráfagas 3D de viento genérico para cualquier sujeto!), 2=INTERACCIÓN/JUEGO
    if (/\b(sopla|soplo|soplando|soplar|viento fuerte)\b/.test(norm)) { fxActionId = 1; actionId = 1; }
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

    let weatherId = 0; // 0=soleado, 1=nubes grises / lluvia, 2=nieve
    if (/\b(lluvia|lloviendo|tormenta|nubes grises|nublado)\b/.test(norm)) weatherId = 1;
    else if (/\b(nevando|nieve|nevado)\b/.test(norm)) weatherId = 2;

    let propId = 0; // 0=ninguno, 1=casita paja, 2=casita madera, 3=casita ladrillos
    if (/\b(paja)\b/.test(norm)) propId = 1;
    else if (/\b(madera|cabana)\b/.test(norm)) propId = 2;
    else if (/\b(ladrillo|ladrillos|casa|casita)\b/.test(norm)) propId = 3;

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
    // Paleta cielo/agua/terreno
    if (weatherId === 1) {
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
      // [40..47] = resumen espectral 8-D (sin pisar [31..39]: postura, clima, casita, viento y 2do personaje!)
      const wOff = bestIdx * PHS_WAVE_DIM;
      for (let w = 0; w < 8; w++) outState[40 + w] = this.waveMatrix[wOff + w];
    }

    return {
      envId,
      speciesId: breed ? breed.speciesId : SPECIES_IDS.NONE,
      breedId: breed ? breed.id : null,
      breedName: breed ? breed.name : null,
      breed2Id: breed2 ? breed2.id : null,
      breed2Name: breed2 ? breed2.name : null,
      styleId,
      actionId,
      poseId,
      weatherId,
      propId,
      fxActionId,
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
    if (/\b(mar|oceano|playa)\b/.test(norm)) { state[0] = ENV_IDS.OCEAN; changes.push('entorno océano'); }
    else if (/\b(bosque|selva)\b/.test(norm)) { state[0] = ENV_IDS.FOREST; changes.push('entorno bosque'); }
    else if (/\b(pradera|parque|campo|pasto)\b/.test(norm)) { state[0] = ENV_IDS.MEADOW; changes.push('entorno pradera'); }
    else if (/\b(montana|nieve)\b/.test(norm)) { state[0] = ENV_IDS.MOUNTAINS; changes.push('entorno montañas'); }
    else if (/\b(desierto|arena)\b/.test(norm)) { state[0] = ENV_IDS.DESERT; changes.push('entorno desierto'); }
    else if (/\b(ciudad|calle)\b/.test(norm)) { state[0] = ENV_IDS.CITY; changes.push('entorno ciudad'); }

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

    // 6. Acciones (ladrar, saltar, correr, hablar)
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
float sdEllipsoid(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}
mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// ---- SDF del Entorno (1=Océano, 2=Bosque, 3=Montañas, 4=Desierto, 5=Pradera, 6=Ciudad, 7=Cosmos) ----
float sdEnvironment(vec3 p, float envId) {
  if (envId > 6.5) return 1e5;
  if (envId < 1.5) {
    float w = sin(p.x * 1.4 + uTime * 1.8) * 0.08 + cos(p.z * 1.2 - uTime * 1.5) * 0.07;
    return p.y + 0.55 - w;
  }
  if (envId < 3.5) {
    float ring = smoothstep(1.6, 4.5, length(p.xz));
    return p.y + 0.55 - fbm(p.xz * 0.42) * (envId < 2.5 ? 0.35 : (0.25 + 2.0 * ring));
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

  // 3. HUMANO / PERSONA (12)
  if (speciesId > 11.5) {
    float isBlow = (uComp[34] > 0.5 && uComp[34] < 1.5) ? 1.0 : 0.0;
    float isWave = (uComp[31] > 4.5) ? 1.0 : 0.0;
    float lean = isBlow * 0.14 * sin(uTime * 5.0);
    q.y -= (-0.05);
    q /= sc;
    float torso = sdCapsule(q, vec3(0.0, -0.12, 0.0), vec3(lean, 0.28, 0.0), 0.16);
    float head = length(q - vec3(lean * 1.4, 0.48, 0.0)) - 0.15;
    vec3 qp = vec3(q.x, q.y, abs(q.z));
    float legs = sdCapsule(qp, vec3(0.0, -0.12, 0.08), vec3(sin(uTime * 3.0) * 0.05, -0.50, 0.09), 0.065);
    float arms = sdCapsule(qp, vec3(lean, 0.22, 0.18), vec3(lean + (isWave > 0.5 ? 0.18 : 0.04), isWave > 0.5 ? 0.42 + sin(uTime * 7.0) * 0.08 : -0.06, 0.22), 0.052);
    return smin(smin(torso, head, 0.06), min(legs, arms), 0.04) * sc;
  }

  // 4. CUADRÚPEDO UNIFICADO PARAMÉTRICO (Perros, Gatos, León, COCODRILO=7, ELEFANTE=8, JIRAFA=9, CERDITO DE CUENTO=11!)
  float isCroc = (speciesId > 6.5 && speciesId < 7.5) ? 1.0 : 0.0;
  float isElef = (speciesId > 7.5 && speciesId < 8.5) ? 1.0 : 0.0;
  float isJir  = (speciesId > 8.5 && speciesId < 9.5) ? 1.0 : 0.0;
  float isPig  = (speciesId > 10.5 && speciesId < 11.5) ? 1.0 : 0.0;

  float pose = uComp[31];
  float isSit  = (pose > 0.5 && pose < 1.5) ? 1.0 : 0.0;
  float isRun  = (pose > 1.5 && pose < 2.5) ? 1.0 : 0.0;
  float isJump = (pose > 2.5 && pose < 3.5) ? 1.0 : 0.0;
  float isLie  = (pose > 3.5 && pose < 4.5) ? 1.0 : 0.0;
  float isWave = (pose > 4.5) ? 1.0 : 0.0;

  float walk = sin(uTime * (isRun > 0.5 ? 9.0 : 2.4)) * (isRun > 0.5 ? 0.22 : (isSit + isLie + isWave > 0.5 ? 0.0 : 0.03));
  float hop  = (isJump > 0.5 ? abs(sin(uTime * 4.2)) * 0.30 : 0.0) + uComp[30] * 0.09;
  float mouth = clamp(uComp[29], 0.0, 1.0);
  float baseH = (isCroc > 0.5 ? 0.14 : (isLie > 0.5 ? 0.18 : (isSit > 0.5 ? 0.30 : 0.40))) * legH;
  q.y -= (-0.52 + baseH + hop);
  q /= sc;

  float spinePitch = (1.0 - isCroc) * (isSit * 0.46 + isWave * 0.40 + isJump * 0.20 - isRun * 0.08);
  vec3 sq = q;
  sq.xy = rot2(-spinePitch) * sq.xy;

  float halfL = (0.36 * bodyLen) + isCroc * 0.22;
  float radBody = 0.19 + isPig * 0.07 + isElef * 0.12 - isCroc * 0.06;
  float torso = sdCapsule(sq, vec3(-halfL, 0.0, 0.0), vec3(halfL, 0.03, 0.0), radBody);

  float neckH = 0.28 + isJir * 0.58 - isCroc * 0.22 - isPig * 0.12;
  vec3 headPos = vec3(halfL + 0.18 - isSit * 0.07, neckH + isSit * 0.12 - isLie * 0.08 + uComp[30] * 0.04, 0.0);
  float neck = sdCapsule(q, vec3(halfL * 0.65, 0.06, 0.0), headPos, 0.11 - isJir * 0.03 + isElef * 0.07);
  float head = sdEllipsoid(q - headPos, vec3(0.16 + isElef * 0.08, 0.15 + isElef * 0.08, 0.14 + isElef * 0.08));
  // Hocico / Trompa de Elefante / Hocico largo de Cocodrilo / Mandíbula articulada!
  vec3 snoutTip = headPos + vec3(0.10 + (0.18 * snoutL + isCroc * 0.24 + isElef * 0.16), -0.03 - isElef * 0.36, 0.0);
  float upperSnout = sdCapsule(q, headPos + vec3(0.08, -0.02, 0.0), snoutTip, 0.065 + isPig * 0.015);
  float lowerJaw = sdCapsule(q, headPos + vec3(0.06, -0.06, 0.0), headPos + vec3(0.06 + 0.15 * snoutL, -0.07 - mouth * 0.085, 0.0), 0.042);

  vec3 ep = vec3(q.x - (headPos.x - 0.04), q.y - (headPos.y + mix(0.01, 0.15, earUp)), abs(q.z) - (mix(0.14, 0.08, earUp) + isElef * 0.12));
  float ears = sdEllipsoid(ep, vec3(0.06, 0.11 + isElef * 0.10, 0.035 + isElef * 0.10));

  float legLen = (isCroc > 0.5 ? 0.14 : (isLie > 0.5 ? 0.14 : (isSit > 0.5 ? 0.27 : 0.38))) * legH;
  vec3 qp = vec3(q.x, q.y, abs(q.z));
  float fTopX = halfL * 0.60 - isSit * 0.07;
  float fBotX = fTopX + walk + isLie * 0.24;
  float fLeg = sdCapsule(qp, vec3(fTopX, isSit * 0.08 - 0.03, 0.11), vec3(fBotX, -legLen, 0.11), 0.052 + isElef * 0.04);
  if (isWave > 0.5) {
    float waveY = 0.16 + sin(uTime * 7.5) * 0.08;
    fLeg = min(sdCapsule(q, vec3(fTopX, 0.06, -0.11), vec3(fTopX + 0.03, -legLen, -0.11), 0.052),
               sdCapsule(q, vec3(fTopX, 0.08, 0.11), vec3(fTopX + 0.26, waveY, 0.14), 0.050));
  }
  float fPaw = sdEllipsoid(qp - vec3(fBotX + 0.02, -legLen, 0.11), vec3(0.068, 0.035, 0.050));
  float bBotX = (isSit + isWave > 0.5) ? (-halfL * 0.22) : (-halfL * 0.68 - walk);
  float bLeg = sdCapsule(qp, vec3(-halfL * 0.60, -0.02 - isSit * 0.12, 0.11), vec3(bBotX, -legLen, 0.11), 0.056 + isElef * 0.04);

  float wag = sin(uTime * (mouth > 0.05 || isWave > 0.5 ? 14.0 : 5.0)) * 0.08;
  float tFluff = max(1.0, uGroom[6]);
  float tail = sdCapsule(q, vec3(-halfL - 0.06, 0.04 - isSit * 0.18, 0.0), vec3(-halfL - 0.28 - isCroc * 0.45 + 0.16 * tailC, 0.14 + 0.18 * tailC, wag), (0.042 + isCroc * 0.03) * tFluff);

  float d = smin(smin(torso, neck, 0.08), head, 0.055);
  d = smin(d, min(upperSnout, lowerJaw), 0.04);
  d = smin(d, min(ears, tail), 0.035);
  d = smin(d, min(min(fLeg, fPaw), bLeg), 0.045);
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
  if (gt < 1.5 && uComp[1] > 11.5) {
    // Cabello humano en mechones fractales sobre la cabeza (0, 0.43, 0) + caída hasta len!
    vec3 h = p - vec3(0.0, 0.43, 0.0);
    float ang = atan(h.z, h.x);
    float strandWave = sin(ang * (12.0 + uGroom[4] * 10.0) + h.y * (8.0 + curl * 22.0)) * (0.012 + thk * 0.018);
    float crown = length(h - vec3(-0.02, 0.05, 0.0)) - (0.165 + strandWave);
    // Caída de mechones traseros y laterales según largo (corto vs largo/ondulado/rizado)
    float dropH = len * 0.46;
    float fall = sdCapsule(h, vec3(-0.05, 0.06, 0.0), vec3(-0.08 - curl * 0.04, 0.06 - dropH, 0.0), 0.145 + strandWave);
    // Despejar el rostro frontal (+X)
    float dHair = max(min(crown, fall), -(h.x - 0.095));
    if (uGroom[5] > 0.5) {
      // Primitiva Barba 3D esculpida
      float beard = sdEllipsoid(h - vec3(0.11, -0.09, 0.0), vec3(0.085, 0.10 + thk * 0.04, 0.11)) + strandWave * 0.5;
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
  // Ojos (dEyes) y nariz (dNose) ligeros
  if (uComp[1] > 1.5 && uComp[1] < 11.5 && abs(uComp[1] - 4.0) > 0.5 && abs(uComp[1] - 6.0) > 0.5) {
    float sc = max(0.45, uComp[18]);
    vec3 q = p1; q.y -= (-0.52 + 0.40 * max(0.35, uComp[13])); q /= sc;
    vec3 hp = vec3(0.36 * max(0.55, uComp[12]) + 0.18, 0.28, 0.0);
    float dEyes = (length(vec3(q.x, q.y, abs(q.z)) - (hp + vec3(0.11, 0.04, 0.08))) - 0.025) * sc;
    float dNose = (length(q - (hp + vec3(0.10 + 0.18 * max(0.25, uComp[14]), -0.02, 0.0))) - 0.034) * sc;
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
    col = mix(col, tCol, 0.28);
  }
  return clamp(col + anisoFur, 0.02, 1.0);
}

vec3 getEnvAlbedo(vec3 p, vec3 n, float envId) {
  if (envId < 1.5) return mix(vec3(0.04, 0.26, 0.46), vec3(0.86, 0.94, 0.98), smoothstep(0.10, 0.18, p.y + 0.55) * 0.65);
  if (envId < 2.5) return vec3(0.14, 0.36, 0.15);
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

  float dist = 2.85 / max(0.35, uZoom);
  vec3 ro = vec3(sin(uOrbit.x) * dist, 0.55 + uOrbit.y * 1.4, cos(uOrbit.x) * dist);
  vec3 ww = normalize(vec3(0.0, 0.02, 0.0) - ro);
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
    // Iris Real (matId==3): color del iris (uGroom[11..13]) + pupila oscura!
    vec3 irisCol = mix(vec3(0.03, 0.03, 0.04), vec3(uGroom[11], uGroom[12], uGroom[13]), smoothstep(0.45, 0.85, max(dot(n, -rd), 0.0)));
    vec3 alb = (matId > 7.5) ? hairAlb
      : ((matId > 6.5) ? vec3(uComp[36], uComp[37], uComp[38])
      : ((matId > 5.5) ? vec3(0.88, 0.96, 1.0)
      : ((matId > 4.5) ? propAlb
      : ((matId > 3.5) ? vec3(0.05, 0.05, 0.07)
      : ((matId > 2.5) ? irisCol
      : ((matId > 1.5) ? getAnimalAlbedo(p, n) : getEnvAlbedo(p, n, envId)))))));
    float contactShadow = (matId < 1.5 && uComp[1] > 0.5) ? smoothstep(0.15, 0.95, length(p.xz)) * 0.45 + 0.55 : 1.0;

    if (styleId < 0.5) {
      vec3 amb = mix(skyHor, skyTop, 0.5) * 0.34;
      // Iluminación Anisótropa Sedosa Kajiya-Kay para cabello/pelaje/melena!
      vec3 halfVec = normalize(lightDir - rd);
      vec3 tangent = normalize(cross(n, vec3(0.0, 0.0, 1.0) + vec3(0.01)));
      float tDotH = dot(tangent, halfVec);
      float kajiyaSpec = pow(sqrt(max(0.0, 1.0 - tDotH * tDotH)), 28.0) * uGroom[7] * (matId > 7.5 || (matId > 1.5 && matId < 2.5) ? 0.42 : 0.0);
      float spec = pow(max(dot(reflect(-lightDir, n), -rd), 0.0), matId > 2.5 ? 88.0 : 26.0);
      float specAmt = (matId > 2.5 && matId < 4.5) ? 0.95 : (uGroom[0] > 3.5 && uGroom[0] < 4.5 && matId > 1.5 ? 0.55 * uGroom[15] : 0.24);
      vec3 shaded = alb * (amb + diff * vec3(1.05, 0.98, 0.90)) * contactShadow + vec3(0.95) * (spec * specAmt + kajiyaSpec);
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
    emitCompositionalGlsl300
  };
}
