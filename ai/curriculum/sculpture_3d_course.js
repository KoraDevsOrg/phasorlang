'use strict';

// ============================================================================
// AI/CURRICULUM/SCULPTURE_3D_COURSE.JS — Curso de Escultura 3D y Multi-Vista
// Enseña a Kora los 6 principios reales de escultura tradicional y digital:
// armadura, bloqueo de masas, silueta 360°, invariante dorsal (no duplicar el
// rostro en la espalda), relieve secundario y pulido mate PBR.
// ============================================================================

const SCULPTURE_3D_LESSONS = [
  {
    id: 'sculp_01_armadura',
    category: 'escultura_3d',
    title: 'Escultura 3D · Lección 1: Armadura y Centro de Masa',
    keywords: ['escultura', 'armadura', 'esqueleto', 'centro de masa', 'torno', 'pedestal'],
    answer: 'Toda escultura 3D comienza sobre un pedestal giratorio (torno) definiendo la armadura interna, la altura total y el centro de masa para que la figura tenga equilibrio real antes de añadir volumen.'
  },
  {
    id: 'sculp_02_bloqueo',
    category: 'escultura_3d',
    title: 'Escultura 3D · Lección 2: Bloqueo de Masas Primarias',
    keywords: ['bloqueo', 'masas primarias', 'arcilla', 'volumen base', 'escultura'],
    answer: 'En el bloqueo de masas se esculpen primero los volúmenes grandes (cabeza, torso, extremidades o cuerpo de la fruta) sin detalles pequeños, asegurando proporciones armónicas en 3D.'
  },
  {
    id: 'sculp_03_silueta360',
    category: 'escultura_3d',
    title: 'Escultura 3D · Lección 3: Silueta 360° y Flood-Fill sin Huecos',
    keywords: ['silueta', '360', 'flood fill', 'recorte', 'desbaste', 'contorno 3d'],
    answer: 'El escultor gira la pieza 360° evaluando la silueta desde cada ángulo. Al partir de una imagen 2D, el Flood-Fill perimetral separa el fondo exterior sin perforar jamás zonas claras internas como el pecho blanco de un husky.'
  },
  {
    id: 'sculp_04_invariante_dorsal',
    category: 'escultura_3d',
    title: 'Escultura 3D · Lección 4: Invariante Dorsal (Cómo es el Objeto por Detrás)',
    keywords: ['por detras', 'espalda', 'dorso', 'nuca', 'multi vista', 'atlas dual', 'escultura'],
    answer: 'Invariante Dorsal de Escultura: nunca se duplica el rostro, los ojos ni la lengua en la espalda. Si se dispone de foto trasera se fusiona en el atlas dual (512x256); si solo hay vista frontal, se infiere la espalda continua desde el pelaje, cabello o textura perimetral.'
  },
  {
    id: 'sculp_05_relieve',
    category: 'escultura_3d',
    title: 'Escultura 3D · Lección 5: Relieve Secundario y Shape-from-Shading',
    keywords: ['relieve', 'shape from shading', 'sombras 3d', 'hocico', 'pliegues'],
    answer: 'Tras suavizar las masas primarias mediante difusión Laplaciana, el relieve secundario extrae micro-volúmenes (hocico, orejas, hojas, pliegues) a partir de las ondas de luz y sombra de la referencia.'
  },
  {
    id: 'sculp_06_pulido_pbr',
    category: 'escultura_3d',
    title: 'Escultura 3D · Lección 6: Pulido Mate Orgánico y Memorización',
    keywords: ['pulido', 'mate', 'organico', 'textura globo', 'memorizar escultura'],
    answer: 'El pulido final evita el efecto plástico/globo usando acabado mate orgánico con micro-poros, muestreo suave de profundidad y guardado del atlas dual Frente+Espalda antes del siguiente paso de articulación y vida.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SCULPTURE_3D_LESSONS };
}
