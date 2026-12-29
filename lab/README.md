# 🧪 Laboratorio Científico PhasorLang v2 / Kora-IR (`lab/`)

> **Regla de Oro**: Ninguna mejora de gramática, compilador, runtime, GPU o IA se acepta por intuición. Cada cambio debe ejecutarse contra este laboratorio y demostrar ganancia medible en **Memoria Heap (`0.0 B/frame`), Latencia, Operaciones/Energía y Precisión**.

---

## Ejecución Rápida

```bash
node --expose-gc lab/runner.js
```

- Genera reporte estructurado en `lab/results/latest_report.json`.
- Acumula serie histórica de experimentos en `lab/results/history.jsonl`.
- Compara automáticamente contra el snapshot inmutable v1 (`lab/results/baseline_v1.json`).
- Retorna `exit code = 0` únicamente si **todos los gates científicos aprueban**.

---

## Metodología de Medición (`lab/harness.js`)

1. **Calentamiento JIT (Warmup)**: Estabiliza V8 TurboFan antes de medir para aislar el costo real del algoritmo.
2. **Sonda Diferencial 2-Puntos de Heap (Mediana de 3 ensayos)**:
   $$\text{Bytes/Iter} = \text{mediana}\!\left(\frac{\Delta H(2N) - \Delta H(N)}{N}\right)$$
   Elimina algebraicamente el overhead constante de `process.memoryUsage()` y el jitter de página del GC, detectando con precisión cualquier fuga real en Heap.
3. **Proxy Energético**: Cuenta ciclos reales de VM (`vm.totalCycles`), evaluaciones de función y porcentaje de frames omitidos en reposo (`Green Reactive Idle`).

---

## Resultados Verificados — Fase 1 (Baseline v1 vs v2)

### Experimento 1 (`lab/experiments/exp01_zero_gc_runtime.js`)
| Carga / Comparativa | v1 / Referencia | Phasor v2 Zero-GC | Mejora Verificada |
| :--- | :--- | :--- | :--- |
| `chronos_ide.ph` (p50 / Heap) | `41.7 µs` · `799.4 B/frame` | **`28.7 µs` · `0.0 B/frame`** | **1.45× más rápido · 100% Zero-GC** |
| `template_new_project/main.ph` | `33.1 µs` · `1,743.8 B/frame` | **`20.4 µs` · `0.0 B/frame`** | **1.63× más rápido · 100% Zero-GC** |
| 1,000 entidades (OOP vs SoA) | `22.6 µs` · `1,246.7 B/frame` | **`3.5 µs` · `0.0 B/frame`** | **6.49× más rápido · 0 B Heap** |
| Peso del Runtime (`phasor_runtime.js`) | `128.70 KB` (3,124 líneas) | **`36.48 KB`** (899 líneas) | **-71.65% tamaño** |
| Reposo 10s @ 120 FPS (12 eventos) | `3,204,159 ciclos` | **`32,199 ciclos`** | **-99.00% ciclos / energía** |

### Experimento 2 (`lab/experiments/exp02_continuous_calculus.js`)
Escenario: Integrar y graficar 500 puntos durante 1 segundo a 120 FPS (120 frames).

| Función $f(x)$ | Tradicional (Frame-by-Frame) | Continuo Espectral v2 (`compiler/continuous_engine.js`) | Ganancia |
| :--- | :--- | :--- | :--- |
| $\sin(x)\cos(2x) + 0.5x^2$ | `67.78 ms` · `2,460,000` evals · err `8.04e-4` | **`0.065 ms` · `48` evals · err `7.29e-13` · `0.0 B` · `156 B` GPU** | **1,043× rápido · 51,250× menos evals** |
| $e^{-x^2}$ *(no elemental)* | `61.70 ms` · `2,460,000` evals · err `3.83e-4` | **`0.081 ms` · `80` evals · err `1.95e-12` · `0.0 B` · `220 B` GPU** | **762× rápido · 30,750× menos evals** |
| $e^{-0.4x}\sin(4x)$ | `94.68 ms` · `2,460,000` evals · err `3.97e-3` | **`0.068 ms` · `80` evals · err `4.47e-13` · `0.0 B` · `212 B` GPU** | **1,392× rápido · 30,750× menos evals** |
| $3x^2 + \cos(x)$ *(simbólica)* | `61.29 ms` · `2,460,000` evals · err `9.69e-3` | **`0.021 ms` · `24` evals · err `1.07e-14` · `0.0 B` · `116 B` GPU** | **2,918× rápido · 102,500× menos evals** |

