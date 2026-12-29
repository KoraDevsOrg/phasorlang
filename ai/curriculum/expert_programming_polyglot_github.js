'use strict';

// ============================================================================
// CURRÍCULO EXPERTO EN PROGRAMACIÓN POLÍGLOTA E INGENIERÍA DE SOFTWARE (SENIOR)
// Algoritmos, JS/TS/Angular, Java, Python, Rust/C++, SQL, Arquitectura, OWASP,
// Git/CI-CD y Code Review de GitHub. Respuesta instantánea (<15 ms) SIN .PHM.
// ============================================================================

const EXPERT_PROG_META = {
  id: 'expert_programming_polyglot_github',
  title: 'Ingeniería de Software & Programación Políglota Senior (GitHub Verified)',
  count: 46
};

const EXPERT_PROG_CURRICULUM = [
  // ---- 1. ALGORITMOS Y ESTRUCTURAS DE DATOS ----
  {
    id: 'prog_bigo',
    category: 'programacion_experto',
    triggers: 'complejidad big o notacion asintotica o(1) o(log n) o(n) o(n log n) o(n^2) rendimiento algoritmo',
    answer: 'La notación Big-O mide cómo escala el tiempo o memoria al crecer `n`: `O(1)` acceso a array/HashMap; `O(log n)` búsqueda binaria; `O(n)` recorrido lineal; `O(n log n)` Mergesort/Quicksort promedio; `O(n^2)` bucles anidados; `O(2^n)` fuerza bruta exponencial. Regla práctica: para `n = 10^5`, necesitas `O(n)` o `O(n log n)` (nunca `O(n^2)`).'
  },
  {
    id: 'prog_hashmap',
    category: 'programacion_experto',
    triggers: 'hashmap diccionario tabla hash colisiones o(1) buscar duplicados two sum',
    answer: 'Una tabla Hash (`Map` en JS, `dict` en Python, `HashMap` en Java/Rust) ofrece inserción y búsqueda en `O(1)` promedio mediante una función hash y manejo de colisiones (encadenamiento o direccionamiento abierto). Clásico patrón *Two Sum*: recorres el array guardando `mapa[valor] = i` y verificando si `objetivo - valor` ya existe, bajando de `O(n^2)` a `O(n)`.'
  },
  {
    id: 'prog_binary_search',
    category: 'programacion_experto',
    triggers: 'busqueda binaria binary search arreglo ordenado mitad logaritmica o(log n)',
    answer: 'La Búsqueda Binaria sobre un arreglo ordenado descarta la mitad del espacio en cada paso (`O(log n)`): `let lo = 0, hi = arr.length - 1; while (lo <= hi) { const mid = lo + ((hi - lo) >> 1); if (arr[mid] === target) return mid; if (arr[mid] < target) lo = mid + 1; else hi = mid - 1; }`. Usar `lo + ((hi - lo) >> 1)` evita desbordamiento entero (overflow).'
  },
  {
    id: 'prog_bfs_dfs',
    category: 'programacion_experto',
    triggers: 'grafo bfs dfs busqueda en anchura profundidad cola pila camino mas corto',
    answer: '**BFS (Anchura)** usa una **Cola (FIFO)** y garantiza el **camino más corto** en grafos sin pesos (`O(V + E)`). **DFS (Profundidad)** usa una **Pila / Recursión (LIFO)** y es ideal para detectar ciclos, ordenamiento topológico y componentes conectados. Siempre marca los nodos en un `Set` de `visitados` antes de encolarlos para evitar bucles infinitos.'
  },
  {
    id: 'prog_dijkstra_astar',
    category: 'programacion_experto',
    triggers: 'dijkstra a estrella a* camino minimo grafo ponderado cola de prioridad heap heuristica',
    answer: '**Dijkstra** halla el camino mínimo desde un origen en grafos con pesos **no negativos** usando un Min-Heap (`O((V + E) log V)`). **A\*** acelera Dijkstra sumando una heurística admisible `f(n) = g(n) + h(n)` (ej. distancia euclidiana o Manhattan) que guía la búsqueda hacia la meta. Si hay pesos negativos, usa **Bellman-Ford**.'
  },
  {
    id: 'prog_dp',
    category: 'programacion_experto',
    triggers: 'programacion dinamica dynamic programming memoization tabulacion mochila knapsack fibonacci',
    answer: 'La **Programación Dinámica (DP)** resuelve problemas con subproblemas solapados y subestructura óptima evitando recalcular trabajo: **Top-Down (Memoization)** usa recursión + caché, mientras **Bottom-Up (Tabulación)** llena una tabla iterativa `dp[]` sin riesgo de stack overflow y muchas veces optimizable a memoria `O(1)`.'
  },
  {
    id: 'prog_sliding_two_pointers',
    category: 'programacion_experto',
    triggers: 'sliding window ventana deslizante two pointers dos punteros subarreglo cadena mas larga',
    answer: '**Two Pointers** (dos índices `l` y `r`) y **Sliding Window** reducen problemas de subarreglos o cadenas de `O(n^2)` a `O(n)`: expandes `r` para incluir elementos hasta violar una condición y luego avanzas `l` para restaurarla, manteniendo el mejor resultado en tiempo lineal y memoria constante o `O(k)`.'
  },
  {
    id: 'prog_trees_trie',
    category: 'programacion_experto',
    triggers: 'arbol binario bst avl red black trie autocompletado prefijos heap monticulo',
    answer: 'Un **BST** mantiene `izq < nodo < der` (`O(log n)` si está balanceado como **AVL** o **Red-Black**; `O(n)` si degenera). Un **Trie (árbol de prefijos)** permite autocompletado y búsqueda de palabras en `O(L)` donde `L` es la longitud de la palabra. Un **Heap (Min/Max)** da acceso al mínimo/máximo en `O(1)` e inserción/extracción en `O(log n)`.'
  },
  {
    id: 'prog_sorting',
    category: 'programacion_experto',
    triggers: 'ordenamiento quicksort mergesort heapsort timsort estable complejidad ordenar',
    answer: '**Mergesort** es estable y garantiza `O(n log n)` en el peor caso (usa `O(n)` memoria extra). **Quicksort** es rapidísimo en caché (`O(n log n)` promedio, `O(1)` extra), pero elegir buen pivote (mediana de tres/aleatorio) evita el peor caso `O(n^2)`. **Timsort** (Python y Java) combina Mergesort + Insertion Sort aprovechando tramos ya ordenados.'
  },

  // ---- 2. JAVASCRIPT / TYPESCRIPT / ANGULAR / NODE.JS ----
  {
    id: 'prog_js_event_loop',
    category: 'programacion_experto',
    triggers: 'javascript event loop microtasks macrotasks call stack promise settimeout asincrono',
    answer: 'El **Event Loop** de JavaScript ejecuta primero el **Call Stack** síncrono, luego vacía **todas las Microtasks** (`Promise.then`, `queueMicrotask`, `await`) antes de tomar **una sola Macrotask** (`setTimeout`, `setInterval`, I/O) y repintar el navegador. Por eso una promesa resuelta siempre corre antes que `setTimeout(..., 0)`.'
  },
  {
    id: 'prog_js_async',
    category: 'programacion_experto',
    triggers: 'async await promise all allsettled race paralelismo concurrencia javascript try catch',
    answer: 'Usa `await` secuencial solo cuando un paso depende del anterior; para tareas independientes usa `await Promise.all([f1(), f2()])` para ejecutarlas en paralelo, o `Promise.allSettled(...)` si quieres recoger éxitos y errores sin abortar el resto. Envuelve siempre `await` en `try/catch` para no dejar *UnhandledPromiseRejection*.'
  },
  {
    id: 'prog_js_closures',
    category: 'programacion_experto',
    triggers: 'closure clausura scope lexico hoisting let const var memoria javascript',
    answer: 'Un **Closure** ocurre cuando una función interna recuerda su entorno léxico externo incluso después de que la función externa terminó. Úsalo para encapsular estado privado o *memoization*, pero ten cuidado de no retener referencias a objetos gigantes o nodos DOM dentro de closures de larga vida (causa clásica de *memory leaks*).'
  },
  {
    id: 'prog_ts_types',
    category: 'programacion_experto',
    triggers: 'typescript generics utility types partial pick omit record union discriminada type guard',
    answer: 'En **TypeScript**, aprovecha **Uniones Discriminadas** (`type Res = { ok: true; data: T } | { ok: false; err: string }`), **Generics** con restricciones (`<T extends { id: string }>`), **Utility Types** (`Partial<T>`, `Pick<T, K>`, `Omit<T, K>`, `Readonly<T>`, `Record<K, V>`) y evita `any` (usa `unknown` + *type guards* para seguridad real en tiempo de compilación).'
  },
  {
    id: 'prog_angular_signals',
    category: 'programacion_experto',
    triggers: 'angular signals rxjs observable subject inyeccion dependencias standalone component change detection',
    answer: 'En **Angular moderno**, usa **Standalone Components**, **Signals** (`signal()`, `computed()`, `effect()`) para estado reactivo síncrono con detección de cambios granular, y **RxJS** (`switchMap`, `debounceTime`, `takeUntilDestroyed()`) para flujos asíncronos/HTTP evitando fugas de suscripción.'
  },
  {
    id: 'prog_js_zerogc',
    category: 'programacion_experto',
    triggers: 'zero gc typedarray float32array sharedarraybuffer web worker rendimiento 60 fps 120 fps',
    answer: 'Para motores 60–120 FPS Zero-GC en JS/WebAssembly: pre-asigna buffers planos **SoA** (`Float32Array`, `Int32Array`) fuera de `requestAnimationFrame`, pasa resultados por referencia (`outVec`) en vez de `return { x, y }`, evita `.map/.filter` en bucles calientes y usa `SharedArrayBuffer` + `Atomics` en Web Workers para paralelismo sin copiar memoria.'
  },

  // ---- 3. JAVA & BACKEND ----
  {
    id: 'prog_java_jvm',
    category: 'programacion_experto',
    triggers: 'java jvm heap stack garbage collector g1gc zgc equals hashcode inmutabilidad record',
    answer: 'En **Java**, los primitivos y referencias locales viven en el **Stack** y los objetos en el **Heap** (gestionado por G1GC o ZGC de baja latencia). Si sobrescribes `equals()`, **siempre** debes sobrescribir `hashCode()` para no romper `HashMap`/`HashSet`. Usa `record` (Java 16+) para DTOs inmutables y concisos.'
  },
  {
    id: 'prog_java_concurrency',
    category: 'programacion_experto',
    triggers: 'java hilos threads virtual threads completablefuture synchronized deadlock concurrencia',
    answer: 'En **Java moderno (21+)**, los **Virtual Threads** (`Executors.newVirtualThreadPerTaskExecutor()`) permiten miles de operaciones I/O concurrentes con código síncrono simple. Para evitar **Deadlocks**, adquiere siempre múltiples locks en un orden global consistente y prefiere estructuras concurrentes (`ConcurrentHashMap`, `AtomicInteger`, `CompletableFuture`).'
  },
  {
    id: 'prog_spring_jpa',
    category: 'programacion_experto',
    triggers: 'spring boot rest controller service repository jpa hibernate n+1 dto transaccional',
    answer: 'Buenas prácticas en **Spring Boot**: separa capas (`Controller → Service → Repository`), nunca expongas entidades JPA directo en la API (usa **DTOs**), usa inyección por constructor (no `@Autowired` en campo), y evita el problema **N+1** en JPA usando `JOIN FETCH` o `@EntityGraph`.'
  },

  // ---- 4. PYTHON ----
  {
    id: 'prog_python_idiomatic',
    category: 'programacion_experto',
    triggers: 'python generadores yield comprension listas decoradores context manager with gil',
    answer: 'Python idiomático y eficiente: usa **generadores (`yield`)** para procesar archivos o streams gigantes en `O(1)` memoria, `with` (*Context Managers*) para cerrar archivos/conexiones automáticamente, `dataclass` + Type Hints para claridad, y recuerda que el **GIL** limita hilos CPU-bound (usa `multiprocessing`, Cython o NumPy vectorizado).'
  },
  {
    id: 'prog_python_numpy_async',
    category: 'programacion_experto',
    triggers: 'python asyncio numpy vectorizacion broadcasting venv pip dependencias',
    answer: 'En **NumPy**, reemplaza bucles `for` en Python por operaciones vectorizadas (`a * b + c`) que corren en C/SIMD (50–100× más rápidas). Para I/O concurrente usa `asyncio.gather()`. Y aísla siempre cada proyecto con un entorno virtual (`.venv` o `uv`) en vez de instalar paquetes globalmente.'
  },

  // ---- 5. RUST & C/C++ ----
  {
    id: 'prog_rust_ownership',
    category: 'programacion_experto',
    triggers: 'rust ownership borrow checker lifetimes prestamo mutable inmutable memoria segura sin gc',
    answer: 'El **Ownership** de **Rust** garantiza seguridad de memoria **sin Garbage Collector**: 1) Cada valor tiene un único dueño; 2) Al salir de ámbito se libera automáticamente (RAII); 3) Puedes tener **múltiples referencias inmutables (`&T`)** O **una sola mutable (`&mut T`)**, nunca ambas a la vez, eliminando *data races* en tiempo de compilación.'
  },
  {
    id: 'prog_cpp_raii',
    category: 'programacion_experto',
    triggers: 'c++ c99 punteros raii smart pointers unique_ptr shared_ptr memory leak valgrind simd',
    answer: 'En **C++ moderno**, aplica **RAII** usando `std::unique_ptr` (dueño exclusivo, costo cero) en lugar de `new`/`delete` manuales para evitar fugas de memoria y *use-after-free*. En **C99 embebido/Zero-GC**, pre-asigna arenas estáticas alineadas en caché (`64 B`) y recorre memoria contigua (SoA) para habilitar auto-vectorización SIMD.'
  },

  // ---- 6. SQL Y BASES DE DATOS ----
  {
    id: 'prog_sql_indexes',
    category: 'programacion_experto',
    triggers: 'sql indices b-tree explain analyze consulta lenta query optimization join',
    answer: 'Un **índice B-Tree** acelera `WHERE`, `JOIN` y `ORDER BY` de `O(n)` (*Full Table Scan*) a `O(log n)`. En índices compuestos `(a, b)`, el orden importa (*leftmost prefix*: sirve para `a` y `(a, b)`, pero no para `b` solo). Usa siempre `EXPLAIN ANALYZE` para verificar el plan real antes y después de optimizar.'
  },
  {
    id: 'prog_sql_acid',
    category: 'programacion_experto',
    triggers: 'sql transacciones acid atomicidad consistencia aislamiento durabilidad bloqueo optimista',
    answer: '**ACID** garantiza integridad en bases de datos relacionales: **Atomicidad** (todo o nada con `COMMIT`/`ROLLBACK`), **Consistencia** (respeta constraints/FK), **Aislamiento** (transacciones concurrentes no corrompen datos: *Read Committed*, *Repeatable Read*, *Serializable*) y **Durabilidad** (persistido en WAL/disco tras commit).'
  },
  {
    id: 'prog_sql_windows',
    category: 'programacion_experto',
    triggers: 'sql window functions row_number rank partition by cte with subconsulta',
    answer: 'Las **Window Functions** (`ROW_NUMBER()`, `RANK()`, `SUM() OVER (PARTITION BY ... ORDER BY ...)`) calculan agregaciones por grupo **sin colapsar las filas** (ideal para rankings Top-N por categoría y acumulados). Combínalas con **CTEs (`WITH cte AS (...)`)** para mantener consultas complejas legibles y modulares.'
  },

  // ---- 7. ARQUITECTURA DE SOFTWARE & SYSTEM DESIGN ----
  {
    id: 'prog_solid',
    category: 'programacion_experto',
    triggers: 'principios solid responsabilidad unica abierto cerrado liskov segregacion interfaces inversion dependencias',
    answer: '**SOLID**: **S** (Single Responsibility: 1 razón para cambiar), **O** (Open/Closed: extender sin modificar código estable), **L** (Liskov: las subclases deben sustituir a su base sin romper contratos), **I** (Interface Segregation: interfaces pequeñas y cohesivas), **D** (Dependency Inversion: depender de abstracciones, no de implementaciones concretas).'
  },
  {
    id: 'prog_clean_arch',
    category: 'programacion_experto',
    triggers: 'clean architecture arquitectura limpia hexagonal puertos adaptadores dominio desacoplamiento',
    answer: 'En **Clean / Hexagonal Architecture**, las reglas de negocio (**Dominio y Casos de Uso**) viven en el centro sin depender de frameworks, bases de datos ni UI. Las dependencias siempre apuntan hacia adentro mediante **Puertos (interfaces)** y **Adaptadores** externos, haciendo el sistema 100% testeable y fácil de migrar.'
  },
  {
    id: 'prog_system_design',
    category: 'programacion_experto',
    triggers: 'system design escalabilidad balanceador carga cache redis colas kafka microservicios monolito modular',
    answer: 'Regla de oro en **System Design**: empieza con un **Monolito Modular** bien desacoplado antes de saltar a Microservicios. Para escalar lecturas usa **Caché (Redis / CDN)** y réplicas de lectura; para absorber picos y desacoplar tareas pesadas usa **Colas de mensajes (Kafka/RabbitMQ)**; aplica **Rate Limiting** y **Circuit Breakers** para resiliencia.'
  },
  {
    id: 'prog_design_patterns',
    category: 'programacion_experto',
    triggers: 'patrones de diseno strategy factory observer adapter singleton builder decorator',
    answer: 'Patrones más útiles en producción: **Strategy** (intercambiar algoritmos en caliente sin `if/else` gigantes), **Factory** (centralizar creación compleja), **Observer / Event Bus** (notificar cambios desacoplados), **Adapter** (envolver APIs externas) y **Repository** (aislar el acceso a datos). Evita abusar de `Singleton` global mutable.'
  },

  // ---- 8. SEGURIDAD OWASP ----
  {
    id: 'prog_sec_sqli',
    category: 'programacion_seguridad',
    triggers: 'sql injection inyeccion sql consultas parametrizadas prepared statements seguridad owasp',
    answer: 'La **Inyección SQL (SQLi)** ocurre al concatenar entrada del usuario en una consulta (`"SELECT * FROM u WHERE id=" + input`). Prevención definitiva: usar **siempre consultas parametrizadas / Prepared Statements** (`WHERE id = ?` o `$1`) y validación estricta de esquemas. Nunca confíes en sanitizar strings a mano.'
  },
  {
    id: 'prog_sec_xss_csrf',
    category: 'programacion_seguridad',
    triggers: 'xss cross site scripting csrf cors content security policy innerhtml textcontent seguridad web',
    answer: 'Para prevenir **XSS**, usa `textContent` en lugar de `innerHTML` con datos de usuario, escapa HTML y activa **CSP (Content-Security-Policy)**. Para **CSRF**, usa cookies con `HttpOnly`, `Secure`, `SameSite=Lax/Strict` y tokens anti-CSRF. Y nunca guardes contraseñas en texto plano ni MD5/SHA1: usa **Argon2id** o **bcrypt**.'
  },
  {
    id: 'prog_sec_jwt_auth',
    category: 'programacion_seguridad',
    triggers: 'jwt oauth2 autenticacion autorizacion refresh token api key secretos variables entorno',
    answer: 'Buenas prácticas de **Auth**: firma JWTs con expiración corta (15 min) + **Refresh Tokens** rotativos en cookies `HttpOnly`, valida siempre firma y `exp`/`aud` en el servidor, aplica el principio de **mínimo privilegio (RBAC)** y **jamás** subas API keys o `.env` a Git (usa gestores de secretos y `.gitignore`).'
  },

  // ---- 9. GIT, GITHUB, TESTING Y DEVOPS ----
  {
    id: 'prog_git_pro',
    category: 'programacion_experto',
    triggers: 'git rebase merge cherry pick bisect reflog stash resolver conflictos rama github',
    answer: 'Comandos Git de nivel senior: `git bisect` hace búsqueda binaria automática sobre commits para hallar exactamente cuál introdujo un bug; `git reflog` recupera commits "perdidos" tras un reset; `git cherry-pick <sha>` trae un commit puntual; `git rebase` mantiene historial lineal (nunca hagas rebase de ramas públicas compartidas).'
  },
  {
    id: 'prog_github_review',
    category: 'programacion_experto',
    triggers: 'code review revisar pull request github checklist auditar codigo bugs seguridad',
    answer: 'Checklist profesional de **Code Review en GitHub**: 1) **Correctitud y casos borde** (`null`, arrays vacíos, concurrencia, timeouts); 2) **Seguridad** (inputs sin validar, secretos, SQLi/XSS); 3) **Rendimiento** (consultas N+1, asignaciones en bucles calientes, fugas de memoria); 4) **Legibilidad y cohesión** (funciones cortas, nombres claros); 5) **Tests** que cubran el cambio.'
  },
  {
    id: 'prog_testing_tdd',
    category: 'programacion_experto',
    triggers: 'testing pruebas unitarias integracion e2e tdd mock stub piramide pruebas cobertura',
    answer: 'En la **Pirámide de Testing**, prioriza muchas **pruebas unitarias** rápidas y deterministas (sin red ni reloj real), una capa media de **integración** (BD/API reales o contenedores) y pocas **E2E** para flujos críticos. En **TDD** sigue el ciclo *Rojo (test falla) → Verde (código mínimo) → Refactor*.'
  },
  {
    id: 'prog_docker_cicd',
    category: 'programacion_experto',
    triggers: 'docker dockerfile multi stage contenedor ci cd github actions deploy produccion',
    answer: 'En **Docker**, usa **multi-stage builds** (compila en una imagen grande y copia solo el binario/dist a una imagen `alpine`/`distroless`), corre como usuario **no-root**, y fija versiones exactas de dependencias. En **GitHub Actions CI/CD**, automatiza `lint → test → build → security scan` en cada Pull Request.'
  },
  {
    id: 'prog_debugging',
    category: 'programacion_experto',
    triggers: 'depurar debugging bug no funciona stack trace profiler memory leak race condition',
    answer: 'Método científico para **depurar cualquier bug**: 1) **Reproduce** de forma mínima y determinista; 2) **Lee el Stack Trace completo** desde la causa raíz; 3) **Formula una hipótesis** y verifica con breakpoints/logs estructurados (no adivines cambiando 5 cosas a la vez); 4) **Aísla** con `git bisect` si antes funcionaba; 5) **Escribe un test de regresión** para que no vuelva.'
  },
  {
    id: 'prog_rest_api',
    category: 'programacion_experto',
    triggers: 'api rest http codigos estado 200 201 400 401 403 404 429 500 idempotencia paginacion',
    answer: 'Diseño limpio de **APIs REST**: usa sustantivos en plural (`/api/v1/users`), verbos HTTP semánticos (`GET` seguro, `PUT`/`DELETE` idempotentes, `POST` crea), códigos precisos (`201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `429 Too Many Requests`, `500`), paginación por cursor y validación estricta de payloads.'
  },
  {
    id: 'prog_regex',
    category: 'programacion_experto',
    triggers: 'expresiones regulares regex grupos captura lookahead backtracking redos',
    answer: 'En **Expresiones Regulares**, usa clases específicas (`[^"]+` en vez de `.*`), grupos no-capturantes `(?:...)` cuando no necesites extraer el grupo, y **evita cuantificadores anidados** como `(a+)+` que provocan *Catastrophic Backtracking (ReDoS)* congelando la CPU.'
  },
  {
    id: 'prog_functional',
    category: 'programacion_experto',
    triggers: 'programacion funcional funcion pura inmutabilidad efectos secundarios composicion currying',
    answer: 'Una **Función Pura** siempre devuelve la misma salida para los mismos argumentos y **no produce efectos secundarios** (no muta estado global ni hace I/O oculto). Esto hace que el código sea predecible, fácil de paralelizar y trivial de probar unitariamente.'
  },
  {
    id: 'prog_websockets_sse',
    category: 'programacion_experto',
    triggers: 'websocket sse server sent events polling tiempo real streaming chat notificaciones',
    answer: 'Para tiempo real en web: usa **SSE (Server-Sent Events)** cuando el flujo es unidireccional servidor→cliente (ej. streaming de tokens de IA, notificaciones: simple sobre HTTP y con reconexión automática), y **WebSockets** cuando necesitas comunicación bidireccional de baja latencia (juegos, chat colaborativo, telemetría).'
  },
  {
    id: 'prog_webgl_shaders',
    category: 'programacion_experto',
    triggers: 'webgl2 glsl shader raymarching sdf fragment shader vertex shader gpu optimizacion',
    answer: 'Optimización de **Shaders GLSL / WebGL2**: evita ramificaciones divergentes dentro de bucles pesados, mantén los shaders modulares y compactos (en Windows ANGLE/D3D11 los mega-shaders monolíticos multiplican exponencialmente el tiempo de enlace en FXC), precalcula constantes en CPU vía uniforms y usa `KHR_parallel_shader_compile` para no bloquear el hilo principal.'
  },
  {
    id: 'prog_wasm_simd',
    category: 'programacion_experto',
    triggers: 'webassembly wasm simd v128 rendimiento navegador memoria lineal',
    answer: '**WebAssembly (WASM)** ejecuta código compilado desde C/C++/Rust/Kora-IR a velocidad casi nativa sobre una memoria lineal contigua (`ArrayBuffer`). Con **WASM SIMD (`v128`)** procesas 4 `f32` o 16 `i8` por instrucción de CPU, ideal para inferencia neural local, DSP de audio y físicas continuas.'
  },
  {
    id: 'prog_refactor_smells',
    category: 'programacion_experto',
    triggers: 'refactorizar code smells deuda tecnica funcion larga duplicacion acoplamiento',
    answer: 'Señales de alerta (*Code Smells*) para refactorizar: funciones de >50 líneas con 4+ niveles de anidación (aplana con *guard clauses* / retornos tempranos), código duplicado 3+ veces (extrae abstracción), listas de >4 parámetros (agrupa en objeto de opciones) y variables mágicas sin nombre.'
  },
  {
    id: 'prog_kora_phasor_arch',
    category: 'programacion_experto',
    triggers: 'como funciona phasorlang arquitectura kora omnia compilar standalone html zero gc',
    answer: 'En **PhasorLang / Kora-Omnia**, toda la lógica de cálculo y render respeta el invariante **Zero-GC** (buffers planos SoA `Float32Array`/`Float64Array`, 0 allocaciones por frame), los módulos en `compiler/` se empaquetan en un solo HTML standalone mediante `node tools/build_kora_omnia_app.js`, y toda modificación se certifica con `node --expose-gc lab/runner.js`.'
  },
  {
    id: 'prog_ask_audit',
    category: 'programacion_experto',
    triggers: 'revisa este codigo audita mi codigo encuentra el error optimiza esta funcion',
    answer: '¡Con gusto! Pega tu fragmento de código (JS, TS, Python, Java, Rust, C++, SQL o PhasorLang) o dime qué error te arroja, y lo reviso paso a paso: lógica/casos borde, complejidad Big-O, seguridad, Zero-GC y refactorización limpia.'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { EXPERT_PROG_META, EXPERT_PROG_CURRICULUM };
}
