'use strict';

// ============================================================================
// AI/CURRICULUM/UI_UX_DESIGN_UNIV.JS — Academia Kora-Ingeniería
// Curso Universitario 4: Diseño UI/UX, Estilos y Experiencia de Usuario (7 U., 16 Lecc.)
//   U1: Psicología de Interfaz (Leyes de Fitts, Hick, Jakob y Miller)
//   U2: Ubicación de Botones, Jerarquía de Acciones y Prevención de Errores
//   U3: Leyes de Gestalt, Jerarquía Visual y Patrones de Lectura (F y Z)
//   U4: Sistemas de Diseño, Escala 8px, Color 60-30-10 y Tipografía
//   U5: Accesibilidad Universal (WCAG 2.2), Contraste y Teclado
//   U6: Estados de Interfaz, Microinteracciones y Feedback < 100 ms
//   U7: Diseño Responsivo Multi-Dispositivo y Heurísticas de Nielsen
// ============================================================================

const UI_UX_DESIGN_META = {
  courseId: 'ui_ux_design_univ',
  title: 'Diseño UI/UX y Estilos — Curso Universitario',
  units: [
    'UX-U1: Leyes de Fitts, Hick, Jakob y Carga Cognitiva',
    'UX-U2: Dónde Poner Cada Botón y Prevención de Errores',
    'UX-U3: Gestalt, Jerarquía Visual y Lectura F/Z',
    'UX-U4: Sistemas de Diseño, Escala 8px, Color y Tipografía',
    'UX-U5: Accesibilidad WCAG 2.2, Contraste y Teclado',
    'UX-U6: Estados de UI, Feedback < 100 ms y Microinteracciones',
    'UX-U7: Diseño Responsivo y Heurísticas de Nielsen'
  ]
};

