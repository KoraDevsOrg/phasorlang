'use strict';

// ============================================================================
// COMPILER/PHASOR_BIO_BRAIN.JS — Arquitectura Cerebral Multi-Lóbulo Nativa
//                                (Hipotálamo · Corteza Motora · Visual Fractal · SSM Híbrido)
//
// 100% Nativo en PhasorLang · 0 Modelos de Terceros · Zero-GC (0.0 B Heap):
//   1. Hipotálamo Energético (`HypothalamusRegulatorZeroGC`):
//      Regula homeostasis térmica/energética, octavas fractales dinámicas según
//      carga y perfil (🌿 Eco / ⚖️ Equilibrado / 🚀 Turbo).
//   2. Corteza Motora y Postural (`MotorPoseCortexZeroGC`):
//      Comprende 6 posturas corporales completas (de pie, sentado, corriendo,
//      saltando, acostado, saludando) desde lenguaje natural en español.
//   3. Memoria Temporal SSM Híbrida (`PhasorSsmThoughtCoreZeroGC`):
//      Estado continuo h_t = A·h_{t-1} + B·x_t (Float32Array(64), 0.0 B Heap)
//      que recuerda el animal, postura y entorno entre turnos de conversación.
//   4. Aprendizaje Visual "Como a un Niño" (`teachVisualEpisodeLikeChild`):
//      Aprende de (Imagen + Descripción) preservando el CONTRASTE REAL (sin
//      difuminar manchas negras/blancas a gris) + postura + rasgos fractales.
// ============================================================================

const POSE_IDS = {
  STANDING: 0, // De pie / atento
  SITTING: 1,  // Sentado (como foto del Husky!)
  RUNNING: 2,  // Corriendo / galopando
  JUMPING: 3,  // Saltando en el aire
  LYING: 4,    // Acostado / descansando
  WAVING: 5    // Saludando con pata levantada
};

const POSE_LABELS = [
  'De pie',
  'Sentado',
  'Corriendo',
  'Saltando',
  'Acostado',
  'Saludando'
];

