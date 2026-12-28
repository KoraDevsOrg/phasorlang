'use strict';

// ============================================================================
// AI/CURRICULUM/SOFTWARE_ARCHITECTURE_UNIV.JS — Academia Kora-Ingeniería
// Curso Universitario 1: Arquitectura de Software (7 Unidades, 16 Lecciones)
//   U1: Fundamentos, Atributos de Calidad (ISO 25010) y Trade-offs (ADR)
//   U2: Principios SOLID, Alta Cohesión, Bajo Acoplamiento y Composición
//   U3: Estilos Arquitectónicos (Capas, Clean/Hexagonal, Eventos, Microkernel)
//   U4: Patrones de Diseño GoF (Creacionales, Estructurales y Comportamiento)
//   U5: Arquitectura de Alto Rendimiento (DOD/SoA, Zero-GC, Concurrencia Lock-Free)
//   U6: Arquitectura Local-First, Seguridad por Diseño y Mínimo Privilegio
//   U7: Evolución Segura, Pirámide de Pruebas y Regresión Continua
// ============================================================================

const SOFTWARE_ARCH_META = {
  courseId: 'software_architecture_univ',
  title: 'Arquitectura de Software — Curso Universitario',
  units: [
    'ARQ-U1: Fundamentos, Calidad y Trade-offs (ADR)',
    'ARQ-U2: Principios SOLID y Cohesión/Acoplamiento',
    'ARQ-U3: Estilos: Clean, Hexagonal, Eventos y Microkernel',
    'ARQ-U4: Patrones de Diseño GoF y Object Pool Zero-GC',
    'ARQ-U5: Rendimiento DOD/SoA, Caché y Concurrencia Lock-Free',
    'ARQ-U6: Local-First, Seguridad por Diseño y Default-Deny',
    'ARQ-U7: Evolución Segura, Pirámide de Pruebas y Regresión'
  ]
};

