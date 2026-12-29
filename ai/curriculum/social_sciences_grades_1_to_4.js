'use strict';

// ============================================================================
// AI/CURRICULUM/SOCIAL_SCIENCES_GRADES_1_TO_4.JS
// Facultad de Ciencias Sociales (Grados 1 a 4): Historia, Geografía, Economía y Cívica
// ============================================================================

const SOCIAL_SCIENCES_LESSONS = [
  // ---- GRADO 1: HISTORIA ANTIGUA Y GEOGRAFÍA BASE ----
  {
    id: 'soc1_u1_civilizaciones_antiguas',
    category: 'ciencias_sociales',
    title: 'Sociales G1 · Civilizaciones Antiguas (Mesopotamia, Egipto, Grecia y Roma)',
    keywords: ['mesopotamia', 'egipto', 'grecia', 'roma', 'civilizaciones antiguas', 'escritura cuneiforme'],
    answer: 'Las primeras civilizaciones surgieron junto a grandes ríos (Tigris-Éufrates en Mesopotamia y Nilo en Egipto) gracias a la agricultura y la escritura. Grecia aportó la democracia y la filosofía; Roma aportó el derecho civil y la ingeniería.'
  },
  {
    id: 'soc1_u2_continentes_oceanos',
    category: 'ciencias_sociales',
    title: 'Sociales G1 · Continentes, Océanos y Coordenadas Geográficas',
    keywords: ['continentes', 'oceanos', 'latitud', 'longitud', 'ecuador', 'meridiano', 'geografia'],
    answer: 'La Tierra se divide en continentes (América, Europa, Asia, África, Oceanía y Antártida) y cinco océanos (Pacífico, Atlántico, Índico, Ártico y Antártico). La latitud mide la distancia al Ecuador y la longitud al meridiano de Greenwich.'
  },
  {
    id: 'soc1_u3_cuencas_hidrograficas',
    category: 'ciencias_sociales',
    title: 'Sociales G1 · Grandes Cuencas Hidrográficas (Amazonas, Río de la Plata y Nilo)',
    keywords: ['cuenca', 'rio de la plata', 'parana', 'uruguay', 'amazonas', 'nilo', 'rios', 'sudamerica'],
    answer: 'La cuenca del Río de la Plata en Sudamérica está formada principalmente por los ríos Paraná y Uruguay (junto al Paraguay). La cuenca del Amazonas es la más caudalosa del planeta y el Nilo es clave en el noreste de África.'
  },
  {
    id: 'soc1_u4_climas_biomas',
    category: 'ciencias_sociales',
    title: 'Sociales G1 · Climas, Pisos Térmicos y Sostenibilidad Ambiental',
    keywords: ['pisos termicos', 'clima', 'tropico', 'sostenibilidad', 'cambio climatico', 'geografia fisica'],
    answer: 'El clima depende de la latitud, altitud (pisos térmicos cálido, templado, frío, páramo y nieves), corrientes marinas y relieve. La geografía humana estudia cómo las sociedades habitan y protegen estos ecosistemas.'
  },
  {
    id: 'soc1_u5_edad_media_renacimiento',
    category: 'ciencias_sociales',
    title: 'Sociales G1 · Edad Media, Renacimiento e Imprenta',
    keywords: ['edad media', 'feudalismo', 'renacimiento', 'imprenta', 'gutenberg', 'humanismo'],
    answer: 'Tras el feudalismo medieval, el Renacimiento (siglos XV–XVI) impulsó el humanismo, el arte y el método científico; la imprenta de Gutenberg democratizó el conocimiento en toda Europa.'
  },

  // ---- GRADO 2: ILUSTRACIÓN, REVOLUCIONES E INDEPENDENCIAS ----
  {
    id: 'soc2_u1_ilustracion_montesquieu',
    category: 'ciencias_sociales',
    title: 'Sociales G2 · La Ilustración y la División de Poderes de Montesquieu',
    keywords: ['ilustracion', 'montesquieu', 'division de poderes', 'ejecutivo', 'legislativo', 'judicial'],
    answer: 'Montesquieu estableció la división de poderes del Estado en tres ramas independientes: Ejecutivo (gobierna y administra), Legislativo (crea leyes) y Judicial (imparte justicia), evitando el abuso del poder absoluto.'
  },
  {
    id: 'soc2_u2_revolucion_francesa',
    category: 'ciencias_sociales',
    title: 'Sociales G2 · Causas y Legado de la Revolución Francesa (1789)',
    keywords: ['revolucion francesa', '1789', 'bastilla', 'monarquia', 'burguesia', 'derechos del hombre', 'impuestos'],
    answer: 'La Revolución Francesa de 1789 estalló por una profunda crisis fiscal, altos impuestos sobre el Tercer Estado (campesinos y burguesía), hambre y el rechazo a la monarquía absolutista. Proclamó la Declaración de los Derechos del Hombre y del Ciudadano.'
  },
  {
    id: 'soc2_u3_revolucion_industrial',
    category: 'ciencias_sociales',
    title: 'Sociales G2 · Revolución Industrial y Transformación del Trabajo',
    keywords: ['revolucion industrial', 'maquina de vapor', 'fabricas', 'urbanizacion', 'ferrocarril'],
    answer: 'Iniciada en Gran Bretaña en el siglo XVIII con la máquina de vapor y la mecanización textil, la Revolución Industrial transformó la producción artesanal en industria moderna, acelerando la urbanización y la ciencia aplicada.'
  },
  {
    id: 'soc2_u4_independencias_latam',
    category: 'ciencias_sociales',
    title: 'Sociales G2 · Independencias de América Latina (Siglo XIX)',
    keywords: ['independencia', 'america latina', 'bolivar', 'san martin', 'republica', 'colonia'],
    answer: 'Inspiradas por la Ilustración y la crisis de la corona española, las campañas lideradas por figuras como Simón Bolívar y José de San Martín fundaron repúblicas independientes en América Latina a inicios del siglo XIX.'
  },
  {
    id: 'soc2_u5_siglo_xx_onu',
    category: 'ciencias_sociales',
    title: 'Sociales G2 · Siglo XX, Guerras Mundiales y Creación de la ONU',
    keywords: ['guerra mundial', 'onu', 'derechos humanos', 'guerra fria', 'siglo xx', '1945'],
    answer: 'Tras la Primera y Segunda Guerra Mundial (1914–1945), la comunidad internacional fundó la ONU en 1945 y adoptó la Declaración Universal de los Derechos Humanos en 1948 para promover la paz y la dignidad humana.'
  },

  // ---- GRADO 3: ECONOMÍA Y MACROECONOMÍA ----
  {
    id: 'soc3_u1_oferta_demanda',
    category: 'ciencias_sociales',
    title: 'Sociales G3 · Ley de Oferta, Demanda y Equilibrio de Mercado',
    keywords: ['oferta', 'demanda', 'precio de equilibrio', 'escasez', 'mercado', 'microeconomia'],
    answer: 'En microeconomía, el precio de equilibrio surge donde la cantidad ofrecida iguala la cantidad demandada. Si la demanda supera la oferta hay escasez y el precio tiende a subir; si hay exceso de oferta, tiende a bajar.'
  },
  {
    id: 'soc3_u2_inflacion_demanda_costos',
    category: 'ciencias_sociales',
    title: 'Sociales G3 · Inflación de Demanda vs Inflación de Costos',
    keywords: ['inflacion', 'inflacion de demanda', 'inflacion de costos', 'macroeconomia', 'precios', 'poder adquisitivo'],
    answer: 'La inflación de demanda ocurre cuando el gasto agregado supera la capacidad productiva de la economía; la inflación de costos ocurre cuando suben los insumos (energía, materias primas, salarios) y las empresas trasladan ese costo a los precios finales.'
  },
  {
    id: 'soc3_u3_pib_desarrollo',
    category: 'ciencias_sociales',
    title: 'Sociales G3 · PIB, Desarrollo Humano (IDH) y Productividad',
    keywords: ['pib', 'producto interno bruto', 'idh', 'desarrollo humano', 'productividad', 'crecimiento economico'],
    answer: 'El PIB mide el valor total de bienes y servicios producidos en un país durante un año, pero el bienestar real requiere indicadores más amplios como el Índice de Desarrollo Humano (IDH: salud, educación e ingreso).'
  },
  {
    id: 'soc3_u4_bancos_centrales',
    category: 'ciencias_sociales',
    title: 'Sociales G3 · Bancos Centrales, Política Monetaria y Tasas de Interés',
    keywords: ['banco central', 'politica monetaria', 'tasa de interes', 'dinero', 'credito'],
    answer: 'Un banco central controla la estabilidad de precios ajustando la tasa de interés y la liquidez: subir tasas enfría la inflación al encarecer el crédito; bajarlas estimula la inversión y el empleo.'
  },
  {
    id: 'soc3_u5_finanzas_personales',
    category: 'ciencias_sociales',
    title: 'Sociales G3 · Ahorro, Interés Compuesto y Finanzas Responsables',
    keywords: ['ahorro', 'interes compuesto', 'presupuesto', 'deuda', 'inversion', 'finanzas personales'],
    answer: 'Las finanzas saludables se basan en gastar menos de lo que se gana, evitar deudas de consumo costosas, mantener un fondo de emergencia y aprovechar el interés compuesto en inversiones productivas a largo plazo.'
  },

  // ---- GRADO 4: CÍVICA, DERECHO, SOCIOLOGÍA Y ÉTICA DIGITAL ----
  {
    id: 'soc4_u1_constitucion_estado',
    category: 'ciencias_sociales',
    title: 'Sociales G4 · Constitución Política y Estado Social de Derecho',
    keywords: ['constitucion', 'estado de derecho', 'leyes', 'garantias', 'ciudadania', 'civica'],
    answer: 'La Constitución es la norma suprema que garantiza derechos fundamentales, limita el poder público y establece las reglas democráticas bajo las cuales tanto ciudadanos como gobernantes están sujetos a la ley.'
  },
  {
    id: 'soc4_u2_democracia_participacion',
    category: 'ciencias_sociales',
    title: 'Sociales G4 · Democracia Participativa, Instituciones y Transparencia',
    keywords: ['democracia', 'voto', 'participacion', 'transparencia', 'rendicion de cuentas'],
    answer: 'Una democracia sólida combina elecciones libres, prensa independiente, rendición de cuentas, protección de minorías y participación ciudadana informada.'
  },
  {
    id: 'soc4_u3_comercio_globalizacion',
    category: 'ciencias_sociales',
    title: 'Sociales G4 · Comercio Internacional, Ventaja Comparativa y Globalización',
    keywords: ['globalizacion', 'comercio internacional', 'ventaja comparativa', 'exportacion', 'aranceles'],
    answer: 'La ventaja comparativa explica cómo los países ganan al especializarse en aquello que producen con menor costo de oportunidad e intercambiarlo, aunque exige políticas que protejan el empleo y el medio ambiente.'
  },
  {
    id: 'soc4_u4_sociologia_cultura',
    category: 'ciencias_sociales',
    title: 'Sociales G4 · Sociología, Cultura, Empatía y Cohesión Social',
    keywords: ['sociologia', 'cultura', 'empatia', 'comunidad', 'cohesion social', 'familia'],
    answer: 'La cohesión social nace de la confianza mutua, la familia, la educación y el respeto a la dignidad humana. Las sociedades prosperan más cuando cultivan cooperación y gratitud en lugar de envidia o polarización.'
  },
  {
    id: 'soc4_u5_etica_ia_privacidad',
    category: 'ciencias_sociales',
    title: 'Sociales G4 · Ética de la IA, Soberanía de Datos y Pensamiento Crítico',
    keywords: ['etica ia', 'privacidad', 'soberania de datos', 'desinformacion', 'algoritmos'],
    answer: 'La ética tecnológica exige transparencia, consentimiento explícito del usuario (Default-Deny), privacidad local de los datos y herramientas que amplifiquen la creatividad humana sin manipular ni engañar.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SOCIAL_SCIENCES_LESSONS };
}