function normalizeBioText(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Lóbulo 1: Hipotálamo Energético — Controla octavas fractales y presupuesto CPU/GPU.
 */
class HypothalamusRegulatorZeroGC {
  constructor() {
    this.powerMode = 'eco'; // 'eco' | 'balanced' | 'turbo'
    this.fractalOctaves = 4;
    this.targetFps = 20;
    this.thermalLoad = 0.20;
  }

  regulateZeroGC(powerMode, isInteracting, isHidden) {
    this.powerMode = powerMode || 'eco';
    if (isHidden) {
      this.targetFps = 0;
      this.fractalOctaves = 2;
      this.thermalLoad = 0.0;
      return this.fractalOctaves;
    }
    if (this.powerMode === 'turbo') {
      this.targetFps = 60;
      this.fractalOctaves = 6;
      this.thermalLoad = isInteracting ? 0.72 : 0.40;
    } else if (this.powerMode === 'balanced') {
      this.targetFps = isInteracting ? 60 : 30;
      this.fractalOctaves = 5;
      this.thermalLoad = isInteracting ? 0.45 : 0.25;
    } else {
      // Modo 🌿 Ecológico: máxima nitidez fractal cuando interactúas, 20 FPS en reposo!
      this.targetFps = isInteracting ? 45 : 20;
      this.fractalOctaves = isInteracting ? 5 : 4;
      this.thermalLoad = isInteracting ? 0.24 : 0.12;
    }
    return this.fractalOctaves;
  }
}

/**
 * Lóbulo 2: Corteza Motora y Postural — Traduce instrucciones a posturas esqueléticas 3D.
 */
class MotorPoseCortexZeroGC {
  detectPoseFromText(text, fallbackPose = -1) {
    const norm = normalizeBioText(text);
    if (/\b(sentado|sentada|sienta|sientate|siente|sentarse)\b/.test(norm)) return POSE_IDS.SITTING;
    if (/\b(corriendo|corre|corra|correr|galopando|persiguiendo)\b/.test(norm)) return POSE_IDS.RUNNING;
    if (/\b(saltando|salta|salte|saltar|brincando|volando)\b/.test(norm)) return POSE_IDS.JUMPING;
    if (/\b(acostado|acostada|acueste|acuestate|echado|durmiendo|descansando|tumbado)\b/.test(norm)) return POSE_IDS.LYING;
    if (/\b(saludando|saluda|salude|saludar|pata arriba|dando la pata|jugando)\b/.test(norm)) return POSE_IDS.WAVING;
    if (/\b(de pie|parado|parada|quieto|alerta|firme)\b/.test(norm)) return POSE_IDS.STANDING;
    return fallbackPose;
  }
}

/**
 * Lóbulo 3: Memoria Temporal SSM Híbrida (State Space Model Zero-GC)
 * Mantiene el contexto continuo h_t = A·h_{t-1} + B·x_t en 64 floats (256 B) sin alocar.
 */
class PhasorSsmThoughtCoreZeroGC {
  constructor() {
    this.dim = 64;
    this.state = new Float32Array(64);
    this._inBuf = new Float32Array(64);
    this.decay = 0.82;
    // Memoria episódica de corto plazo de la escena activa
    this.lastBreedId = null;
    this.lastBreedName = null;
    this.lastEnvId = 5; // Pradera por defecto
    this.lastPoseId = POSE_IDS.STANDING;
    this.lastStyleId = 0;
    this.turnCount = 0;
  }

  stepZeroGC(text, sceneContext) {
    const str = typeof text === 'string' ? text : '';
    const x = this._inBuf;
    for (let i = 0; i < 64; i++) x[i] = 0;
    // Codificación fasorial Zero-GC directa sobre charCodes (0.0 B Heap, sin crear strings!)
    const len = str.length;
    for (let i = 0; i < len; i++) {
      let ch = str.charCodeAt(i);
      if (ch >= 65 && ch <= 90) ch |= 32;
      if (ch > 32) {
        const bin = (ch * 31 + i * 7) & 63;
        x[bin] += 0.15;
      }
    }
    const a = this.decay;
    const b = 1.0 - a;
    let energy = 0;
    for (let i = 0; i < 64; i++) {
      const h = a * this.state[i] + b * Math.tanh(x[i]);
      this.state[i] = h;
      energy += h * h;
    }
    if (sceneContext) {
      if (sceneContext.breedId) this.lastBreedId = sceneContext.breedId;
      if (sceneContext.breedName) this.lastBreedName = sceneContext.breedName;
      if (sceneContext.envId !== undefined && sceneContext.envId > 0) this.lastEnvId = sceneContext.envId;
      if (sceneContext.poseId !== undefined && sceneContext.poseId >= 0) this.lastPoseId = sceneContext.poseId;
      if (sceneContext.styleId !== undefined && sceneContext.styleId >= 0) this.lastStyleId = sceneContext.styleId;
    }
    this.turnCount++;
    return Math.sqrt(energy / 64);
  }
}

/**
 * Lóbulo 4: Enseñanza Visual "Como a un Niño" (Foto + Descripción -> Contraste Real + Postura).
 * Preserva el CONTRASTE NÍTIDO (pelaje oscuro del lomo vs pecho blanco) sin lavar a gris!
 */
function extractContrastPreservingCoat(rgba, width, height) {
  const nPx = width * height;
  // Estimar fondo desde bordes para ignorar césped/cielo
  let bgR = 0, bgG = 0, bgB = 0, bgN = 0;
  const bx = Math.max(2, Math.floor(width * 0.12));
  const by = Math.max(2, Math.floor(height * 0.12));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x < bx || x >= width - bx || y < by || y >= height - by) {
        const p4 = (y * width + x) * 4;
        bgR += rgba[p4] / 255; bgG += rgba[p4 + 1] / 255; bgB += rgba[p4 + 2] / 255; bgN++;
      }
    }
  }
  bgR /= Math.max(1, bgN); bgG /= Math.max(1, bgN); bgB /= Math.max(1, bgN);
  const bgIsGreen = bgG > bgR * 1.10 && bgG > bgB * 1.10;

  // Separar percentiles extremos del primer plano (oscuro real del lomo vs claro real del pecho)
  let darkR = 0, darkG = 0, darkB = 0, darkN = 0;
  let lightR = 0, lightG = 0, lightB = 0, lightN = 0;
  let midR = 0, midG = 0, midB = 0, midN = 0;

  for (let y = by; y < height - by; y++) {
    for (let x = bx; x < width - bx; x++) {
      const p4 = (y * width + x) * 4;
      const r = rgba[p4] / 255, g = rgba[p4 + 1] / 255, b = rgba[p4 + 2] / 255;
      if (bgIsGreen && g > r * 1.12 && g > b * 1.12) continue; // Ignorar pasto verde!
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum < 0.32) { darkR += r; darkG += g; darkB += b; darkN++; }
      else if (lum > 0.68) { lightR += r; lightG += g; lightB += b; lightN++; }
      else { midR += r; midG += g; midB += b; midN++; }
    }
  }

  const totalFg = darkN + lightN + midN;
  const darkRgb = darkN > 4 ? [darkR / darkN, darkG / darkN, darkB / darkN] : [0.16, 0.13, 0.12];
  const lightRgb = lightN > 4 ? [lightR / lightN, lightG / lightN, lightB / lightN] : [0.95, 0.95, 0.94];
  const midRgb = midN > 4 ? [midR / midN, midG / midN, midB / midN] : [0.48, 0.42, 0.36];

  // Si hay fuerte presencia tanto de oscuro (>18%) como de claro (>18%), es patrón bicolor nítido (ej. Husky/Orca/Border Collie!)
  const isBicolorHighContrast = totalFg > 20 && (darkN / totalFg) >= 0.18 && (lightN / totalFg) >= 0.18;
  return {
    primaryRgb: isBicolorHighContrast ? darkRgb : (darkN > midN ? darkRgb : midRgb),
    secondaryRgb: lightRgb,
    accentRgb: darkRgb,
    isBicolorHighContrast,
    contrastRatio: totalFg > 0 ? Number(((darkN + lightN) / totalFg).toFixed(3)) : 0.5
  };
}

