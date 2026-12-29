'use strict';

// ============================================================================
// AI/CURRICULUM/PHASORLANG_MASTERY_UNIV.JS — Academia Kora-Ingeniería
// Curso Universitario 3: Dominio de PhasorLang v2 & Mapa Propio (7 U., 16 Lecc.)
//   U1: Filosofía, Sintaxis .ph, Módulos import y Plantilla Chronos IDE
//   U2: Registros Hardware PVM (R250..R255) y Memoria Plana SoA
//   U3: Invariante Zero-GC (0.0 B Heap) y Modo Ecológico (0 Hz / ≤25% CPU)
//   U4: Kora-IR, Compilación Dual WASM SIMD + C99 y Cálculo Continuo GPU
//   U5: Formatos Binarios Soberanos (.PHM, .PHB, .PHL, .PHV, .PHO, .PHI, .KORA)
//   U6: Mapa Exacto de los Archivos que Construyen a Kora-Omnia
//   U7: Bundling Standalone HTML, Reglas Anti-Fuga y Laboratorio lab/runner.js
// ============================================================================

const PHASORLANG_MASTERY_META = {
  courseId: 'phasorlang_mastery_univ',
  title: 'PhasorLang v2 & Mapa Propio — Curso Universitario',
  units: [
    'PH-U1: Sintaxis .ph, Módulos import y Chronos IDE',
    'PH-U2: Registros Hardware R250..R255 y Memoria SoA',
    'PH-U3: Invariante Zero-GC y Modo Ecológico No Invasivo',
    'PH-U4: Kora-IR, WASM SIMD, C99 y Cálculo Continuo GPU',
    'PH-U5: Formatos Binarios (.PHM, .PHB, .PHL, .PHV, .PHO, .PHI, .KORA)',
    'PH-U6: Mapa Exacto de los Archivos de Kora-Omnia',
    'PH-U7: Bundling HTML Standalone y Certificación lab/runner.js'
  ]
};

