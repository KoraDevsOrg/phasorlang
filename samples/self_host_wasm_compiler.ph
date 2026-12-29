// ============================================================================
// SAMPLES/SELF_HOST_WASM_COMPILER.PH — Compilador Self-Hosted escrito en Phasor v2
// PhasorLang v2 / Kora-IR [Fase 8: Auto-Compilación a Lenguaje Máquina WebAssembly]
//
// Este programa escrito 100% en PhasorLang v2 se compila a `stage1_compiler.wasm`,
// y luego ESE binario WebAssembly emite por sí mismo módulos WebAssembly binarios
// válidos y ejecutables (`\0asm\x01\x00\x00\x00`) en memoria lineal Zero-GC!
//
// Entrada en Arena SoA `ir_in` (slot 0..63):
//   Opcode IR:
//     1 = LOAD_ARG0 (f64 param 0)    2 = LOAD_ARG1 (f64 param 1)
//     10 = ADD (f64.add)             11 = SUB (f64.sub)
//     12 = MUL (f64.mul)             13 = DIV (f64.div)
//     14 = SQRT (f64.sqrt)           15 = ABS (f64.abs)
//     0 = END
// Salida en Arena SoA `wasm_out` (slot 0..255): bytes exactos del módulo .wasm
// ============================================================================

signal ir_in = alloc_soa(1.0, 64.0)
signal wasm_out = alloc_soa(1.0, 256.0)
signal out_len = 0.0

fn emit_byte(b: f64) -> void {
    set_soa(wasm_out, 0.0, out_len, 256.0, b)
    out_len = out_len + 1.0
}

// Emite un módulo WebAssembly binario completo exportando `eval(f64, f64) -> f64`
fn compile_ir_to_wasm(ir_count: f64) -> f64 {
    out_len = 0.0

    // 1. Cabecera mágica WASM v1: \0asm + version 1
    emit_byte(0.0); emit_byte(97.0); emit_byte(115.0); emit_byte(109.0)
    emit_byte(1.0); emit_byte(0.0);  emit_byte(0.0);   emit_byte(0.0)

    // 2. Type Section (id=1): 1 tipo -> func (f64, f64) -> (f64)
    //    [section_id=1, size=7, count=1, 0x60, 2, 0x7C, 0x7C, 1, 0x7C]
    emit_byte(1.0); emit_byte(7.0); emit_byte(1.0)
    emit_byte(96.0); emit_byte(2.0); emit_byte(124.0); emit_byte(124.0)
    emit_byte(1.0); emit_byte(124.0)

    // 3. Function Section (id=3): 1 función usando tipo 0
    emit_byte(3.0); emit_byte(2.0); emit_byte(1.0); emit_byte(0.0)

    // 4. Export Section (id=7): exportar "eval" (4 bytes: 101,118,97,108) -> func 0
    emit_byte(7.0); emit_byte(8.0); emit_byte(1.0)
    emit_byte(4.0); emit_byte(101.0); emit_byte(118.0); emit_byte(97.0); emit_byte(108.0)
    emit_byte(0.0); emit_byte(0.0)

    // 5. Calcular tamaño exacto del cuerpo de la función antes de emitir Code Section
    let body_bytes = 2.0 // 1 byte local_decl_count=0 + 1 byte END (0x0B)
    let k = 0.0
    while (k < ir_count) {
        let op = get_soa(ir_in, 0.0, k, 64.0)
        if (op == 1.0 || op == 2.0) {
            body_bytes = body_bytes + 2.0 // local.get idx (2 bytes)
        } else {
            if (op >= 10.0 && op <= 15.0) {
                body_bytes = body_bytes + 1.0 // instrucción f64 (1 byte)
            }
        }
        k = k + 1.0
    }

    // 6. Code Section (id=10): [10, section_size, func_count=1, body_bytes, local_count=0, ...ops, 0x0B]
    emit_byte(10.0)
    emit_byte(body_bytes + 2.0)
    emit_byte(1.0)
    emit_byte(body_bytes)
    emit_byte(0.0) // 0 locales extra

    // Emitir instrucciones máquina WebAssembly desde IR
    let i = 0.0
    while (i < ir_count) {
        let op = get_soa(ir_in, 0.0, i, 64.0)
        if (op == 1.0) {
            emit_byte(32.0); emit_byte(0.0) // local.get 0
        }
        if (op == 2.0) {
            emit_byte(32.0); emit_byte(1.0) // local.get 1
        }
        if (op == 10.0) { emit_byte(160.0) } // f64.add (0xA0)
        if (op == 11.0) { emit_byte(161.0) } // f64.sub (0xA1)
        if (op == 12.0) { emit_byte(162.0) } // f64.mul (0xA2)
        if (op == 13.0) { emit_byte(163.0) } // f64.div (0xA3)
        if (op == 14.0) { emit_byte(159.0) } // f64.sqrt (0x9F)
        if (op == 15.0) { emit_byte(153.0) } // f64.abs (0x99)
        i = i + 1.0
    }
    emit_byte(11.0) // END (0x0B)
    return out_len
}

fn compile_ir_to_wasm_void(ir_count: f64) -> void {
    let n = compile_ir_to_wasm(ir_count)
    set_soa(wasm_out, 0.0, 255.0, 256.0, n)
}
