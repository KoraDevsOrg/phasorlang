'use strict';

// ============================================================================
// AI/CURRICULUM/PHYSICS_GRADE1_BASIC.JS — Academia Kora-Física: GRADO 1 (Básico)
// Currículo escolar estandarizado de Física Introductoria (7 Unidades, 24 Temas):
//   U1: Medición, SI y Escalares vs. Vectores
//   U2: Materia, Densidad, Estados y Flotabilidad
//   U3: Movimiento Básico (MRU, Velocidad, Aceleración y Caída Libre)
//   U4: Fuerzas, Masa vs. Peso, 3 Leyes de Newton y Fricción
//   U5: Trabajo, Potencia, Energía Cinética/Potencial y Máquinas Simples
//   U6: Calor vs. Temperatura, Luz y Sonido Básico
//   U7: Electricidad Elemental, Ley de Ohm y Magnetismo
// ============================================================================

const PHYSICS_GRADE1_META = {
  gradeId: 'physics_grade_1',
  title: 'Física Grado 1 — Curso Básico Escolar Estandarizado',
  units: [
    'U1: Medición y Sistema Internacional (SI)',
    'U2: La Materia, Densidad y Estados',
    'U3: Movimiento Básico (MRU y Caída Libre)',
    'U4: Fuerzas y las 3 Leyes de Newton',
    'U5: Trabajo, Energía y Máquinas Simples',
    'U6: Calor, Luz y Sonido',
    'U7: Electricidad y Magnetismo Básico'
  ]
};

