'use strict';

// ============================================================================
// AI/CURRICULUM/PHYSICS_GRADE4_MODERN.JS — Academia Kora-Física: GRADO 4
// Currículo Universitario de Física Moderna (7 Unidades, 16 Lecciones):
//   U1: Relatividad Especial (Lorentz, Dilatación Temporal, E = mc²)
//   U2: Cuántica Fundamental (Planck, Efecto Fotoeléctrico y De Broglie)
//   U3: Ecuación de Schrödinger, Incertidumbre de Heisenberg y Átomo de Bohr
//   U4: Ecuaciones de Maxwell, Ondas Electromagnéticas y Vector de Poynting
//   U5: Física Nuclear (Fisión, Fusión, Vida Media) y Modelo Estándar
//   U6: Física Estadística, Semiconductores y Superconductividad
//   U7: Cosmología Moderna (Hubble, CMB, Agujeros Negros y Fronteras Abiertas)
// ============================================================================

const PHYSICS_GRADE4_META = {
  gradeId: 'physics_grade_4',
  title: 'Física Grado 4 — Universidad y Física Moderna',
  units: [
    'G4-U1: Relatividad Especial (Lorentz y E = mc²)',
    'G4-U2: Cuántica (Planck, Fotoeléctrico y De Broglie)',
    'G4-U3: Schrödinger, Heisenberg y Átomo de Bohr',
    'G4-U4: Ecuaciones de Maxwell y Ondas EM',
    'G4-U5: Física Nuclear, Vida Media y Modelo Estándar',
    'G4-U6: Estadística, Semiconductores y Superconductividad',
    'G4-U7: Cosmología, Agujeros Negros y Fronteras Abiertas'
  ]
};