const PHASORLANG_MASTERY_LESSONS = [
  // ---- UNIDAD 1: SINTAXIS .PH Y CHRONOS IDE ----
  {
    id: 'ph_u1_sintaxis_modulos_plantilla',
    category: 'ph_u1',
    triggers: 'sintaxis phasorlang archivos ph directiva import plantilla template_new_project main.ph chronos ide screens',
    answer: 'En PhasorLang, el usuario desarrolla exclusivamente en archivos `.ph` modulares conectados con `import`. Todo nuevo proyecto parte de `samples/template_new_project/main.ph` con el contenedor espacial (`lib/ui_spatial_main.ph`), marco 8D (`lib/ui_window_frame.ph`), scroll 2D (`lib/ui_scrollbar.ph`), catálogo reutilizable (`lib/ui_components.ph`) y una pantalla inicial `Screen 1` con Scissor Clipping. El HTML final nunca se edita a mano: se genera al compilar.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ph_u1_soberania_poliglota',
    category: 'ph_u1',
    triggers: 'soberania phasorlang emancipacion sketchware poliglota koradevs standalone html un solo archivo offline',
    answer: 'PhasorLang es 100% independiente de entornos cerrados y servidores externos: compila a un único archivo HTML autocontenido ejecutable en cualquier navegador o dispositivo offline, y a WASM/C99 nativo. Dentro del ecosistema abierto KoraDevs convive con módulos en Rust, C++, Python, JavaScript y Java, siendo PhasorLang el motor de máximo rendimiento y mínimo consumo.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 2: REGISTROS HARDWARE Y MEMORIA SOA ----
  {
    id: 'ph_u2_registros_hardware_pvm',
    category: 'ph_u2',
    triggers: 'registros hardware pvm r250 r251 r252 r253 r254 r255 viewport cursor clic scroll puente ciego host',
    answer: 'En PhasorLang la lógica de layout, wrap de texto y UI vive 100% en el lenguaje; el host actúa solo como puente ciego mediante 6 registros hardware de la PVM: `R250` (ancho viewport), `R251` (alto viewport), `R252` (cursor X), `R253` (cursor Y), `R254` (pulsación 0.0 libre / 1.0 sostenida) y `R255` (delta de rueda scroll). El mapa AOT asigna señales globales en `R0..R225`.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ph_u2_memoria_plana_soa',
    category: 'ph_u2',
    triggers: 'memoria plana soa zero gc evitar pausas garbage collector arquitectura phasor arreglos tipados float32array float64array int32array buffers preasignados sin objetos en bucle',
    answer: 'PhasorLang almacena entidades, matrices y señales en arreglos planos contiguos (SoA: `Float32Array`, `Float64Array`, `Int32Array`, `Uint8Array`) preasignados una sola vez en `constructor`/`init()`. Dentro de bucles críticos (`tick()`, `render()`, `onDraw()`, `forwardToken()`) está prohibido crear `new Array`, `new Object`, objetos temporales o concatenaciones de strings.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 3: INVARIANTE ZERO-GC Y MODO ECOLÓGICO ----
  {
    id: 'ph_u3_zero_gc_medicion',
    category: 'ph_u3',
    triggers: 'invariante zero gc 0.0 b heap medir harness diferencial 2 puntos expose gc fuga de memoria',
    answer: 'El invariante Zero-GC exige `≤ 1.0 B` (ideal `0.0 B`) de asignaciones Heap por iteración en rutas críticas. `lab/harness.js` lo audita con `node --expose-gc` midiendo el diferencial de 2 puntos `(ΔH(2N) − ΔH(N)) / N` tras calentamiento JIT y doble GC forzado, cancelando el ruido de V8 para exponer fugas reales.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ph_u3_modo_ecologico_adaptativo',
    category: 'ph_u3',
    triggers: 'modo ecologico no invasivo 25 por ciento cpu atomics wait 0 hz reposo 20 fps escalamiento dinamico 1 core 64 cores',
    answer: 'Kora-Omnia nunca satura el PC del usuario por defecto: `compiler/phasor_mt_pool.js` escala dinámicamente desde 1 núcleo o `file://` (1-hilo seguro, 0 errores) hasta 64+ núcleos, eligiendo por defecto el perfil `🌿 Ecológico` (≤25% CPU, Workers dormidos en `Atomics.wait` a 0% CPU en reposo) y regulación GPU (`0 Hz` en pestaña oculta, `20 FPS` en reposo, `60 FPS` al interactuar).',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 4: KORA-IR, WASM SIMD, C99 Y CÁLCULO CONTINUO ----
  {
    id: 'ph_u4_kora_ir_wasm_c99',
    category: 'ph_u4',
    triggers: 'kora ir compilacion dual wasm binario simd 128 bit vpmaddwd c99 zero heap microcontroladores robotica',
    answer: 'Kora-IR optimiza el código intermedio (plegado de constantes, llamadas `CALL/RET` compactas) y emite hacia múltiples destinos sin dependencias: WebAssembly binario con instrucciones SIMD 128-bit (`v128`, kernels de ~380 B ejecutados in-place sobre `WebAssembly.Memory`) y código C99 puro Zero-Heap (0 `malloc`/`free`) para microcontroladores y robótica.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ph_u4_calculo_continuo_gpu',
    category: 'ph_u4',
    triggers: 'calculo continuo espectral chebyshev clenshaw shader webgl2 glsl wgsl 384 bytes sin frames',
    answer: 'En lugar de recalcular millones de puntos frame por frame en CPU, `compiler/continuous_engine.js` ajusta polinomios espectrales de Chebyshev, integra y deriva analíticamente y envía `< 384 B` de coeficientes a un shader continuo GLSL/WGSL que evalúa Clenshaw por píxel con resolución infinita (> 30,000× menos evaluaciones y precisión < 1e-12).',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 5: FORMATOS BINARIOS SOBERANOS ----
  {
    id: 'ph_u5_formatos_ia_phm_phb_phl',
    category: 'ph_u5',
    triggers: 'formatos binarios phm phb phl q4_0_soa embeddedphb embeddedphl pesos 512d adaptador lora',
    answer: 'La familia binaria de IA soberana de Kora usa cabeceras mágicas explícitas: `.PHM` (`PHM1`) almacena Transformers cuantizados `PHM_Q4_0_SOA` cargados Zero-Copy en `WebAssembly.Memory` (y puede embeber `embeddedPhb` y `embeddedPhl` en 1 solo archivo); `.PHB` (`PHB1`) guarda pesos FP32 512-D de `KoraBrainV2ZeroGC` bit a bit; `.PHL` (`PHL1`) guarda adaptadores Phasor-LoRA entrenados en CPU.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ph_u5_formatos_multimodal_kora',
    category: 'ph_u5',
    triggers: 'formatos binarios phv voz pho ocr phi imaginacion 3d boveda kora chacha20 mac post cuantica',
    answer: 'Los formatos multimodales soberanos minimizan espacio y energía: `.PHV` (`PHV1`) comprime sílabas humanas con IMA-ADPCM 4-bit (8×↓) y modula 5 roles por TD-PSOLA; `.PHO` (`PHO1`) guarda prototipos OCR Int8 del Cubo 3D (~36 KB); `.PHI` (`PHI1`) codifica escenas 3D continuas en 128 B/frame (>78,000×↓ vs MP4); y `.KORA` cifra toda la memoria personal con ChaCha20-256 + MAC.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 6: MAPA EXACTO DE LOS ARCHIVOS DE KORA-OMNIA ----
  {
    id: 'ph_u6_mapa_compiler',
    category: 'ph_u6',
    triggers: 'mapa archivos compiler kora_brain_v2 kora_physics_planner phasor_transformer phasor_mt_pool phasor_lora_distiller kora_omnia_core',
    answer: 'El núcleo de Kora-Omnia vive en `compiler/`: `kora_brain_v2.js` (cerebro 512-D + Router 2N + `.PHB`), `kora_physics_planner.js` (planificador multi-paso y resolutores exactos G1–G4), `phasor_transformer.js` (motor `.PHM` WASM SIMD + KV-Cache), `phasor_mt_pool.js` (pool adaptativo `🌿 Eco`), `phasor_lora_distiller.js` (destilación `.PHL`), `kora_omnia_core.js` (ondas visuales, código y bóveda `.KORA`), `phasor_voice_engine.js`, `phasor_ocr_engine.js` y `phasor_imagination_engine.js`.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ph_u6_mapa_tools_ai_lab',
    category: 'ph_u6',
    triggers: 'mapa archivos tools build_kora_omnia_app distill_phasor_lora fuse_phl_into_phm unify_sovereign_model ai curriculum models lab runner',
    answer: 'Las herramientas de compilación viven en `tools/`: `build_kora_omnia_app.js` ensambla `dist/kora_omnia_agent.html`, `distill_phasor_lora.js` entrena `.PHL`, `fuse_phl_into_phm.js` y `unify_sovereign_model.js` empaquetan el modelo único `.PHM`, y `build_koradevs_hub.js` genera el portal. Los currículos y pesos viven en `ai/curriculum/`, `ai/models/` y `ai/datasets/`; los servidores locales COOP/COEP en `ai/omnia_server.js`; y todas las auditorías en `lab/experiments/` + `lab/runner.js`.',
    confidenceTag: 'VERIFICADO'
  },

  // ---- UNIDAD 7: BUNDLING STANDALONE Y CERTIFICACIÓN ----
  {
    id: 'ph_u7_bundling_anti_fuga',
    category: 'ph_u7',
    triggers: 'bundling standalone html stripModuleBoilerplate fugas commonjs exportaciones navegador new Function validacion',
    answer: 'Al empaquetar módulos Node en un HTML standalone (`tools/build_kora_omnia_app.js`), `stripModuleBoilerplate()` elimina todas las importaciones y exportaciones CommonJS porque el navegador no usa módulos de Node. Toda compilación se valida ejecutando `new Function(scriptBody)` y verificando que no quede ninguna fuga CommonJS para garantizar 0 errores al abrir en Chrome.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ph_u7_laboratorio_certificacion',
    category: 'ph_u7',
    triggers: 'laboratorio lab runner.js certificar experimentos gates cero regresiones como probar cambios phasor',
    answer: 'Ningún cambio en el núcleo, currículos o compiladores de Kora se considera terminado sin ejecutar `node --expose-gc lab/runner.js` y confirmar `exit code 0` con el 100% de los gates en verde (exactitud funcional, retención sin olvido catastrófico, Zero-GC `0.0 B` Heap, seguridad y validez de los HTML standalone en `dist/`).',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ph_u7_reglas_codigo_completo',
    category: 'ph_u7',
    triggers: 'estandares entrega codigo cero placeholders cero todo archivos completos produccion editar archivos propios',
    answer: 'Las directrices maestras de PhasorLang exigen entregar código completo y listo para producción sin placeholders ni `// TODO`, mantener archivos limpios y cohesivos, preservar siempre las pruebas unitarias en verde y nunca introducir dependencias externas ni peticiones de red no autorizadas por el usuario.',
    confidenceTag: 'VERIFICADO'
  },
  {
    id: 'ph_u7_coop_coep_file_protocol',
    category: 'ph_u7',
    triggers: 'file protocol localhost 8768 coop coep sharedarraybuffer camara microfono iniciar_kora_omnia.bat',
    answer: 'Al abrir `dist/kora_omnia_agent.html` directamente en `file://`, el navegador bloquea `SharedArrayBuffer`, cámara y micrófono por política de seguridad, por lo que Kora degrada automáticamente a 1-hilo sin errores. Al abrirlo con `INICIAR_KORA_OMNIA.bat` (`ai/omnia_server.js` en `http://localhost:8768` con headers `COOP/COEP`), se activan los 4 hilos `🌿 Ecológico`, cámara en vivo y micrófono local.',
    confidenceTag: 'VERIFICADO'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PHASORLANG_MASTERY_META,
    PHASORLANG_MASTERY_LESSONS
  };
}
