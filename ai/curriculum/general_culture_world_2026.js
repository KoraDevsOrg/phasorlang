'use strict';

// ============================================================================
// AI/CURRICULUM/GENERAL_CULTURE_WORLD_2026.JS
// Facultad de Cultura General Objetiva, Historia Universal y Geografía Actualizada
// 20 Lecciones verificadas y estructuradas para Kora-Brain v2 (512-D)
// ============================================================================

const GENERAL_CULTURE_LESSONS = [
  // ---- GEOGRAFÍA MUNDIAL ACTUALIZADA ----
  {
    id: 'cult_01_geografia_capitales_america',
    category: 'cultura_geografia',
    title: 'Geografía de América: Países, Capitales y Cordilleras',
    keywords: ['america', 'capitales', 'andes', 'bogota', 'ciudad de mexico', 'buenos aires', 'lima', 'washington', 'ottawa', 'brasilia'],
    answer: 'América se extiende desde el Ártico hasta la Patagonia, atravesada por las Montañas Rocosas al norte y la Cordillera de los Andes al sur (la cadena montañosa continental más larga del mundo, ~7.000 km). Capitales clave: Bogotá (Colombia), Ciudad de México (México), Lima (Perú), Buenos Aires (Argentina), Brasilia (Brasil), Santiago (Chile), Washington D. C. (EE. UU.) y Ottawa (Canadá).'
  },
  {
    id: 'cult_02_geografia_europa_asia_africa',
    category: 'cultura_geografia',
    title: 'Geografía de Europa, Asia, África y Oceanía',
    keywords: ['europa', 'asia', 'africa', 'oceania', 'himalaya', 'everest', 'sahara', 'tokio', 'paris', 'madrid', 'el cairo', 'canberra'],
    answer: 'Asia es el continente más extenso y poblado, hogar del Himalaya y el Monte Everest (8.848 m); África alberga el desierto del Sahara y el río Nilo; Europa destaca por los Alpes y el Danubio; Oceanía agrupa Australia (capital Canberra), Nueva Zelanda y las islas del Pacífico.'
  },
  {
    id: 'cult_03_canales_estrechos_mares',
    category: 'cultura_geografia',
    title: 'Canales Estratégicos, Estrechos y Mares del Mundo',
    keywords: ['canal de panama', 'canal de suez', 'estrecho de gibraltar', 'mar mediterraneo', 'mar caribe', 'mar rojo', 'comercio maritimo'],
    answer: 'El Canal de Panamá une el océano Atlántico (Mar Caribe) con el Pacífico mediante esclusas; el Canal de Suez conecta el Mar Mediterráneo con el Mar Rojo evitando rodear África; el Estrecho de Gibraltar separa Europa y África, y el Estrecho de Malaca es una arteria vital entre el Índico y el Pacífico.'
  },
  {
    id: 'cult_04_ecosistemas_biomas_planeta',
    category: 'cultura_geografia',
    title: 'Grandes Ecosistemas y Biomas de la Tierra',
    keywords: ['amazonas', 'gran barrera de coral', 'taiga', 'tundra', 'sabana', 'paramo', 'biomas', 'biodiversidad'],
    answer: 'La Tierra alberga biomas esenciales: la selva amazónica (mayor bosque tropical y regulador climático), los páramos andinos (fábricas de agua dulce), la sabana africana, la taiga boreal, la tundra ártica y la Gran Barrera de Coral en Australia.'
  },
  {
    id: 'cult_05_husos_horarios_estaciones',
    category: 'cultura_geografia',
    title: 'Husos Horarios, Meridianos y Estaciones del Año',
    keywords: ['husos horarios', 'utc', 'greenwich', 'estaciones', 'solsticio', 'equinoccio', 'inclinacion eje terrestre'],
    answer: 'La Tierra gira 360° en 24 horas (15° por hora), dividiéndose en 24 husos horarios respecto al meridiano de Greenwich (UTC). Las estaciones no se deben a la distancia al Sol, sino a la inclinación de 23.4° del eje terrestre; en el ecuador las estaciones son de lluvias y secas.'
  },

  // ---- HISTORIA UNIVERSAL OBJETIVA Y CONTEMPORÁNEA ----
  {
    id: 'cult_06_prehistoria_neolitico',
    category: 'cultura_historia',
    title: 'Prehistoria, Revolución Neolítica y Edad de los Metales',
    keywords: ['prehistoria', 'paleolitico', 'neolitico', 'agricultura', 'edad de bronce', 'edad de hierro', 'fuego'],
    answer: 'En el Paleolítico los humanos fueron cazadores-recolectores nómadas que dominaron el fuego y el arte rupestre. Hace ~10.000 años, la Revolución Neolítica introdujo la agricultura, la ganadería y las primeras aldeas sedentarias, dando paso luego a las edades del Cobre, Bronce y Hierro.'
  },
  {
    id: 'cult_07_ruta_seda_intercambio',
    category: 'cultura_historia',
    title: 'La Ruta de la Seda y el Intercambio Cultural Euroasiático',
    keywords: ['ruta de la seda', 'china', 'especias', 'papel', 'brujula', 'polvora', 'marco polo', 'comercio antiguo'],
    answer: 'La Ruta de la Seda conectó China, Asia Central, India, Persia y el Mediterráneo desde el siglo II a. C. Más allá de la seda y las especias, transmitió inventos decisivos como el papel, la imprenta, la brújula, el sistema decimal indo-arábigo y conocimientos médicos y astronómicos.'
  },
  {
    id: 'cult_08_intercambio_colombino',
    category: 'cultura_historia',
    title: 'Era de los Descubrimientos e Intercambio Colombino (1492)',
    keywords: ['1492', 'intercambio colombino', 'america europa', 'papa', 'maiz', 'tomate', 'cacao', 'cafe', 'trigo'],
    answer: 'A partir de 1492, el contacto entre América y Eurasia transformó la historia y la alimentación global (Intercambio Colombino): América aportó papa, maíz, tomate, cacao, yuca, frijol, aguacate y ají; Europa y Asia llevaron trigo, arroz, café, caña de azúcar, cítricos y ganado.'
  },
  {
    id: 'cult_09_independencias_america_latina',
    category: 'cultura_historia',
    title: 'Independencias de América Latina (Bolívar, San Martín, Hidalgo)',
    keywords: ['independencia', 'america latina', 'simon bolivar', 'jose de san martin', 'miguel hidalgo', 'gran colombia', 'boyaca'],
    answer: 'Entre 1808 y 1825, inspirados por la Ilustración y las crisis europeas, movimientos liderados por figuras como Simón Bolívar (Campaña Libertadora y Batalla de Boyacá 1819), José de San Martín (Cruce de los Andes), Miguel Hidalgo y José María Morelos consolidaron las repúblicas independientes latinoamericanas.'
  },
  {
    id: 'cult_10_revoluciones_industriales',
    category: 'cultura_historia',
    title: 'Las Cuatro Revoluciones Industriales (Vapor a Inteligencia Artificial)',
    keywords: ['revolucion industrial', 'maquina de vapor', 'electricidad', 'computacion', 'internet', 'industria 4.0', 'historia tecnologia'],
    answer: 'La 1ª Revolución Industrial (s. XVIII) mecanizó la producción con la máquina de vapor; la 2ª (s. XIX) introdujo electricidad, acero y producción en cadena; la 3ª (s. XX) trajo transistores, computación e Internet; y la 4ª integra IA, robótica, energías limpias y computación distribuida.'
  },
  {
    id: 'cult_11_carrera_espacial_actual',
    category: 'cultura_historia',
    title: 'Carrera Espacial y Exploración del Cosmos (Apolo 11 a James Webb y Artemis)',
    keywords: ['carrera espacial', 'apolo 11', 'neil armstrong', 'sputnik', 'estacion espacial', 'james webb', 'artemis', 'marte'],
    answer: 'La era espacial comenzó con el Sputnik 1 (1957) y Yuri Gagarin (1961), alcanzando la Luna con el Apolo 11 en 1969. En la era actual destacan la Estación Espacial Internacional, los rovers en Marte (Perseverance), el telescopio espacial James Webb observando el universo temprano y el programa Artemis.'
  },
  {
    id: 'cult_12_historia_computacion_internet',
    category: 'cultura_historia',
    title: 'Historia de la Computación, Internet y la Web Moderna',
    keywords: ['alan turing', 'ada lovelace', 'arpanet', 'tim berners lee', 'world wide web', 'historia computacion', 'transistor'],
    answer: 'Ada Lovelace escribió el primer algoritmo para máquina analítica (1843) y Alan Turing formalizó la computación moderna (1936). Tras el transistor (1947) y ARPANET (1969), Tim Berners-Lee creó la World Wide Web (1989), abriendo paso a la telefonía móvil, la nube y la IA local soberana.'
  },

  // ---- CULTURA GENERAL, ARTE, MÚSICA, DEPORTES Y SOCIEDAD ----
  {
    id: 'cult_13_maravillas_del_mundo',
    category: 'cultura_general',
    title: 'Las 7 Maravillas del Mundo Antiguo y Moderno',
    keywords: ['siete maravillas', 'machu picchu', 'chichen itza', 'coliseo', 'taj mahal', 'gran muralla', 'petra', 'cristo redentor', 'piramides de giza'],
    answer: 'De las 7 Maravillas del Mundo Antiguo solo perdura la Gran Pirámide de Giza en Egipto. Las 7 Maravillas del Mundo Moderno son: Machu Picchu (Perú), Chichén Itzá (México), el Coliseo de Roma (Italia), Petra (Jordania), el Taj Mahal (India), la Gran Muralla China y el Cristo Redentor (Brasil).'
  },
  {
    id: 'cult_14_historia_arte_corrientes',
    category: 'cultura_arte',
    title: 'Corrientes del Arte Universal (Renacimiento a Arte Contemporáneo)',
    keywords: ['arte', 'renacimiento', 'barroco', 'impresionismo', 'cubismo', 'surrealismo', 'da vinci', 'van gogh', 'picasso', 'frida kahlo'],
    answer: 'El Renacimiento (Da Vinci, Miguel Ángel) recuperó la perspectiva y la anatomía; el Barroco (Caravaggio, Velázquez) dominó el claroscuro; el Impresionismo (Monet, Renoir) capturó la luz al aire libre; el Postimpresionismo (Van Gogh), el Cubismo (Picasso) y el Surrealismo (Dalí, Frida Kahlo) rompieron las formas clásicas.'
  },
  {
    id: 'cult_15_musica_universal_ritmos',
    category: 'cultura_arte',
    title: 'Música Clásica y Géneros Musicales del Mundo',
    keywords: ['musica clasica', 'mozart', 'beethoven', 'bach', 'jazz', 'salsa', 'tango', 'flamenco', 'vallenato', 'cumbia', 'rock'],
    answer: 'La música refleja la identidad cultural: la tradición clásica europea (Bach, Mozart, Beethoven), el jazz y blues afroamericanos, el flamenco español, el tango rioplatense, la samba y bossa nova brasileñas, la cumbia y el vallenato colombianos, la salsa caribeña y la música tradicional asiática y africana.'
  },
  {
    id: 'cult_16_idiomas_patrimonio_unesco',
    category: 'cultura_general',
    title: 'Idiomas Más Hablados y Patrimonio Cultural de la Humanidad (UNESCO)',
    keywords: ['idiomas mas hablados', 'espanol', 'mandarin', 'ingles', 'hindi', 'arabe', 'unesco', 'patrimonio cultural'],
    answer: 'En el mundo se hablan más de 7.000 idiomas; entre los más hablados están el inglés, chino mandarín, hindi, español (más de 500 millones de hablantes nativos), francés y árabe. La UNESCO protege patrimonios materiales (ciudades históricas, parques) e inmateriales (música, oficios y gastronomías tradicionales).'
  },
  {
    id: 'cult_17_deportes_juegos_olimpicos',
    category: 'cultura_general',
    title: 'Juegos Olímpicos y Deportes Globales',
    keywords: ['juegos olimpicos', 'olimpiadas', 'futbol', 'atletismo', 'baloncesto', 'ciclismo', 'tenis', 'ajedrez'],
    answer: 'Los Juegos Olímpicos nacieron en la antigua Grecia (776 a. C.) y renacieron en Atenas en 1896 como símbolo de cooperación deportiva internacional. El fútbol es el deporte más practicado del planeta, junto al atletismo, baloncesto, tenis, ciclismo, natación y deportes mentales como el ajedrez.'
  },
  {
    id: 'cult_18_sistema_solar_astronomia',
    category: 'cultura_general',
    title: 'El Sistema Solar, Planetas y Fenómenos Astronómicos',
    keywords: ['sistema solar', 'planetas', 'mercurio', 'venus', 'marte', 'jupiter', 'saturno', 'urano', 'neptuno', 'eclipse', 'via lactea'],
    answer: 'El Sistema Solar orbita alrededor del Sol dentro de la galaxia Vía Láctea y tiene 8 planetas: cuatro rocosos (Mercurio, Venus, Tierra, Marte) y cuatro gigantes gaseosos/helados (Júpiter, Saturno con sus anillos, Urano y Neptuno). Un eclipse solar ocurre cuando la Luna se interpone entre el Sol y la Tierra.'
  },
  {
    id: 'cult_19_pensamiento_critico_fuentes',
    category: 'cultura_general',
    title: 'Objetividad, Alfabetización Mediática y Verificación de Fuentes',
    keywords: ['objetividad', 'pensamiento critico', 'verificar fuentes', 'noticias falsas', 'fake news', 'sesgo cognitivo', 'evidencia'],
    answer: 'La cultura general objetiva se apoya en fuentes primarias, contraste de datos independientes, distinción clara entre hechos verificables y opiniones, y conciencia de sesgos cognitivos (como el sesgo de confirmación). Verificar fecha, autoría y evidencia evita la desinformación.'
  },
  {
    id: 'cult_20_desafios_globales_siglo_xxi',
    category: 'cultura_general',
    title: 'Mundo Contemporáneo: Transición Energética, Salud y Conocimiento Abierto',
    keywords: ['mundo actual', 'transicion energetica', 'energias renovables', 'cambio climatico', 'ciencia abierta', 'siglo xxi', 'sostenibilidad'],
    answer: 'El siglo XXI está marcado por la transición hacia energías renovables (solar, eólica, almacenamiento), avances en medicina genómica y vacunas, conectividad global, urbanización y el reto ético de desarrollar inteligencia artificial eficiente, sostenible y respetuosa con la privacidad humana.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GENERAL_CULTURE_LESSONS };
}
