'use strict';

// ============================================================================
// AI/CURRICULUM/MATH_GRADES_1_TO_4.JS — Facultad de Matemáticas por Grados (G1-G4)
//   - Grado 1 (Básica): Aritmética, fracciones, proporciones, geometría y estadística
//   - Grado 2 (Intermedia): Álgebra, funciones, trigonometría, probabilidad y fasores
//   - Grado 3 (Bachillerato): Cálculo diferencial/integral, Chebyshev, álgebra lineal y Bayes
//   - Grado 4 (Universidad): EDOs, Fourier, cálculo multivariable, grafos, PQC y optimización
// ============================================================================

const MATH_G1_META = {
  courseId: 'math_grade1_basic',
  title: 'Matemáticas Grado 1 — Aritmética y Geometría Básica',
  units: [
    'U1: Números y Orden de Operaciones',
    'U2: Fracciones, Porcentajes y Proporciones',
    'U3: Potencias, Raíces y Pitágoras',
    'U4: Áreas, Volúmenes y Estadística Básica'
  ]
};

const MATH_G1_LESSONS = [
  {
    id: 'mat1_u1_operaciones_pemdas',
    category: 'matematicas_g1_aritmetica',
    triggers: 'orden operaciones pemdas parentesis potencias multiplicacion division suma resta aritmetica basica numeros enteros',
    answer: 'El orden estándar de operaciones (PEMDAS/PAPOMUDAS) evalúa primero paréntesis, luego potencias y raíces, después multiplicación y división de izquierda a derecha, y por último suma y resta. Así se garantiza un único resultado sin ambigüedad: por ejemplo, 2 + 3 × 4 = 2 + 12 = 14 (y no 20).'
  },
  {
    id: 'mat1_u1_primos_mcm_mcd',
    category: 'matematicas_g1_aritmetica',
    triggers: 'numeros primos factorizacion primo minimo comun multiplo mcm maximo comun divisor mcd teorema fundamental aritmetica',
    answer: 'Un número primo (>1) solo es divisible entre 1 y sí mismo (2, 3, 5, 7, 11...). Por el Teorema Fundamental de la Aritmética, todo entero >1 tiene una factorización única en primos. El MCD toma los factores primos comunes al menor exponente y el MCM toma todos los factores al mayor exponente.'
  },
  {
    id: 'mat1_u2_fracciones_porcentajes',
    category: 'matematicas_g1_proporciones',
    triggers: 'fracciones equivalentes numerador denominador porcentajes regla porcentaje sumar multiplicar fracciones decimales',
    answer: 'Una fracción a/b representa "a" partes de un todo dividido en "b" partes iguales (b ≠ 0). Para sumar fracciones se busca denominador común; para multiplicar se opera numerador por numerador y denominador por denominador. Un porcentaje p% equivale exactamente a p/100 (ej. 25% = 1/4 = 0.25).'
  },
  {
    id: 'mat1_u2_regla_de_tres',
    category: 'matematicas_g1_proporciones',
    triggers: 'proporcionalidad directa inversa regla de tres simple razon proporcion escala mapa',
    answer: 'En proporcionalidad directa (y = k·x), si una magnitud se duplica la otra también, y se resuelve en cruz: x = (b·c)/a. En proporcionalidad inversa (x·y = k, como velocidad y tiempo para una distancia fija), si una magnitud se duplica la otra se reduce a la mitad.'
  },
  {
    id: 'mat1_u3_potencias_raices',
    category: 'matematicas_g1_potencias',
    triggers: 'potencias exponentes leyes exponentes raiz cuadrada notacion cientifica potencia cero exponente negativo',
    answer: 'Las leyes de exponentes cumplen: a^m · a^n = a^(m+n), (a^m)^n = a^(m·n), a^0 = 1 (a ≠ 0) y a^(-n) = 1/a^n. La raíz cuadrada √x es el número no negativo cuyo cuadrado es x. La notación científica (a × 10^n con 1 ≤ a < 10) simplifica magnitudes astronómicas o atómicas.'
  },
  {
    id: 'mat1_u3_pitagoras',
    category: 'matematicas_g1_geometria',
    triggers: 'teorema pitagoras triangulo rectangulo hipotenusa catetos distancia euclidiana a2 b2 c2',
    answer: 'En todo triángulo rectángulo, el cuadrado de la hipotenusa c iguala la suma de los cuadrados de los catetos: c² = a² + b². Por ejemplo, catetos 3 y 4 dan hipotenusa √(9+16) = 5. Es la base de la distancia euclidiana en el plano: d = √((x2−x1)² + (y2−y1)²).'
  },
  {
    id: 'mat1_u4_areas_volumenes',
    category: 'matematicas_g1_geometria',
    triggers: 'perimetro area triangulo circulo pi r2 volumen cilindro esfera prisma geometria plana solida',
    answer: 'Fórmulas esenciales: área de triángulo A = (b·h)/2; círculo A = π·r² y circunferencia C = 2·π·r; volumen de prisma V = Área_base·h; cilindro V = π·r²·h; esfera V = (4/3)·π·r³. El perímetro mide longitud (m), el área superficie (m²) y el volumen espacio (m³).'
  },
  {
    id: 'mat1_u4_estadistica_basica',
    category: 'matematicas_g1_estadistica',
    triggers: 'estadistica basica media promedio mediana moda rango desviacion estandar datos atipicos',
    answer: 'La media aritmética es la suma de los datos dividida entre su cantidad; la mediana es el valor central al ordenarlos (resistente a valores extremos atípicos); la moda es el valor más frecuente. La desviación estándar σ mide qué tan dispersos están los datos respecto a la media.'
  }
];

