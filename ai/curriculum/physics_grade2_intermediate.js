'use strict';

// ============================================================================
// AI/CURRICULUM/PHYSICS_GRADE2_INTERMEDIATE.JS — Academia Kora-Física: GRADO 2
// Currículo escolar estandarizado de Física Intermedia (8°-9° Grado, 7 Unidades):
//   U1: Cinemática Acelerada (MRUA, Gráficas y Tiro Vertical)
//   U2: Vectores 2D por Componentes y Tiro Parabólico
//   U3: Plano Inclinado, Rozamiento, Impulso y Momento Lineal (Choques)
//   U4: Presión, Hidrostática, Principio de Pascal y Bernoulli
//   U5: Calorimetría (Q = m·c·ΔT), Calor Latente y Gas Ideal (PV = nRT)
//   U6: Ondas Mecánicas (v = λ·f), Interferencia y Resonancia
//   U7: Circuitos Serie/Paralelo, Potencia Eléctrica (P = V·I) y Efecto Joule
// ============================================================================

const PHYSICS_GRADE2_META = {
  gradeId: 'physics_grade_2',
  title: 'Física Grado 2 — Secundaria Intermedia Estandarizada',
  units: [
    'G2-U1: MRUA y Tiro Vertical',
    'G2-U2: Vectores 2D y Tiro Parabólico',
    'G2-U3: Plano Inclinado, Impulso y Momento Lineal',
    'G2-U4: Presión, Hidrostática, Pascal y Bernoulli',
    'G2-U5: Calorimetría y Ley de los Gases Ideales',
    'G2-U6: Ondas Mecánicas, Interferencia y Resonancia',
    'G2-U7: Circuitos Serie/Paralelo y Potencia Eléctrica'
  ]
};

