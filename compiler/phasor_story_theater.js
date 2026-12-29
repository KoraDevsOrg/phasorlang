'use strict';

// ============================================================================
// COMPILER/PHASOR_STORY_THEATER.JS — Teatro de Cuentos 3D en Tiempo Real
//                                    (Texto -> Escenas 3D + Personajes + Voz)
//
// Cuento clásico de guardería: "Los Tres Cerditos y el Lobo Feroz" (6 escenas)
// + Parser general de cuentos: cualquier cuento dividido en párrafos/oraciones
// se convierte automáticamente en una secuencia viva de escenas 3D Zero-Storage!
// ============================================================================

const PROP_IDS = {
  NONE: 0,
  STRAW_HOUSE: 1, // Casita de paja dorada
  WOOD_HOUSE: 2,  // Casita de madera
  BRICK_HOUSE: 3  // Casita fuerte de ladrillos con chimenea
};

const STORY_THREE_LITTLE_PIGS = {
  id: 'tres_cerditos',
  title: 'Los Tres Cerditos y el Lobo Feroz',
  characters: ['Cerdito', 'Lobo Gris'],
  scenes: [
    {
      index: 1,
      title: '1/6 · El comienzo en la pradera soleada',
      narration: 'Había una vez tres cerditos alegres que salieron a caminar por una pradera verde bajo un cielo azul soleado, saludando felices para construir sus propias casitas.',
      prompt: 'un cerdito saludando en la pradera verde',
      propId: PROP_IDS.NONE,
      weatherId: 0,
      sound: 'chirp',
      durationMs: 5200
    },
    {
      index: 2,
      title: '2/6 · La casita de paja',
      narration: 'El primer cerdito quiso terminar muy rápido y construyó una casita de paja dorada en medio de la pradera para ponerse a jugar enseguida.',
      prompt: 'un cerdito saltando en la pradera verde con casita de paja',
      propId: PROP_IDS.STRAW_HOUSE,
      weatherId: 0,
      sound: null,
      durationMs: 5200
    },
    {
      index: 3,
      title: '3/6 · Llega el lobo feroz y sopla',
      narration: 'De pronto aparecieron nubes grises y llegó el lobo feroz. El lobo sopló y sopló con todas sus fuerzas hacia el cerdito y la casita de paja.',
      prompt: 'el lobo gris sopla al cerdito en la pradera con nubes grises y casita de paja',
      propId: PROP_IDS.STRAW_HOUSE,
      weatherId: 1,
      sound: 'blow',
      durationMs: 5500
    },
    {
      index: 4,
      title: '4/6 · La casita de madera en el bosque',
      narration: 'El cerdito corrió a la casita de madera en el bosque, pero el lobo volvió a perseguirlo y sopló muy fuerte haciendo temblar las tablas.',
      prompt: 'el lobo gris sopla al cerdito en el bosque con casita de madera',
      propId: PROP_IDS.WOOD_HOUSE,
      weatherId: 1,
      sound: 'blow',
      durationMs: 5500
    },
    {
      index: 5,
      title: '5/6 · La casa fuerte de ladrillos bajo la lluvia',
      narration: 'Los cerditos se refugiaron en la casa de ladrillos. Aunque cayó la lluvia y el lobo feroz sopló y sopló, la casa de ladrillos no se movió ni un centímetro.',
      prompt: 'el lobo gris sopla al cerdito en la pradera con lluvia y casita de ladrillos',
      propId: PROP_IDS.BRICK_HOUSE,
      weatherId: 1,
      sound: 'blow',
      durationMs: 6000
    },
    {
      index: 6,
      title: '6/6 · Final feliz al atardecer',
      narration: 'El lobo se rindió y se marchó lejos del bosque. Al atardecer dorado, los tres cerditos celebraron saltando y saludando felices junto a su casa de ladrillos. Colorín colorado, este cuento se ha acabado.',
      prompt: 'un cerdito saludando en la pradera al atardecer con casita de ladrillos',
      propId: PROP_IDS.BRICK_HOUSE,
      weatherId: 0,
      sound: 'chirp',
      durationMs: 6000
    }
  ]
};

/**
 * Convierte cualquier cuento escrito por el usuario en escenas 3D secuenciales.
 */
function parseCustomStoryToScenes(storyText) {
  const parts = String(storyText || '')
    .split(/\n+|(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length >= 12);

  return parts.map((line, idx) => {
    const low = line.toLowerCase();
    let propId = PROP_IDS.NONE;
    if (/paja/.test(low)) propId = PROP_IDS.STRAW_HOUSE;
    else if (/madera|cabaña|cabana/.test(low)) propId = PROP_IDS.WOOD_HOUSE;
    else if (/ladrillo|casa/.test(low)) propId = PROP_IDS.BRICK_HOUSE;

    const weatherId = /(lluvia|tormenta|nubes grises|sopl[oó])/.test(low) ? 1 : (/(nieve|nevando)/.test(low) ? 2 : 0);
    const sound = /(ladr|lobo|sopl)/.test(low) ? 'bark' : (/(ruge|rugi|leon|león)/.test(low) ? 'roar' : (/(miau|gato)/.test(low) ? 'meow' : null));
    return {
      index: idx + 1,
      title: `${idx + 1}/${parts.length} · Escena del cuento`,
      narration: line,
      prompt: line,
      propId,
      weatherId,
      sound,
      durationMs: Math.min(7000, Math.max(3800, line.length * 48))
    };
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PROP_IDS,
    STORY_THREE_LITTLE_PIGS,
    parseCustomStoryToScenes
  };
}
