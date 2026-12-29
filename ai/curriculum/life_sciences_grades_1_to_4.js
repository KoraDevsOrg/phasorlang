'use strict';

// ============================================================================
// AI/CURRICULUM/LIFE_SCIENCES_GRADES_1_TO_4.JS — Ciencias de la Vida (G1-G4)
//   - Grado 1 (Básica): Célula, fotosíntesis, ecosistemas, cuerpo humano y método científico
//   - Grado 2 (Intermedia): ADN, genética de Mendel, evolución, microbios, inmunidad y geología
//   - Grado 3 (Bachillerato): Biología molecular, enzimas, ATP, neurociencia, CRISPR y clima
//   - Grado 4 (Universidad): Genómica, microbioma, astrobiología, biomimética y bioética
// ============================================================================

const LIFE_G1_META = {
  courseId: 'life_grade1_basic',
  title: 'Ciencias de la Vida Grado 1 — Célula, Ecosistemas y Cuerpo Humano',
  units: [
    'U1: Seres Vivos y La Célula',
    'U2: Fotosíntesis, Respiración y Ecosistemas',
    'U3: Cuerpo Humano y Salud Preventiva',
    'U4: Biodiversidad y Método Científico'
  ]
};

const LIFE_G1_LESSONS = [
  {
    id: 'bio1_u1_seres_vivos_reinos',
    category: 'vida_g1_celula',
    triggers: 'seres vivos caracteristicas vida homeostasis metabolismo reproduccion reinos dominios biologicos taxonomia',
    answer: 'Todos los seres vivos comparten organización celular, metabolismo (transforman energía), homeostasis (equilibrio interno), respuesta a estímulos, crecimiento, reproducción y evolución. La biología moderna los agrupa en 3 dominios: Bacteria, Archaea y Eukarya (plantas, animales, hongos y protistas).'
  },
  {
    id: 'bio1_u1_celula_organulos',
    category: 'vida_g1_celula',
    triggers: 'celula procariota eucariota nucleo mitocondria cloroplasto ribosoma membrana celular organulos biologia',
    answer: 'La célula es la unidad básica de la vida. Las procariotas (bacterias) carecen de núcleo definido; las eucariotas (animales, plantas, hongos) tienen núcleo con ADN y orgánulos especializados: mitocondrias (producen energía ATP), ribosomas (sintetizan proteínas), membrana plasmática y, en plantas, cloroplastos y pared celular.'
  },
  {
    id: 'bio1_u2_fotosintesis_respiracion',
    category: 'vida_g1_ecosistemas',
    triggers: 'fotosintesis clorofila respiracion celular glucosa oxigeno dioxido carbono energia plantas',
    answer: 'En la fotosíntesis, plantas y algas usan luz solar, agua y CO₂ para producir glucosa y liberar oxígeno: 6 CO₂ + 6 H₂O + luz → C₆H₁₂O₆ + 6 O₂. La respiración celular realiza el proceso complementario en las mitocondrias: oxida glucosa con O₂ para liberar energía útil (ATP), CO₂ y agua.'
  },
  {
    id: 'bio1_u2_ecosistemas_ciclos',
    category: 'vida_g1_ecosistemas',
    triggers: 'ecosistema cadena trofica productores consumidores descomponedores ciclo agua carbono nitrogeno ecologia',
    answer: 'En un ecosistema la energía fluye de productores (plantas) a consumidores y descomponedores (hongos y bacterias), mientras la materia se recicla continuamente en ciclos biogeoquímicos: el ciclo del agua (evaporación-condensación-precipitación), del carbono y del nitrógeno que fertiliza el suelo.'
  },
  {
    id: 'bio1_u3_sistemas_cuerpo_humano',
    category: 'vida_g1_anatomia',
    triggers: 'cuerpo humano sistema circulatorio corazon respiratorio pulmones digestivo anatomia basica',
    answer: 'El cuerpo humano integra sistemas coordinados: el circulatorio (corazón y vasos) transporta oxígeno, nutrientes y hormonas; el respiratorio (pulmones y alvéolos) intercambia O₂ y CO₂; el digestivo descompone alimentos en moléculas absorbibles; y el excretor (riñones) filtra desechos y regula el agua.'
  },
  {
    id: 'bio1_u3_nutricion_salud',
    category: 'vida_g1_salud',
    triggers: 'nutricion saludable carbohidratos proteinas grasas vitaminas hidratacion sueno salud preventiva',
    answer: 'Una salud preventiva sostenible combina macronutrientes balanceados (proteínas para tejidos, carbohidratos complejos para energía, grasas saludables para membranas y cerebro), micronutrientes (vitaminas y minerales), agua, actividad física regular y 7–9 horas de sueño reparador donde el cerebro consolida memoria.'
  },
  {
    id: 'bio1_u4_biodiversidad_conservacion',
    category: 'vida_g1_ecologia',
    triggers: 'biodiversidad especies extincion polinizadores bosques conservacion medio ambiente sostenibilidad',
    answer: 'La biodiversidad abarca diversidad genética, de especies y de ecosistemas. Cuanto más diverso es un ecosistema, mayor resiliencia tiene ante plagas o cambios climáticos. Conservar bosques, humedales, suelos vivos y polinizadores protege directamente el agua dulce, el aire limpio y los alimentos humanos.'
  },
  {
    id: 'bio1_u4_metodo_cientifico',
    category: 'vida_g1_metodo',
    triggers: 'metodo cientifico observacion hipotesis experimento control variables falsabilidad reproducibilidad ciencia',
    answer: 'El método científico avanza en ciclo abierto: observación rigurosa, formulación de hipótesis falsable, experimento controlado (variando una variable independiente y midiendo la dependiente frente a un grupo control), análisis honesto de datos y replicación independiente. La ciencia nunca se cierra: se corrige con evidencia.'
  }
];