const MATH_G2_META = {
  courseId: 'math_grade2_algebra',
  title: 'Matemáticas Grado 2 — Álgebra, Funciones y Trigonometría',
  units: [
    'U1: Ecuaciones Lineales y Factorización',
    'U2: Ecuación Cuadrática y Funciones',
    'U3: Trigonometría y Ley de Senos/Cosenos',
    'U4: Probabilidad, Combinatoria y Fasores'
  ]
};

const MATH_G2_LESSONS = [
  {
    id: 'mat2_u1_ecuaciones_sistemas',
    category: 'matematicas_g2_algebra',
    triggers: 'ecuacion lineal despejar incognita sistema ecuaciones 2x2 sustitucion igualacion reduccion pendiente recta',
    answer: 'Una ecuación lineal ax + b = c se despeja aplicando la misma operación en ambos lados (x = (c−b)/a). Un sistema 2×2 representa dos rectas en el plano: puede tener 1 solución (se cruzan), infinitas (son la misma recta) o ninguna (son paralelas) y se resuelve por sustitución, eliminación o determinantes.'
  },
  {
    id: 'mat2_u1_factorizacion_notables',
    category: 'matematicas_g2_algebra',
    triggers: 'factorizacion productos notables diferencia cuadrados binomio cuadrado trinomio polinomios algebra',
    answer: 'Productos notables clave: (a + b)² = a² + 2ab + b², (a − b)² = a² − 2ab + b² y diferencia de cuadrados a² − b² = (a + b)(a − b). Factorizar convierte una suma polinómica en producto de factores simples, lo que permite hallar raíces y simplificar expresiones algebraicas.'
  },
  {
    id: 'mat2_u2_cuadratica_discriminante',
    category: 'matematicas_g2_algebra',
    triggers: 'ecuacion cuadratica segundo grado formula general discriminante parabola vertice raices reales complejas',
    answer: 'La ecuación ax² + bx + c = 0 (a ≠ 0) se resuelve con x = (−b ± √(b² − 4ac)) / (2a). Su discriminante Δ = b² − 4ac indica las soluciones: si Δ > 0 hay 2 raíces reales distintas; si Δ = 0 hay 1 raíz real doble (vértice toca el eje X); si Δ < 0 las 2 raíces son complejas conjugadas.'
  },
  {
    id: 'mat2_u2_funciones_exp_log',
    category: 'matematicas_g2_funciones',
    triggers: 'funciones dominio rango exponencial logaritmo log ln crecimiento compuesto inversa funcion',
    answer: 'Una función f asigna a cada entrada x del dominio exactamente una salida y = f(x). La función exponencial f(x) = a^x modela crecimiento compuesto y poblaciones; su inversa es el logaritmo log_a(y) = x, que convierte multiplicaciones en sumas: log(u·v) = log(u) + log(v) y log(u^k) = k·log(u).'
  },
  {
    id: 'mat2_u3_trigonometria_identidades',
    category: 'matematicas_g2_trigonometria',
    triggers: 'trigonometria seno coseno tangente circulo unitario radianes identidad pitagorica sen2 cos2',
    answer: 'En un triángulo rectángulo: sen(θ) = opuesto/hipotenusa, cos(θ) = adyacente/hipotenusa y tan(θ) = sen(θ)/cos(θ). En el círculo unitario de radio 1, cualquier ángulo θ en radianes (π rad = 180°) satisface la identidad pitagórica fundamental: sen²(θ) + cos²(θ) = 1.'
  },
  {
    id: 'mat2_u3_ley_senos_cosenos',
    category: 'matematicas_g2_trigonometria',
    triggers: 'ley de senos ley de cosenos triangulo oblicuangulo resolver triangulos cualquier angulo',
    answer: 'Para cualquier triángulo (no necesariamente rectángulo) de lados a, b, c y ángulos opuestos A, B, C: la Ley de Senos establece a/sen(A) = b/sen(B) = c/sen(C); la Ley de Cosenos generaliza Pitágoras: c² = a² + b² − 2ab·cos(C).'
  },
  {
    id: 'mat2_u4_probabilidad_combinatoria',
    category: 'matematicas_g2_probabilidad',
    triggers: 'probabilidad clasica laplace permutaciones combinaciones factorial espacios muestrales eventos independientes',
    answer: 'La probabilidad clásica de Laplace es P(A) = casos favorables / casos posibles (entre 0 y 1). Si el orden importa usamos permutaciones P(n,k) = n!/(n−k)!; si el orden no importa usamos combinaciones C(n,k) = n!/(k!(n−k)!). Dos eventos son independientes si P(A y B) = P(A)·P(B).'
  },
  {
    id: 'mat2_u4_complejos_fasores',
    category: 'matematicas_g2_fasores',
    triggers: 'numeros complejos unidad imaginaria plano complejo formula euler fasor magnitud fase rotacion',
    answer: 'Un número complejo z = a + bi (donde i² = −1) se representa en el plano complejo con magnitud r = √(a² + b²) y fase θ = atan2(b, a). Mediante la fórmula de Euler e^(iθ) = cos(θ) + i·sen(θ), un fasor z = r·e^(iθ) convierte rotaciones y ondas en multiplicaciones simples; es el corazón matemático de PhasorLang.'
  }
];