### Experimento 3 (`lab/experiments/exp03_compiler_wasm_vs_js_java.js`) — Fase 2
Escenario: Controlador robótico PID + Cinemática + Arena SoA (`1,000` pasos/corrida) compilado desde un mismo código fuente PhasorLang v2.

| Motor / Target | Latencia p50 | Heap / Iter | Arranque (Cold) | Tamaño / RAM |
| :--- | :--- | :--- | :--- | :--- |
| **Phasor v2 → WASM Binario** *(0 deps)* | **`12.77 µs`** | **`0.0 B`** | **`9.15 ms`** | **Binario `844 B` · `4 MB` planos** |
| **Phasor v2 → PVM v2 (`CALL`/`RET`)** | `595.9 µs` | **`0.0 B`** | instantáneo | `122` ops (`Err = 0.0e+0`) |
| **JavaScript V8 Nativo (manual)** | `11.61 µs` | `16.0 B` *(return box)* | — | V8 Managed Heap |
| **Java 21 (OpenJDK HotSpot JVM)** | `11.81 µs` | JVM GC | `215.6 ms` | **`246.0 MB` Heap reservado** |

- **Compresión de Bytecode (`Kora-IR CALL/RET` + Optimizador vs v1 Macro-Inlining)**: `391 ops` → `150 ops` (**`-61.64%`**).
- **Emisor C99 Zero-Heap**: `3,237 bytes` autocontenidos sin `malloc`/`free` listos para Desktop/Móvil/ESP32/STM32.

### Experimento 4 (`lab/experiments/exp04_phasordb_pqc_p2p.js`) — Fase 3
Escenario: 2 dispositivos con bases de datos aisladas (`coin_arena`) intercambiando monedas/ganador mediante paquetes delta cifrados con clave de sesión post-cuántica ML-KEM-512 + ChaCha20-256 + HMAC-SHA256 + cadena hash SHA-256, más 3er dispositivo de otra app (`rpg_quest`) y 4 ataques adversarios.

| Protocolo / Primitiva | Latencia p50 | Heap / Tx | Tamaño en Red | Seguridad y Garantías |
| :--- | :--- | :--- | :--- | :--- |
| **PhasorDB + PQC Delta P2P** | **`9.56 µs`** (`96,781 tx/s`) | **`0.0 B`** | **`96 B` (`-83.84%`)** | **ML-KEM-512 (`3.10 ms`) + WOTS+ + AEAD-256 + Ledger SHA-256** |
| **REST/HTTP + JSON + Base64** *(Ref)* | `1.36 µs` | `157.3 B` | `594 B` | Sin cifrado PQC ni cadena hash inmutable |

- **Pruebas Adversarias (`4/4` bloqueadas)**: Tampering 1-bit (`ERR_AUTH_FAIL`), Replay/Doble Gasto (`ERR_REPLAY_NONCE`), Sobregiro (`ERR_INSUFFICIENT_FUNDS`), Aislamiento Cross-App (`ERR_APP_MISMATCH`).
- **ML-KEM-512 Module-LWE**: `10/10` handshakes bit-a-bit idénticos; **WOTS+**: firma válida verificada y falsificación de 1-bit rechazada.