const LIFE_G2_META = {
  courseId: 'life_grade2_genetics',
  title: 'Ciencias de la Vida Grado 2 — Genética, Evolución y Microbiología',
  units: [
    'U1: ADN, Genética de Mendel y División Celular',
    'U2: Evolución y Selección Natural',
    'U3: Microbiología, Inmunidad y Sistema Nervioso',
    'U4: Ciencias de la Tierra y Placas Tectónicas'
  ]
};

const LIFE_G2_LESSONS = [
  {
    id: 'bio2_u1_adn_arn_replicacion',
    category: 'vida_g2_genetica',
    triggers: 'adn arn doble helice nucleotidos adenina timina citosina guanina replicacion genes cromosomas',
    answer: 'El ADN es una doble hélice formada por nucleótidos con bases complementarias: Adenina con Timina (A–T) y Citosina con Guanina (C–G). En el ARN, la Timina se reemplaza por Uracilo (U). Un gen es un segmento de ADN que codifica instrucciones funcionales; los humanos poseemos 23 pares de cromosomas.'
  },
  {
    id: 'bio2_u1_mendel_herencia',
    category: 'vida_g2_genetica',
    triggers: 'leyes mendel herencia genetica alelo dominante recesivo genotipo fenotipo cuadro punnett',
    answer: 'Gregor Mendel descubrió que los rasgos se heredan en unidades discretas (alelos). El genotipo es la combinación genética (ej. Aa) y el fenotipo el rasgo observable. Por la Ley de Segregación cada gameto recibe un alelo de cada par; un alelo dominante se expresa incluso en heterocigosis, mientras el recesivo requiere dos copias.'
  },
  {
    id: 'bio2_u1_mitosis_meiosis',
    category: 'vida_g2_genetica',
    triggers: 'mitosis meiosis division celular celulas somaticas gametos variabilidad genetica entrecruzamiento',
    answer: 'La mitosis produce 2 células hijas genéticamente idénticas (diploides 2n) para crecimiento y reparación de tejidos. La meiosis realiza dos divisiones con entrecruzamiento genético para producir 4 gametos (óvulos o espermatozoides) haploides (n) únicos, generando la variabilidad hereditaria.'
  },
  {
    id: 'bio2_u2_evolucion_seleccion',
    category: 'vida_g2_evolucion',
    triggers: 'evolucion biologica darwin seleccion natural mutacion adaptacion especiacion fosiles ancestro comun',
    answer: 'La evolución es el cambio en la frecuencia de alelos de una población a lo largo de generaciones. Opera por variación heredable (mutaciones y recombinación), selección natural (los rasgos ventajosos en un entorno dejan más descendencia) y deriva genética, respaldada por fósiles, anatomía comparada y genómica.'
  },
  {
    id: 'bio2_u3_bacterias_virus_hongos',
    category: 'vida_g2_microbiologia',
    triggers: 'bacterias virus hongos diferencias antibioticos resistencia bacteriana vacunas microbiologia',
    answer: 'Las bacterias son células vivas independientes (muchas beneficiosas) tratables con antibióticos cuando causan infección; usar antibióticos sin necesidad genera bacterias resistentes. Los virus son cápsulas con ADN/ARN que necesitan infectar una célula huésped para replicarse: los antibióticos NO funcionan contra virus, pero las vacunas entrenan defensas preventivas.'
  },
  {
    id: 'bio2_u3_sistema_inmune',
    category: 'vida_g2_inmunidad',
    triggers: 'sistema inmunologico inmunidad innata adaptativa anticuerpos linfocitos vacunas memoria inmunologica',
    answer: 'El sistema inmune tiene dos líneas: la inmunidad innata (piel, mucosas, macrófagos, inflamación rápida) y la adaptativa (linfocitos B que fabrican anticuerpos específicos y linfocitos T que destruyen células infectadas). Tras vencer un patógeno o recibir una vacuna, las células de memoria responden mucho más rápido ante futuros encuentros.'
  },
  {
    id: 'bio2_u3_sistema_nervioso_neuronas',
    category: 'vida_g2_neuro',
    triggers: 'sistema nervioso neuronas axon dendritas sinapsis neurotransmisores potencial accion cerebro',
    answer: 'Las neuronas transmiten información mediante impulsos eléctricos (potenciales de acción a lo largo del axón) y señales químicas en la sinapsis (neurotransmisores como glutamato, GABA, dopamina y serotonina). El sistema nervioso central (cerebro y médula) integra percepción, movimiento, memoria y lenguaje.'
  },
  {
    id: 'bio2_u4_tectonica_geologia',
    category: 'vida_g2_tierra',
    triggers: 'placas tectonicas terremotos sismos volcanes deriva continental corteza manto nucleo geologia tierra',
    answer: 'La litosfera terrestre está fragmentada en placas tectónicas que flotan y se desplazan centímetros por año impulsadas por corrientes de convección en el manto. En sus bordes convergente, divergente y transformante se originan cordilleras, volcanes y terremotos; la atmósfera y el campo magnético protegen la vida superficial.'
  }
];

