'use strict';

// ============================================================================
// AI/CURRICULUM/SOFTWARE_DESIGN_UNIV.JS — Academia Kora-Ingeniería
// Curso Universitario 2: Diseño de Software (7 Unidades, 16 Lecciones)
//   U1: Código Limpio, Nombres Significativos y Funciones Puras
//   U2: Diseño por Contrato, Precondiciones, Postcondiciones e Invariantes
//   U3: Modelado de Dominio (DDD: Entidades, Value Objects y Lenguaje Ubicuo)
//   U4: Diseño de APIs, Contratos Estables, Idempotencia y SemVer
//   U5: Manejo de Errores, Fail-Fast y Degradación Elegante
//   U6: Code Smells y Técnicas de Refactorización Segura
//   U7: Complejidad Algorítmica (Big-O), Estructuras de Datos y Code Review
// ============================================================================

const SOFTWARE_DESIGN_META = {
  courseId: 'software_design_univ',
  title: 'Diseño de Software — Curso Universitario',
  units: [
    'DIS-U1: Código Limpio, Nombres y Funciones Puras',
    'DIS-U2: Diseño por Contrato e Invariantes',
    'DIS-U3: Modelado de Dominio (DDD) y Lenguaje Ubicuo',
    'DIS-U4: Diseño de APIs, Idempotencia y SemVer',
    'DIS-U5: Manejo de Errores y Degradación Elegante',
    'DIS-U6: Code Smells y Refactorización Segura',
    'DIS-U7: Complejidad Big-O, Estructuras y Code Review'
  ]
};

