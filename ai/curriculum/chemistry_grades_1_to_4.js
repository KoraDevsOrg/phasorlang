'use strict';

// ============================================================================
// AI/CURRICULUM/CHEMISTRY_GRADES_1_TO_4.JS
// Facultad de Química (Grados 1 a 4): Átomo, Cuántica (4s/3d), Enlaces,
// Estequiometría, Termoquímica, Orgánica y Bioquímica (ATP Sintasa).
// ============================================================================

const CHEMISTRY_LESSONS = [
  // ---- GRADO 1: MATERIA, ÁTOMO Y TABLA PERIÓDICA ----
  {
    id: 'chem1_u1_atomo_particulas',
    category: 'quimica',
    title: 'Química G1 · Estructura del Átomo (Protones, Neutrones y Electrones)',
    keywords: ['atomo', 'proton', 'neutron', 'electron', 'numero atomico', 'isotopo', 'quimica'],
    answer: 'El átomo posee un núcleo denso de protones (carga +) y neutrones (carga 0), rodeado por una nube de electrones (carga -). El número atómico Z define el elemento y los isótopos varían en su número de neutrones.'
  },
  {
    id: 'chem1_u2_tabla_periodica',
    category: 'quimica',
    title: 'Química G1 · Tabla Periódica, Grupos y Electronegatividad',
    keywords: ['tabla periodica', 'electronegatividad', 'metales', 'no metales', 'gases nobles', 'valencia'],
    answer: 'La tabla periódica ordena los elementos por número atómico Z y propiedades periódicas: los grupos comparten electrones de valencia; la electronegatividad crece hacia la derecha y arriba (el flúor es el más electronegativo).'
  },
  {
    id: 'chem1_u3_estados_materia',
    category: 'quimica',
    title: 'Química G1 · Estados de la Materia y Cambios de Fase',
    keywords: ['solido', 'liquido', 'gas', 'plasma', 'sublimacion', 'evaporacion', 'cambios de fase'],
    answer: 'La materia adopta estados sólido, líquido, gaseoso y plasma según la relación entre energía cinética térmica y fuerzas intermoleculares. Durante un cambio de fase, la temperatura permanece constante mientras se absorbe o libera calor latente.'
  },
  {
    id: 'chem1_u4_mezclas_compuestos',
    category: 'quimica',
    title: 'Química G1 · Sustancias Puras, Compuestos y Separación de Mezclas',
    keywords: ['mezcla', 'compuesto', 'destilacion', 'filtracion', 'cromatografia', 'homogenea', 'heterogenea'],
    answer: 'Un compuesto une elementos en proporción fija por enlaces químicos (ej. H2O), mientras una mezcla conserva las propiedades físicas de sus componentes y se separa por filtración, destilación o cromatografía.'
  },

  // ---- GRADO 2: QUÍMICA CUÁNTICA Y ENLACES ----
  {
    id: 'chem2_u1_orbitales_4s_3d',
    category: 'quimica',
    title: 'Química G2 · Configuración Electrónica y el Caso del Orbital 4s vs 3d',
    keywords: ['orbital 4s', '3d', 'aufbau', 'penetracion', 'apantallamiento', 'potasio', 'ioniza', 'quimica cuantica'],
    answer: 'En átomos neutros como el potasio, el orbital 4s se llena antes que el 3d porque tiene mayor penetración cerca del núcleo y menor apantallamiento (energía ligeramente menor). Sin embargo, al ionizar metales de transición, el 4s queda más externo y de mayor energía efectiva que el 3d ocupado, por lo que se ioniza primero.'
  },
  {
    id: 'chem2_u2_enlaces_quimicos',
    category: 'quimica',
    title: 'Química G2 · Enlace Iónico, Covalente Polar/Apolar y Metálico',
    keywords: ['enlace ionico', 'enlace covalente', 'enlace metalico', 'octeto', 'polaridad', 'puente de hidrogeno'],
    answer: 'El enlace iónico transfiere electrones entre metal y no metal (NaCl); el covalente comparte pares de electrones (H2O, CO2); el metálico forma un mar de electrones deslocalizados que explica la conductividad eléctrica.'
  },
  {
    id: 'chem2_u3_geometria_vsepr',
    category: 'quimica',
    title: 'Química G2 · Geometría Molecular (Teoría RPECV / VSEPR)',
    keywords: ['geometria molecular', 'vsepr', 'tetraedrica', 'lineal', 'angular', 'hibridacion'],
    answer: 'La teoría VSEPR predice la forma 3D de las moléculas minimizando la repulsión entre pares de electrones alrededor del átomo central: lineal (CO2, 180°), angular (H2O, 104.5°) y tetraédrica (CH4, 109.5°).'
  },
  {
    id: 'chem2_u4_gases_ideales',
    category: 'quimica',
    title: 'Química G2 · Ley de los Gases Ideales (PV = nRT)',
    keywords: ['gases ideales', 'pv = nrt', 'boyle', 'charles', 'presion', 'volumen', 'temperatura'],
    answer: 'La ecuación de estado de los gases ideales PV = nRT relaciona presión P, volumen V, moles n, constante R (8.314 J/mol·K) y temperatura absoluta T en Kelvin.'
  },

  // ---- GRADO 3: ESTEQUIOMETRÍA, ÁCIDOS-BASES Y TERMOQUÍMICA ----
  {
    id: 'chem3_u1_mol_estequiometria',
    category: 'quimica',
    title: 'Química G3 · El Mol, Número de Avogadro y Estequiometría',
    keywords: ['mol', 'avogadro', 'estequiometria', 'reactivo limitante', 'balanceo', 'masa molar'],
    answer: 'Un mol equivale a 6.022×10^23 partículas (número de Avogadro). La estequiometría aplica la conservación de la masa (Lavoisier) para calcular reactivo limitante y rendimiento exacto a partir de ecuaciones balanceadas.'
  },
  {
    id: 'chem3_u2_acidos_bases_ph',
    category: 'quimica',
    title: 'Química G3 · Ácidos, Bases, Escala de pH y Soluciones Buffer',
    keywords: ['acido', 'base', 'ph', 'bronsted', 'buffer', 'amortiguador', 'neutralizacion'],
    answer: 'Según Brønsted-Lowry, un ácido dona protones (H+) y una base los acepta. El pH = -log10[H+] va de 0 (ácido) a 14 (básico), siendo 7 neutro. Las soluciones buffer mantienen el pH estable (como en la sangre a 7.4).'
  },
  {
    id: 'chem3_u3_termoquimica_gibbs',
    category: 'quimica',
    title: 'Química G3 · Entalpía, Entropía y Energía Libre de Gibbs (ΔG = ΔH - TΔS)',
    keywords: ['entalpia', 'entropia', 'gibbs', 'exotermica', 'endotermica', 'espontanea', 'termoquimica'],
    answer: 'Una reacción es termodinámicamente espontánea cuando ΔG = ΔH - TΔS < 0, combinando el cambio de calor (entalpía ΔH) y el cambio de desorden (entropía ΔS) a temperatura T.'
  },
  {
    id: 'chem3_u4_redox_baterias',
    category: 'quimica',
    title: 'Química G3 · Reacciones Óxido-Reducción (Redox) y Baterías',
    keywords: ['redox', 'oxidacion', 'reduccion', 'bateria', 'litio', 'anodo', 'catodo', 'electroquimica'],
    answer: 'En una reacción redox, la especie que pierde electrones se oxida (en el ánodo) y la que gana electrones se reduce (en el cátodo). Este flujo controlado de electrones impulsa pilas y baterías de ion-litio.'
  },

  // ---- GRADO 4: QUÍMICA ORGÁNICA, BIOQUÍMICA Y QUÍMICA VERDE ----
  {
    id: 'chem4_u1_quimica_organica',
    category: 'quimica',
    title: 'Química G4 · Química del Carbono y Grupos Funcionales',
    keywords: ['quimica organica', 'carbono', 'alcohol', 'acido carboxilico', 'amina', 'ester', 'hidrocarburos'],
    answer: 'El carbono forma cuatro enlaces covalentes estables creando cadenas y anillos. Los grupos funcionales (hidroxilo -OH, carbonilo C=O, carboxilo -COOH, amino -NH2) determinan la reactividad de las moléculas orgánicas.'
  },
  {
    id: 'chem4_u2_fosforilacion_atp_sintasa',
    category: 'quimica',
    title: 'Química G4 · Fosforilación Oxidativa y Complejo V (ATP Sintasa)',
    keywords: ['fosforilacion oxidativa', 'complejo v', 'atp sintasa', 'gradiente de protones', 'quimiosmosis', 'rotacion'],
    answer: 'En la fosforilación oxidativa, la cadena de transporte de electrones genera un gradiente electroquímico de protones (H+) a través de la membrana mitocondrial interna. Al fluir de regreso por el complejo V (ATP sintasa), impulsan la rotación mecánica del rotor F0-F1 que fosforila ADP + Pi en ATP por quimiósmosis.'
  },
  {
    id: 'chem4_u3_cinetica_catalizadores',
    category: 'quimica',
    title: 'Química G4 · Cinética Química, Energía de Activación y Enzimas',
    keywords: ['cinetica', 'energia de activacion', 'catalizador', 'enzima', 'arrhenius', 'velocidad de reaccion'],
    answer: 'Los catalizadores y enzimas aceleran reacciones reduciendo la energía de activación (Ea) sin consumirse en el proceso ni alterar el equilibrio termodinámico final.'
  },
  {
    id: 'chem4_u4_quimica_verde',
    category: 'quimica',
    title: 'Química G4 · Química Verde, Materiales Biodegradables y Energía Limpia',
    keywords: ['quimica verde', 'biodegradable', 'hidrogeno verde', 'reciclaje', 'sostenible', 'catalisis'],
    answer: 'La química verde diseña procesos que minimizan residuos tóxicos, maximizan la economía atómica y utilizan materias primas renovables y baja energía, en sintonía con la computación eficiente.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CHEMISTRY_LESSONS };
}
