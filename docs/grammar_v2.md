# Especificación Formal de Gramática PhasorLang v2 (`Kora-IR`)

> **Diseño AI-Native + Human-First**: Toda la gramática cabe en < 1,500 tokens de contexto para que cualquier desarrollador o modelo de IA pueda escribir, verificar y compilar código Zero-GC, continuo y multi-dispositivo en el primer intento.

---

## 1. Premisas del Lenguaje
1. **Zero-GC por construcción**: No existe recolector de basura. Toda colección vive en `arena<T>(capacidad)` (memoria plana SoA contigua) o en pila estática.
2. **Soberanía y Multi-Target**: Un único código fuente `.ph` compila a `Kora-IR` y desde ahí a:
   - **WebAssembly binario (`.wasm`)** (navegador escritorio/móvil, PWA, Node, WASI)
   - **WebGPU (`WGSL`)** (cálculo continuo, integrales, SDF, avatares, IA GPU)
   - **C99 Zero-Heap (`.c`)** (binarios nativos x86/ARM y microcontroladores de robótica ESP32/STM32/ROS2)
   - **Bytecode PVM v2** (compatibilidad total con apps v1 y live-preview instantáneo)
3. **Cálculo Continuo y Reactivo**: Funciones matemáticas puras, señales reactivas (`signal`), modo reposo `0 Hz` (`R228 = 0.0`), y operadores de cálculo continuo (`integrate`, `diff`).

---

## 2. Gramática EBNF Mínima (LL(1) + Pratt)

```ebnf
Program      := (ImportStmt | SignalDecl | StructDecl | FnDecl | ScreenDecl | Stmt)* EOF

ImportStmt   := "import" STRING (("-nuevo" | "-reutilizar"))?
SignalDecl   := "signal" IDENT (":" Type)? "=" Expr ";"?
StructDecl   := "struct" IDENT "{" (IDENT ":" Type ","?)* "}"

FnDecl       := "fn" IDENT "(" ParamList? ")" ("->" Type)? Block
              | IDENT "(" ParamList? ")" "=" Block          (* compatibilidad v1 *)
ParamList    := Param ("," Param)*
Param        := IDENT (":" Type)?

ScreenDecl   := "screen" IDENT Block

Block        := "{" Stmt* "}"
Stmt         := LetStmt | AssignStmt | IfStmt | WhileStmt | ReturnStmt | ExprStmt
LetStmt      := "let" IDENT (":" Type)? "=" Expr ";"?
AssignStmt   := IDENT "=" Expr ";"?
IfStmt       := "if" "("? Expr ")"? Block ("else" (IfStmt | Block))?
WhileStmt    := "while" "("? Expr ")"? Block
ReturnStmt   := "return" Expr? ";"?
ExprStmt     := Expr ";"?

Type         := "f64" | "f32" | "i32" | "bool" | "vec3" | "phasor" | "field"
              | "arena" "<" Type ">" | "db" "<" IDENT ">" | "pqc_key"

Expr         := LogicalOr
LogicalOr    := LogicalAnd ("||" LogicalAnd)*
LogicalAnd   := Equality ("&&" Equality)*
Equality     := Comparison (("==" | "!=") Comparison)*
Comparison   := Additive (("<" | "<=" | ">" | ">=") Additive)*
Additive     := Multiplicative (("+" | "-") Multiplicative)*
Multiplicative := Unary (("*" | "/" | "%") Unary)*
Unary        := ("-" | "!") Unary | Primary
Primary      := NUMBER | STRING | IDENT ("(" ArgList? ")")? | "(" Expr ")"
```

---

## 3. Intrínsecos Estándar del Compilador (`Kora-IR`)

| Categoría | Intrínsecos | Semántica Zero-GC |
| :--- | :--- | :--- |
| **Matemática** | `sin(x)`, `cos(x)`, `tan(x)`, `sqrt(x)`, `abs(x)`, `exp(x)`, `log(x)`, `floor(x)`, `pow(a,b)` | Mapeo directo a instrucciones nativas WASM/C99/PVM |
| **Memoria SoA** | `alloc_soa(fields, cap)`, `get_soa(base, f, idx, cap)`, `set_soa(base, f, idx, cap, val)` | Acceso $O(1)$ en memoria lineal plana (`Float64Array` / `double[]`) |
| **Cálculo Continuo** | `integrate(fn, a, b)`, `diff(fn)`, `cheb_eval(slot, x)`, `plot_continuous(slot, x, y, w, h, col)` | Antiderivada simbólica / espectral Chebyshev sin bucles por frame |
| **Hardware I/O** | `R250` (width), `R251` (height), `R252` (mx), `R253` (my), `R254` (down), `R255` (wheel), `R228` (Green Idle `0.0`=sleep / `1.0`=continuous) | Puente ciego de registros hardware |
| **Gráficos 2D/GPU** | `cls(col)`, `rect(...)`, `circle(...)`, `line(...)`, `text(...)`, `clip(...)`, `unclip()` | Comandos en ring buffer tipado preasignado |
| **Futuro (Fases 4–7)** | `kan_infer(...)`, `qdot_i2(...)`, `db_put(...)`, `db_delta(...)`, `pqc_seal(...)`, `pqc_verify(...)` | IA verde, PhasorDB local-first y deltas P2P post-cuánticos |

---

## 4. Ejemplo Comparativo (Sintaxis v2)

```phasor
// Controlador PID + Cinemática Zero-GC compilable a WASM, C99 y PVM
signal kp = 1.8
signal ki = 0.25
signal kd = 0.08

fn pid_step(err: f64, prev_err: f64, integ: f64, dt: f64) -> f64 {
    let deriv = (err - prev_err) / dt
    return (kp * err) + (ki * integ) + (kd * deriv)
}

fn simulate_robot(steps: f64) -> f64 {
    let pos = 0.0
    let vel = 0.0
    let integ = 0.0
    let prev_err = 0.0
    let target = 10.0
    let dt = 0.008333333333333333
    let i = 0.0
    while (i < steps) {
        let err = target - pos
        integ = integ + (err * dt)
        let force = pid_step(err, prev_err, integ, dt)
        vel = vel + (force * dt)
        vel = vel * 0.995
        pos = pos + (vel * dt)
        prev_err = err
        i = i + 1.0
    }
    return pos
}
```