const PHYSICS_GRADE4_LESSONS = [
  // ---- UNIDAD 1: RELATIVIDAD ESPECIAL ----
  {
    id: 'phy4_u1_relatividad_lorentz',
    category: 'fisica_g4_u1',
    triggers: 'relatividad especial einstein factor de lorentz gamma dilatacion del tiempo contraccion de la longitud velocidad de la luz gemelos',
    answer: 'La Relatividad Especial (Einstein, 1905) parte de dos postulados: las leyes de la física son iguales en todo sistema inercial y la velocidad de la luz en el vacío es constante (c = 299,792,458 m/s). Su factor clave es γ = 1 / √(1 − v²/c²). Para un objeto moviéndose rápido, el tiempo se dilata (Δt = γ·Δt₀) y su longitud en la dirección del movimiento se contrae (L = L₀/γ). Los satélites GPS corrigen este efecto cada día para mantener precisión de metros.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy4_u1_emc2_relativista',
    category: 'fisica_g4_u1',
    triggers: 'equivalencia masa energia e mc2 energia en reposo momento relativista foton masa cero energia total',
    answer: 'La ecuación E₀ = m·c² muestra que la masa en reposo es una forma concentrada de energía (1 kg equivale a ≈ 8.988×10¹⁶ J). Para partículas en movimiento rige la relación completa E² = (p·c)² + (m·c²)². Así, un fotón tiene masa en reposo cero (m = 0), pero sí transporta energía y momento: E = p·c.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 2: CUÁNTICA FUNDAMENTAL ----
  {
    id: 'phy4_u2_planck_fotoelectrico',
    category: 'fisica_g4_u2',
    triggers: 'constante de planck cuanto foton efecto fotoelectrico funcion trabajo umbral frecuencia paneles solares',
    answer: 'Max Planck descubrió que la energía electromagnética se intercambia en paquetes discretos llamados cuantos: E = h·f = h·c/λ (con h = 6.626×10⁻³⁴ J·s). Einstein explicó con esto el efecto fotoeléctrico: un fotón arranca un electrón de un metal solo si supera la función trabajo φ, saliendo con energía cinética máxima K_max = h·f − φ. Esto demuestra la naturaleza corpuscular de la luz y es la base física de las celdas solares.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy4_u2_de_broglie',
    category: 'fisica_g4_u2',
    triggers: 'dualidad onda particula longitud de onda de broglie difraccion de electrones microscopio electronico materia onda',
    answer: 'Louis de Broglie propuso que toda materia tiene asociada una onda de longitud λ = h / p = h / (m·v). En objetos cotidianos λ es diminuta e imperceptible, pero en electrones es comparable a distancias atómicas y produce patrones reales de difracción e interferencia. Gracias a esto existen los microscopios electrónicos, capaces de resolver átomos individuales.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 3: SCHRÖDINGER, HEISENBERG Y BOHR ----
  {
    id: 'phy4_u3_heisenberg_schrodinger',
    category: 'fisica_g4_u3',
    triggers: 'principio de incertidumbre heisenberg ecuacion de schrodinger funcion de onda psi probabilidad efecto tunel cuantico',
    answer: 'En mecánica cuántica, el estado de una partícula se describe por la función de onda ψ(x,t) (Ecuación de Schrödinger), donde |ψ|² da la densidad de probabilidad de encontrarla. El Principio de Incertidumbre de Heisenberg (Δx·Δp ≥ ħ/2) es un límite fundamental de la naturaleza, no un fallo de medición. Además, el efecto túnel permite que partículas atraviesen barreras de energía clásicamente prohibidas (esencial en memorias flash y en la fusión solar).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy4_u3_bohr_hidrogeno',
    category: 'fisica_g4_u3',
    triggers: 'modelo de bohr niveles de energia atomo de hidrogeno espectro discreto salto cuantico electronvoltio ionizacion',
    answer: 'En el átomo de hidrógeno, los electrones solo pueden ocupar niveles cuantizados de energía E_n = −13.6 / n² eV (n = 1, 2, 3...). Al saltar de un nivel superior a uno inferior emiten un fotón con energía exacta ΔE = E_i − E_f = h·f, explicando las líneas espectrales únicas de cada elemento químico. La energía de ionización desde el estado base (n=1) es 13.6 eV.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 4: ECUACIONES DE MAXWELL ----
  {
    id: 'phy4_u4_maxwell',
    category: 'fisica_g4_u4',
    triggers: 'ecuaciones de maxwell ley de gauss ampere corriente de desplazamiento unificacion electromagnetica velocidad luz mu0 epsilon0',
    answer: 'Las 4 Ecuaciones de Maxwell unifican toda la electricidad y el magnetismo clásico: 1) Ley de Gauss eléctrica (las cargas generan campo E), 2) Ley de Gauss magnética (no existen monopolos magnéticos aislados), 3) Ley de Faraday (un B variable crea E) y 4) Ley de Ampère-Maxwell (corrientes y un E variable crean B). De ellas surge que la luz es una onda electromagnética cuya velocidad es c = 1 / √(μ₀·ε₀) ≈ 3×10⁸ m/s.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy4_u4_poynting_em',
    category: 'fisica_g4_u4',
    triggers: 'vector de poynting flujo de energia electromagnetica presion de radiacion polarizacion espectro radio rayos x gamma',
    answer: 'En una onda electromagnética los campos E y B oscilan perpendiculares entre sí y a la dirección de propagación. El Vector de Poynting S = (1/μ₀)·(E × B) indica la dirección y potencia por área (W/m²) que transporta la onda. Las ondas EM abarcan desde radio y microondas hasta luz visible, rayos X y rayos gamma, y ejercen presión de radiación real (base de las velas solares).',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 5: FÍSICA NUCLEAR Y PARTÍCULAS ----
  {
    id: 'phy4_u5_nuclear_fision_fusion',
    category: 'fisica_g4_u5',
    triggers: 'fisica nuclear fision fusion defecto de masa energia de enlace nucleo fuerte estrellas uranio hidrogeno helio',
    answer: 'Los protones y neutrones se mantienen unidos en el núcleo por la interacción nuclear fuerte. La masa de un núcleo es ligeramente menor que la suma de sus nucleones (defecto de masa Δm); esa diferencia es su energía de enlace ΔE = Δm·c². La fisión divide núcleos pesados (como uranio-235) y la fusión une núcleos ligeros (como hidrógeno en helio dentro del Sol), liberando millones de veces más energía por kg que las reacciones químicas.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy4_u5_decaimiento_vida_media',
    category: 'fisica_g4_u5',
    triggers: 'decaimiento radiactivo vida media semivida carbono 14 radiactividad alfa beta gamma ley exponencial datacion',
    answer: 'El decaimiento radiactivo es un proceso cuántico probabilístico regido por N(t) = N₀ · (1/2)^(t / t½), donde t½ es la vida media (tiempo para que decaiga la mitad de los núcleos). Emite radiación alfa (núcleos de helio), beta (electrones/positrones) o gamma (fotones de alta energía). El carbono-14 (t½ ≈ 5,730 años) permite datar restos orgánicos antiguos.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy4_u5_modelo_estandar',
    category: 'fisica_g4_u5',
    triggers: 'modelo estandar particulas elementales quarks leptones gluones bosones w z boson de higgs cern lhc',
    answer: 'El Modelo Estándar clasifica las partículas fundamentales verificadas en experimentos (como el LHC del CERN): fermiones de materia (6 quarks y 6 leptones como el electrón y los neutrinos) y bosones mediadores de fuerzas (fotón para el electromagnetismo, gluones para la fuerza fuerte, W y Z para la débil), además del bosón de Higgs, cuyo campo otorga masa a las partículas elementales. Aún no incluye la gravedad cuántica.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 6: ESTADÍSTICA Y ESTADO SÓLIDO ----
  {
    id: 'phy4_u6_boltzmann_estadistica',
    category: 'fisica_g4_u6',
    triggers: 'fisica estadistica boltzmann entropia microestados macroestados temperatura cinetica promedio constante kb',
    answer: 'La física estadística conecta el mundo microscópico de átomos con la termodinámica macroscópica. Ludwig Boltzmann demostró que la entropía mide el número de configuraciones microscópicas compatibles con un estado: S = k_B·ln(Ω) (con k_B = 1.38×10⁻²³ J/K). La probabilidad de ocupar un estado de energía E sigue el factor de Boltzmann e^(−E / (k_B·T)).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy4_u6_semiconductores_superconductores',
    category: 'fisica_g4_u6',
    triggers: 'semiconductor silicio banda prohibida transistor diodo superconductor resistencia cero efecto meissner pares de cooper',
    answer: 'En sólidos cristalinos los niveles atómicos forman bandas de energía: los conductores tienen bandas solapadas, los aislantes una brecha amplia y los semiconductores (como el silicio) una brecha estrecha controlable por dopaje, base de todos los transistores y chips. Los superconductores, por debajo de su temperatura crítica, presentan resistencia eléctrica exactamente cero y expulsan campos magnéticos (Efecto Meissner) gracias a pares de Cooper.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 7: COSMOLOGÍA Y FRONTERAS ABIERTAS ----
  {
    id: 'phy4_u7_hubble_cmb',
    category: 'fisica_g4_u7',
    triggers: 'ley de hubble expansion del universo radiacion cosmica de fondo cmb big bang edad del universo megaparsec',
    answer: 'Edwin Hubble observó que las galaxias lejanas se alejan con velocidad proporcional a su distancia: v = H₀·d (H₀ ≈ 70 km/s/Mpc), demostrando la expansión del espacio. La Radiación Cósmica de Fondo (CMB, a 2.725 K) es el eco térmico del universo temprano (~380,000 años tras el Big Bang), confirmando una edad cósmica cercana a 13,800 millones de años.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy4_u7_agujeros_negros',
    category: 'fisica_g4_u7',
    triggers: 'agujero negro horizonte de eventos radio de schwarzschild ondas gravitacionales ligo relatividad general curvatura',
    answer: 'Un agujero negro se forma cuando una masa M se comprime dentro de su Radio de Schwarzschild r_s = 2·G·M/c², creando un horizonte de eventos del cual ni la luz puede escapar. Las fusiones de agujeros negros generan ondas gravitacionales en el tejido del espacio-tiempo, detectadas directamente por LIGO desde 2015, confirmando una predicción centenaria de Einstein.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy4_u7_fronteras_abiertas',
    category: 'fisica_g4_u7',
    triggers: 'fronteras abiertas de la fisica gravedad cuantica teoria del todo materia oscura energia oscura problemas no resueltos ciencia viva',
    answer: 'La física moderna está lejos de estar terminada: aún no existe una teoría experimentalmente confirmada de gravedad cuántica que unifique la Relatividad General con la Mecánica Cuántica, ni conocemos la naturaleza microscópica exacta de la materia oscura (~27%) ni de la energía oscura (~68%), ni por qué hubo más materia que antimateria. Reconocer lo que aún no sabemos es el motor real de la ciencia viva.',
    confidenceTag: 'HIPOTESIS'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PHYSICS_GRADE4_META,
    PHYSICS_GRADE4_LESSONS
  };
}
