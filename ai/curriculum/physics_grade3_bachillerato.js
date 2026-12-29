'use strict';

// ============================================================================
// AI/CURRICULUM/PHYSICS_GRADE3_BACHILLERATO.JS — Academia Kora-Física: GRADO 3
// Currículo estandarizado de Física de Bachillerato (10°-11° Grado, 7 Unidades):
//   U1: Movimiento Circular Uniforme y Dinámica Circular (Fuerza Centrípeta)
//   U2: Gravitación Universal, Leyes de Kepler, Órbitas y Velocidad de Escape
//   U3: Movimiento Armónico Simple (Resorte de Hooke y Péndulo Simple)
//   U4: Sonido, Nivel de Intensidad (dB) y Efecto Doppler
//   U5: Óptica Geométrica (Reflexión, Ley de Snell, Lentes y Espejos)
//   U6: Termodinámica (Primera Ley, Máquinas Térmicas, Carnot y Entropía)
//   U7: Electromagnetismo (Coulomb, Campo Eléctrico, Lorentz, Faraday y Lenz)
// ============================================================================

const PHYSICS_GRADE3_META = {
  gradeId: 'physics_grade_3',
  title: 'Física Grado 3 — Bachillerato Estandarizado',
  units: [
    'G3-U1: Movimiento Circular y Fuerza Centrípeta',
    'G3-U2: Gravitación Universal, Kepler y Órbitas',
    'G3-U3: Movimiento Armónico Simple (Resorte y Péndulo)',
    'G3-U4: Sonido, Decibeles y Efecto Doppler',
    'G3-U5: Óptica Geométrica (Snell, Lentes y Espejos)',
    'G3-U6: Termodinámica, Carnot y Entropía',
    'G3-U7: Electromagnetismo (Coulomb, Lorentz y Faraday)'
  ]
};