### Experimento 5 (`lab/experiments/exp05_gpu_continuous_rendering.js`) — Fase 4
Escenario: Compilación segura de 6 ecuaciones arbitrarias (sin `eval`), empaquetado `Float32Array` Zero-GC de $(f, \int f, f')$ para GPU, emisión de shaders `GLSL ES 3.00` (WebGL2) + `WGSL` (WebGPU) y generación del aplicativo interactivo autocontenido `dist/phasor_continuous_calculus.html`.

| Ecuación $f(x)$ | Evals $f(x)$ | Uniforms GPU $(f, \int f, f')$ | Integral Definida | Error Máximo |
| :--- | ---: | ---: | ---: | ---: |
| `sin(x)*cos(2*x) + 0.5*x^2` | `48` | `228 B` | `4.501046` | `6.93e-14` |
| `exp(-x^2)` *(Gaussiana)* | `80` | `324 B` | `1.764163` | `1.60e-14` |
| `exp(-0.4*x)*sin(4*x)` | `80` | `312 B` | `0.296822` | `3.15e-14` |
| `sin(5*x)/(1 + x^2)` | `80` | `384 B` | `0.000000` | `5.42e-16` |
| `x^3 - 2*x` | `8` | `48 B` | `0.000000` | `1.67e-16` |
| `1/(1 + 4*x^2)` *(Runge)* | `80` | `372 B` | `1.325817` | `2.49e-7` |

- **Empaquetado GPU Zero-GC**: `p50 = 0.07 µs`, **`0.0 B/iter` Heap**, inyección JS bloqueada = `true`.
- **Aplicativo Standalone Offline**: `dist/phasor_continuous_calculus.html` (**`48.2 KB`**, 0 dependencias externas, WebGL2 + Green Idle `0 Hz`).

### Experimento 6 (`lab/experiments/exp06_green_ai_agents.js`) — Fase 5
Escenario: IA Verde Zero-GC — Red KAN entrenable (`97 params = 388 B`) vs MLP FP32 (`1,185 params = 4.7 KB`), capa BitNet 1.58-bit `i2` (`256×256`) vs FP32, memoria de contexto SSM $O(1)$ vs Transformer KV-Cache (`4,096` tokens) y sandbox estricto de red en `PhasorAgentZeroGC`.

| Primitiva IA Verde | Referencia Tradicional | Phasor v2 Green AI | Mejora Medida |
| :--- | :--- | :--- | :--- |
| **KAN vs MLP FP32** (Superficie 2D) | `1,185 params` (`4.7 KB`) · `MSE 0.0157` · `2.36 µs` · Train `146.1 ms` | **`97 params` (`388 B`) · `MSE 0.0018` · `0.49 µs` · `0.0 B` Heap · Train `27.0 ms`** | **`12.2×` menos params · `8.7×` más precisa · `4.8×` inferencia** |
| **BitNet 1.58-bit `i2` vs FP32** (`256×256`) | `256 KB` · `65,536 FMULs` | **`16 KB` · `0 FMULs` · `29.84%` sparsity · `Cos 0.908` · `0.0 B` Heap** | **`16.0×` menos RAM · `0` multiplicaciones internas** |
| **SSM $O(1)$ vs KV-Cache** (`4,096` tok) | `8,192 KB` (1 capa) | **`1,024 B` constantes** | **`8,192×` menos RAM de contexto** |
| **Agent Network Sandbox** | Red abierta por defecto | **Bloqueo default + autorización 1-uso + auto-relock** | **100% cumplimiento GEMINI.md** |

- **Aplicativo Standalone Offline**: `dist/phasor_green_ai_studio.html` (**`26.9 KB`**, entrenamiento KAN en vivo + mapa ternario BitNet + consola de agente sandbox).

### Experimento 7 (`lab/experiments/exp07_text_to_video_avatar.js`) — Fase 6
Escenario: Compilación de texto natural a escena 3D Raymarching SDF+PBR (`128 B` de uniforms + texto) y síntesis de voz formántica a `44.1 kHz` (`512` muestras/bloque) con *Barge-In* instantáneo.

| Métrica Media Procedural | Video H.264 1080p60 (10s) | Phasor v2 SDF/PBR + Formantes | Mejora Medida |
| :--- | :--- | :--- | :--- |
| **Almacenamiento (10s escena + voz)** | `18.75 MB` *(Raw: `4.97 GB`)* | **`205 B`** (`128 B` escena + guion) | **`91,463×` menos espacio (Zero-Storage)** |
| **Síntesis de Voz 44.1 kHz (`512` smp)** | Presupuesto `11,610 µs` | **`7.0 µs/bloque` · `0.0 B` Heap** | **`1,661.9×` más rápido que tiempo real (`0.06%` CPU)** |
| **Interrupción Full-Duplex (Barge-In)** | — | **Silencio en `0 ms`** | **100% verificado** |
| **Escenas 3D Semánticas + App Offline** | — | **`4/4` escenas · `54.8 KB` standalone** | **WebGL2 SDF+PBR (Océano, Montañas, Cosmos, Avatar)** |

### Experimento 8 (`lab/experiments/exp08_robotics_hal_wasm_c99.js`) — Fase 7
Escenario: Compilación dual desde un único fuente `.ph` (`samples/robot_arm_controller.ph`: FK/IK analítica + PID dual + PWM 50 Hz) hacia **WebAssembly binario** (`2,975 B`) y **C99 Zero-Heap** (`8,330 B` para ESP32/STM32/ROS2), más protocolo binario HAL `PHR2` de 16 bytes con CRC-16.

| Componente Robótico | Latencia p50 (p99) | Heap / Tick | Tamaño / Exactitud |
| :--- | :--- | :--- | :--- |
| **WASM `robot_tick` (IK+PID+FK+PWM)** | **`0.15 µs` (`p99: 0.23 µs`)** | **`0.0 B`** | **Binario `2,975 B` · Err IK/FK `3.94e-5` · PID `1.80e-2`** |
| **HAL `PHR2` 16B + CRC-16** | **`0.18 µs`** | **`0.0 B`** | **16 B/trama · Ruido 1-bit UART rechazado = `true`** |
| **Firmware C99 Zero-Heap** | Nativo MCU | **0 `malloc`/`free`** | **`8,330 B` (`2 KB` RAM estática) · App Twin `29.2 KB`** |

### Experimento 9 (`lab/experiments/exp09_self_hosting_and_ecosystem.js`) — Fase 8
Escenario: Auto-compilación real (*Self-Hosting*): `samples/self_host_wasm_compiler.ph` se compila a `Stage-1.wasm` (`1,967 B`) y ese propio binario WASM compila programas IR a módulos ejecutables `Stage-2.wasm` (`49 B`) sin código JS compilador, más validación de los 8 entregables finales en `dist/`.

| Etapa Self-Hosting | Latencia p50 | Heap | Verificación |
| :--- | :--- | :--- | :--- |
| **Stage-1 (`self_host_wasm_compiler.ph` → `.wasm`)** | **`0.35 µs`** | **`0.0 B`** | **`1,967 B` · Determinista bit-a-bit = `true`** |
| **Stage-2 (Módulos `.wasm` emitidos por Phasor)** | Nativo WASM | **`0.0 B`** | **`49 B` · `hypot(3,4) = 5.0` · `diffsq(7,3) = 40.0`** |
| **Portafolio Flagship `dist/`** | — | — | **`8/8` entregables listos (`koradevs_hub_v2.html` = `7.3 KB`)** |

### Experimento 10 (`lab/experiments/exp10_kora_mind_honesty_eval.js`) — Fase 9 (Kora-Mind)
Escenario: Auditoría de honestidad epistémica (8 preguntas trampa/futuro/privadas), Corteza Matemática exacta (4 cálculos e integrales), aprendizaje evolutivo con guardado/recarga en frío, entrenamiento KAN en 2 bloques discontinuos con checkpoint y generación de datasets SFT/DPO.

| Dimensión Auditada | Resultado Medido | Heap / Error |
| :--- | :--- | :--- |
| **Anti-Alucinación (`8` preguntas trampa)** | **`100%` (`8/8` con `[NO LO SÉ]`)** | **`0` invenciones** |
| **Corteza Matemática Verificada** | **`4/4` `[VERIFICADO]`** | **Err max `1.6e-14`** |
| **Entrenamiento por Bloques + Checkpoint** | **`MSE 0.0360 → 0.0123`** *(tras reinicio en frío)* | **`0.98 µs` · `0.0 B` Heap** |
| **Memoria Evolutiva Persistente** | `[NO LO SÉ]` → Enseñar → Reboot → `[VERIFICADO]` | **SHA-256 + `82.3 KB` Studio offline** |

### Experimento 11 (`lab/experiments/exp11_cpu_ai_optimization.js`) — IA Optimizada en CPU Local Sin GPU Dedicada
Escenario: Compilación directa a WebAssembly binario (`422 B`) del kernel BitNet 1.58-bit `i2` (LUT branchless 4-lane) vs JS i2 (Exp 06) vs FP32 WASM, más entrenamiento adaptativo analítico en 1 sola pasada (**RLS**) vs 120 épocas de Backprop SGD, y emisor `WGSL` Compute para GPU integrada.

| Optimización CPU Local | Anterior / Referencia | Phasor v2 Optimizado | Ganancia Medida |
| :--- | :--- | :--- | :--- |
| **BitNet 1.58-bit `i2` (`256×256`, `16 KB`)** | `269.2 µs` *(JS Exp 06)* | **`38.9 µs` · `0.0 B` Heap *(WASM `422 B`)*** | **`6.92×` más rápido · Empata FP32 WASM (`38.2 µs`) con `16×↓` RAM** |
| **Entrenamiento CPU (Superficie 2D)** | `19.6 ms` *(120 épocas SGD)* | **`1.71 ms` · `0.0 B` Heap *(RLS 1 sola pasada)*** | **`11.4×` más rápido sin GPU · `MSE 0.00228`** |
| **GPU Integrada Gratis (`WGSL` Compute)** | — | **Shader `1,127 B` listo para WebGPU** | **Usa Intel/AMD/Apple/Móvil sin GPU NVIDIA dedicada** |

---

## Cómo Agregar Nuevos Experimentos (Fase 2 en adelante)
1. Crear `lab/experiments/exp0X_<nombre>.js` exportando `runExperimentX()` con objeto `gates` booleano.
2. Registrarlo en `lab/runner.js`.
3. Ejecutar `node --expose-gc lab/runner.js` y verificar que los gates anteriores no sufran regresiones.
