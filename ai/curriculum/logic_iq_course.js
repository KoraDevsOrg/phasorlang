'use strict';

// ============================================================================
// AI/CURRICULUM/LOGIC_IQ_COURSE.JS — Facultad de Lógica, Pensamiento Crítico e IQ
// 12 Lecciones estructuradas de menor a mayor (Silogismos, Falacias, Diferencias
// Finitas, Aritmética Modular, Razonamiento Espacial y Método Científico).
// ============================================================================

const LOGIC_IQ_LESSONS = [
  {
    id: 'log_01_proposiciones',
    category: 'logica_iq',
    title: 'Lógica 1 · Proposiciones y Tablas de Verdad (AND, OR, NOT, IMPLICA)',
    keywords: ['proposicion', 'tabla de verdad', 'logica proposicional', 'boole', 'implicacion'],
    answer: 'La lógica proposicional evalúa afirmaciones verdaderas (1) o falsas (0) con conectores exactos: conjunción (A ∧ B), disyunción (A ∨ B), negación (¬A) e implicación (A → B, falsa solo cuando A es verdadera y B falsa).'
  },
  {
    id: 'log_02_modus_ponens_tollens',
    category: 'logica_iq',
    title: 'Lógica 2 · Modus Ponens y Modus Tollens',
    keywords: ['modus ponens', 'modus tollens', 'deduccion', 'reglas de inferencia'],
    answer: 'Modus Ponens: si A → B y A es verdadero, entonces B es verdadero. Modus Tollens: si A → B y B es falso, entonces A necesariamente es falso. Son la base de la deducción sin contradicciones.'
  },
  {
    id: 'log_03_silogismos',
    category: 'logica_iq',
    title: 'Lógica 3 · Silogismos Categóricos y Diagramas de Venn',
    keywords: ['silogismo', 'venn', 'conjuntos', 'barbara', 'celarent', 'aristoteles'],
    answer: 'Un silogismo categórico valida relaciones entre conjuntos: inclusión transitiva (A ⊆ B y B ⊆ C ⇒ A ⊆ C) y exclusión (A ⊆ B y B ∩ C = ∅ ⇒ A ∩ C = ∅).'
  },
  {
    id: 'log_04_falacias',
    category: 'logica_iq',
    title: 'Lógica 4 · Detección de Falacias Formales e Informales',
    keywords: ['falacia', 'ad hominem', 'hombre de paja', 'afirmacion del consecuente', 'sesgo'],
    answer: 'Una falacia parece válida pero falla lógicamente: afirmar el consecuente (A → B y B no implica A), Ad Hominem (atacar a la persona en vez del argumento) o falsa dicotomía.'
  },
  {
    id: 'log_05_diferencias_finitas',
    category: 'logica_iq',
    title: 'Lógica IQ 5 · Método Numérico de Diferencias Finitas en Series',
    keywords: ['diferencias finitas', 'serie numerica', 'secuencia', 'patron', 'mensa', 'iq'],
    answer: 'El método de diferencias finitas resta términos consecutivos (Δ1, Δ2, Δ3...) hasta hallar una constante. Por ejemplo en 2, 6, 12, 20, 30: Δ1 = 4, 6, 8, 10 y Δ2 = 2 constante ⇒ siguiente Δ1 = 12 ⇒ 30 + 12 = 42.'
  },
  {
    id: 'log_06_progresiones_ondas',
    category: 'logica_iq',
    title: 'Lógica IQ 6 · Progresiones Geométricas, Fibonacci y Ondas Periódicas',
    keywords: ['geometrica', 'fibonacci', 'periodica', 'onda', 'razon constante', 'recurrencia'],
    answer: 'Cuando las diferencias finitas no se estabilizan, el Lóbulo de Ondas comprueba razón geométrica constante (a[n]/a[n-1] = r), recurrencias aditivas (Fibonacci) y periodicidad fasorial (ciclos P = 2, 3, 4).'
  },
  {
    id: 'log_07_aritmetica_modular',
    category: 'logica_iq',
    title: 'Lógica IQ 7 · Aritmética Modular y Teorema de Fermat (Relojes Cíclicos)',
    keywords: ['modular', 'residuo', 'modulo', 'fermat', 'potencia grande', 'aime'],
    answer: 'La aritmética modular estudia residuos cíclicos (como un reloj). Con exponenciación binaria modular y el pequeño teorema de Fermat se calculan potencias gigantes como 2^100 mod 7 = 2 en O(log n) operaciones.'
  },
  {
    id: 'log_08_tasas_paralelas',
    category: 'logica_iq',
    title: 'Lógica IQ 8 · Razonamiento de Tasas Paralelas y Análisis Dimensional',
    keywords: ['tasas paralelas', 'maquinas', 'crt', 'analisis dimensional', 'proporcionalidad'],
    answer: 'En problemas de trabajo paralelo (5 máquinas hacen 5 piezas en 5 min), la tasa individual es constante: Trabajo = Máquinas × Tasa × Tiempo. Nunca se multiplica el tiempo por la cantidad de máquinas trabajando juntas.'
  },
  {
    id: 'log_09_induccion_matematica',
    category: 'logica_iq',
    title: 'Lógica 9 · Inducción Matemática y Demostración por Contradicción',
    keywords: ['induccion matematica', 'contradiccion', 'reduccion al absurdo', 'demostracion'],
    answer: 'La inducción prueba una propiedad para todos los naturales demostrando el caso base P(1) y el paso inductivo P(k) → P(k+1). La reducción al absurdo asume ¬P y deriva una contradicción.'
  },
  {
    id: 'log_10_bayes_probabilidad',
    category: 'logica_iq',
    title: 'Lógica 10 · Razonamiento Bayesiano y Evidencia Real',
    keywords: ['bayes', 'probabilidad condicional', 'evidencia', 'hipotesis', 'incertidumbre'],
    answer: 'El teorema de Bayes P(H|E) = P(E|H)·P(H)/P(E) actualiza la credibilidad de una hipótesis cuando llega nueva evidencia experimental, evitando conclusiones precipitadas.'
  },
  {
    id: 'log_11_metodo_cientifico',
    category: 'logica_iq',
    title: 'Lógica 11 · Método Científico y Validador Independiente',
    keywords: ['metodo cientifico', 'hipotesis', 'experimento', 'falsabilidad', 'validador independiente'],
    answer: 'El método científico exige: observación, hipótesis falsable, experimento controlado con métricas reales y verificación independiente. En Kora-Omnia el Lóbulo Validador comprueba cada deducción por una vía inversa antes de responder.'
  },
  {
    id: 'log_12_razonamiento_espacial',
    category: 'logica_iq',
    title: 'Lógica IQ 12 · Matrices Visuales, Rotaciones y Simetrías 2D/3D',
    keywords: ['matriz visual', 'rotacion', 'simetria', 'razonamiento espacial', 'raven'],
    answer: 'Los problemas visuales tipo Raven/Mensa combinan invariantes geométricos: rotación por pasos (90°), simetría especular, suma/XOR de formas por fila y conservación de área.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { LOGIC_IQ_LESSONS };
}