const MATH_G3_META = {
  courseId: 'math_grade3_calculus',
  title: 'Matemáticas Grado 3 — Cálculo y Álgebra Lineal',
  units: [
    'U1: Límites y Derivadas',
    'U2: Integrales y Aproximación de Chebyshev',
    'U3: Vectores, Matrices y Eigenvalores',
    'U4: Probabilidad Condicional y Bayes'
  ]
};

const MATH_G3_LESSONS = [
  {
    id: 'mat3_u1_limites_continuidad',
    category: 'matematicas_g3_calculo',
    triggers: 'limite funcion continuidad indeterminacion 0/0 asintota infinito calculo diferencial base',
    answer: 'El límite lim(x→a) f(x) = L describe el valor al que se acerca f(x) cuando x se aproxima a "a" sin necesidad de evaluar exactamente en "a". Una función es continua en "a" si existe f(a), existe el límite y ambos son iguales. Los límites fundamentan tanto las derivadas como las integrales.'
  },
  {
    id: 'mat3_u1_derivadas_optimizacion',
    category: 'matematicas_g3_calculo',
    triggers: 'derivada calculo diferencial que es una derivada para que sirve tasa cambio instantanea pendiente regla cadena producto maximos minimos optimizacion tangente',
    answer: 'La derivada f\'(x) = lim(h→0) [f(x+h)−f(x)]/h mide la tasa instantánea de cambio y la pendiente de la recta tangente. Reglas clave: (x^n)\' = n·x^(n−1), producto (u·v)\' = u\'v + uv\' y cadena [f(g(x))]\' = f\'(g(x))·g\'(x). Los máximos y mínimos ocurren donde f\'(x) = 0.'
  },
  {
    id: 'mat3_u2_integrales_tfc',
    category: 'matematicas_g3_calculo',
    triggers: 'integral definida indefinida area bajo curva teorema fundamental calculo primitiva antiderivada riemann',
    answer: 'La integral definida ∫[a,b] f(x) dx acumula el área neta bajo la curva f(x) entre a y b. El Teorema Fundamental del Cálculo une derivación e integración: si F\'(x) = f(x), entonces ∫[a,b] f(x) dx = F(b) − F(a), permitiendo calcular áreas, trabajo físico y probabilidades acumuladas.'
  },
  {
    id: 'mat3_u2_taylor_chebyshev',
    category: 'matematicas_g3_calculo',
    triggers: 'series taylor polinomios chebyshev clenshaw aproximacion espectral calculo continuo sin frames',
    answer: 'Las series de Taylor aproximan una función cerca de un punto con derivadas sucesivas, mientras que los polinomios de Chebyshev T_n(x) distribuyen el error de forma casi uniforme en todo un intervalo [a,b]. En PhasorLang, evaluar la serie espectral con recurrencia de Clenshaw logra error < 10⁻¹² con < 256 bytes y 0.0 B Heap.'
  },
  {
    id: 'mat3_u3_vectores_producto_punto',
    category: 'matematicas_g3_lineal',
    triggers: 'vectores producto punto escalar producto cruz proyeccion similitud coseno geometria 3d',
    answer: 'El producto punto u·v = Σ u_i·v_i = |u||v|cos(θ) mide alineación entre vectores y es la base de la similitud coseno en redes neuronales (y en Kora-Brain v2 512-D). En 3D, el producto cruz u × v produce un vector perpendicular a ambos cuya magnitud es el área del paralelogramo que forman.'
  },
  {
    id: 'mat3_u3_matrices_determinantes',
    category: 'matematicas_g3_lineal',
    triggers: 'matrices multiplicacion matriz determinante matriz inversa transformacion lineal sistemas lineales',
    answer: 'Una matriz M representa una transformación lineal (rotación, escala, proyección). Multiplicar M·v aplica la transformación al vector v. El determinante det(M) indica el factor de escala del volumen: si det(M) ≠ 0 la matriz es invertible y el sistema M·x = b tiene solución única x = M⁻¹·b.'
  },
  {
    id: 'mat3_u3_eigenvalores_pca',
    category: 'matematicas_g3_lineal',
    triggers: 'eigenvalores eigenvectores valores propios vectores propios diagonalizacion pca compresion datos',
    answer: 'Un eigenvector v de una matriz A solo cambia de escala al ser transformado: A·v = λ·v, donde λ es su eigenvalor. Permiten descomponer vibraciones físicas, estados cuánticos y comprimir datos de alta dimensión mediante Análisis de Componentes Principales (PCA).'
  },
  {
    id: 'mat3_u4_bayes_condicional',
    category: 'matematicas_g3_probabilidad',
    triggers: 'teorema bayes probabilidad condicional a priori a posteriori verosimilitud inferencia estadistica',
    answer: 'El Teorema de Bayes actualiza la probabilidad de una hipótesis H al observar nueva evidencia E: P(H|E) = [P(E|H) · P(H)] / P(E). Es fundamental en diagnóstico médico, filtros de spam, robótica probabilística y pensamiento científico: la nueva evidencia refina creencias previas.'
  }
];