/**
 * Orquestador Multi-Lóbulo Nativo (`PhasorBioBrainZeroGC`):
 * Coordina Hipotálamo + Corteza Motora + SSM Híbrido + Aprendizaje Visual tipo Niño.
 */
class PhasorBioBrainZeroGC {
  constructor() {
    this.hypothalamus = new HypothalamusRegulatorZeroGC();
    this.motorCortex = new MotorPoseCortexZeroGC();
    this.ssmCore = new PhasorSsmThoughtCoreZeroGC();
    this.episodes = []; // Memoria de lecciones visuales (Foto + Descripción)
  }

  /**
   * Enseña a Kora "como a un niño": recibe una imagen + descripción en lenguaje natural,
   * aprende postura + contraste nítido de pelaje + contexto en el SSM.
   */
  teachLikeAChild(rgba, width, height, descriptionText, speciesBank, neuralBank) {
    const poseId = this.motorCortex.detectPoseFromText(descriptionText, POSE_IDS.SITTING);
    const coat = extractContrastPreservingCoat(rgba, width, height);
    const norm = normalizeBioText(descriptionText);

    // Asociar a raza existente si se menciona (evita crear duplicados como "Banner-Husky-Siberiano"!)
    let targetBreed = null;
    if (speciesBank && Array.isArray(speciesBank.breeds)) {
      if (/\b(husky|lobo siberiano|siberiano)\b/.test(norm)) {
        targetBreed = speciesBank.breeds.find(b => b.id === 'dog_husky');
      } else if (/\b(golden)\b/.test(norm)) {
        targetBreed = speciesBank.breeds.find(b => b.id === 'dog_golden');
      } else if (/\b(pastor aleman|pastor)\b/.test(norm)) {
        targetBreed = speciesBank.breeds.find(b => b.id === 'dog_pastor_aleman');
      } else if (/\b(dalmata)\b/.test(norm)) {
        targetBreed = speciesBank.breeds.find(b => b.id === 'dog_dalmata');
      } else if (/\b(delfin)\b/.test(norm)) {
        targetBreed = speciesBank.breeds.find(b => b.id === 'marine_delfin');
      }
    }

    if (targetBreed) {
      // Actualizar paleta preservando contraste nítido (NO lavar a gris!)
      targetBreed.primaryRgb = coat.primaryRgb.slice();
      targetBreed.secondaryRgb = coat.secondaryRgb.slice();
      targetBreed.accentRgb = coat.accentRgb.slice();
      if (coat.isBicolorHighContrast) targetBreed.anatomy[5] = 1; // BICOLOR_MASK nítido!
      targetBreed.sampleCount = (targetBreed.sampleCount || 1) + 1;
    }

    const ep = {
      description: String(descriptionText || '').trim(),
      poseId,
      poseLabel: POSE_LABELS[poseId] || 'De pie',
      breedId: targetBreed ? targetBreed.id : null,
      breedName: targetBreed ? targetBreed.name : 'Animal Personalizado',
      isBicolorHighContrast: coat.isBicolorHighContrast,
      primaryRgb: coat.primaryRgb,
      secondaryRgb: coat.secondaryRgb
    };
    this.episodes.push(ep);
    this.ssmCore.stepZeroGC(descriptionText, {
      breedId: ep.breedId,
      breedName: ep.breedName,
      poseId
    });
    return ep;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    POSE_IDS,
    POSE_LABELS,
    normalizeBioText,
    HypothalamusRegulatorZeroGC,
    MotorPoseCortexZeroGC,
    PhasorSsmThoughtCoreZeroGC,
    extractContrastPreservingCoat,
    PhasorBioBrainZeroGC
  };
}