const SOFTWARE_ARCH_LESSONS = [
  // ---- UNIDAD 1: FUNDAMENTOS, ATRIBUTOS DE CALIDAD Y TRADE-OFFS ----
  {
    id: 'arq_u1_fundamentos_calidad',
    category: 'arq_u1',
    triggers: 'que es arquitectura de software atributos de calidad iso 25010 rendimiento mantenibilidad escalabilidad portabilidad eficiencia energetica',
    answer: 'La arquitectura de software es el conjunto de decisiones estructurales difíciles de cambiar que organizan un sistema en componentes, fronteras y contratos. Se guía por atributos de calidad (ISO 25010): rendimiento, eficiencia energética, mantenibilidad, seguridad, fiabilidad y portabilidad. Una buena arquitectura hace que los cambios futuros sean baratos y seguros.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'arq_u1_tradeoffs_adr',
    category: 'arq_u1',
    triggers: 'trade off compromisos arquitectonicos adr registro de decisiones arquitectura deuda tecnica sobreingenieria yagni kiss',
    answer: 'En arquitectura no existe una solución perfecta, solo trade-offs (compromisos): por ejemplo, velocidad vs consumo de RAM, o flexibilidad vs simplicidad. Los ADR (Architecture Decision Records) documentan el contexto, la decisión y sus consecuencias. Principios como KISS (mantenerlo simple) y YAGNI (no construir lo que aún no necesitas) evitan la sobreingeniería y la deuda técnica.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 2: PRINCIPIOS SOLID Y COHESIÓN/ACOPLAMIENTO ----
  {
    id: 'arq_u2_solid_srp_ocp_lsp',
    category: 'arq_u2',
    triggers: 'principios solid responsabilidad unica srp abierto cerrado ocp sustitucion liskov lsp extensible sin modificar',
    answer: 'Los tres primeros principios SOLID estructuran módulos limpios: 1) SRP (Responsabilidad Única): cada módulo debe tener una sola razón de cambio; 2) OCP (Abierto/Cerrado): abierto a extensión mediante plugins o estrategias, pero cerrado a modificar código estable; 3) LSP (Sustitución de Liskov): cualquier implementación derivada debe poder sustituir a su contrato base sin romper invariantes.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'arq_u2_solid_isp_dip',
    category: 'arq_u2',
    triggers: 'segregacion de interfaces isp inversion de dependencias dip inyeccion abstracciones desacoplar nucleo',
    answer: 'ISP (Segregación de Interfaces) indica que es mejor tener varias interfaces pequeñas y específicas que una gigante que obligue a implementar métodos inútiles. DIP (Inversión de Dependencias) exige que el núcleo de negocio dependa de abstracciones (contratos), nunca de detalles concretos de infraestructura como un navegador, base de datos o sistema operativo específico.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'arq_u2_cohesion_acoplamiento',
    category: 'arq_u2',
    triggers: 'alta cohesion bajo acoplamiento ley de demeter composicion sobre herencia modularidad fronteras limpias',
    answer: 'La regla de oro del diseño modular es alta cohesión (todo dentro de un módulo trabaja junto por un mismo propósito) y bajo acoplamiento (los módulos se conocen solo por contratos mínimos). Preferir composición sobre herencia evita jerarquías rígidas, y la Ley de Demeter ("habla solo con tus vecinos directos") impide cadenas frágiles de dependencias ocultas.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 3: ESTILOS ARQUITECTÓNICOS ----
  {
    id: 'arq_u3_clean_hexagonal',
    category: 'arq_u3',
    triggers: 'clean architecture arquitectura limpia hexagonal puertos y adaptadores dominio infraestructura regla de dependencia',
    answer: 'Clean Architecture y la Arquitectura Hexagonal (Puertos y Adaptadores) colocan el dominio y la lógica pura en el centro, sin dependencias externas. La UI, la red, el almacenamiento y el hardware viven en capas exteriores conectadas mediante puertos (interfaces) y adaptadores. Así, el núcleo aritmético y lógico puede probarse en milisegundos sin abrir navegadores ni servidores.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'arq_u3_eventos_pipes',
    category: 'arq_u3',
    triggers: 'arquitectura orientada a eventos event driven pub sub pipes and filters tuberias filtros reactiva desacoplada',
    answer: 'La arquitectura orientada a eventos (Event-Driven) desacopla productores y consumidores: el sistema solo trabaja cuando ocurre un evento (ideal para ahorro energético 0 Hz en reposo). El estilo Pipes & Filters encadena etapas puras e independientes (ej. lexer → parser → optimizador → emisor WASM/C99), facilitando probar y reemplazar cada etapa por separado.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'arq_u3_microkernel_plugins',
    category: 'arq_u3',
    triggers: 'arquitectura microkernel nucleo minimo plugins extensiones modulos registrables extensibilidad ide',
    answer: 'La arquitectura Microkernel (o de plugins) mantiene un núcleo mínimo, estable y ultrarrápido encargado solo de las operaciones esenciales, mientras que las capacidades especializadas (UI, física, audio, IA, robótica, criptografía) se registran como módulos enchufables con un contrato uniforme. Es el estilo ideal para lenguajes, IDEs y agentes evolutivos.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 4: PATRONES DE DISEÑO GOF ----
  {
    id: 'arq_u4_patrones_creacionales_pool',
    category: 'arq_u4',
    triggers: 'patrones creacionales factory builder singleton object pool reciclaje de objetos zero gc memoria',
    answer: 'Los patrones creacionales controlan cómo se instancian recursos: Factory encapsula la creación según el tipo, Builder construye objetos complejos paso a paso, y Object Pool preasigna un banco fijo de instancias/buffers al inicio para reutilizarlas con reset() en lugar de crear basura en el Heap — patrón indispensable en sistemas Zero-GC de 90-120 FPS.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'arq_u4_patrones_estructurales',
    category: 'arq_u4',
    triggers: 'patrones estructurales adapter facade fachada proxy decorator puente bridge envolver subsistemas',
    answer: 'Los patrones estructurales organizan relaciones entre módulos: Adapter traduce una interfaz incompatible a otra esperada; Facade ofrece una puerta sencilla frente a un subsistema complejo (como un motor multimodal); Proxy controla el acceso a un recurso (por ejemplo, un sandbox que bloquea la red hasta que el usuario autorice); Decorator añade capacidades sin alterar la clase original.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'arq_u4_patrones_comportamiento',
    category: 'arq_u4',
    triggers: 'patrones de comportamiento strategy estrategia observer observador command comando state estado maquina de estados',
    answer: 'Los patrones de comportamiento coordinan algoritmos y estados: Strategy permite intercambiar algoritmos en tiempo de ejecución (ej. perfil Ecológico vs Turbo o 1-Hilo vs Multi-Hilo); Observer notifica cambios sin acoplar emisores; Command encapsula acciones permitiendo deshacer (Undo/Redo); State modela transiciones limpias evitando condicionales gigantes.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 5: ALTO RENDIMIENTO, MEMORIA Y CONCURRENCIA ----
  {
    id: 'arq_u5_dod_soa_cache',
    category: 'arq_u5',
    triggers: 'data oriented design diseno orientado a datos soa aos estructura de arreglos localidad de cache l1 l2 simd',
    answer: 'El Diseño Orientado a Datos (DOD) organiza la memoria según cómo la CPU la lee: en lugar de Arreglo de Objetos dispersos (AoS), usa Estructura de Arreglos contiguos (SoA, ej. Float32Array planos). Esto maximiza los aciertos en caché L1/L2, elimina indirecciones de punteros, habilita vectorización SIMD y logra aceleraciones de 5× a 20× con 0.0 B de asignaciones por iteración.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'arq_u5_concurrencia_lockfree',
    category: 'arq_u5',
    triggers: 'concurrencia paralelismo multihilo lock free atomics sharedarraybuffer race condition deadlock condicion de carrera',
    answer: 'En programación concurrente, los bugs más graves son las condiciones de carrera (dos hilos escribiendo la misma memoria sin sincronización) y los deadlocks (hilos bloqueados esperándose mutuamente). Las arquitecturas modernas usan memoria compartida inmutable para pesos + partición disjunta de filas por hilo + barreras atómicas (`Atomics.wait`/`notify`) que consumen 0% CPU en reposo.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 6: LOCAL-FIRST Y SEGURIDAD POR DISEÑO ----
  {
    id: 'arq_u6_local_first_p2p',
    category: 'arq_u6',
    triggers: 'arquitectura local first offline primero p2p sin servidores sincronizacion delta soberania de datos privacidad',
    answer: 'La arquitectura Local-First coloca los datos y el cómputo en el dispositivo del usuario como fuente primaria de verdad, funcionando 100% offline con latencia cero. Cuando dos dispositivos interactúan, intercambian únicamente deltas compactos firmados y cifrados P2P, reduciendo drásticamente el ancho de banda, el gasto energético en centros de datos y la dependencia de terceros.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'arq_u6_seguridad_por_diseno',
    category: 'arq_u6',
    triggers: 'seguridad por diseno minimo privilegio default deny validar entradas inyeccion cifrado autenticado aead defensa en profundidad',
    answer: 'La seguridad por diseño no es un parche final sino una invariante estructural: 1) Default-Deny (todo permiso externo bloqueado hasta autorización explícita), 2) Principio de Mínimo Privilegio (cada módulo solo accede a lo estrictamente necesario), 3) Validación estricta de entradas contra inyección de código, y 4) Cifrado autenticado (AEAD/MAC) para detectar cualquier manipulación.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 7: EVOLUCIÓN SEGURA Y PRUEBAS ----
  {
    id: 'arq_u7_pruebas_evolucion_segura',
    category: 'arq_u7',
    triggers: 'piramide de pruebas pruebas unitarias integracion regresion invariantes refactoring seguro evolucion segura autoedicion editar codigo propio protocolo de cambio',
    answer: 'Antes de modificar un sistema en producción (y más aún al auto-editar sus propios archivos), un arquitecto sigue un protocolo estricto: 1) Leer y comprender los contratos e invariantes existentes; 2) Diseñar el cambio mínimo y aislado; 3) Mostrar diff y pedir aprobación humana ante cambios críticos; 4) Ejecutar la pirámide completa de pruebas (unitarias, integración, regresión y Zero-GC) y revertir automáticamente si algún gate falla.',
    confidenceTag: 'VERIFICADO'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    SOFTWARE_ARCH_META,
    SOFTWARE_ARCH_LESSONS
  };
}