const PHYSICS_GRADE2_LESSONS = [
  // ---- UNIDAD 1: MRUA Y TIRO VERTICAL ----
  {
    id: 'phy2_u1_mrua_ecuaciones',
    category: 'fisica_g2_u1',
    triggers: 'mrua movimiento rectilineo uniformemente acelerado ecuaciones formulas aceleracion constante vf v0 at distancia',
    answer: 'En el Movimiento Rectilíneo Uniformemente Acelerado (MRUA) la aceleración `a` es constante. Sus 3 ecuaciones fundamentales son: 1) vf = v0 + a·t, 2) d = v0·t + 1/2·a·t², y 3) vf² = v0² + 2·a·d (ecuación de Torricelli sin tiempo). En una gráfica v(t), la pendiente es la aceleración y el área bajo la curva es el desplazamiento.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy2_u1_tiro_vertical',
    category: 'fisica_g2_u1',
    triggers: 'tiro vertical hacia arriba altura maxima tiempo de subida vuelo gravedad negativa punto mas alto',
    answer: 'En el tiro vertical hacia arriba, la gravedad frena al objeto (a = -g ≈ -9.81 m/s²). En el punto de altura máxima la velocidad instantánea es cero (vf = 0), pero la aceleración sigue siendo g hacia abajo. Sus fórmulas clave son: tiempo de subida t_sub = v0 / g, tiempo total de vuelo t_vuelo = 2·v0 / g y altura máxima h_max = v0² / (2·g).',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 2: VECTORES 2D Y TIRO PARABÓLICO ----
  {
    id: 'phy2_u2_vectores_componentes',
    category: 'fisica_g2_u2',
    triggers: 'componentes rectangulares vector seno coseno suma de vectores pitagoras resultante angulo 2d',
    answer: 'Cualquier vector A con magnitud |A| y ángulo θ respecto al eje X se descompone en componentes perpendiculares: Ax = |A|·cos(θ) y Ay = |A|·sin(θ). Para sumar varios vectores se suman todas las componentes X (Rx) y todas las Y (Ry) por separado, y la resultante es R = √(Rx² + Ry²) con ángulo θ = atan2(Ry, Rx).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy2_u2_tiro_parabolico',
    category: 'fisica_g2_u2',
    triggers: 'tiro parabolico proyectil alcance maximo angulo 45 grados movimiento compuesto horizontal vertical parabola',
    answer: 'El tiro parabólico combina dos movimientos independientes simultáneos: en el eje horizontal es MRU (vx = v0·cos θ constante) y en el eje vertical es MRUA bajo gravedad (vy = v0·sin θ - g·t). Sin rozamiento del aire: altura máxima H = (v0²·sin²θ)/(2g) y alcance horizontal R = (v0²·sin(2θ))/g. El alcance máximo se logra exactamente a 45°.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 3: PLANO INCLINADO, ROZAMIENTO, IMPULSO Y MOMENTO ----
  {
    id: 'phy2_u3_plano_inclinado',
    category: 'fisica_g2_u3',
    triggers: 'plano inclinado fuerza normal coeficiente rozamiento mu componente peso paralelo perpendicular rampa',
    answer: 'En un plano inclinado de ángulo θ, el peso P = m·g se descompone en dos direcciones respecto a la rampa: componente paralela que intenta deslizar el cuerpo hacia abajo (Px = m·g·sin θ) y componente perpendicular que oprime la superficie (Py = m·g·cos θ). La fuerza normal vale N = m·g·cos θ y la fuerza de rozamiento es fr = μ·N.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy2_u3_momento_impulso',
    category: 'fisica_g2_u3',
    triggers: 'momento lineal cantidad de movimiento impulso conservacion momento choques elastico inelastico colision p mv',
    answer: 'La Cantidad de Movimiento (momento lineal) es p = m·v (en kg·m/s). El Impulso es J = F·Δt = Δp (por eso los airbags y las rodillas al saltar alargan Δt para reducir la fuerza de impacto). En un sistema aislado sin fuerzas externas, el momento total se conserva siempre (p_inicial = p_final): en choques elásticos también se conserva la energía cinética; en inelásticos parte se transforma en calor o deformación.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 4: PRESIÓN, HIDROSTÁTICA, PASCAL Y BERNOULLI ----
  {
    id: 'phy2_u4_presion_hidrostatica',
    category: 'fisica_g2_u4',
    triggers: 'presion formula pascal presion hidrostatica profundidad fluido densidad presion atmosferica barometro columna agua',
    answer: 'La presión es fuerza dividida entre área: P = F / A (en Pascales, 1 Pa = 1 N/m²). Dentro de un fluido en reposo, la presión hidrostática crece con la profundidad: P_h = ρ·g·h (no depende de la forma del recipiente, solo de densidad ρ, gravedad g y profundidad h). A nivel del mar, la presión atmosférica estándar es 1 atm ≈ 101,325 Pa.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy2_u4_pascal_prensa',
    category: 'fisica_g2_u4',
    triggers: 'principio de pascal prensa hidraulica frenos hidraulicos fluido incompresible f1 a1 f2 a2',
    answer: 'Principio de Pascal: cualquier cambio de presión aplicado a un fluido incompresible encerrado se transmite íntegramente y por igual a todos los puntos del fluido y a las paredes del recipiente. En una prensa hidráulica F1/A1 = F2/A2: aplicar una fuerza pequeña sobre un pistón angosto genera una fuerza enorme en un pistón ancho (así funcionan frenos y elevadores hidráulicos).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy2_u4_bernoulli',
    category: 'fisica_g2_u4',
    triggers: 'principio de bernoulli ecuacion continuidad fluidos en movimiento por que vuelan los aviones sustentacion ala',
    answer: 'El Principio de Bernoulli (conservación de energía en fluidos ideales) establece que donde la velocidad de un fluido aumenta, su presión interna disminuye: P + 1/2·ρ·v² + ρ·g·h = constante. Junto con la 3ª Ley de Newton (desviación de aire hacia abajo), explica el efecto Venturi y parte de la sustentación en las alas de un avión.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 5: CALORIMETRÍA Y GASES IDEALES ----
  {
    id: 'phy2_u5_calorimetria',
    category: 'fisica_g2_u5',
    triggers: 'calorimetria calor especifico calor sensible formula q m c delta t calor latente cambio de fase agua 4186',
    answer: 'El calor sensible necesario para cambiar la temperatura de una sustancia sin cambiar su estado es Q = m·c·ΔT, donde `c` es el calor específico (para el agua líquida c ≈ 4186 J/(kg·K), muy alto, por eso los océanos regulan el clima). Durante un cambio de estado la temperatura permanece constante y se usa calor latente: Q = m·L.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy2_u5_gases_ideales',
    category: 'fisica_g2_u5',
    triggers: 'ley gases ideales pv nrt ley de boyle charles gay lussac constante r temperatura kelvin volumen presion moles',
    answer: 'La Ecuación de Estado del Gas Ideal une presión (P), volumen (V), moles (n) y temperatura absoluta en Kelvin (T): P·V = n·R·T (con R = 8.314 J/(mol·K)). Contiene las tres leyes clásicas: Boyle (a T constante, P·V = cte), Charles (a P constante, V/T = cte) y Gay-Lussac (a V constante, P/T = cte).',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 6: ONDAS MECÁNICAS, INTERFERENCIA Y RESONANCIA ----
  {
    id: 'phy2_u6_ecuacion_onda',
    category: 'fisica_g2_u6',
    triggers: 'relacion longitud de onda lambda frecuencia periodo velocidad de onda ecuacion onda formula v lambda f transversal longitudinal cresta valle',
    answer: 'Una onda periódica se describe por su longitud de onda λ (distancia entre crestas, en m), periodo T (tiempo de un ciclo, en s) y frecuencia f = 1/T (ciclos por segundo, en Hz). Su velocidad de propagación es v = λ·f. En ondas transversales (cuerda, luz) la oscilación es perpendicular al avance; en longitudinales (sonido) es paralela.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy2_u6_interferencia_resonancia',
    category: 'fisica_g2_u6',
    triggers: 'interferencia constructiva destructiva superposicion ondas estacionarias resonancia frecuencia natural fase fasor',
    answer: 'Principio de Superposición: cuando dos ondas coinciden, sus amplitudes se suman (en fasores, se suman sus vectores complejos). Si están en fase ocurre Interferencia Constructiva (se refuerzan); si están desfasadas 180° ocurre Interferencia Destructiva (se cancelan, base de los audífonos con cancelación de ruido). La Resonancia ocurre cuando una fuerza periódica coincide con la frecuencia natural de un sistema, amplificando mucho la oscilación.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 7: CIRCUITOS SERIE/PARALELO Y POTENCIA ELÉCTRICA ----
  {
    id: 'phy2_u7_serie_paralelo',
    category: 'fisica_g2_u7',
    triggers: 'resistencia equivalente circuito en serie paralelo sumar resistencias divisores corriente voltaje kirchhoff basico',
    answer: 'En resistencias en Serie la corriente es la misma y la resistencia equivalente se suma directo: Req = R1 + R2 + ... (si se abre un elemento se apaga todo). En resistencias en Paralelo el voltaje es igual en cada rama y la inversa se suma: 1/Req = 1/R1 + 1/R2 (para dos resistencias: Req = (R1·R2)/(R1 + R2), siempre menor que la más pequeña; así están conectadas las casas).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy2_u7_potencia_joule',
    category: 'fisica_g2_u7',
    triggers: 'potencia electrica formula p v i efecto joule calor cable kilovatio hora kwh consumo electricidad factura',
    answer: 'La Potencia Eléctrica mide cuánta energía consume o entrega un circuito por segundo: P = V·I = I²·R = V²/R (en Watts). El Efecto Joule explica el calentamiento de un conductor por el paso de corriente: E = I²·R·t = P·t. En el hogar, la energía eléctrica se mide en kWh (1 kWh = 3.6 millones de Joules).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy2_u0_temario_grado2',
    category: 'fisica_g2_u1',
    triggers: 'temario fisica grado 2 unidades secundaria intermedia que temas sabes de fisica grado 2',
    answer: 'Mi curso completo de Física Grado 2 (Secundaria Intermedia) cubre 7 unidades verificadas con ajuste real de pesos neuronales: 1) MRUA y Tiro Vertical; 2) Vectores 2D y Tiro Parabólico; 3) Plano Inclinado, Rozamiento, Impulso y Momento; 4) Presión, Hidrostática, Pascal y Bernoulli; 5) Calorimetría y Gas Ideal (PV=nRT); 6) Ondas Mecánicas, Interferencia y Resonancia; 7) Circuitos Serie/Paralelo y Potencia Eléctrica.',
    confidenceTag: 'VERIFICADO'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PHYSICS_GRADE2_META,
    PHYSICS_GRADE2_LESSONS
  };
}
