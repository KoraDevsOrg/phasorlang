'use strict';

// ============================================================================
// COMPILER/WASM_EMITTER.JS — Emisor Nativo Directo de WebAssembly Binario (.wasm)
// PhasorLang v2 / Kora-IR (ZERO External Dependencies: sin wat2wasm, sin LLVM)
//
// Emite directamente bytes estándar WebAssembly v1.0 (\0asm\x01\x00\x00\x00):
//   - Memoria lineal plana Zero-GC (64 páginas = 4 MB, exportada como "memory")
//   - Globales mutables f64 para cada `signal` + `heap_ptr` (i32)
//   - Funciones reales exportadas con parámetros, locales, call, return, loop, if
//   - Acceso directo O(1) SoA en memoria lineal mediante `f64.load` / `f64.store`
//   - Binarios ultra-compactos (< 1-2 KB) ejecutables en Desktop, Móvil y Node
// ============================================================================

const VALTYPE_I32 = 0x7F;
const VALTYPE_F64 = 0x7C;

// Opcodes WebAssembly Core v1.0
const OP = {
  UNREACHABLE: 0x00,
  NOP: 0x01,
  BLOCK: 0x02,
  LOOP: 0x03,
  IF: 0x04,
  ELSE: 0x05,
  END: 0x0B,
  BR: 0x0C,
  BR_IF: 0x0D,
  RETURN: 0x0F,
  CALL: 0x10,
  DROP: 0x1A,
  LOCAL_GET: 0x20,
  LOCAL_SET: 0x21,
  LOCAL_TEE: 0x22,
  GLOBAL_GET: 0x23,
  GLOBAL_SET: 0x24,
  F64_LOAD: 0x2B,
  F64_STORE: 0x39,
  I32_CONST: 0x41,
  F64_CONST: 0x44,
  I32_EQZ: 0x45,
  F64_EQ: 0x61,
  F64_NE: 0x62,
  F64_LT: 0x63,
  F64_GT: 0x64,
  F64_LE: 0x65,
  F64_GE: 0x66,
  I32_ADD: 0x6A,
  I32_MUL: 0x6C,
  I32_SHL: 0x74,
  F64_ABS: 0x99,
  F64_NEG: 0x9A,
  F64_FLOOR: 0x9C,
  F64_SQRT: 0x9F,
  F64_ADD: 0xA0,
  F64_SUB: 0xA1,
  F64_MUL: 0xA2,
  F64_DIV: 0xA3,
  I32_TRUNC_F64_S: 0xAA,
  F64_CONVERT_I32_S: 0xB7
};

function encodeULEB128(val) {
  const out = [];
  let v = val >>> 0;
  do {
    let b = v & 0x7F;
    v >>>= 7;
    if (v !== 0) b |= 0x80;
    out.push(b);
  } while (v !== 0);
  return out;
}

function encodeSLEB128(val) {
  const out = [];
  let v = val | 0;
  let more = true;
  while (more) {
    let b = v & 0x7F;
    v >>= 7;
    if ((v === 0 && (b & 0x40) === 0) || (v === -1 && (b & 0x40) !== 0)) {
      more = false;
    } else {
      b |= 0x80;
    }
    out.push(b);
  }
  return out;
}

const F64_BUF = new ArrayBuffer(8);
const F64_VIEW = new DataView(F64_BUF);
const F64_BYTES = new Uint8Array(F64_BUF);

function encodeF64(val) {
  F64_VIEW.setFloat64(0, Number(val) || 0, true);
  return Array.from(F64_BYTES);
}

function encodeStr(str) {
  const bytes = Array.from(Buffer.from(str, 'utf8'));
  return [...encodeULEB128(bytes.length), ...bytes];
}

function encodeSection(id, payload) {
  return [id, ...encodeULEB128(payload.length), ...payload];
}

function encodeVec(items) {
  const out = [...encodeULEB128(items.length)];
  for (const it of items) out.push(...it);
  return out;
}

/**
 * Compila un módulo Kora-IR directamente a un Uint8Array WebAssembly ejecutable.
 */