const UI_UX_DESIGN_LESSONS = [
  // ---- UNIDAD 1: PSICOLOGÍA DE INTERFAZ ----
  {
    id: 'ux_u1_ley_fitts_hick',
    category: 'ux_u1',
    triggers: 'ley de fitts ley de hick tamano distancia boton tiempo de decision menos opciones menu simple',
    answer: 'La Ley de Fitts demuestra que el tiempo para pulsar un botón depende de su distancia y tamaño: las acciones frecuentes deben ser grandes y estar cerca de donde ya está el cursor o el pulgar. La Ley de Hick establece que el tiempo de decisión crece logarítmicamente con el número de opciones: agrupa controles en pestañas o pasos progresivos en lugar de mostrar 30 botones a la vez.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ux_u1_ley_jakob_miller',
    category: 'ux_u1',
    triggers: 'ley de jakob ley de miller carga cognitiva memoria de trabajo patrones conocidos convenciones interfaz',
    answer: 'La Ley de Jakob dice que los usuarios pasan la mayor parte del tiempo en otras apps y esperan que la tuya funcione con convenciones familiares (ej. enviar mensaje a la derecha de la caja de texto, cerrar arriba a la derecha, lupa para buscar). La Ley de Miller recuerda que la memoria de trabajo maneja ~5 a 7 bloques a la vez: divide formularios y paneles en tarjetas pequeñas y claras.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 2: UBICACIÓN DE BOTONES Y PREVENCIÓN DE ERRORES ----
  {
    id: 'ux_u2_ubicacion_botones',
    category: 'ux_u2',
    triggers: 'donde poner un boton mejor lugar ubicacion botones accion primaria secundaria destructiva eliminar cancelar confirmar',
    answer: 'Un botón va en un lugar mejor que en otro según el flujo visual y el riesgo de error: 1) Una sola acción primaria destacada por vista (color de acento fuerte), ubicada al final natural del flujo de lectura (derecha en escritorio, zona inferior accesible al pulgar en móvil); 2) Las acciones secundarias van en estilo neutro junto a la primaria; 3) Las acciones destructivas (Eliminar, Limpiar, Borrar) deben estar físicamente separadas, en color de alerta suave y con confirmación o Deshacer para evitar clics accidentales.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ux_u2_zona_pulgar_etiquetas',
    category: 'ux_u2',
    triggers: 'zona del pulgar ergonomia movil etiquetas claras verbos accion boton enviar guardar no usar aceptar generico',
    answer: 'En teléfonos móviles, el tercio inferior central es la zona natural del pulgar: ahí deben vivir la barra de entrada, navegación principal y CTA primario, mientras que acciones raras o peligrosas van arriba. Además, cada botón debe usar un verbo específico de su efecto ("Guardar .PHB", "Enviar", "Detener voz") en vez de etiquetas vagas como "Aceptar" o "OK".',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 3: GESTALT Y JERARQUÍA VISUAL ----
  {
    id: 'ux_u3_gestalt_proximidad',
    category: 'ux_u3',
    triggers: 'principios de gestalt proximidad similitud region comun figura fondo agrupar elementos tarjetas espaciado',
    answer: 'Los principios de Gestalt explican cómo el cerebro agrupa una interfaz en milisegundos: Proximidad (elementos cercanos se perciben relacionados; una etiqueta siempre va más cerca de su campo que del campo anterior), Similitud (botones con igual función comparten estilo), Región Común (tarjetas con borde sutil separan grupos) y Figura-Fondo (el contenido principal destaca claramente sobre el fondo).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ux_u3_jerarquia_visual_lectura',
    category: 'ux_u3',
    triggers: 'jerarquia visual patron en f patron en z escaneo visual punto focal espacio en blanco whitespace',
    answer: 'Los usuarios escanean antes de leer (patrón en F en paneles de texto y en Z en portadas). La jerarquía visual guía el ojo mediante tamaño, peso tipográfico, contraste y espacio en blanco (whitespace): el espacio vacío no es espacio desperdiciado, es lo que reduce la fatiga visual y hace evidente qué es lo más importante en la pantalla.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 4: SISTEMAS DE DISEÑO, ESCALA 8PX, COLOR Y TIPOGRAFÍA ----
  {
    id: 'ux_u4_tokens_escala_8px',
    category: 'ux_u4',
    triggers: 'sistema de diseno design tokens variables css escala 8px grilla espaciado ritmo visual consistencia estilos',
    answer: 'Un Sistema de Diseño define Design Tokens centralizados (variables CSS `--bg`, `--card`, `--accent`, `--ok`, `--danger`, radios y espaciados) para que toda la app se sienta coherente y cambiar un tema tome segundos. Usar una escala de espaciado múltiplo de 4px/8px (4, 8, 12, 16, 24, 32 px) produce alineación limpia y ritmo visual armonioso.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ux_u4_color_60_30_10',
    category: 'ux_u4',
    triggers: 'regla color 60 30 10 paleta oscura dark mode color semantico verde exito rojo peligro acento saturacion',
    answer: 'La regla de color 60-30-10 equilibra cualquier interfaz: 60% color dominante neutro (fondo oscuro o claro reposado que no cansa la vista), 30% color secundario para superficies y tarjetas, y 10% color de acento reservado para la acción primaria y estados activos. Los colores semánticos deben ser consistentes: verde para éxito/verificado, ámbar para advertencia, rojo solo para error o peligro.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ux_u4_tipografia_legibilidad',
    category: 'ux_u4',
    triggers: 'tipografia legibilidad tamano fuente interlineado line height ancho linea 45 75 caracteres monospace codigo',
    answer: 'Para lectura cómoda usa máximo 2 familias tipográficas (una sans-serif limpia para interfaz y una monospace para código, métricas y fórmulas). Mantén texto de cuerpo en 14–16 px con interlineado de 1.45–1.6 y longitud de línea de 45 a 75 caracteres: líneas demasiado largas cansan el ojo al volver al margen izquierdo.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 5: ACCESIBILIDAD WCAG 2.2 ----
  {
    id: 'ux_u5_wcag_contraste',
    category: 'ux_u5',
    triggers: 'accesibilidad wcag contraste 4.5 1 texto legible daltonismo no depender solo del color iconos etiquetas',
    answer: 'El estándar WCAG 2.2 AA exige una relación de contraste mínima de 4.5:1 para texto normal y 3:1 para texto grande e iconos interactivos. Nunca comuniques un estado únicamente con color (pensando en personas con daltonismo): acompaña siempre el color con icono y texto claro (ej. "✅ VERIFICADO" o "⚠️ Error").',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ux_u5_teclado_semantica',
    category: 'ux_u5',
    triggers: 'navegacion por teclado focus visible html semantico aria labels lectores pantalla formularios accesibles',
    answer: 'Toda interfaz accesible debe operarse también sin ratón: usa elementos HTML semánticos (`<button>`, `<input>`, `<label>`, `<main>`), mantén visible el contorno `:focus-visible`, respeta el orden lógico de `Tab`, añade atributos `name`/`aria-label` a controles sin texto visible y permite enviar con `Enter` o cerrar diálogos con `Escape`.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 6: ESTADOS DE INTERFAZ Y MICROINTERACCIONES ----
  {
    id: 'ux_u6_estados_ui_feedback',
    category: 'ux_u6',
    triggers: 'estados de interfaz empty state estado vacio loading skeleton cargando error accionable feedback 100 ms latencia',
    answer: 'Toda vista profesional diseña explícitamente sus 5 estados: 1) Estado vacío (guía amable que invita a la primera acción), 2) Cargando (progreso claro y no bloqueante), 3) Éxito, 4) Error accionable (qué pasó y cómo solucionarlo) y 5) Parcial/Offline. El feedback visual tras un clic debe ocurrir en < 100 ms para sentirse instantáneo.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ux_u6_microinteracciones_movimiento',
    category: 'ux_u6',
    triggers: 'microinteracciones animaciones transiciones suaves 150 250 ms prefers reduced motion ahorro bateria gpu',
    answer: 'Las microinteracciones (hover sutil, transición de pestaña de 150–250 ms, pulso de voz del avatar) confirman causa y efecto sin distraer. Deben animar propiedades baratas en GPU (`transform`, `opacity`), respetar `prefers-reduced-motion` para usuarios sensibles al movimiento y entrar en reposo (`20 FPS` / `0 Hz`) cuando no hay actividad para ahorrar batería.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 7: DISEÑO RESPONSIVO Y HEURÍSTICAS DE NIELSEN ----
  {
    id: 'ux_u7_responsivo_mobile_first',
    category: 'ux_u7',
    triggers: 'diseno responsivo responsive mobile first area tactil 44 px flex wrap sin scroll horizontal breakpoints',
    answer: 'El diseño responsivo adapta la estructura al espacio real sin esconder funciones esenciales: usa contenedores flexibles (`flex-wrap`, `grid` adaptable, `clamp()`), garantiza áreas táctiles mínimas de 44×44 px en móvil para evitar clics fallidos, elimina el desbordamiento horizontal y prioriza el contenido principal sobre paneles secundarios en pantallas estrechas.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ux_u7_heuristicas_nielsen',
    category: 'ux_u7',
    triggers: 'heuristicas de nielsen usabilidad visibilidad estado del sistema control libertad usuario deshacer consistencia reconocimiento',
    answer: 'Las Heurísticas de Jakob Nielsen son el estándar de auditoría UX: 1) Visibilidad del estado del sistema (ej. pill de FPS, red bloqueada y perfil Eco siempre visibles); 2) Control y libertad (botón Callar/Barge-In, Limpiar y Deshacer); 3) Consistencia y estándares; 4) Prevención de errores; 5) Reconocimiento antes que recuerdo (botones rápidos visibles); y 6) Diseño estético y minimalista.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ux_u7_auditoria_ui_antes_editar',
    category: 'ux_u7',
    triggers: 'auditoria ui ux antes de editar interfaz revisar desbordamiento contraste jerarquia botones pruebas visuales chrome',
    answer: 'Antes de modificar la interfaz de una app como Kora-Omnia, aplica una auditoría UX de 5 puntos: 1) ¿Está claro cuál es la acción principal y por qué está en ese lugar?; 2) ¿Hay texto recortado, botones montados o scroll horizontal?; 3) ¿Cumple contraste WCAG y estados focus?; 4) ¿Las acciones destructivas o permisos externos están protegidos?; 5) ¿Se verificó visualmente con 0 errores de consola?',
    confidenceTag: 'VERIFICADO'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    UI_UX_DESIGN_META,
    UI_UX_DESIGN_LESSONS
  };
}
