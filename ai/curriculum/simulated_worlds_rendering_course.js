'use strict';

// ============================================================================
// CURSO MAESTRO: MUNDOS SIMULADOS, MOTORES DE FÍSICA Y RENDERIZADO 3D ZERO-GC
// Arquitectura ECS/SoA, Fixed Timestep, Integradores, Colisiones, PBR, SDF,
// Procedural Worlds, Boids/NavMesh y Mejores Prácticas GPU/WebGL2/WebGPU.
// Respuesta experta instantánea (<20 ms) en .PHB SIN requerir .PHM.
// ============================================================================

const SIMULATED_WORLDS_META = {
  id: 'simulated_worlds_rendering_course',
  title: 'Curso Maestro de Mundos Simulados, Física y Renderizado 3D (Zero-GC)',
  count: 42
};

const SIMULATED_WORLDS_CURRICULUM = [
  // ---- MÓDULO 1: ARQUITECTURA DE MUNDOS SIMULADOS & ECS ----
  {
    id: 'sim_fixed_timestep',
    category: 'mundos_simulados',
    triggers: 'fixed timestep paso fijo acumulador bucle simulacion game loop determinismo interpolacion fps',
    answer: 'Regla #1 de mundos simulados: **separa el paso de física (`dt` fijo, ej. `1/60 s` o `1/120 s`) del renderizado** usando un *Accumulator*: `acc += clamp(frameDt, 0, 0.1); while (acc >= DT) { stepPhysics(DT); acc -= DT; } render(acc / DT);`. Así la física es 100% determinista sin importar si el monitor corre a 30, 60 o 144 Hz, y la interpolación `alpha = acc / DT` elimina el tartamudeo visual.'
  },
  {
    id: 'sim_ecs_soa',
    category: 'mundos_simulados',
    triggers: 'ecs entity component system soa structure of arrays aos cache localidad rendimiento simulacion',
    answer: 'La arquitectura **ECS (Entity-Component-System) + SoA (Structure of Arrays)** almacena cada propiedad en arreglos planos contiguos (`Float32Array` de `posX[]`, `posY[]`, `velX[]`, `velY[]`) en vez de objetos dispersos (AoS). Esto maximiza los aciertos de caché L1/L2, permite vectorización SIMD y garantiza **Zero-GC (0.0 B Heap por frame)** con decenas de miles de entidades.'
  },
  {
    id: 'sim_spatial_hashing',
    category: 'mundos_simulados',
    triggers: 'spatial hash grid quadtree octree bvh particionamiento espacial colisiones o(n^2) miles particulas',
    answer: 'Comparar todos contra todos cuesta `O(N^2)` y colapsa con 2,000 entidades. Solución: **Spatial Hash Grid** (ideal para partículas/boids de tamaño uniforme, `O(N)`), **Quadtree/Octree** (mundos 2D/3D con densidad variable) o **BVH (Bounding Volume Hierarchy)** (raytracing y mallas 3D complejas en `O(N log N)`).'
  },
  {
    id: 'sim_procedural_terrain',
    category: 'mundos_simulados',
    triggers: 'terreno procedural perlin simplex fbm octavas biomas elevacion humedad erosion hidraulica',
    answer: 'Para crear **mundos procedurales creíbles**: genera un mapa de altura con **fBm (Fractal Brownian Motion)** sumando 4–6 octavas de ruido Simplex/Perlin (frecuencia `×2`, amplitud `×0.5`), aplica **erosión hidráulica térmica** para tallar valles y ríos naturales, y asigna **biomas** cruzando 2 mapas: *Elevación × Humedad* (desierto, pradera, bosque, tundra, nieve).'
  },
  {
    id: 'sim_infinite_chunks',
    category: 'mundos_simulados',
    triggers: 'mundo infinito chunks semilla seed determinista streaming terreno lod distancia',
    answer: 'Un **mundo infinito** se divide en **Chunks** (ej. bloques de `16×16` o `32×32` metros) generados bajo demanda usando una función pura `height(worldX, worldZ, SEED)`. Al moverse el jugador, los chunks lejanos se reciclan en un *Ring Pool* (sin `new`/GC) y se renderizan con menor malla (**LOD — Level of Detail**) según la distancia.'
  },
  {
    id: 'sim_wfc',
    category: 'mundos_simulados',
    triggers: 'wave function collapse wfc generacion procedural ciudades mazmorras edificios reglas adyacencia',
    answer: '**Wave Function Collapse (WFC)** genera ciudades, edificios y laberintos coherentes a partir de piezas (*tiles*) con reglas de adyacencia: cada celda inicia con todos los estados posibles, se colapsa la de **menor entropía** y se propagan restricciones a sus vecinos hasta completar un mundo estructuralmente válido.'
  },
  {
    id: 'sim_determinism_prng',
    category: 'mundos_simulados',
    triggers: 'semilla seed prng aleatorio determinista xorshift pcg reproducibilidad simulacion multijugador',
    answer: 'Nunca uses `Math.random()` en una simulación seria porque no es reproducible. Usa un **PRNG determinista con semilla** como **Mulberry32**, **Xorshift32** o **PCG32** (3 líneas, Zero-GC). Con la misma semilla y *Fixed Timestep*, puedes reproducir cualquier bug o grabar una simulación completa en solo unos pocos bytes (Zero-Storage).'
  },

  // ---- MÓDULO 2: FÍSICA CONTINUA, COLISIONES E INTEGRADORES ----
  {
    id: 'sim_integrators',
    category: 'mundos_simulados',
    triggers: 'integrador euler semi implicito symplectic verlet rk4 runge kutta estabilidad energia fisica',
    answer: 'Elección de integrador físico: **Euler Explícito** (`x += v*dt; v += a*dt`) inyecta energía falsa y explota en resortes/órbitas; **Euler Semi-Implícito (Symplectic)** (`v += a*dt; x += v*dt`) es simple y conserva energía en juegos; **Velocity Verlet** es ideal para telas/partículas/planetas; **RK4 (Runge-Kutta 4)** da precisión científica $O(dt^4)$ para robótica, péndulos y trayectorias orbitales.'
  },
  {
    id: 'sim_collisions_broad_narrow',
    category: 'mundos_simulados',
    triggers: 'deteccion colisiones broadphase narrowphase aabb sat gjk epa impulsos restitucion friccion',
    answer: 'Pipeline de colisiones en 2 fases: 1) **Broadphase** descarta rápido pares lejanos usando cajas **AABB** (*Sweep & Prune* o *Spatial Hash*); 2) **Narrowphase** calcula normal y penetración exacta (**SAT** para cajas/polígonos, **GJK + EPA** para convexos 3D, distancia directa para esferas/cápsulas); 3) **Resolución** aplica impulso normal (restitución `e`), fricción tangencial de Coulomb y corrección posicional (*Baumgarte*).'
  },
  {
    id: 'sim_xpbd',
    category: 'mundos_simulados',
    triggers: 'pbd xpbd position based dynamics telas cuerdas cuerpos blandos soft body restricciones',
    answer: '**XPBD (Extended Position-Based Dynamics)** es el estándar moderno para telas, cuerdas, cabello, músculos y cuerpos blandos: en vez de fuerzas rígidas inestables, predice posiciones y proyecta directamente restricciones geométricas (distancia, flexión, volumen) con un parámetro físico de elasticidad (`compliance α`), siendo incondicionalmente estable incluso a 60 FPS.'
  },
  {
    id: 'sim_fluids_sph',
    category: 'mundos_simulados',
    triggers: 'simulacion fluidos agua sph smoothed particle hydrodynamics navier stokes euleriano lagrangiano',
    answer: 'Dos familias para simular fluidos: **Lagrangiano (SPH — Smoothed Particle Hydrodynamics)** modela el agua como partículas con densidad/presión/viscosidad usando un *Spatial Hash* (ideal para salpicaduras y vasos); **Euleriano (Grid / Navier-Stokes Stable Fluids)** resuelve velocidad y presión en una rejilla fija (ideal para humo, fuego, nubes y túneles de viento).'
  },
  {
    id: 'sim_nbody_barnes_hut',
    category: 'mundos_simulados',
    triggers: 'simulacion cosmologica n cuerpos gravedad barnes hut galaxias orbitas estrellas',
    answer: 'En simulaciones gravitacionales **N-Cuerpos** (galaxias, sistemas planetarios), calcular todas las parejas toma `O(N^2)`. El algoritmo **Barnes-Hut** agrupa estrellas lejanas en un **Octree** y las aproxima por su centro de masa cuando `size / dist < θ` (ej. `θ = 0.5`), bajando la complejidad a `O(N log N)` y permitiendo simular 100,000+ cuerpos en tiempo real.'
  },
  {
    id: 'sim_ik_fabrik',
    category: 'mundos_simulados',
    triggers: 'cinematica inversa ik fabrik ccd esqueletos animacion procedural patas caminar robot',
    answer: 'Para que criaturas y robots pisen terreno irregular sin resbalar, usa **Cinemática Inversa (IK)**: **FABRIK** (*Forward And Backward Reaching IK*) resuelve cadenas de articulaciones en 3–5 iteraciones rápidas sin matrices pesadas, y **IK Analítica de 2 huesos** (Ley de Cosenos) resuelve piernas/brazos en `O(1)` exacto y Zero-GC.'
  },

  // ---- MÓDULO 3: CURSO DE RENDERIZADO 3D EN TIEMPO REAL ----
  {
    id: 'ren_pipeline_mvp',
    category: 'renderizado_3d',
    triggers: 'pipeline grafico rasterizacion matrices mvp model view projection cuaterniones gimbal lock camara',
    answer: 'El **Pipeline Gráfico GPU** transforma cada vértice mediante `gl_Position = Projection * View * Model * vec4(pos, 1.0)` (MVP), luego rasteriza triángulos en fragmentos, aplica **Depth Test (Z-Buffer)** y ejecuta el **Fragment Shader**. Usa **Cuaterniones (`quat`)** en vez de ángulos de Euler para rotaciones 3D suaves (`slerp`) sin *Gimbal Lock*.'
  },
  {
    id: 'ren_sdf_raymarching',
    category: 'renderizado_3d',
    triggers: 'sdf signed distance field raymarching sphere tracing smin operaciones booleanas union interseccion',
    answer: 'En **Raymarching con SDF (Signed Distance Fields)**, cada objeto es una función matemática exacta `d = sdf(p)` (esfera, cápsula ahusada, elipsoide). El rayo avanza `t += d` (*Sphere Tracing*) hasta `d < 0.002`. Las operaciones son algebraicas: **Unión** `min(a,b)`, **Intersección** `max(a,b)`, **Resta** `max(a,-b)` y **Fusión Orgánica** `smin(a,b,k)` (ideal para músculos, animales y dragones sin polígonos).'
  },
  {
    id: 'ren_normals_ao_shadows',
    category: 'renderizado_3d',
    triggers: 'normales calcnormal tetraedro ambient occlusion ao sombras suaves soft shadows raymarching',
    answer: 'En shaders SDF, calcula la **normal** con la técnica del **tetraedro de 4 muestras** (en vez de 6 diferencias centrales, ahorrando 33% de GPU). Para realismo inmediato añade **Ambient Occlusion (AO)** muestreando 4–5 pasos a lo largo de la normal y **Soft Shadows** trazando un rayo hacia el sol acumulando `min(res, k * d / t)`.'
  },
  {
    id: 'ren_pbr_brdf',
    category: 'renderizado_3d',
    triggers: 'pbr physically based rendering brdf cook torrance ggx fresnel schlick metallic roughness realismo',
    answer: '**PBR (Physically Based Rendering)** logra materiales realistas bajo cualquier luz usando la **BRDF Cook-Torrance** (`D * F * G / (4·NdotL·NdotV)`): **GGX (`D`)** controla el brillo según `roughness`, **Fresnel-Schlick (`F`)** hace que todos los materiales reflejen más en ángulos rasantes (`F0 = mix(0.04, albedo, metallic)`), y **Smith (`G`)** modela auto-sombreado microscópico. Conserva energía: lo reflejado se resta de lo difuso.'
  },
  {
    id: 'ren_sss_materials',
    category: 'renderizado_3d',
    triggers: 'subsurface scattering sss piel organica translucidez alas hojas cera mate plastico',
    answer: 'Para evitar el "efecto plástico/globo" en piel, frutas, hojas o membranas de alas de dragón: 1) Mantén `roughness` alto (`0.65–0.88`) y `specAmt` moderado; 2) Añade **Subsurface Scattering (SSS)** aproximado (`pow(clamp(dot(rd, lightDir)*0.5+0.5, 0, 1), 2.5) * tint`) para que la luz atraviese bordes finos con brillo cálido; 3) Perturba la normal con micro-poros o escamas (*Bump Mapping*).'
  },
  {
    id: 'ren_tonemapping_gamma',
    category: 'renderizado_3d',
    triggers: 'tone mapping aces filmic reinhard hdr gamma srgb espacio lineal colores quemados',
    answer: 'Mejor práctica de color en renderizado: realiza **toda la iluminación en espacio lineal HDR** (donde el fuego o el sol superan `1.0`), aplica **Tone Mapping ACES Filmic** (`(x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14)`) para comprimir luces intensas con aspecto cinematográfico sin quemar a blanco plano, y al final convierte a **sRGB (`pow(col, vec3(1.0/2.2))`)**.'
  },
  {
    id: 'ren_atmosphere_clouds',
    category: 'renderizado_3d',
    triggers: 'cielo atmosferico rayleigh mie scattering nubes volumetricas niebla fog distancia profundidad',
    answer: 'Para dar escala y profundidad a un mundo 3D: combina **dispersión Rayleigh** (cielo azul arriba, cálido en el horizonte) + **Mie** (halo solar), añade **niebla atmosférica exponencial** (`mix(col, sky, 1.0 - exp(-t * density))`) para separar montañas lejanas de objetos cercanos, y proyecta nubes con fBm animado en el plano superior o *raymarching* volumétrico de pocos pasos.'
  },
  {
    id: 'ren_micro_lod',
    category: 'renderizado_3d',
    triggers: 'lod micro lod nivel de detalle zoom distancia aliasing mipmap escamas relieve',
    answer: 'El **Micro-LOD por distancia** (`float lod = smoothstep(farDist, nearDist, t)`) evita el *aliasing* (parpadeo de píxeles) de lejos y revela micro-geometría de cerca: al hacer zoom se activan escamas con perturbación de normal, poros de piel, vetas de madera, anillos en cuernos o venas en alas, con **0% costo extra de memoria de texturas**.'
  },
  {
    id: 'ren_lighting_three_point',
    category: 'renderizado_3d',
    triggers: 'iluminacion tres puntos key light fill light rim light contraluz composicion escena 3d',
    answer: 'Para que cualquier personaje o criatura 3D destaque sobre el fondo usa **Iluminación de 3 Puntos**: 1) **Key Light** (sol/luz principal cálida lateral a 45°); 2) **Fill Light** (luz hemisférica azulada suave del cielo en sombras); 3) **Rim Light / Contraluz** (`pow(1.0 - max(dot(n,-rd), 0.0), 3.0)`) que dibuja un borde luminoso separando la silueta del escenario.'
  },
  {
    id: 'ren_water_ocean',
    category: 'renderizado_3d',
    triggers: 'renderizar agua oceano olas gerstner reflejos fresnel espuma refraccion causticas',
    answer: 'Agua realista en tiempo real: modela las olas sumando **ondas de Gerstner** o fBm direccional en 2–3 frecuencias, mezcla **refracción profunda** (azul-verde según profundidad) con **reflexión del cielo** controlada por **Fresnel**, añade espuma blanca en crestas/orillas y destellos especulares agudos del sol.'
  },
  {
    id: 'ren_postprocessing',
    category: 'renderizado_3d',
    triggers: 'postprocesado bloom dof profundidad de campo motion blur ssao fxaa taa antialiasing',
    answer: 'Efectos de post-procesado que elevan una escena a calidad cine: **Bloom** (halo suave en fuego/lásers con luminancia `>1.0`), **SSAO** (sombras de contacto), **Depth of Field** (desenfoque de fondo en primer plano) y **Antialiasing (FXAA/MSAA/TAA)** para eliminar bordes dentados (*jaggies*).'
  },

  // ---- MÓDULO 4: AGENTES AUTÓNOMOS Y VIDA ARTIFICIAL ----
  {
    id: 'sim_boids_steering',
    category: 'mundos_simulados',
    triggers: 'como funciona algoritmo boids bandadas de aves dragones peces cardumenes steering behaviors craig reynolds separacion alineacion cohesion vuelo',
    answer: 'El algoritmo **Boids** (Craig Reynolds) produce bandadas realistas de aves, peces o dragones con solo 3 reglas locales por agente: 1) **Separación** (evitar chocar con vecinos cercanos); 2) **Alineación** (igualar rumbo/velocidad media); 3) **Cohesión** (dirigirse al centro de masa local), más *Obstacle Avoidance* y *Spatial Hash* para correr a 60 FPS con miles de agentes.'
  },
  {
    id: 'sim_navmesh_flowfields',
    category: 'mundos_simulados',
    triggers: 'navmesh pathfinding a* flow fields multitudes agentes navegacion obstaculos mundo 3d',
    answer: 'Para navegación inteligente en mundos 3D: usa **NavMesh + A\*** (malla de polígonos caminables, 100× menos nodos que una rejilla) para grupos pequeños/medianos, y **Flow Fields (Campos de Vectores)** calculados con Dijkstra desde el destino cuando necesitas mover **miles de agentes** hacia un mismo objetivo en `O(1)` por agente.'
  },
  {
    id: 'sim_behavior_utility_ai',
    category: 'mundos_simulados',
    triggers: 'behavior trees arboles comportamiento utility ai fsm maquinas estado ia npc criaturas',
    answer: 'Arquitectura de IA para criaturas y NPCs: **FSM** (Máquinas de Estado) sirve para comportamientos simples; **Behavior Trees** (Secuencia, Selector, Condición) dan control modular y predecible; **Utility AI** puntúa cada acción (cazar, beber, huir, descansar) con curvas continuas `0..1` generando decisiones orgánicas y emergentes.'
  },
  {
    id: 'sim_ecosystems',
    category: 'mundos_simulados',
    triggers: 'ecosistema vida artificial depredador presa lotka volterra evolucion genetica simulacion',
    answer: 'Un **Ecosistema Simulado** combina recursos renovables (agua/vegetación), cadena trófica (dinámica **Lotka-Volterra** depredador-presa), metabolismo energético y opcionalmente **algoritmos genéticos** donde los agentes heredan pesos de comportamiento con pequeñas mutaciones, produciendo adaptación emergente real.'
  },
  {
    id: 'sim_to_real_robotics',
    category: 'mundos_simulados',
    triggers: 'sim to real robotica domain randomization sensores lidar imu simulador entrenamiento rl',
    answer: 'Para entrenar robots en mundos simulados y transferirlos al mundo real (**Sim-to-Real**): modela física continua con **RK4**, añade ruido realista a sensores (IMU, LiDAR, cámara) y aplica **Domain Randomization** (variar fricción, masa, iluminación y latencia entre episodios) para que el controlador PID/RL sea robusto en hardware real.'
  },

  // ---- MÓDULO 5: MEJORES PRÁCTICAS DE RENDIMIENTO GPU & ZERO-GC ----
  {
    id: 'ren_modular_shaders_d3d11',
    category: 'renderizado_3d',
    triggers: 'mejores practicas shaders webgl2 angle d3d11 fxc compilacion lenta modular uber shader',
    answer: 'Mejor práctica crítica en **WebGL2 sobre Windows (ANGLE/D3D11/FXC)**: **NUNCA metas todos los mundos/criaturas en un solo mega-shader monolítico** porque FXC desenrolla bucles y ramas haciendo que el enlace tarde 30–50 segundos. Divide en **shaders modulares especializados** (`120–270` líneas cada uno, como `dragonProg` en `193 ms`) y compílalos bajo demanda con `KHR_parallel_shader_compile`.'
  },
  {
    id: 'ren_gpu_instancing_culling',
    category: 'renderizado_3d',
    triggers: 'instancing draw calls frustum culling occlusion culling early z overdraw optimizacion gpu',
    answer: 'Las 4 reglas de oro de rendimiento GPU: 1) **Reduce Draw Calls** usando **Instancing** (`drawElementsInstanced`) para dibujar miles de árboles/casas/rocas en 1 sola llamada; 2) **Frustum Culling** (no envíes objetos fuera de cámara); 3) **Early-Z** (dibuja opacos de adelante hacia atrás antes que transparentes); 4) Controla el **Overdraw** en partículas y fuego.'
  },
  {
    id: 'ren_webgpu_compute',
    category: 'renderizado_3d',
    triggers: 'webgpu compute shaders wgsl gpgpu particulas simulacion gpu paralela',
    answer: '**WebGPU + Compute Shaders (WGSL)** permite ejecutar tanto la física de millones de partículas/fluidos/boids como el renderizado 100% dentro de la GPU usando *Storage Buffers* sin ida y vuelta por el bus PCIe hacia la CPU, multiplicando 50–100× la escala de los mundos simulados en el navegador.'
  },
  {
    id: 'sim_zerogc_best_practices',
    category: 'mundos_simulados',
    triggers: 'mejores practicas zero gc object pooling ring buffer evitar garbage collector pausas stutter',
    answer: 'Mejores prácticas **Zero-GC** para 90–120 FPS sin tirones: 1) Pre-asigna todos los `TypedArray` y vectores temporales en `init()`; 2) Usa **Object Pooling** (ej. pool fijo de proyectiles/partículas con índice `activeCount` y *swap-with-last* al eliminar); 3) Prohibido crear closures, strings o arrays dentro de `tick()`/`render()`; 4) Mide siempre `heapDelta = 0.0 B`.'
  },
  {
    id: 'sim_profiling_metrics',
    category: 'mundos_simulados',
    triggers: 'profiling medir rendimiento frame time 16.6 ms 8.3 ms cpu bound gpu bound cuello botella',
    answer: 'Mide siempre en **Frame Time (ms)** y no solo en FPS: `60 FPS = 16.67 ms/frame`, `120 FPS = 8.33 ms/frame`. Para saber si eres **CPU-bound o GPU-bound**, reduce la resolución del canvas a la mitad: si el frame time baja a la mitad, eres **GPU/Fillrate-bound** (optimiza fragment shader/overdraw); si no cambia, eres **CPU-bound** (optimiza física/draw calls/GC).'
  },
  {
    id: 'sim_validation_invariants',
    category: 'mundos_simulados',
    triggers: 'validar simulacion pruebas fisicas conservacion energia momento nan estabilidad numerica',
    answer: 'Cómo validar científicamente una simulación: 1) **Invariante de Conservación** (en un sistema aislado sin fricción, la energía total $E = K + U$ debe mantenerse constante dentro de $\\epsilon$); 2) **Guardia anti-NaN/Infinity** en cada integrador; 3) **Test de Determinismo** (2 corridas con igual semilla producen exactamente el mismo hash de estado); 4) **Estrés** con $10\times$ entidades.'
  },
  {
    id: 'sim_camera_design',
    category: 'mundos_simulados',
    triggers: 'camara 3d orbita pan zoom suavizado damping spring arm primera persona tercera persona',
    answer: 'Para una **cámara 3D cómoda y cinematográfica**: separa `target` (punto de mira con desplazamiento `panX/panY`) de `orbit` (ángulos esféricos `yaw/pitch` con clamp en `pitch` para no voltearse) y `zoom`; suaviza transiciones con amortiguamiento exponencial independiente del framerate (`lerp(cur, goal, 1 - exp(-k * dt))`).'
  },
  {
    id: 'sim_procedural_audio',
    category: 'mundos_simulados',
    triggers: 'audio procedural efecto doppler sintesis sonido tiempo real viento fuego pasos web audio',
    answer: 'Un mundo simulado cobra vida con **Audio Procedural Zero-Storage**: sintetiza viento/fuego filtrando ruido blanco/rosa con filtros paso-banda modulados por velocidad, aplica **efecto Doppler** cambiando la frecuencia según la velocidad relativa hacia la cámara, y atenúa volumen con la distancia `1 / (1 + d^2)`.'
  },
  {
    id: 'sim_day_night_weather',
    category: 'mundos_simulados',
    triggers: 'ciclo dia noche clima dinamico lluvia nieve viento temperatura estaciones mundo vivo',
    answer: 'Un **Ciclo Día/Noche y Clima Dinámico** impulsa toda la escena desde 2 parámetros globales (`timeOfDay ∈ [0,1]` y `weather`): la posición solar rota en arco actualizando dirección de luz, paleta del cielo (amanecer/día/ocaso/noche), intensidad de ventanas iluminadas y temperatura de sombra; el viento global sincroniza árboles, nubes, banderas y humo.'
  },
  {
    id: 'sim_world_architecture_plan',
    category: 'mundos_simulados',
    triggers: 'como crear un mundo simulado desde cero pasos arquitectura motor simulacion',
    answer: 'Hoja de ruta profesional para crear un **mundo simulado desde cero**: 1) **Semilla + Fixed Timestep** (`dt = 1/60 s`); 2) **Memoria ECS/SoA Zero-GC** (`Float32Array`); 3) **Terreno procedural + Biomas** (fBm); 4) **Física + Spatial Hash** (integrador Symplectic/RK4); 5) **Render modular PBR/SDF** con cámara libre y Micro-LOD; 6) **Agentes autónomos** (Boids/Utility AI); 7) **Pruebas de conservación y Frame Time**.'
  },
  {
    id: 'sim_phasor_worlds',
    category: 'mundos_simulados',
    triggers: 'crear mundo simulado en phasorlang kora omnia escenas 3d dragones robotica fisica',
    answer: 'En **Kora-Omnia / PhasorLang**, ya combinamos todos estos principios: shaders WebGL2 modulares Zero-GC (`dragonProg`, `compProg`, `interactProg`), física continua **RK4** en el Laboratorio de Robótica (`robot:`), cine procedural Zero-Storage (`cine:`) y Micro-LOD en tiempo real. Dime qué mundo quieres simular (ecosistema, tráfico, fluidos, sistema solar, ciudad, robótica) y diseñamos su arquitectura exacta.'
  },
  {
    id: 'ren_glsl_gotchas',
    category: 'renderizado_3d',
    triggers: 'errores comunes glsl es 300 palabras reservadas precision highp division por cero shader',
    answer: 'Errores clásicos en **GLSL ES 3.00** que debes evitar siempre: 1) No usar palabras reservadas como variables (`active`, `sample`, `input`, `output`, `filter`, `common`); 2) Proteger toda división con `max(denom, 1e-5)` y toda `sqrt`/`pow` con `max(x, 0.0)`; 3) Evitar `int`/`float` mezclados (`0.0`, nunca `0` en operaciones `float`); 4) Declarar `precision highp float;` para evitar artefactos de bandas en raymarching.'
  },
  {
    id: 'sim_networking_sync',
    category: 'mundos_simulados',
    triggers: 'simulacion multijugador sincronizacion rollback netcode lockstep snapshot interpolation',
    answer: 'Para **mundos simulados multijugador**: usa **Snapshot Interpolation** (el servidor autoritativo envía estados a 20–30 Hz y los clientes interpolan suavemente) o **Rollback Netcode / Lockstep Determinista** (envía solo inputs diminutos + semilla determinista, ideal para simulaciones masivas con miles de unidades).'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SIMULATED_WORLDS_META, SIMULATED_WORLDS_CURRICULUM };
}