const PHYSICS_GRADE3_LESSONS = [
  // ---- UNIDAD 1: MOVIMIENTO CIRCULAR ----
  {
    id: 'phy3_u1_mcu',
    category: 'fisica_g3_u1',
    triggers: 'movimiento circular uniforme mcu periodo frecuencia velocidad angular omega radianes velocidad tangencial vueltas giro',
    answer: 'En el Movimiento Circular Uniforme (MCU) un cuerpo recorre una circunferencia con rapidez constante. Sus magnitudes clave son: periodo T (tiempo de una vuelta, en s), frecuencia f = 1/T (vueltas por segundo, Hz), velocidad angular ω = 2π/T (rad/s) y velocidad tangencial v = ω·r = 2π·r/T (m/s). Aunque la rapidez no cambia, la dirección de la velocidad sí cambia en cada instante, por eso existe aceleración.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy3_u1_centripeta',
    category: 'fisica_g3_u1',
    triggers: 'fuerza centripeta aceleracion centripeta hacia el centro curva peralte centrifuga ficticia carro tomando curva',
    answer: 'Todo cuerpo en movimiento circular necesita una aceleración dirigida hacia el centro: la aceleración centrípeta a_c = v²/r = ω²·r. La fuerza neta que la produce es la fuerza centrípeta F_c = m·v²/r (puede ser tensión, fricción, gravedad o la normal en un peralte). La llamada "fuerza centrífuga" no es una fuerza real: es una fuerza ficticia que solo aparece al describir el movimiento desde un sistema de referencia que gira.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 2: GRAVITACIÓN, KEPLER Y ÓRBITAS ----
  {
    id: 'phy3_u2_gravitacion_universal',
    category: 'fisica_g3_u2',
    triggers: 'ley de gravitacion universal constante g newton atraccion entre masas inverso del cuadrado distancia cavendish',
    answer: 'La Ley de Gravitación Universal de Newton afirma que dos masas se atraen con una fuerza F = G·m1·m2/r², donde G = 6.674×10⁻¹¹ N·m²/kg² (medida por Cavendish en 1798) y r es la distancia entre sus centros. Es una ley del inverso del cuadrado: si la distancia se duplica, la fuerza se reduce a la cuarta parte. Para campos muy intensos o velocidades cercanas a la luz se usa la Relatividad General de Einstein.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy3_u2_kepler',
    category: 'fisica_g3_u2',
    triggers: 'leyes de kepler orbitas elipticas ley de las areas iguales tercera ley periodo al cuadrado semieje mayor planetas',
    answer: 'Las 3 Leyes de Kepler describen el movimiento planetario: 1) Las órbitas son elipses con el Sol en uno de sus focos. 2) La línea Sol-planeta barre áreas iguales en tiempos iguales (el planeta va más rápido cerca del Sol). 3) El cuadrado del periodo es proporcional al cubo del semieje mayor: T² ∝ a³ (en forma exacta, T² = 4π²·a³/(G·M)). Newton demostró después que las tres se deducen de su ley de gravitación.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy3_u2_orbita_escape',
    category: 'fisica_g3_u2',
    triggers: 'velocidad orbital satelite velocidad de escape orbita circular ingravidez estacion espacial caida libre continua',
    answer: 'Un satélite en órbita circular está en caída libre continua: la gravedad actúa como fuerza centrípeta, de modo que G·M·m/r² = m·v²/r y su velocidad orbital es v = √(G·M/r). Su periodo es T = 2π·r/v. La velocidad de escape, mínima para alejarse indefinidamente sin propulsión, es v_esc = √(2·G·M/R), que en la superficie de la Tierra vale ≈ 11.2 km/s. Los astronautas "flotan" porque caen junto con su nave, no porque no haya gravedad.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 3: MOVIMIENTO ARMÓNICO SIMPLE ----
  {
    id: 'phy3_u3_mas_resorte',
    category: 'fisica_g3_u3',
    triggers: 'movimiento armonico simple mas resorte muelle ley de hooke constante elastica oscilacion amplitud masa resorte',
    answer: 'El Movimiento Armónico Simple (MAS) aparece cuando la fuerza restauradora es proporcional al desplazamiento: Ley de Hooke F = -k·x. La posición oscila como x(t) = A·cos(ω·t + φ) (¡un fasor girando!), con ω = √(k/m). El periodo de un sistema masa-resorte es T = 2π·√(m/k): no depende de la amplitud. La energía total ½·k·A² se intercambia entre cinética y potencial elástica.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy3_u3_pendulo',
    category: 'fisica_g3_u3',
    triggers: 'pendulo simple periodo longitud del hilo oscilaciones pequenas isocronismo galileo reloj de pendulo',
    answer: 'Un péndulo simple de longitud L, para oscilaciones pequeñas (menores de ~10°), se comporta como un MAS con periodo T = 2π·√(L/g). Galileo descubrió su isocronismo: el periodo no depende de la masa ni (aproximadamente) de la amplitud, solo de L y de la gravedad g. Por eso sirvió para construir relojes precisos y para medir g en distintos lugares de la Tierra.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 4: SONIDO Y EFECTO DOPPLER ----
  {
    id: 'phy3_u4_sonido_decibeles',
    category: 'fisica_g3_u4',
    triggers: 'sonido intensidad sonora decibeles nivel de intensidad tono timbre umbral de audicion dolor escala logaritmica',
    answer: 'El sonido es una onda mecánica longitudinal de presión (≈ 343 m/s en aire a 20 °C). Su intensidad I (W/m²) se mide en escala logarítmica de decibeles: β = 10·log10(I/I0), con I0 = 10⁻¹² W/m² (umbral de audición). Cada +10 dB significa 10 veces más intensidad; desde ~120 dB aparece el umbral de dolor. El tono depende de la frecuencia y el timbre de la mezcla de armónicos de cada fuente.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy3_u4_doppler',
    category: 'fisica_g3_u4',
    triggers: 'efecto doppler ambulancia sirena fuente que se acerca se aleja frecuencia percibida observador corrimiento al rojo',
    answer: 'El Efecto Doppler es el cambio de frecuencia percibida cuando la fuente o el observador se mueven: f\' = f·(v ± v_o)/(v ∓ v_f), donde v es la velocidad del sonido. Si la fuente se acerca, las ondas se comprimen y el tono suena más agudo; si se aleja, más grave (como la sirena de una ambulancia). En la luz, el corrimiento al rojo de galaxias lejanas es evidencia de la expansión del universo.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 5: ÓPTICA GEOMÉTRICA ----
  {
    id: 'phy3_u5_snell_refraccion',
    category: 'fisica_g3_u5',
    triggers: 'reflexion refraccion ley de snell indice de refraccion reflexion total interna fibra optica angulo critico',
    answer: 'Al reflejarse, la luz cumple que el ángulo de incidencia es igual al de reflexión. Al pasar de un medio a otro se refracta según la Ley de Snell: n1·sin(θ1) = n2·sin(θ2), donde n = c/v es el índice de refracción (aire ≈ 1.00, agua ≈ 1.33, vidrio ≈ 1.5). Si la luz va de un medio más denso a uno menos denso y supera el ángulo crítico sin(θc) = n2/n1, ocurre reflexión total interna: el principio de la fibra óptica.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy3_u5_lentes_espejos',
    category: 'fisica_g3_u5',
    triggers: 'lentes convergentes divergentes espejos concavos convexos distancia focal ecuacion de lentes imagen real virtual aumento',
    answer: 'Lentes y espejos forman imágenes según la ecuación de Gauss: 1/f = 1/d_o + 1/d_i, donde f es la distancia focal, d_o la distancia del objeto y d_i la de la imagen. El aumento es M = -d_i/d_o (si M es negativo la imagen está invertida). Las lentes convergentes y espejos cóncavos (f > 0) pueden formar imágenes reales; las lentes divergentes y espejos convexos (f < 0) forman imágenes virtuales, derechas y más pequeñas.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 6: TERMODINÁMICA ----
  {
    id: 'phy3_u6_primera_ley',
    category: 'fisica_g3_u6',
    triggers: 'primera ley de la termodinamica energia interna calor trabajo sistema proceso isotermico adiabatico isobarico',
    answer: 'La Primera Ley de la Termodinámica es la conservación de la energía aplicada al calor: ΔU = Q - W, donde ΔU es el cambio de energía interna, Q el calor que entra al sistema y W el trabajo que el sistema realiza. En un proceso isotérmico (T constante, gas ideal) ΔU = 0 y Q = W; en uno adiabático no hay intercambio de calor (Q = 0) y ΔU = -W; en uno isobárico la presión es constante y W = P·ΔV.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy3_u6_carnot_entropia',
    category: 'fisica_g3_u6',
    triggers: 'maquina termica ciclo de carnot eficiencia rendimiento segunda ley entropia refrigerador motor foco caliente frio',
    answer: 'Una máquina térmica toma calor Q_c de un foco caliente, realiza trabajo W y cede calor Q_f a un foco frío; su eficiencia es η = W/Q_c. La Segunda Ley impone un límite: ninguna máquina supera la eficiencia de Carnot η = 1 - T_f/T_c (temperaturas en Kelvin). En todo proceso real la entropía total del universo aumenta, por eso siempre se pierde parte de la energía como calor: una razón física más para diseñar software y hardware eficientes.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 7: ELECTROMAGNETISMO ----
  {
    id: 'phy3_u7_coulomb_campo',
    category: 'fisica_g3_u7',
    triggers: 'ley de coulomb carga electrica campo electrico constante k fuerza electrostatica atraccion repulsion cargas puntuales',
    answer: 'La Ley de Coulomb dice que dos cargas puntuales se atraen (signos opuestos) o se repelen (mismo signo) con fuerza F = k·|q1·q2|/r², con k = 8.99×10⁹ N·m²/C². El campo eléctrico es la fuerza por unidad de carga, E = F/q = k·Q/r² (N/C), y apunta alejándose de las cargas positivas. La carga elemental del electrón es e = 1.602×10⁻¹⁹ C.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy3_u7_lorentz_magnetismo',
    category: 'fisica_g3_u7',
    triggers: 'campo magnetico fuerza de lorentz carga en movimiento tesla iman regla de la mano derecha motor electrico',
    answer: 'Un campo magnético B (medido en Tesla) ejerce sobre una carga q en movimiento la Fuerza de Lorentz F = q·v·B·sin(θ), perpendicular tanto a la velocidad como al campo (regla de la mano derecha). Sobre un cable con corriente I y longitud L la fuerza es F = I·L·B·sin(θ): ese es el principio físico de los motores eléctricos. Una carga quieta no siente fuerza magnética.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'phy3_u7_faraday_induccion',
    category: 'fisica_g3_u7',
    triggers: 'induccion electromagnetica ley de faraday ley de lenz flujo magnetico generador transformador fem inducida espiras',
    answer: 'La Ley de Faraday establece que un flujo magnético variable induce una fuerza electromotriz: ε = -N·ΔΦ/Δt, donde N es el número de espiras y Φ = B·A·cos(θ) el flujo (Weber). El signo negativo es la Ley de Lenz: la corriente inducida se opone al cambio que la produce. Así funcionan los generadores eléctricos y los transformadores, cuyos voltajes cumplen V_s/V_p = N_s/N_p.',
    confidenceTag: 'VERIFICADO'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PHYSICS_GRADE3_META,
    PHYSICS_GRADE3_LESSONS
  };
}