const PHYSICS_GRADE1_LESSONS = [
  // ---- UNIDAD 1: MEDICIÓN Y SISTEMA INTERNACIONAL ----
  {
    id: 'phy1_u1_que_es_fisica',
    category: 'fisica_g1_u1',
    triggers: 'que es la fisica estudia fisica ramas fisica basica grado 1 curso fisica',
    answer: 'La física es la ciencia natural que estudia la materia, la energía, el espacio, el tiempo y las interacciones entre ellos. En el Grado 1 básico estudiamos: medición (SI), materia y densidad, movimiento (MRU), fuerzas y leyes de Newton, energía y máquinas simples, calor, luz, sonido, electricidad y magnetismo.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u1_sistema_internacional',
    category: 'fisica_g1_u1',
    triggers: 'sistema internacional unidades si magnitudes fundamentales metro kilogramo segundo kelvin ampere',
    answer: 'El Sistema Internacional de Unidades (SI) estandariza las mediciones científicas en todo el mundo. Sus magnitudes básicas más usadas en física escolar son: Longitud en metros (m), Masa en kilogramos (kg), Tiempo en segundos (s), Temperatura en kelvin (K) y Corriente eléctrica en amperios (A).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u1_escalar_vector',
    category: 'fisica_g1_u1',
    triggers: 'magnitud escalar vectorial diferencia escalares vectores direccion sentido modulo',
    answer: 'Una magnitud escalar queda totalmente definida con un número y su unidad (por ejemplo: 5 kg de masa, 20 °C de temperatura o 10 segundos). Una magnitud vectorial necesita además dirección y sentido (por ejemplo: una fuerza de 30 N hacia el norte o una velocidad de 15 m/s hacia la derecha).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u1_conversiones',
    category: 'fisica_g1_u1',
    triggers: 'convertir unidades conversion km h a m s metros kilometros horas segundos celsius kelvin',
    answer: 'Conversiones esenciales de Física Grado 1: 1 km = 1000 m, 1 h = 3600 s, 1 kg = 1000 g. Para pasar de km/h a m/s divides entre 3.6 (ej. 36 km/h = 10 m/s); para pasar de m/s a km/h multiplicas por 3.6. Para pasar de °C a Kelvin sumas 273.15 (K = °C + 273.15). ¡También puedes pedirme que convierta cualquier valor numérico!',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 2: LA MATERIA, DENSIDAD Y ESTADOS ----
  {
    id: 'phy1_u2_densidad',
    category: 'fisica_g1_u2',
    triggers: 'densidad formula masa volumen flota flotabilidad principio arquimedes empuje agua hielo',
    answer: 'La densidad (ρ) mide cuánta masa hay contenida en un volumen dado: ρ = m / V (unidades: kg/m³ o g/cm³). El agua pura tiene una densidad de 1 g/cm³ (1000 kg/m³). Según el Principio de Arquímedes, un objeto flota cuando su densidad promedio es menor que la del fluido (como el hielo o un barco con aire en su casco), pues el empuje hacia arriba iguala su peso.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u2_estados_materia',
    category: 'fisica_g1_u2',
    triggers: 'estados de la materia solido liquido gas plasma cambios de estado fusion evaporacion condensacion sublimacion',
    answer: 'Los estados clásicos de la materia son: Sólido (forma y volumen fijos, partículas muy unidas), Líquido (volumen fijo pero adopta la forma del recipiente), Gas (sin forma ni volumen fijos, se expande) y Plasma (gas ionizado muy energético, como en las estrellas). Los cambios de estado son: fusión (sólido→líquido), solidificación (líquido→sólido), evaporación (líquido→gas), condensación (gas→líquido) y sublimación (sólido→gas directo).',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 3: MOVIMIENTO BÁSICO (CINEMÁTICA ELEMENTAL) ----
  {
    id: 'phy1_u3_distancia_desplazamiento',
    category: 'fisica_g1_u3',
    triggers: 'diferencia distancia desplazamiento trayectoria posicion marco de referencia movimiento',
    answer: 'La trayectoria es el camino real seguido por un objeto. La distancia (escalar) es la longitud total recorrida a lo largo de esa trayectoria. El desplazamiento (vector) es la línea recta desde el punto inicial hasta el punto final. Si das una vuelta completa a una pista de 400 m y vuelves al inicio, tu distancia es 400 m pero tu desplazamiento es 0 m.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u3_mru_velocidad',
    category: 'fisica_g1_u3',
    triggers: 'movimiento rectilineo uniforme mru rapidez velocidad formula distancia tiempo v d t',
    answer: 'En el Movimiento Rectilíneo Uniforme (MRU) un objeto avanza en línea recta con velocidad constante (sin acelerar). Sus fórmulas fundamentales son: velocidad v = d / t, distancia d = v · t y tiempo t = d / v. Recuerda que la rapidez es escalar (solo magnitud) y la velocidad es vectorial (incluye dirección).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u3_aceleracion_caida_libre',
    category: 'fisica_g1_u3',
    triggers: 'aceleracion formula caida libre gravedad tierra 9.81 m s2 galileo velocidad inicial final',
    answer: 'La aceleración mide qué tan rápido cambia la velocidad en el tiempo: a = (vf - vi) / t (en m/s²). En caída libre cerca de la superficie de la Tierra (sin resistencia del aire), todos los cuerpos caen con la misma aceleración gravitatoria g ≈ 9.81 m/s², independientemente de su masa, como demostró Galileo.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 4: FUERZAS Y LAS 3 LEYES DE NEWTON ----
  {
    id: 'phy1_u4_fuerza_masa_peso',
    category: 'fisica_g1_u4',
    triggers: 'que es fuerza newton diferencia masa y peso formula peso luna tierra gravedad dinamometro',
    answer: 'Una fuerza es una interacción capaz de cambiar el movimiento o deformar un cuerpo y se mide en Newtons (N). La masa (kg) es la cantidad de materia de un cuerpo y NO cambia en ningún lugar del universo. El peso (N) es la fuerza gravitatoria sobre esa masa: P = m · g. En la Tierra g ≈ 9.81 m/s² y en la Luna g ≈ 1.62 m/s², por eso en la Luna pesas ~6 veces menos pero conservas exactamente la misma masa.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u4_primera_ley_inercia',
    category: 'fisica_g1_u4',
    triggers: 'primera ley de newton inercia reposo movimiento constante fuerza neta cero cinturon seguridad',
    answer: 'Primera Ley de Newton (Ley de la Inercia): todo cuerpo permanece en reposo o en movimiento rectilíneo uniforme a menos que una fuerza externa neta actúe sobre él. La inercia es la resistencia a cambiar de estado de movimiento (por eso cuando un autobús frena de golpe, tu cuerpo tiende a seguir hacia adelante y el cinturón de seguridad te protege).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u4_segunda_ley_fma',
    category: 'fisica_g1_u4',
    triggers: 'segunda ley de newton formula f m a fuerza igual masa por aceleracion dinamica',
    answer: 'Segunda Ley de Newton (Ley Fundamental de la Dinámica): la aceleración de un cuerpo es directamente proporcional a la fuerza neta aplicada e inversamente proporcional a su masa: F = m · a (donde F está en Newtons, m en kg y a en m/s²). Empujar un carrito vacío lo acelera mucho más que empujar uno cargado con la misma fuerza.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u4_tercera_ley_accion_reaccion',
    category: 'fisica_g1_u4',
    triggers: 'tercera ley de newton accion y reaccion pares de fuerzas cohete caminar nadar',
    answer: 'Tercera Ley de Newton (Principio de Acción y Reacción): cuando un cuerpo A ejerce una fuerza sobre un cuerpo B, el cuerpo B ejerce simultáneamente una fuerza de igual magnitud y sentido contrario sobre A (F_AB = -F_BA). Así funcionan los cohetes (expulsan gases hacia atrás y los gases empujan el cohete hacia adelante) y el caminar (empujas el suelo hacia atrás y el suelo te impulsa hacia adelante).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u4_friccion',
    category: 'fisica_g1_u4',
    triggers: 'friccion rozamiento fuerza rozamiento estatica cinetica superficie frenar caminar calor',
    answer: 'La fricción (o rozamiento) es la fuerza que se opone al deslizamiento entre dos superficies en contacto. Existe fricción estática (impide que empiece a moverse) y cinética (actúa mientras ya desliza). Aunque a veces disipa energía en calor, es indispensable para caminar, sostener objetos y que los frenos de un vehículo funcionen.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 5: TRABAJO, ENERGÍA Y MÁQUINAS SIMPLES ----
  {
    id: 'phy1_u5_trabajo_potencia',
    category: 'fisica_g1_u5',
    triggers: 'trabajo mecanico formula potencia watt joule fuerza por distancia w f d',
    answer: 'En física, el Trabajo mecánico (W) ocurre cuando una fuerza produce un desplazamiento en su misma dirección: W = F · d (medido en Joules, J = N·m). La Potencia (P) mide qué tan rápido se realiza un trabajo o se transfiere energía: P = W / t (medida en Watts, 1 W = 1 J/s).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u5_energia_cinetica_potencial',
    category: 'fisica_g1_u5',
    triggers: 'energia cinetica energia potencial gravitatoria formula energia mecanica conservacion montana rusa pendulo',
    answer: 'La Energía Cinética depende del movimiento: Ek = 1/2 · m · v² (en Joules). La Energía Potencial Gravitatoria depende de la altura: Ep = m · g · h. Su suma es la Energía Mecánica (Em = Ek + Ep). Sin fricción, la energía mecánica se conserva: en lo alto de una montaña rusa predomina Ep y al bajar se transforma en Ek.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u5_maquinas_simples',
    category: 'fisica_g1_u5',
    triggers: 'maquinas simples palanca polea plano inclinado rueda torno cuna ventaja mecanica fulcro',
    answer: 'Las máquinas simples multiplican o redirigen una fuerza aplicada para facilitar tareas sin crear energía extra (si reduces la fuerza a la mitad, recorres el doble de distancia). Las 6 clásicas son: palanca (con punto de apoyo o fulcro), polea, plano inclinado, rueda y eje, cuña y tornillo.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 6: CALOR, LUZ Y SONIDO ----
  {
    id: 'phy1_u6_calor_temperatura',
    category: 'fisica_g1_u6',
    triggers: 'diferencia calor temperatura conduccion conveccion radiacion transferencia calor termometro equilibrio termico',
    answer: 'La temperatura mide la agitación cinética promedio de las partículas de un cuerpo (en °C o K). El calor (en Joules) es energía en tránsito que fluye siempre del cuerpo más caliente al más frío hasta alcanzar equilibrio térmico. Se transfiere por 3 mecanismos: Conducción (contacto directo en sólidos), Convección (corrientes en líquidos y gases) y Radiación (ondas electromagnéticas, incluso en el vacío como la luz del Sol).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u6_luz_optica_basica',
    category: 'fisica_g1_u6',
    triggers: 'optica luz reflexion refraccion espejo prisma arcoiris colores espectro visible sombra',
    answer: 'La luz viaja en línea recta en un medio uniforme. Cuando rebota en una superficie pulida ocurre Reflexión (el ángulo de incidencia iguala al ángulo de reflexión, como en un espejo). Cuando cambia de medio (ej. aire a agua o vidrio) cambia de velocidad y se desvía: eso es Refracción (por eso un lápiz en agua parece quebrado y un prisma separa la luz blanca en los colores del arcoíris).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u6_sonido_basico',
    category: 'fisica_g1_u6',
    triggers: 'sonido ondas sonoras vibracion tono frecuencia volumen amplitud eco vacio espacio decibeles hertz',
    answer: 'El sonido es una onda mecánica longitudinal producida por vibraciones que viaja a través de materia (aire ~343 m/s, agua ~1480 m/s, aún más rápido en sólidos). No puede viajar en el vacío del espacio porque no hay partículas que vibren. La frecuencia (Hz) determina el tono (grave o agudo), la amplitud determina el volumen (dB) y el eco es la reflexión del sonido.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 7: ELECTRICIDAD Y MAGNETISMO ELEMENTAL ----
  {
    id: 'phy1_u7_cargas_conductores',
    category: 'fisica_g1_u7',
    triggers: 'electricidad estatica carga electrica positiva negativa conductores aislantes cobre plastico atraccion repulsion',
    answer: 'La materia tiene cargas eléctricas positivas (protones) y negativas (electrones). Cargas del mismo signo se repelen y cargas de signos opuestos se atraen. Los conductores (cobre, aluminio, plata, agua con sales) permiten que los electrones fluyan fácilmente; los aislantes (plástico, caucho, vidrio, madera seca) impiden ese flujo.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u7_circuito_ley_ohm',
    category: 'fisica_g1_u7',
    triggers: 'circuito electrico ley de ohm voltaje corriente intensidad resistencia voltio amperio ohmio serie paralelo',
    answer: 'Un circuito eléctrico cerrado necesita una fuente de voltaje (pila/batería), conductores y una carga (bombilla/resistencia). La Ley de Ohm relaciona voltaje (V en voltios), corriente (I en amperios) y resistencia (R en ohmios Ω): V = I · R (también I = V / R y R = V / I). En serie la corriente es igual en todos los elementos; en paralelo el voltaje es igual en cada rama.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u7_magnetismo_brujula',
    category: 'fisica_g1_u7',
    triggers: 'magnetismo iman polos norte sur campo magnetico tierra brujula electroiman electromagnetismo',
    answer: 'Todo imán posee un polo Norte y un polo Sur: polos iguales se repelen y polos opuestos se atraen (si partes un imán por la mitad, obtienes dos imanes nuevos con ambos polos). La Tierra se comporta como un gran imán cuyo campo magnético orienta la aguja de la brújula y nos protege del viento solar. Además, toda corriente eléctrica genera un campo magnético (base de motores y electroimanes).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy1_u0_temario_completo',
    category: 'fisica_g1_u1',
    triggers: 'temario fisica grado 1 unidades curso basico fisica que temas sabes de fisica escolar',
    answer: 'Mi curso completo de Física Grado 1 (Nivel Básico Escolar) cubre 7 unidades verificadas: 1) Medición, SI y Escalares/Vectores; 2) Materia, Densidad y Estados; 3) Movimiento MRU, Aceleración y Caída Libre; 4) Fuerzas, Masa vs. Peso, 3 Leyes de Newton y Fricción; 5) Trabajo, Potencia, Energía Cinética/Potencial y Máquinas Simples; 6) Calor, Luz y Sonido; 7) Electricidad, Ley de Ohm y Magnetismo. ¡Pregúntame teoría o ponme problemas numéricos!',
    confidenceTag: 'VERIFICADO'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PHYSICS_GRADE1_META,
    PHYSICS_GRADE1_LESSONS
  };
}
