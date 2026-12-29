'use strict';

// ============================================================================
// AI/CURRICULUM/SPANISH_LITERATURE_UNIV.JS — Facultad de Español y Literatura
//   Prepara a Kora-Omnia para comprender gramática (Sujeto + Verbo + Objeto),
//   acciones genéricas aplicables a cualquier personaje, estructura narrativa
//   de cuentos, diálogos y figuras literarias.
// ============================================================================

const SPANISH_LIT_META = {
  courseId: 'spanish_grammar_literature',
  title: 'Español, Gramática de Acciones y Literatura Narrativa',
  units: [
    'U1: Sujeto, Verbo de Acción y Predicado (SVO)',
    'U2: Tiempos Verbales, Adjetivos y Adverbios',
    'U3: Estructura del Cuento y Personajes',
    'U4: Figuras Literarias y Narración Viva'
  ]
};

const SPANISH_LIT_LESSONS = [
  {
    id: 'esp_u1_sujeto_verbo_objeto',
    category: 'espanol_gramatica',
    triggers: 'sujeto verbo objeto predicado oracion simple gramatica espanol quien realiza accion',
    answer: 'Toda oración de acción en español se estructura en Sujeto (quién realiza la acción: "el lobo", "el hombre", "la niña"), Verbo (la acción genérica: "sopla", "corre", "saluda") y Objeto o Complemento (sobre quién o dónde recae: "la casita de paja", "al cerdito"). Separar sujeto y verbo permite aplicar cualquier acción a cualquier personaje.'
  },
  {
    id: 'esp_u1_verbos_accion_genericos',
    category: 'espanol_gramatica',
    triggers: 'verbos accion genericos soplar correr saltar saludar perseguir jugar conjugacion espanol',
    answer: 'Los verbos de acción describen comportamientos transferibles a cualquier sujeto: "soplar" siempre implica exhalar aire dirigido hacia un objetivo (ya sea el lobo, un hombre o un dragón); "perseguir" implica movimiento coordinado de dos sujetos; "saludar" implica gesto afectuoso hacia otro personaje.'
  },
  {
    id: 'esp_u1_articulos_concordancia',
    category: 'espanol_gramatica',
    triggers: 'articulos genero numero concordancia sustantivo adjetivo el la los las un una',
    answer: 'En español, el artículo, el sustantivo y el adjetivo concuerdan en género (masculino/femenino) y número (singular/plural): "el cerdito rosado", "las nubes grises", "los tres cerditos". La concordancia da claridad inmediata sobre cuántos personajes participan en una escena.'
  },
  {
    id: 'esp_u2_tiempos_verbales',
    category: 'espanol_gramatica',
    triggers: 'tiempos verbales pasado preterito imperfecto presente futuro narracion habia una vez',
    answer: 'En narrativa española, el pretérito imperfecto ("había una vez", "caminaba", "llovía") describe escenarios y atmósfera; el pretérito perfecto simple ("llegó", "sopló", "construyó") marca los eventos puntuales que hacen avanzar la acción; y el presente ("sopla", "salta") hace sentir la escena en vivo.'
  },
  {
    id: 'esp_u2_adjetivos_adverbios',
    category: 'espanol_gramatica',
    triggers: 'adjetivos calificativos adverbios modo lugar tiempo descripcion visual escena',
    answer: 'Los adjetivos califican cualidades visuales del sujeto u objeto ("feroz", "dorada", "fuerte", "gris"), mientras los adverbios modifican la intensidad o el modo del verbo ("sopló muy fuerte", "corrió rápidamente", "saltó alegremente"), guiando la velocidad y amplitud de la animación.'
  },
  {
    id: 'esp_u2_preposiciones_espacio',
    category: 'espanol_gramatica',
    triggers: 'preposiciones lugar espacio en sobre junto a detras delante hacia contra con',
    answer: 'Las preposiciones definen la geometría espacial entre objetos y personajes: "en" ubica dentro de un entorno ("en el bosque"), "junto a" coloca dos elementos lado a lado, "hacia" indica dirección del movimiento o del viento ("sopla hacia la casita"), y "con" une dos personajes en interacción.'
  },
  {
    id: 'esp_u3_estructura_cuento',
    category: 'espanol_literatura',
    triggers: 'estructura cuento inicio introduccion nudo conflicto climax desenlace final narrativa',
    answer: 'Un cuento clásico sigue una curva narrativa en 3 actos: Inicio (presenta personajes y mundo cotidiano), Nudo o Conflicto (surge un problema o antagonista que eleva la tensión en escenas progresivas) y Desenlace (resolución del conflicto, aprendizaje y cierre armonioso).'
  },
  {
    id: 'esp_u3_personajes_interaccion',
    category: 'espanol_literatura',
    triggers: 'protagonista antagonista personajes secundarios interaccion dialogo cuento literatura',
    answer: 'En literatura narrativa, los personajes cobran vida al interactuar entre sí: el protagonista persigue un objetivo (proteger su hogar), el antagonista genera oposición (el lobo sopla), y los diálogos y reacciones físicas (temblar, saltar, celebrar juntos) transmiten emoción sin necesidad de explicarlo todo.'
  },
  {
    id: 'esp_u3_fabula_moraleja',
    category: 'espanol_literatura',
    triggers: 'fabula moraleja cuentos infantiles clasicos tres cerditos caperucita esopo ensenanza',
    answer: 'Las fábulas y cuentos clásicos infantiles usan animales personificados para enseñar valores humanos universales de forma memorable: en "Los Tres Cerditos", la constancia y el trabajo bien hecho (casa de ladrillos) protegen a toda la familia frente a la adversidad.'
  },
  {
    id: 'esp_u4_figuras_literarias',
    category: 'espanol_literatura',
    triggers: 'figuras literarias metafora simil personificacion onomatopeya hiperbole poesia',
    answer: 'Las figuras literarias enriquecen la expresión: la personificación da cualidades humanas a animales o fuerzas ("el viento rugía"), el símil compara con "como" ("nubes grises como de lluvia"), la metáfora identifica directamente, y la onomatopeya imita sonidos reales ("¡guau!", "¡fuuu!").'
  },
  {
    id: 'esp_u4_ritmo_puntuacion',
    category: 'espanol_literatura',
    triggers: 'puntuacion coma punto exclamacion interrogacion ritmo lectura voz narrador',
    answer: 'Los signos de puntuación marcan la respiración y musicalidad de la narración: la coma da pausas breves, el punto separa escenas completas, los signos de exclamación (¡!) elevan la energía dramática, y las preguntas (¿?) invitan a la curiosidad del oyente.'
  },
  {
    id: 'esp_u4_narracion_escena_visual',
    category: 'espanol_literatura',
    triggers: 'guion visual escenas literatura texto a video director narrador describir historia',
    answer: 'Para transformar literatura en escenas visuales vivas, cada párrafo se analiza en 5 ejes: Quién actúa (Sujeto 1), con quién interactúa (Sujeto 2), qué verbo ejecuta (Acción genérica), dónde ocurre (Entorno + Utilería) y qué atmósfera emocional o climática acompaña la escena.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SPANISH_LIT_META, SPANISH_LIT_LESSONS };
}