const LIFE_G3_META = {
  courseId: 'life_grade3_molecular',
  title: 'Ciencias de la Vida Grado 3 — Biología Molecular, Bioquímica y Fisiología',
  units: [
    'U1: Dogma Central, Enzimas y Bioquímica',
    'U2: Metabolismo Energético (ATP) y Homeostasis',
    'U3: Neuroplasticidad y Biotecnología CRISPR',
    'U4: Ecología de Poblaciones y Clima'
  ]
};

const LIFE_G3_LESSONS = [
  {
    id: 'bio3_u1_dogma_central_proteinas',
    category: 'vida_g3_molecular',
    triggers: 'dogma central biologia molecular transcripcion arnm traduccion ribosoma codones aminoacidos plegamiento proteinas',
    answer: 'El flujo de información genética va de ADN → (transcripción) → ARN mensajero → (traducción en ribosomas) → proteínas. Cada triplete de bases (codón) especifica uno de los 20 aminoácidos. La forma 3D que adopta una proteína al plegarse determina exactamente su función biológica.'
  },
  {
    id: 'bio3_u1_enzimas_biomoleculas',
    category: 'vida_g3_bioquimica',
    triggers: 'enzimas catalizadores biologicos energia activacion sitio activo biomoleculas lipidos carbohidratos acidos nucleicos',
    answer: 'Las enzimas son proteínas catalizadoras que aceleran reacciones bioquímicas millones de veces reduciendo la energía de activación sin consumirse. Su sitio activo se acopla con alta especificidad al sustrato y depende de temperatura y pH óptimos; junto a lípidos, carbohidratos y ácidos nucleicos forman la química vital.'
  },
  {
    id: 'bio3_u2_metabolismo_atp_krebs',
    category: 'vida_g3_bioquimica',
    triggers: 'metabolismo glucolisis ciclo krebs cadena transporte electrones atp respiracion aerobia anaerobia fermentacion',
    answer: 'El ATP (adenosín trifosfato) es la moneda energética universal de la célula. La respiración aerobia (glucólisis en citosol + ciclo de Krebs + fosforilación oxidativa en mitocondrias) obtiene ~30–32 moléculas de ATP por glucosa, frente a solo 2 ATP en fermentación anaerobia.'
  },
  {
    id: 'bio3_u2_homeostasis_endocrino',
    category: 'vida_g3_fisiologia',
    triggers: 'homeostasis retroalimentacion negativa sistema endocrino hormonas insulina glucagon glucosa tiroides estres cortisol',
    answer: 'La homeostasis mantiene estables temperatura, pH sanguíneo y glucosa mediante retroalimentación negativa: tras comer, el páncreas libera insulina para que las células absorban glucosa; en ayuno, libera glucagón para movilizar reservas. El sistema endocrino coordina crecimiento, metabolismo y respuesta al estrés.'
  },
  {
    id: 'bio3_u3_plasticidad_memoria',
    category: 'vida_g3_neuro',
    triggers: 'neuroplasticidad potenciacion largo plazo hipocampo memoria sinapsis aprendizaje cerebro adulto',
    answer: 'La neuroplasticidad es la capacidad del cerebro de fortalecer o reorganizar conexiones sinápticas durante toda la vida ("neuronas que se activan juntas se conectan juntas", regla de Hebb). El hipocampo consolida recuerdos recientes hacia la corteza durante el sueño profundo; aprender activamente crea nuevas rutas neurales.'
  },
  {
    id: 'bio3_u3_biotecnologia_crispr',
    category: 'vida_g3_biotecnologia',
    triggers: 'biotecnologia crispr cas9 crispr-cas9 biologia molecular edicion genetica pcr terapia genica ingenieria genetica adn recombinante',
    answer: 'La PCR amplifica fragmentos específicos de ADN en ciclos térmicos para diagnóstico e investigación. CRISPR-Cas9, descubierto como defensa bacteriana contra virus, usa un ARN guía para localizar y editar secuencias concretas de ADN con alta precisión, abriendo terapias contra enfermedades hereditarias graves.'
  },
  {
    id: 'bio3_u4_ecologia_poblaciones',
    category: 'vida_g3_ecologia',
    triggers: 'ecologia poblaciones crecimiento logistico capacidad carga depredador presa lotka volterra simbiosis mutualismo',
    answer: 'Las poblaciones naturales no crecen exponencialmente para siempre: siguen una curva logística limitada por la capacidad de carga K del ecosistema (agua, alimento, espacio). Las interacciones incluyen mutualismo (ambas especies ganan), comensalismo, parasitismo y ciclos depredador-presa (Lotka-Volterra).'
  },
  {
    id: 'bio3_u4_clima_balance_radiativo',
    category: 'vida_g3_clima',
    triggers: 'cambio climatico efecto invernadero balance radiativo co2 metano acidificacion oceanos energia limpia',
    answer: 'El efecto invernadero natural mantiene la Tierra habitable (~15 °C en vez de −18 °C), pero el exceso de CO₂ y metano retiene más radiación infrarroja saliente, elevando la temperatura global y acidificando los océanos. Reducir emisiones y diseñar software energéticamente eficiente (Green Computing) mitiga este impacto.'
  }
];