const SOFTWARE_DESIGN_LESSONS = [
  // ---- UNIDAD 1: CÓDIGO LIMPIO Y FUNCIONES PURAS ----
  {
    id: 'dis_u1_codigo_limpio_nombres',
    category: 'dis_u1',
    triggers: 'codigo limpio clean code nombres significativos legibilidad funciones pequenas una sola tarea comentarios utiles',
    answer: 'El código se lee diez veces más de lo que se escribe. Un diseño limpio usa nombres que revelan intención (ej. `calcTorqueNm` en vez de `f2`), funciones cortas que hacen una sola tarea al mismo nivel de abstracción y pocos parámetros. Los comentarios deben explicar el PORQUÉ de una decisión o invariante física, nunca repetir literalmente lo que el código ya dice.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'dis_u1_funciones_puras_estado',
    category: 'dis_u1',
    triggers: 'funciones puras efectos secundarios side effects determinismo inmutabilidad mutacion controlada buffers preasignados',
    answer: 'Una función pura siempre devuelve la misma salida para las mismas entradas y no altera estado global oculto, lo que facilita probarla y paralelizarla. En sistemas Zero-GC de alto rendimiento se logra el mismo determinismo escribiendo explícitamente en buffers de salida preasignados (`outBuf`), evitando mutaciones ocultas y manteniendo 0.0 B de asignaciones en el Heap.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 2: DISEÑO POR CONTRATO E INVARIANTES ----
  {
    id: 'dis_u2_contratos_invariantes',
    category: 'dis_u2',
    triggers: 'diseno por contrato precondiciones postcondiciones invariantes de clase aserciones estados imposibles',
    answer: 'El Diseño por Contrato (Bertrand Meyer) define tres garantías explícitas en cada módulo: 1) Precondiciones (qué debe cumplirse al entrar, ej. divisor ≠ 0, buffer con tamaño suficiente); 2) Postcondiciones (qué garantiza la salida); 3) Invariantes (propiedades que siempre permanecen verdaderas, como conservación de saldo o 0.0 B Heap). Hacer imposibles los estados inválidos elimina familias enteras de bugs.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'dis_u2_validacion_fronteras',
    category: 'dis_u2',
    triggers: 'validacion en fronteras fail fast fallar rapido tipos estrictos entradas externas sanitizacion confianza cero',
    answer: 'Valida siempre en las fronteras del sistema (entrada del usuario, archivos binarios `.phm`/`.phb`, red o hardware) y falla rápido (Fail-Fast) con mensajes claros y accionables si un dato es inválido. Una vez validado en la frontera, el núcleo interno opera sobre datos confiables y tipados sin llenar los bucles críticos de comprobaciones redundantes.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 3: MODELADO DE DOMINIO (DDD) ----
  {
    id: 'dis_u3_ddd_entidades_vo',
    category: 'dis_u3',
    triggers: 'modelado de dominio ddd domain driven design entidad value object objeto de valor agregado lenguaje ubicuo',
    answer: 'En Domain-Driven Design (DDD), el código habla el mismo Lenguaje Ubicuo que los expertos del dominio. Se distinguen Entidades (tienen identidad única que persiste aunque cambien sus atributos, ej. un usuario o una neurona) de Value Objects (se definen solo por sus valores y son inmutables, ej. un vector de coordenadas o una magnitud con unidad SI). Un Agregado agrupa objetos bajo una raíz que protege sus invariantes.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'dis_u3_separar_dominio_ui',
    category: 'dis_u3',
    triggers: 'separar dominio de ui dto modelos de vista desacoplar logica presentacion modelo vista controlador mvvm',
    answer: 'Nunca mezcles cálculos de negocio ni reglas físicas dentro de manejadores de clics de interfaz. El dominio modela el problema real independientemente de cómo se dibuje en pantalla; la capa de presentación solo proyecta ese estado (DTO/ViewModel) y traduce interacciones del usuario en comandos claros hacia el núcleo.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 4: DISEÑO DE APIS Y CONTRATOS ESTABLES ----
  {
    id: 'dis_u4_apis_minima_sorpresa',
    category: 'dis_u4',
    triggers: 'diseno de api principio de minima sorpresa consistencia firmas claras parametros opciones valores por defecto',
    answer: 'Una buena API cumple el Principio de Mínima Sorpresa: nombres coherentes, orden consistente de argumentos, valores por defecto seguros y resultados predecibles. Cuando una función necesita múltiples configuraciones opcionales, usar un objeto de opciones documentado (`opts = {}`) evita listas largas de parámetros posicionales propensos a error.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'dis_u4_idempotencia_semver',
    category: 'dis_u4',
    triggers: 'idempotencia versionado semantico semver retrocompatibilidad contratos binarios magic header migracion',
    answer: 'Una operación es idempotente si ejecutarla varias veces produce el mismo efecto que ejecutarla una sola vez (clave en sincronización P2P y guardado de archivos). El Versionado Semántico (`MAYOR.MENOR.PARCHE`) y las cabeceras binarias con versión (`PHM1`, `PHB1`, `PHL1`) garantizan retrocompatibilidad y migraciones limpias sin romper archivos antiguos del usuario.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 5: MANEJO DE ERRORES Y RESILIENCIA ----
  {
    id: 'dis_u5_manejo_errores',
    category: 'dis_u5',
    triggers: 'manejo de errores excepciones errores recuperables bugs no silenciar catch mensajes accionables limpieza finally',
    answer: 'Distingue entre errores recuperables del entorno (archivo faltante, permiso denegado, dato incompleto) y bugs de programación. Nunca silencies errores críticos con bloques `catch` vacíos; libera siempre recursos (archivos, workers, sockets) en `finally`, preserva el estado consistente y muestra al usuario un mensaje claro explicando qué pasó y cómo resolverlo.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'dis_u5_degradacion_elegante',
    category: 'dis_u5',
    triggers: 'degradacion elegante graceful degradation resiliencia fallback automatico tolerancia a fallos hardware limitado',
    answer: 'La degradación elegante permite que el software siga funcionando de forma útil cuando falta una capacidad avanzada en lugar de colapsar: por ejemplo, pasar automáticamente de multi-hilo a 1-hilo en PCs de 1 núcleo o en `file://`, o de WebGL2 a modo ligero cuando la pestaña está oculta, manteniendo siempre la corrección funcional.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 6: CODE SMELLS Y REFACTORIZACIÓN SEGURA ----
  {
    id: 'dis_u6_code_smells',
    category: 'dis_u6',
    triggers: 'code smells malos olores de codigo god class clase dios metodo largo codigo duplicado dry feature envy primitive obsession',
    answer: 'Los Code Smells son síntomas estructurales de diseño frágil: God Class (una clase gigante que lo hace todo), Long Method (funciones interminables imposibles de razonar), Código Duplicado (viola DRY: si corriges un bug en un sitio lo olvidas en el otro), Feature Envy (un módulo manipula más datos ajenos que propios) y Primitive Obsession (pasar strings/números sin unidad ni tipo).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'dis_u6_refactorizacion_segura',
    category: 'dis_u6',
    triggers: 'refactorizacion segura refactoring extract function reemplazar condicional por tabla polimorfismo sin cambiar comportamiento',
    answer: 'Refactorizar es mejorar la estructura interna del código SIN cambiar su comportamiento observable. Se hace en pasos pequeños respaldados por pruebas automatizadas: extraer funciones cohesivas (`Extract Function`), reemplazar cadenas gigantes de `if/else` por tablas de datos o estrategias, y eliminar código muerto solo tras verificar todas las referencias.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 7: COMPLEJIDAD BIG-O, ESTRUCTURAS Y CODE REVIEW ----
  {
    id: 'dis_u7_complejidad_bigo',
    category: 'dis_u7',
    triggers: 'complejidad algoritmica notacion big o tiempo espacio o1 ologn on on2 cuello de botella perfilado medir antes de optimizar',
    answer: 'La notación Big-O describe cómo crece el costo al aumentar los datos: O(1) acceso directo por índice/hash, O(log N) búsqueda binaria o índices jerárquicos, O(N) recorrido lineal y O(N²) bucles anidados peligrosos a gran escala. Regla de oro de rendimiento: mide primero con un benchmark real dónde está el cuello de botella antes de micro-optimizar.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'dis_u7_estructuras_datos',
    category: 'dis_u7',
    triggers: 'estructuras de datos elegir arreglo contiguo tabla hash cola circular grafo csr indice invertido trade off memoria',
    answer: 'Elegir la estructura de datos correcta simplifica todo el algoritmo: arreglos contiguos tipados (`Float32Array`/`Int32Array`) para cálculo numérico y SoA; tablas hash (`Map`/`Set`) para búsquedas O(1) por clave; colas circulares para audio/streaming sin asignaciones; y formato CSR (`offsets + indices`) para grafos y routers jerárquicos compactos.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'dis_u7_code_review_checklist',
    category: 'dis_u7',
    triggers: 'code review revision de codigo checklist calidad antes de aceptar cambio bugs borde seguridad memoria pruebas',
    answer: 'Un buen Code Review evalúa el cambio con rigor y respeto usando un checklist concreto: 1) ¿Cumple el objetivo sin cambios fuera de alcance?; 2) ¿Respeta contratos, casos borde (cero, vacío, negativo, nulo) e invariantes Zero-GC?; 3) ¿Hay riesgos de seguridad o fugas de recursos?; 4) ¿Es legible y tiene pruebas automatizadas que demuestren que funciona y no rompe nada?',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'dis_u7_diseno_evolutivo',
    category: 'dis_u7',
    triggers: 'diseno evolutivo incremental cambiar codigo existente compatibilidad regresiones deuda tecnica controlada',
    answer: 'El diseño evolutivo construye sistemas que mejoran iteración tras iteración sin reescrituras destructivas: aislar la nueva capacidad detrás de una interfaz limpia, verificar su rendimiento y memoria frente a la línea base anterior, y mantener el 100% de la batería de pruebas de regresión en verde en cada entrega.',
    confidenceTag: 'VERIFICADO'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    SOFTWARE_DESIGN_META,
    SOFTWARE_DESIGN_LESSONS
  };
}