const MATH_G4_META = {
  courseId: 'math_grade4_applied',
  title: 'Matemáticas Grado 4 — EDOs, Fourier y Matemática Aplicada',
  units: [
    'U1: Ecuaciones Diferenciales y Fourier',
    'U2: Cálculo Multivariable y Variacional',
    'U3: Teoría de Grafos y Criptografía Post-Cuántica',
    'U4: Optimización Convexa y Teorema Límite Central'
  ]
};

const MATH_G4_LESSONS = [
  {
    id: 'mat4_u1_ecuaciones_diferenciales',
    category: 'matematicas_g4_edos',
    triggers: 'ecuacion diferencial ordinaria edo primer segundo orden oscilador armonico crecimiento exponencial dinamica',
    answer: 'Una ecuación diferencial relaciona una función con sus derivadas. Ejemplos universales: dy/dt = k·y (crecimiento o decaimiento exponencial y(t)=y0·e^(kt)) y d²x/dt² + ω²x = 0 (oscilador armónico simple x(t)=A·cos(ωt+φ)). Describen desde circuitos RLC y resortes hasta epidemias y órbitas.'
  },
  {
    id: 'mat4_u1_transformada_fourier',
    category: 'matematicas_g4_fourier',
    triggers: 'transformada fourier fft espectro frecuencias dominio tiempo frecuencia ondas senales audio',
    answer: 'La Transformada de Fourier F(ω) = ∫ f(t)·e^(−iωt) dt descompone cualquier señal temporal en su espectro de frecuencias puras (senos y cosenos con amplitud y fase). Permite comprimir audio/imagen, analizar voz formántica, filtrar ruido y resolver ecuaciones de onda y calor.'
  },
  {
    id: 'mat4_u2_multivariable_gradiente',
    category: 'matematicas_g4_multivariable',
    triggers: 'calculo multivariable derivadas parciales gradiente divergencia rotacional nabla campos vectoriales',
    answer: 'En funciones de varias variables f(x,y,z), el gradiente ∇f apunta en la dirección de máximo crecimiento; la divergencia ∇·F mide fuentes o sumideros de flujo; el rotacional ∇×F mide la rotación local de un campo. Juntos expresan las ecuaciones de Maxwell, fluidos y el entrenamiento por gradiente en IA.'
  },
  {
    id: 'mat4_u2_variacional_minima_accion',
    category: 'matematicas_g4_variacional',
    triggers: 'calculo variacional lagrangiano euler lagrange principio minima accion geodesica trayectoria optima',
    answer: 'El cálculo variacional busca la función (trayectoria) que minimiza o vuelve estacionario un funcional S = ∫ L(q, q\', t) dt. La ecuación de Euler-Lagrange d/dt(∂L/∂q\') − ∂L/∂q = 0 deduce desde la línea recta y la refracción de la luz hasta la mecánica analítica y la Relatividad General.'
  },
  {
    id: 'mat4_u3_grafos_dijkstra',
    category: 'matematicas_g4_discreta',
    triggers: 'teoria de grafos nodos aristas arbol dijkstra camino mas corto bfs dfs redes',
    answer: 'Un grafo G = (V, E) modela relaciones mediante vértices V y aristas E. Los algoritmos BFS/DFS exploran conectividad en O(V+E), Dijkstra halla el camino más corto con pesos no negativos en O((V+E) log V), y los árboles recubridores mínimos optimizan redes eléctricas y de telecomunicaciones.'
  },
  {
    id: 'mat4_u3_criptografia_reticulos_pqc',
    category: 'matematicas_g4_criptografia',
    triggers: 'criptografia aritmetica modular rsa shor reticulos post cuantica ml-kem lwe seguridad matematica',
    answer: 'La criptografía clásica (RSA/ECC) depende de factorizar enteros grandes o logaritmos discretos, problemas vulnerables al algoritmo cuántico de Shor. La criptografía post-cuántica (como ML-KEM sobre retículos LWE) se apoya en hallar vectores cortos en retículos de alta dimensión, resistente a PCs clásicos y cuánticos.'
  },
  {
    id: 'mat4_u4_optimizacion_sgd_adamw',
    category: 'matematicas_g4_optimizacion',
    triggers: 'optimizacion convexa descenso gradiente sgd adamw funcion perdida regularizacion sobreajuste overfitting',
    answer: 'El descenso por gradiente actualiza parámetros θ ← θ − η·∇L(θ) siguiendo la pendiente negativa de la pérdida L. AdamW añade momento adaptativo y decaimiento de pesos desacoplado (L2) para converger rápido y evitar sobreajuste (overfitting), permitiendo entrenar redes como Kora-Brain v2 y Phasor-LoRA en CPU.'
  },
  {
    id: 'mat4_u4_normal_limite_central',
    category: 'matematicas_g4_estadistica',
    triggers: 'distribucion normal campana gauss teorema limite central intervalo confianza p valor estadistica inferencial',
    answer: 'El Teorema del Límite Central demuestra que el promedio de muchas variables aleatorias independientes tiende a una distribución Normal (campana de Gauss) sin importar la distribución original. Aproximadamente 68% de los datos cae dentro de ±1σ, 95% en ±2σ y 99.7% en ±3σ.'
  }
];

const ALL_MATH_GRADES_LESSONS = [
  ...MATH_G1_LESSONS,
  ...MATH_G2_LESSONS,
  ...MATH_G3_LESSONS,
  ...MATH_G4_LESSONS
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    MATH_G1_META, MATH_G1_LESSONS,
    MATH_G2_META, MATH_G2_LESSONS,
    MATH_G3_META, MATH_G3_LESSONS,
    MATH_G4_META, MATH_G4_LESSONS,
    ALL_MATH_GRADES_LESSONS
  };
}