function emitWasmBinary(moduleIR) {
  // 1. Funciones importadas del host (trascendentales f64)
  const importsSpec = [
    { name: 'sin', params: [VALTYPE_F64], results: [VALTYPE_F64] },
    { name: 'cos', params: [VALTYPE_F64], results: [VALTYPE_F64] },
    { name: 'tan', params: [VALTYPE_F64], results: [VALTYPE_F64] },
    { name: 'exp', params: [VALTYPE_F64], results: [VALTYPE_F64] },
    { name: 'log', params: [VALTYPE_F64], results: [VALTYPE_F64] },
    { name: 'pow', params: [VALTYPE_F64, VALTYPE_F64], results: [VALTYPE_F64] }
  ];
  const importIndexMap = new Map();
  importsSpec.forEach((imp, idx) => importIndexMap.set(imp.name, idx));
  const NUM_IMPORTS = importsSpec.length;

  // 2. Registro único de firmas (Type Section)
  const types = [];
  const typeKeyMap = new Map();
  function internType(params, results) {
    const key = params.join(',') + '->' + results.join(',');
    if (typeKeyMap.has(key)) return typeKeyMap.get(key);
    const idx = types.length;
    types.push([0x60, ...encodeULEB128(params.length), ...params, ...encodeULEB128(results.length), ...results]);
    typeKeyMap.set(key, idx);
    return idx;
  }

  const importTypeIndices = importsSpec.map(imp => internType(imp.params, imp.results));

  // Función interna #0 definida: `__phasor_init() -> ()`
  const initTypeIdx = internType([], []);
  const INIT_FUNC_IDX = NUM_IMPORTS;

  // Funciones definidas del usuario: empiezan en NUM_IMPORTS + 1
  const fnIndexMap = new Map();
  const definedTypeIndices = [initTypeIdx];
  moduleIR.functions.forEach((fn, idx) => {
    const wasmFuncIdx = NUM_IMPORTS + 1 + idx;
    fnIndexMap.set(fn.name, wasmFuncIdx);
    const paramTypes = fn.params.map(() => VALTYPE_F64);
    const resTypes = fn.returnType === 'void' ? [] : [VALTYPE_F64];
    definedTypeIndices.push(internType(paramTypes, resTypes));
  });

  // 3. Globales:
  //    global 0..G-1 : signals f64 mutables
  //    global G      : heap_ptr (i32 mutable, en elementos f64)
  //    global G+1    : hw_regs_base (reservado si se usa)
  const HEAP_PTR_GLOBAL = moduleIR.globals.length;
  const globalEntries = [];
  for (let i = 0; i < moduleIR.globals.length; i++) {
    // f64 mutable init 0.0 (se inicializa con expresiones reales en __phasor_init)
    globalEntries.push([VALTYPE_F64, 0x01, OP.F64_CONST, ...encodeF64(0), OP.END]);
  }
  // heap_ptr i32 mutable = 0
  globalEntries.push([VALTYPE_I32, 0x01, OP.I32_CONST, ...encodeSLEB128(0), OP.END]);

  // 4. Generador de expresiones y sentencias -> bytes WASM
  function compileExpr(e, body, scratchLocalIdx) {
    if (!e) { body.push(OP.F64_CONST, ...encodeF64(0)); return; }

    if (e.kind === 'const') {
      body.push(OP.F64_CONST, ...encodeF64(e.val));
      return;
    }
    if (e.kind === 'str') {
      body.push(OP.F64_CONST, ...encodeF64(e.id));
      return;
    }
    if (e.kind === 'var_local') {
      body.push(OP.LOCAL_GET, ...encodeULEB128(e.index));
      return;
    }
    if (e.kind === 'var_global') {
      body.push(OP.GLOBAL_GET, ...encodeULEB128(e.index));
      return;
    }
    if (e.kind === 'hw_reg') {
      // Mapeado a los últimos 256 doubles de la página 0 (dirección fija Zero-GC)
      const byteOff = (524000 + e.reg) * 8;
      body.push(OP.I32_CONST, ...encodeSLEB128(byteOff), OP.F64_LOAD, 0x03, 0x00);
      return;
    }
    if (e.kind === 'unary' && e.op === 'neg') {
      compileExpr(e.arg, body, scratchLocalIdx);
      body.push(OP.F64_NEG);
      return;
    }
    if (e.kind === 'binary') {
      if (e.op === 'mod') {
        // Optimización Strength Reduction: si divisor es constante potencia de 2 (ej. 64.0) -> bitmask i32 (1 ciclo!)
        if (e.right.kind === 'const' && Number.isInteger(e.right.val) && e.right.val > 0 && ((e.right.val & (e.right.val - 1)) === 0)) {
          compileExpr(e.left, body, scratchLocalIdx);
          body.push(OP.I32_TRUNC_F64_S);
          body.push(OP.I32_CONST, ...encodeSLEB128(e.right.val - 1));
          body.push(0x71); // i32.and
          body.push(OP.F64_CONVERT_I32_S);
          return;
        }
        // Caso general: a % b = a - floor(a / b) * b (Zero-GC f64 nativo)
        compileExpr(e.left, body, scratchLocalIdx);
        body.push(OP.LOCAL_TEE, ...encodeULEB128(scratchLocalIdx));
        body.push(OP.LOCAL_GET, ...encodeULEB128(scratchLocalIdx));
        compileExpr(e.right, body, scratchLocalIdx);
        body.push(OP.LOCAL_TEE, ...encodeULEB128(scratchLocalIdx + 1));
        body.push(OP.F64_DIV, OP.F64_FLOOR);
        body.push(OP.LOCAL_GET, ...encodeULEB128(scratchLocalIdx + 1));
        body.push(OP.F64_MUL);
        body.push(OP.F64_SUB);
        return;
      }
      compileExpr(e.left, body, scratchLocalIdx);
      compileExpr(e.right, body, scratchLocalIdx);
      switch (e.op) {
        case 'add': body.push(OP.F64_ADD); break;
        case 'sub': body.push(OP.F64_SUB); break;
        case 'mul': body.push(OP.F64_MUL); break;
        case 'div': body.push(OP.F64_DIV); break;
        case 'eq': body.push(OP.F64_EQ, OP.F64_CONVERT_I32_S); break;
        case 'ne': body.push(OP.F64_NE, OP.F64_CONVERT_I32_S); break;
        case 'lt': body.push(OP.F64_LT, OP.F64_CONVERT_I32_S); break;
        case 'le': body.push(OP.F64_LE, OP.F64_CONVERT_I32_S); break;
        case 'gt': body.push(OP.F64_GT, OP.F64_CONVERT_I32_S); break;
        case 'ge': body.push(OP.F64_GE, OP.F64_CONVERT_I32_S); break;
        case 'and':
          body.push(OP.F64_MUL);
          break;
        case 'or':
          body.push(OP.F64_ADD, OP.F64_CONST, ...encodeF64(0), OP.F64_NE, OP.F64_CONVERT_I32_S);
          break;
        default:
          body.push(OP.DROP, OP.DROP, OP.F64_CONST, ...encodeF64(0));
      }
      return;
    }
    if (e.kind === 'call') {
      // Instrucciones WASM nativas de 1 ciclo
      if (e.name === 'sqrt') { compileExpr(e.args[0], body, scratchLocalIdx); body.push(OP.F64_ABS, OP.F64_SQRT); return; }
      if (e.name === 'abs') { compileExpr(e.args[0], body, scratchLocalIdx); body.push(OP.F64_ABS); return; }
      if (e.name === 'floor') { compileExpr(e.args[0], body, scratchLocalIdx); body.push(OP.F64_FLOOR); return; }

      // Trascendentales importados
      if (importIndexMap.has(e.name)) {
        for (const a of e.args) compileExpr(a, body, scratchLocalIdx);
        body.push(OP.CALL, ...encodeULEB128(importIndexMap.get(e.name)));
        return;
      }

      // Memoria plana SoA en Linear Memory (64-bit aligned)
      if (e.name === 'alloc_soa') {
        // oldPtr = heap_ptr; heap_ptr += i32(fields) * i32(cap); return f64(oldPtr)
        body.push(OP.GLOBAL_GET, ...encodeULEB128(HEAP_PTR_GLOBAL));
        body.push(OP.GLOBAL_GET, ...encodeULEB128(HEAP_PTR_GLOBAL));
        compileExpr(e.args[0], body, scratchLocalIdx); body.push(OP.I32_TRUNC_F64_S);
        compileExpr(e.args[1], body, scratchLocalIdx); body.push(OP.I32_TRUNC_F64_S);
        body.push(OP.I32_MUL, OP.I32_ADD);
        body.push(OP.GLOBAL_SET, ...encodeULEB128(HEAP_PTR_GLOBAL));
        body.push(OP.F64_CONVERT_I32_S);
        return;
      }
      if (e.name === 'get_soa') {
        // addr = (base + field * stride + idx) << 3
        compileExpr(e.args[0], body, scratchLocalIdx); body.push(OP.I32_TRUNC_F64_S);
        compileExpr(e.args[1], body, scratchLocalIdx); body.push(OP.I32_TRUNC_F64_S);
        compileExpr(e.args[3], body, scratchLocalIdx); body.push(OP.I32_TRUNC_F64_S);
        body.push(OP.I32_MUL, OP.I32_ADD);
        compileExpr(e.args[2], body, scratchLocalIdx); body.push(OP.I32_TRUNC_F64_S);
        body.push(OP.I32_ADD);
        body.push(OP.I32_CONST, ...encodeSLEB128(3), OP.I32_SHL);
        body.push(OP.F64_LOAD, 0x03, 0x00);
        return;
      }
      if (e.name === 'set_soa') {
        // addr = (base + field * stride + idx) << 3; f64.store(addr, val); return val
        compileExpr(e.args[0], body, scratchLocalIdx); body.push(OP.I32_TRUNC_F64_S);
        compileExpr(e.args[1], body, scratchLocalIdx); body.push(OP.I32_TRUNC_F64_S);
        compileExpr(e.args[3], body, scratchLocalIdx); body.push(OP.I32_TRUNC_F64_S);
        body.push(OP.I32_MUL, OP.I32_ADD);
        compileExpr(e.args[2], body, scratchLocalIdx); body.push(OP.I32_TRUNC_F64_S);
        body.push(OP.I32_ADD);
        body.push(OP.I32_CONST, ...encodeSLEB128(3), OP.I32_SHL);
        compileExpr(e.args[4], body, scratchLocalIdx);
        body.push(OP.LOCAL_TEE, ...encodeULEB128(scratchLocalIdx));
        body.push(OP.F64_STORE, 0x03, 0x00);
        body.push(OP.LOCAL_GET, ...encodeULEB128(scratchLocalIdx));
        return;
      }

      // Llamada REAL a función WASM definida por el usuario
      if (fnIndexMap.has(e.name)) {
        const targetFn = moduleIR.functionMap.get(e.name);
        for (const a of e.args) compileExpr(a, body, scratchLocalIdx);
        body.push(OP.CALL, ...encodeULEB128(fnIndexMap.get(e.name)));
        if (targetFn && targetFn.returnType === 'void') {
          body.push(OP.F64_CONST, ...encodeF64(0));
        }
        return;
      }
    }
    body.push(OP.F64_CONST, ...encodeF64(0));
  }

  function compileCondToI32(condExpr, body, scratchLocalIdx) {
    compileExpr(condExpr, body, scratchLocalIdx);
    body.push(OP.F64_CONST, ...encodeF64(0), OP.F64_NE);
  }

  function compileStmts(stmts, body, scratchLocalIdx, isVoidFn) {
    for (const s of stmts) {
      if (s.kind === 'set_local') {
        compileExpr(s.expr, body, scratchLocalIdx);
        body.push(OP.LOCAL_SET, ...encodeULEB128(s.index));
      } else if (s.kind === 'set_global') {
        compileExpr(s.expr, body, scratchLocalIdx);
        body.push(OP.GLOBAL_SET, ...encodeULEB128(s.index));
      } else if (s.kind === 'set_hw_reg') {
        const byteOff = (524000 + s.reg) * 8;
        body.push(OP.I32_CONST, ...encodeSLEB128(byteOff));
        compileExpr(s.expr, body, scratchLocalIdx);
        body.push(OP.F64_STORE, 0x03, 0x00);
      } else if (s.kind === 'return') {
        if (!isVoidFn) compileExpr(s.expr, body, scratchLocalIdx);
        body.push(OP.RETURN);
      } else if (s.kind === 'expr_stmt') {
        compileExpr(s.expr, body, scratchLocalIdx);
        body.push(OP.DROP);
      } else if (s.kind === 'if') {
        compileCondToI32(s.cond, body, scratchLocalIdx);
        body.push(OP.IF, 0x40); // void block
        compileStmts(s.thenBody, body, scratchLocalIdx, isVoidFn);
        if (s.elseBody.length > 0) {
          body.push(OP.ELSE);
          compileStmts(s.elseBody, body, scratchLocalIdx, isVoidFn);
        }
        body.push(OP.END);
      } else if (s.kind === 'while') {
        // block $break { loop $cont { br_if $break (eqz cond); body; br $cont } }
        body.push(OP.BLOCK, 0x40);
        body.push(OP.LOOP, 0x40);
        compileCondToI32(s.cond, body, scratchLocalIdx);
        body.push(OP.I32_EQZ);
        body.push(OP.BR_IF, 0x01); // break outer block
        compileStmts(s.body, body, scratchLocalIdx, isVoidFn);
        body.push(OP.BR, 0x00);    // continue loop
        body.push(OP.END);
        body.push(OP.END);
      }
    }
  }

  // 5. Construir cuerpos de funciones (Code Section)
  const codeBodies = [];

  // Cuerpo de __phasor_init
  {
    const initBody = [];
    // 2 locales scratch f64 para mod/soa
    const localDecls = encodeVec([[...encodeULEB128(2), VALTYPE_F64]]);
    for (const g of moduleIR.globals) {
      compileExpr(g.initExpr, initBody, 0);
      initBody.push(OP.GLOBAL_SET, ...encodeULEB128(g.index));
    }
    initBody.push(OP.END);
    const full = [...localDecls, ...initBody];
    codeBodies.push([...encodeULEB128(full.length), ...full]);
  }

  // Cuerpos de funciones definidas del usuario
  for (const fn of moduleIR.functions) {
    const isVoidFn = fn.returnType === 'void';
    const numParams = fn.params.length;
    const extraLocals = Math.max(0, fn.locals.length - numParams) + 2; // +2 scratch f64
    const scratchIdx = numParams + Math.max(0, fn.locals.length - numParams);
    const localDecls = encodeVec([[...encodeULEB128(extraLocals), VALTYPE_F64]]);
    const body = [];
    compileStmts(fn.body, body, scratchIdx, isVoidFn);
    if (isVoidFn) {
      body.push(OP.END);
    } else {
      body.push(OP.F64_CONST, ...encodeF64(0), OP.END);
    }
    const full = [...localDecls, ...body];
    codeBodies.push([...encodeULEB128(full.length), ...full]);
  }

  // 6. Ensamblar secciones binarias WASM estándar
  const typeSection = encodeSection(1, encodeVec(types));

  const importEntries = importsSpec.map((imp, idx) => [
    ...encodeStr('env'),
    ...encodeStr(imp.name),
    0x00, // func import
    ...encodeULEB128(importTypeIndices[idx])
  ]);
  const importSection = encodeSection(2, encodeVec(importEntries));

  const funcSection = encodeSection(3, encodeVec(definedTypeIndices.map(t => encodeULEB128(t))));

  // Memory section: 1 memoria, min 64 páginas (4 MB)
  const memorySection = encodeSection(5, encodeVec([[0x00, ...encodeULEB128(64)]]));

  const globalSection = encodeSection(6, encodeVec(globalEntries));

  // Export section: memory, __phasor_init y todas las funciones del usuario
  const exportsList = [
    [...encodeStr('memory'), 0x02, ...encodeULEB128(0)],
    [...encodeStr('__phasor_init'), 0x00, ...encodeULEB128(INIT_FUNC_IDX)]
  ];
  for (const fn of moduleIR.functions) {
    exportsList.push([...encodeStr(fn.name), 0x00, ...encodeULEB128(fnIndexMap.get(fn.name))]);
  }
  const exportSection = encodeSection(7, encodeVec(exportsList));

  const codeSection = encodeSection(10, encodeVec(codeBodies));

  // Cabecera mágica WASM v1: \0asm + version 1
  const binary = new Uint8Array([
    0x00, 0x61, 0x73, 0x6D,
    0x01, 0x00, 0x00, 0x00,
    ...typeSection,
    ...importSection,
    ...funcSection,
    ...memorySection,
    ...globalSection,
    ...exportSection,
    ...codeSection
  ]);

  return {
    binary,
    byteLength: binary.byteLength,
    exportedFunctions: moduleIR.functions.map(f => f.name)
  };
}

/**
 * Instancia sincrónica/asincrónica directa en Node.js o Navegador (Zero dependencies).
 */
async function instantiateKoraWasm(wasmBinary) {
  const imports = {
    env: {
      sin: Math.sin,
      cos: Math.cos,
      tan: Math.tan,
      exp: Math.exp,
      log: Math.log,
      pow: Math.pow
    }
  };
  const { instance } = await WebAssembly.instantiate(wasmBinary, imports);
  if (typeof instance.exports.__phasor_init === 'function') {
    instance.exports.__phasor_init();
  }
  return instance.exports;
}

module.exports = {
  emitWasmBinary,
  instantiateKoraWasm
};