const LIFE_G4_META = {
  courseId: 'life_grade4_systems',
  title: 'Ciencias de la Vida Grado 4 — Biología de Sistemas, Astrobiología y Bioética',
  units: [
    'U1: Genómica, Microbioma y Medicina de Precisión',
    'U2: Astrobiología y Origen de la Vida',
    'U3: Biomimética y Neurobiología Computacional',
    'U4: Sostenibilidad Planetaria y Bioética'
  ]
};

const LIFE_G4_LESSONS = [
  {
    id: 'bio4_u1_genomica_bioinformatica',
    category: 'vida_g4_sistemas',
    triggers: 'genomica secuenciacion adn bioinformatica transcriptomica proteomica biologia sistemas',
    answer: 'La genómica secuencia y analiza genomas completos (~3,000 millones de pares de bases en humanos), la transcriptómica mide qué genes están activos en cada tejido y la proteómica estudia el conjunto de proteínas. La bioinformática usa algoritmos de alineación y modelos computacionales para convertir esos datos en conocimiento médico.'
  },
  {
    id: 'bio4_u1_microbioma_simbiosis',
    category: 'vida_g4_sistemas',
    triggers: 'microbioma humano flora intestinal eje intestino cerebro simbiosis bacterias beneficas salud',
    answer: 'El cuerpo humano alberga billones de microorganismos (microbioma intestinal, cutáneo y oral) que sintetizan vitaminas (como K y B12), entrenan el sistema inmune, protegen frente a patógenos y se comunican con el sistema nervioso mediante el eje intestino-cerebro.'
  },
  {
    id: 'bio4_u1_inmunoterapia_precision',
    category: 'vida_g4_medicina',
    triggers: 'inmunoterapia medicina precision cancer anticuerpos monoclonales car-t terapias personalizadas',
    answer: 'La medicina de precisión adapta prevención y tratamiento al perfil genético y molecular de cada paciente. La inmunoterapia (inhibidores de puntos de control y células CAR-T) entrena al propio sistema inmune para reconocer y eliminar células tumorales con mayor selectividad que los tratamientos indiscriminados.'
  },
  {
    id: 'bio4_u2_origen_vida_astrobiologia',
    category: 'vida_g4_astrobiologia',
    triggers: 'origen de la vida abiogenesis fuentes hidrotermales extremofilos astrobiologia zona habitable exoplanetas biofirmas',
    answer: 'La astrobiología investiga cómo surgió la vida en la Tierra (hipótesis del mundo de ARN y fuentes hidrotermales alcalinas) y busca vida más allá. Los extremófilos prueban que la vida resiste presiones, acidez o temperaturas extremas; en exoplanetas se buscan agua líquida y biofirmas atmosféricas en desequilibrio químico.'
  },
  {
    id: 'bio4_u3_biologia_sintetica_biomimetica',
    category: 'vida_g4_biomimetica',
    triggers: 'biologia sintetica biomimetica ingenieria inspirada naturaleza fotosintesis artificial materiales biodegradables',
    answer: 'La biomimética traslada soluciones optimizadas por millones de años de evolución a la ingeniería (ej. aerodinámica de aves en trenes, captura de agua en escarabajos del desierto, materiales autoreparables). La biología sintética diseña circuitos genéticos para producir medicamentos, enzimas recicladoras y biopolímeros limpios.'
  },
  {
    id: 'bio4_u3_neurobiologia_vs_ia',
    category: 'vida_g4_neurocomp',
    triggers: 'neurobiologia computacional cerebro humano consumo 20 watts eficiencia energetica ia neuromorfica phasor',
    answer: 'El cerebro humano realiza razonamiento multimodal, lenguaje y control motor consumiendo apenas ~20 Watts gracias a procesamiento disperso dirigido por eventos (spikes) y memoria local sin mover datos innecesariamente. Inspirarse en esa eficiencia guía a PhasorLang: computación dispersa, Zero-GC y modo ecológico de baja energía.'
  },
  {
    id: 'bio4_u4_sostenibilidad_economia_circular',
    category: 'vida_g4_sostenibilidad',
    triggers: 'sostenibilidad planetaria economia circular limites planetarios huella carbono energia renovable ecologia industrial',
    answer: 'La economía circular imita a los ecosistemas naturales donde no existe basura: todo subproducto vuelve a ser nutriente técnico o biológico mediante diseño modular, reparación, reutilización y energía renovable, respetando los límites planetarios de agua, clima y biodiversidad.'
  },
  {
    id: 'bio4_u4_bioetica_dignidad',
    category: 'vida_g4_bioetica',
    triggers: 'bioetica dignidad humana consentimiento informado beneficencia no maleficencia justicia ciencia responsable',
    answer: 'La bioética se apoya en 4 principios clásicos: autonomía (consentimiento libre e informado), beneficencia (buscar el bien real), no maleficencia (no causar daño evitable) y justicia (acceso equitativo). Ciencia y tecnología tienen sentido pleno cuando sirven a la vida, la verdad y la dignidad humana.'
  }
];

const ALL_LIFE_SCIENCES_LESSONS = [
  ...LIFE_G1_LESSONS,
  ...LIFE_G2_LESSONS,
  ...LIFE_G3_LESSONS,
  ...LIFE_G4_LESSONS
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    LIFE_G1_META, LIFE_G1_LESSONS,
    LIFE_G2_META, LIFE_G2_LESSONS,
    LIFE_G3_META, LIFE_G3_LESSONS,
    LIFE_G4_META, LIFE_G4_LESSONS,
    ALL_LIFE_SCIENCES_LESSONS
  };
}
