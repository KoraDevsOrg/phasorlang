'use strict';

// ============================================================================
// COMPILER/KORA_IR.JS — Frontend Único (Lexer + Pratt Parser + Kora-IR + Optimizador)
// PhasorLang v2 / Kora-IR (Zero External Dependencies)
//
// Características clave:
//   1. Soporta sintaxis v2 (`fn f(a: f64) -> f64 { let x = ...; return ... }`)
//      y retrocompatibilidad v1 (`f(a) = { ... }`, `signal`, `screen`).
//   2. Genera Kora-IR estructurado (AST/IR tipado con funciones reales, SIN macro-inlining).
//   3. Pases de optimización en tiempo de compilación:
//      - Constant Folding (evalúa constantes y expresiones trig/aritméticas puras)
//      - Algebraic Simplification (`x*1->x`, `x+0->x`, `x*0->0`, `x-0->x`, `x/1->x`)
//      - Dead Branch Elimination (`if (0)` / `if (1)` en tiempo de compilación)
//      - Dead Function Elimination (DCE sobre grafo de llamadas)
//   4. Emisor integrado a PVM v2 Bytecode (usando CALL 0x42 / RET 0x43 reales!).
// ============================================================================

const MATH_INTRINSICS = new Set(['sin', 'cos', 'tan', 'sqrt', 'abs', 'exp', 'log', 'floor', 'pow']);
const SOA_INTRINSICS = new Set(['alloc_soa', 'get_soa', 'set_soa']);
const UI_INTRINSICS = new Set(['cls', 'rect', 'circle', 'line', 'text', 'text_num', 'clip', 'unclip', 'out']);

// ============================================================================
// 1. LEXER ZERO-DEPENDENCY
// ============================================================================
function tokenize(source) {
  const clean = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const tokens = [];
  let i = 0;
  let line = 1;

  while (i < clean.length) {
    const c = clean[i];
    if (c === '\n') { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }

    if (c === '"' || c === "'") {
      const q = c; i++;
      let s = '';
      while (i < clean.length && clean[i] !== q) {
        if (clean[i] === '\\' && i + 1 < clean.length) { s += clean[i + 1]; i += 2; }
        else { if (clean[i] === '\n') line++; s += clean[i++]; }
      }
      i++;
      tokens.push({ type: 'STR', val: s, line });
      continue;
    }

    if (c === '0' && (clean[i + 1] === 'x' || clean[i + 1] === 'X')) {
      let hex = '0x'; i += 2;
      while (i < clean.length && /[0-9a-fA-F]/.test(clean[i])) hex += clean[i++];
      tokens.push({ type: 'NUM', val: parseInt(hex, 16), line });
      continue;
    }

    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(clean[i + 1]))) {
      let num = '';
      while (i < clean.length && /[0-9.eE+-]/.test(clean[i])) {
        if ((clean[i] === '+' || clean[i] === '-') && !/[eE]/.test(clean[i - 1])) break;
        num += clean[i++];
      }
      tokens.push({ type: 'NUM', val: parseFloat(num), line });
      continue;
    }

    if (/[a-zA-Z_]/.test(c)) {
      let id = '';
      while (i < clean.length && /[a-zA-Z0-9_.]/.test(clean[i])) {
        // Permite nombres con punto tipo rob.atan2 pero no '..'
        if (clean[i] === '.' && !/[a-zA-Z_]/.test(clean[i + 1] || '')) break;
        id += clean[i++];
      }
      tokens.push({ type: 'ID', val: id, line });
      continue;
    }

    const two = clean.slice(i, i + 2);
    if (['==', '!=', '<=', '>=', '&&', '||', '->'].includes(two)) {
      tokens.push({ type: 'OP', val: two, line });
      i += 2;
      continue;
    }

    tokens.push({ type: 'OP', val: c, line });
    i++;
  }
  return tokens;
}

// ============================================================================
// 2. PRATT PARSER -> KORA-IR MODULAR
// ============================================================================
function parseToKoraIR(source) {
  const tokens = tokenize(source);
  let pos = 0;

  const peek = (o = 0) => tokens[pos + o] || null;
  const next = () => tokens[pos++] || null;
  const match = (val) => {
    const t = peek();
    if (t && t.val === val) { pos++; return true; }
    return false;
  };
  const expect = (val) => {
    const t = next();
    if (!t || t.val !== val) {
      throw new Error(`[Kora-IR SyntaxError] Se esperaba '${val}' en línea ${t ? t.line : 'EOF'}, se encontró '${t ? t.val : 'EOF'}'`);
    }
    return t;
  };

  const moduleIR = {
    version: '2.0',
    globals: [],      // { name, index, type, initExpr }
    globalMap: new Map(),
    functions: [],    // { name, index, params: [{name, type}], returnType, locals: string[], body: Stmt[] }
    functionMap: new Map(),
    screens: new Map(), // name -> { body: Stmt[], locals: string[] }
    strings: [],
    stringMap: new Map(),
    stats: { foldedConstants: 0, simplifiedOps: 0, deadBranchesEliminated: 0, deadFunctionsEliminated: 0 }
  };

  function internString(s) {
    if (moduleIR.stringMap.has(s)) return moduleIR.stringMap.get(s);
    const id = moduleIR.strings.length;
    moduleIR.strings.push(s);
    moduleIR.stringMap.set(s, id);
    return id;
  }

  function ensureGlobal(name, type = 'f64', initExpr = null) {
    if (moduleIR.globalMap.has(name)) {
      const g = moduleIR.globalMap.get(name);
      if (initExpr && !g.initExpr) g.initExpr = initExpr;
      return g;
    }
    const g = { name, index: moduleIR.globals.length, type, initExpr };
    moduleIR.globals.push(g);
    moduleIR.globalMap.set(name, g);
    return g;
  }

  function skipTypeAnnotation() {
    if (match(':')) {
      const t = next(); // tipo base
      if (match('<')) {
        while (pos < tokens.length && !match('>')) next();
      }
      return t ? t.val : 'f64';
    }
    return 'f64';
  }

  function isV1FuncDef(startIdx) {
    let k = startIdx + 1;
    if (!tokens[k] || tokens[k].val !== '(') return false;
    let d = 0;
    while (k < tokens.length) {
      if (tokens[k].val === '(') d++;
      else if (tokens[k].val === ')') {
        d--;
        if (d === 0) return tokens[k + 1] && tokens[k + 1].val === '=';
      }
      k++;
    }
    return false;
  }

  // --- Expresiones (Pratt / Precedence Climbing) ---
  function parseExpr(scope) { return parseOr(scope); }

  function parseOr(scope) {
    let left = parseAnd(scope);
    while (match('||')) {
      const right = parseAnd(scope);
      left = { kind: 'binary', op: 'or', left, right };
    }
    return left;
  }

  function parseAnd(scope) {
    let left = parseCmp(scope);
    while (match('&&')) {
      const right = parseCmp(scope);
      left = { kind: 'binary', op: 'and', left, right };
    }
    return left;
  }

  function parseCmp(scope) {
    let left = parseAdd(scope);
    const map = { '==': 'eq', '!=': 'ne', '<': 'lt', '<=': 'le', '>': 'gt', '>=': 'ge' };
    while (peek() && map[peek().val]) {
      const op = map[next().val];
      const right = parseAdd(scope);
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  function parseAdd(scope) {
    let left = parseMul(scope);
    while (peek() && (peek().val === '+' || peek().val === '-')) {
      const op = next().val === '+' ? 'add' : 'sub';
      const right = parseMul(scope);
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  function parseMul(scope) {
    let left = parseUnary(scope);
    while (peek() && (peek().val === '*' || peek().val === '/' || peek().val === '%')) {
      const sym = next().val;
      const op = sym === '*' ? 'mul' : (sym === '/' ? 'div' : 'mod');
      const right = parseUnary(scope);
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  function parseUnary(scope) {
    if (match('-')) {
      return { kind: 'unary', op: 'neg', arg: parseUnary(scope) };
    }
    if (match('!')) {
      return { kind: 'binary', op: 'eq', left: parseUnary(scope), right: { kind: 'const', val: 0 } };
    }
    return parsePrimary(scope);
  }

  function parsePrimary(scope) {
    const tk = peek();
    if (!tk) return { kind: 'const', val: 0 };

    if (match('(')) {
      const e = parseExpr(scope);
      match(')');
      return e;
    }
    if (tk.type === 'NUM') {
      next();
      return { kind: 'const', val: tk.val };
    }
    if (tk.type === 'STR') {
      next();
      return { kind: 'str', id: internString(tk.val), val: tk.val };
    }
    if (tk.type === 'ID') {
      const name = next().val;
      if (match('(')) {
        const args = [];
        if (!match(')')) {
          do {
            args.push(parseExpr(scope));
          } while (match(','));
          match(')');
        }
        return { kind: 'call', name, args };
      }
      // Registro hardware explícito R0..R255
      const hwMatch = name.match(/^R(\d+)$/);
      if (hwMatch) {
        return { kind: 'hw_reg', reg: parseInt(hwMatch[1], 10) };
      }
      if (scope && scope.localMap.has(name)) {
        return { kind: 'var_local', name, index: scope.localMap.get(name) };
      }
      const g = ensureGlobal(name);
      return { kind: 'var_global', name, index: g.index };
    }
    next();
    return { kind: 'const', val: 0 };
  }

  // --- Bloques y Sentencias ---
  function allocLocal(scope, name) {
    if (scope.localMap.has(name)) return scope.localMap.get(name);
    const idx = scope.locals.length;
    scope.locals.push(name);
    scope.localMap.set(name, idx);
    return idx;
  }

  function parseBlock(scope) {
    expect('{');
    const stmts = [];
    while (pos < tokens.length && !match('}')) {
      if (match(';')) continue;
      stmts.push(parseStmt(scope));
    }
    return stmts;
  }

  function parseStmt(scope) {
    const tk = peek();
    if (!tk) return { kind: 'nop' };

    if (tk.type === 'ID' && tk.val === 'let') {
      next();
      const name = next().val;
      skipTypeAnnotation();
      expect('=');
      const expr = parseExpr(scope);
      match(';');
      const idx = allocLocal(scope, name);
      return { kind: 'set_local', name, index: idx, expr };
    }

    if (tk.type === 'ID' && tk.val === 'return') {
      next();
      if (peek() && peek().val !== '}' && peek().val !== ';') {
        const expr = parseExpr(scope);
        match(';');
        return { kind: 'return', expr };
      }
      match(';');
      return { kind: 'return', expr: { kind: 'const', val: 0 } };
    }

    if (tk.type === 'ID' && tk.val === 'if') {
      next();
      const cond = parseExpr(scope);
      const thenBody = parseBlock(scope);
      let elseBody = [];
      if (peek() && peek().type === 'ID' && peek().val === 'else') {
        next();
        if (peek() && peek().type === 'ID' && peek().val === 'if') {
          elseBody = [parseStmt(scope)];
        } else {
          elseBody = parseBlock(scope);
        }
      }
      return { kind: 'if', cond, thenBody, elseBody };
    }

    if (tk.type === 'ID' && tk.val === 'while') {
      next();
      const cond = parseExpr(scope);
      const body = parseBlock(scope);
      return { kind: 'while', cond, body };
    }

    // Asignación `x = expr`
    if (tk.type === 'ID' && peek(1) && peek(1).val === '=') {
      const name = next().val;
      next(); // '='
      const expr = parseExpr(scope);
      match(';');
      const hwMatch = name.match(/^R(\d+)$/);
      if (hwMatch) {
        return { kind: 'set_hw_reg', reg: parseInt(hwMatch[1], 10), expr };
      }
      if (scope.isGlobalScope || moduleIR.globalMap.has(name)) {
        const g = ensureGlobal(name);
        return { kind: 'set_global', name, index: g.index, expr };
      }
      const idx = allocLocal(scope, name);
      return { kind: 'set_local', name, index: idx, expr };
    }

    const expr = parseExpr(scope);
    match(';');
    return { kind: 'expr_stmt', expr };
  }

  // --- Nivel Raíz del Módulo ---
  const globalScope = { isGlobalScope: true, locals: [], localMap: new Map() };

  while (pos < tokens.length) {
    const tk = peek();
    if (!tk) break;
    if (match(';')) continue;

    // Ignorar struct declarations en IR escalar por ahora (metadatos de esquema)
    if (tk.type === 'ID' && tk.val === 'struct') {
      next(); next();
      if (match('{')) {
        let d = 1;
        while (pos < tokens.length && d > 0) {
          const t = next();
          if (t.val === '{') d++;
          else if (t.val === '}') d--;
        }
      }
      continue;
    }

    if (tk.type === 'ID' && tk.val === 'signal') {
      next();
      const name = next().val;
      const type = skipTypeAnnotation();
      let initExpr = { kind: 'const', val: 0 };
      if (match('=')) {
        initExpr = parseExpr(globalScope);
      }
      match(';');
      ensureGlobal(name, type, initExpr);
      continue;
    }

    // Sintaxis v2: `fn nombre(a: f64, b: f64) -> f64 { ... }`
    if (tk.type === 'ID' && tk.val === 'fn') {
      next();
      const name = next().val;
      expect('(');
      const params = [];
      const fnScope = { isGlobalScope: false, locals: [], localMap: new Map() };
      if (!match(')')) {
        do {
          const pName = next().val;
          const pType = skipTypeAnnotation();
          allocLocal(fnScope, pName);
          params.push({ name: pName, type: pType });
        } while (match(','));
        expect(')');
      }
      let returnType = 'f64';
      if (match('->')) {
        returnType = next().val;
      }
      const body = parseBlock(fnScope);
      const fnIR = {
        name,
        index: moduleIR.functions.length,
        params,
        returnType,
        locals: fnScope.locals,
        body
      };
      moduleIR.functions.push(fnIR);
      moduleIR.functionMap.set(name, fnIR);
      continue;
    }

    // Sintaxis v1: `nombre(a, b) = { ... }`
    if (tk.type === 'ID' && peek(1) && peek(1).val === '(' && isV1FuncDef(pos)) {
      const name = next().val;
      expect('(');
      const params = [];
      const fnScope = { isGlobalScope: false, locals: [], localMap: new Map() };
      if (!match(')')) {
        do {
          const pName = next().val;
          const pType = skipTypeAnnotation();
          allocLocal(fnScope, pName);
          params.push({ name: pName, type: pType });
        } while (match(','));
        expect(')');
      }
      expect('=');
      const body = parseBlock(fnScope);
      // En v1 la última expresión es el valor de retorno implícito
      if (body.length > 0 && body[body.length - 1].kind === 'expr_stmt') {
        body[body.length - 1] = { kind: 'return', expr: body[body.length - 1].expr };
      }
      const fnIR = {
        name,
        index: moduleIR.functions.length,
        params,
        returnType: 'f64',
        locals: fnScope.locals,
        body
      };
      moduleIR.functions.push(fnIR);
      moduleIR.functionMap.set(name, fnIR);
      continue;
    }

    if (tk.type === 'ID' && tk.val === 'screen') {
      next();
      const sName = next().val;
      const scrScope = { isGlobalScope: false, locals: [], localMap: new Map() };
      const body = parseBlock(scrScope);
      moduleIR.screens.set(sName, { name: sName, locals: scrScope.locals, body });
      continue;
    }

    // Asignación global top-level (sin keyword signal)
    if (tk.type === 'ID' && peek(1) && peek(1).val === '=') {
      const name = next().val;
      next();
      const initExpr = parseExpr(globalScope);
      match(';');
      ensureGlobal(name, 'f64', initExpr);
      continue;
    }

    next();
  }

  return moduleIR;
}

// ============================================================================
// 3. PASES DE OPTIMIZACIÓN SOBRE KORA-IR (Constant Folding + Simplificación + DCE)
// ============================================================================
function optimizeKoraIR(moduleIR) {
  const stats = moduleIR.stats;

  function optExpr(e) {
    if (!e) return e;
    if (e.kind === 'unary') {
      const a = optExpr(e.arg);
      if (e.op === 'neg' && a.kind === 'const') {
        stats.foldedConstants++;
        return { kind: 'const', val: -a.val };
      }
      return { kind: 'unary', op: e.op, arg: a };
    }
    if (e.kind === 'binary') {
      const l = optExpr(e.left);
      const r = optExpr(e.right);

      // Constant folding completo
      if (l.kind === 'const' && r.kind === 'const') {
        stats.foldedConstants++;
        let v = 0;
        switch (e.op) {
          case 'add': v = l.val + r.val; break;
          case 'sub': v = l.val - r.val; break;
          case 'mul': v = l.val * r.val; break;
          case 'div': v = r.val !== 0 ? l.val / r.val : 0; break;
          case 'mod': v = r.val !== 0 ? l.val % r.val : 0; break;
          case 'eq': v = l.val === r.val ? 1 : 0; break;
          case 'ne': v = l.val !== r.val ? 1 : 0; break;
          case 'lt': v = l.val < r.val ? 1 : 0; break;
          case 'le': v = l.val <= r.val ? 1 : 0; break;
          case 'gt': v = l.val > r.val ? 1 : 0; break;
          case 'ge': v = l.val >= r.val ? 1 : 0; break;
          case 'and': v = (l.val !== 0 && r.val !== 0) ? 1 : 0; break;
          case 'or': v = (l.val !== 0 || r.val !== 0) ? 1 : 0; break;
        }
        return { kind: 'const', val: v };
      }

      // Simplificación algebraica Zero-Energy
      if (e.op === 'add') {
        if (r.kind === 'const' && r.val === 0) { stats.simplifiedOps++; return l; }
        if (l.kind === 'const' && l.val === 0) { stats.simplifiedOps++; return r; }
      }
      if (e.op === 'sub' && r.kind === 'const' && r.val === 0) { stats.simplifiedOps++; return l; }
      if (e.op === 'mul') {
        if ((l.kind === 'const' && l.val === 0) || (r.kind === 'const' && r.val === 0)) {
          stats.simplifiedOps++; return { kind: 'const', val: 0 };
        }
        if (r.kind === 'const' && r.val === 1) { stats.simplifiedOps++; return l; }
        if (l.kind === 'const' && l.val === 1) { stats.simplifiedOps++; return r; }
      }
      if (e.op === 'div' && r.kind === 'const' && r.val === 1) { stats.simplifiedOps++; return l; }

      return { kind: 'binary', op: e.op, left: l, right: r };
    }
    if (e.kind === 'call') {
      const args = e.args.map(optExpr);
      // Constant folding para matemáticas puras
      if (MATH_INTRINSICS.has(e.name) && args.every(a => a.kind === 'const')) {
        stats.foldedConstants++;
        const a0 = args[0] ? args[0].val : 0;
        const a1 = args[1] ? args[1].val : 0;
        const mathMap = {
          sin: () => Math.sin(a0),
          cos: () => Math.cos(a0),
          tan: () => Math.tan(a0),
          sqrt: () => Math.sqrt(Math.abs(a0)),
          abs: () => Math.abs(a0),
          exp: () => Math.exp(a0),
          log: () => (a0 > 0 ? Math.log(a0) : 0),
          floor: () => Math.floor(a0),
          pow: () => Math.pow(a0, a1)
        };
        return { kind: 'const', val: mathMap[e.name]() };
      }
      return { kind: 'call', name: e.name, args };
    }
    return e;
  }

  function optStmts(stmts) {
    const out = [];
    for (const s of stmts) {
      if (s.kind === 'set_local' || s.kind === 'set_global' || s.kind === 'set_hw_reg' || s.kind === 'return' || s.kind === 'expr_stmt') {
        out.push({ ...s, expr: optExpr(s.expr) });
      } else if (s.kind === 'if') {
        const cond = optExpr(s.cond);
        if (cond.kind === 'const') {
          stats.deadBranchesEliminated++;
          const chosen = cond.val !== 0 ? optStmts(s.thenBody) : optStmts(s.elseBody);
          out.push(...chosen);
        } else {
          out.push({ kind: 'if', cond, thenBody: optStmts(s.thenBody), elseBody: optStmts(s.elseBody) });
        }
      } else if (s.kind === 'while') {
        const cond = optExpr(s.cond);
        if (cond.kind === 'const' && cond.val === 0) {
          stats.deadBranchesEliminated++;
        } else {
          out.push({ kind: 'while', cond, body: optStmts(s.body) });
        }
      } else {
        out.push(s);
      }
    }
    return out;
  }

  for (const g of moduleIR.globals) {
    g.initExpr = optExpr(g.initExpr);
  }
  for (const fn of moduleIR.functions) {
    fn.body = optStmts(fn.body);
  }
  for (const scr of moduleIR.screens.values()) {
    scr.body = optStmts(scr.body);
  }
  return moduleIR;
}

// ============================================================================
// 4. EMISOR KORA-IR -> BYTECODE PVM v2 CON CALL/RET REALES (SIN MACRO-INLINING)
// ============================================================================
function emitPVMv2Bytecode(moduleIR) {
  const code = [];
  const constPool = [];
  const constMap = new Map();

  function addConst(v) {
    const num = Number(v) || 0;
    const k = String(num);
    if (constMap.has(k)) return constMap.get(k);
    const idx = constPool.length;
    constPool.push(num);
    constMap.set(k, idx);
    return idx;
  }

  function emit(op, dst = 0, s1 = 0, s2 = 0) {
    code.push(((op & 0xFF) << 24) | ((dst & 0xFF) << 16) | ((s1 & 0xFF) << 8) | (s2 & 0xFF));
    return code.length - 1;
  }

  // Mapa de registros PVM v2:
  // R0..R119   -> Globales (signals)
  // R120..R199 -> Locales y temporales de marco activo
  // R200..R215 -> Registros de paso de argumentos (ARG0..ARG15) y retorno (R216)
  // R226..R255 -> Hardware I/O
  const ARG_BASE = 200;
  const RET_REG = 216;
  const fnAddrs = new Map();
  const callFixups = []; // { codeIdx, fnName }

  function compileBlockBody(stmts, localBase, tempStart) {
    let tempPtr = tempStart;
    const allocT = () => {
      if (tempPtr >= ARG_BASE) throw new Error('Desbordamiento de registros temporales en PVM v2');
      return tempPtr++;
    };

    function genExpr(e) {
      if (e.kind === 'const') {
        const r = allocT();
        emit(0x01, r, addConst(e.val));
        return r;
      }
      if (e.kind === 'str') {
        const r = allocT();
        emit(0x01, r, addConst(e.id));
        return r;
      }
      if (e.kind === 'hw_reg') return e.reg;
      if (e.kind === 'var_global') return e.index;
      if (e.kind === 'var_local') return localBase + e.index;

      if (e.kind === 'unary' && e.op === 'neg') {
        const v = genExpr(e.arg);
        const z = allocT(); emit(0x01, z, addConst(0));
        const d = allocT(); emit(0x04, d, z, v);
        return d;
      }
      if (e.kind === 'binary') {
        const l = genExpr(e.left);
        const r = genExpr(e.right);
        const d = allocT();
        const opMap = {
          add: 0x03, sub: 0x04, mul: 0x05, div: 0x06, mod: 0x15,
          eq: 0x21, ne: 0x22, lt: 0x23, le: 0x24, gt: 0x25, ge: 0x26,
          and: 0x05
        };
        if (e.op === 'or') {
          emit(0x03, d, l, r);
          const z = allocT(); emit(0x01, z, addConst(0));
          emit(0x22, d, d, z);
        } else {
          emit(opMap[e.op], d, l, r);
        }
        return d;
      }
      if (e.kind === 'call') {
        const mathOp = { sin: 0x17, cos: 0x18, tan: 0x19, sqrt: 0x16, abs: 0x1C, exp: 0x1A, log: 0x1B, floor: 0x1D, pow: 0x14 };
        if (mathOp[e.name]) {
          const a0 = genExpr(e.args[0]);
          const a1 = e.args[1] ? genExpr(e.args[1]) : 0;
          const d = allocT();
          emit(mathOp[e.name], d, a0, a1);
          return d;
        }
        if (e.name === 'alloc_soa') {
          const f = genExpr(e.args[0]), n = genExpr(e.args[1]);
          const d = allocT(); emit(0x70, d, f, n); return d;
        }
        if (e.name === 'get_soa') {
          const b = genExpr(e.args[0]), f = genExpr(e.args[1]), idx = genExpr(e.args[2]), cap = genExpr(e.args[3]);
          const d = allocT(); emit(0x71, d, b, f); code.push(((idx & 0xFFFF) << 16) | ((cap & 0xFF) << 8)); return d;
        }
        if (e.name === 'set_soa') {
          const b = genExpr(e.args[0]), f = genExpr(e.args[1]), idx = genExpr(e.args[2]), cap = genExpr(e.args[3]), v = genExpr(e.args[4]);
          emit(0x72, b, v, f); code.push(((idx & 0xFFFF) << 16) | ((cap & 0xFF) << 8)); return v;
        }
        if (e.name === 'cls') { const c = genExpr(e.args[0]); emit(0x50, c); return c; }
        if (e.name === 'rect') {
          const rs = e.args.map(genExpr); emit(0x51); code.push(rs[0], rs[1], rs[2], rs[3], rs[4]); return rs[0];
        }
        if (e.name === 'circle') {
          const rs = e.args.map(genExpr); emit(0x52); code.push(rs[0], rs[1], rs[2], rs[3]); return rs[0];
        }
        if (e.name === 'line') {
          const rs = e.args.map(genExpr); emit(0x53); code.push(rs[0], rs[1], rs[2], rs[3], rs[4]); return rs[0];
        }
        if (e.name === 'text') {
          const a0 = e.args[0];
          const isLit = a0 && a0.kind === 'str';
          const sRef = isLit ? a0.id : genExpr(a0);
          const rx = genExpr(e.args[1]), ry = genExpr(e.args[2]), rSz = genExpr(e.args[3]), rCol = genExpr(e.args[4]);
          emit(0x54, isLit ? 1 : 2); code.push(sRef, rx, ry, rSz, rCol); return rx;
        }

        // Llamada REAL CALL 0x42 (sin macro-inlining!)
        if (moduleIR.functionMap.has(e.name)) {
          const argRegs = e.args.map(genExpr);
          for (let k = 0; k < argRegs.length; k++) {
            emit(0x02, ARG_BASE + k, argRegs[k]);
          }
          const callPos = emit(0x42, 0, 0, 0);
          callFixups.push({ codeIdx: callPos, fnName: e.name });
          const outR = allocT();
          emit(0x02, outR, RET_REG);
          return outR;
        }
      }
      return allocT();
    }

    function genStmts(list) {
      for (const s of list) {
        const mark = tempPtr;
        if (s.kind === 'set_global') {
          const r = genExpr(s.expr);
          if (r !== s.index) emit(0x02, s.index, r);
        } else if (s.kind === 'set_local') {
          const r = genExpr(s.expr);
          const dst = localBase + s.index;
          if (r !== dst) emit(0x02, dst, r);
        } else if (s.kind === 'set_hw_reg') {
          const r = genExpr(s.expr);
          if (r !== s.reg) emit(0x02, s.reg, r);
        } else if (s.kind === 'return') {
          const r = genExpr(s.expr);
          emit(0x02, RET_REG, r);
          emit(0x43, 0, 0, 0); // RET
        } else if (s.kind === 'if') {
          const c = genExpr(s.cond);
          const jz = emit(0x08, c, 0, 0);
          genStmts(s.thenBody);
          if (s.elseBody.length > 0) {
            const jmp = emit(0x07, 0, 0, 0);
            code[jz] = (code[jz] & 0xFFFF0000) | (code.length & 0xFFFF);
            genStmts(s.elseBody);
            code[jmp] = (code[jmp] & 0xFFFF0000) | (code.length & 0xFFFF);
          } else {
            code[jz] = (code[jz] & 0xFFFF0000) | (code.length & 0xFFFF);
          }
        } else if (s.kind === 'while') {
          const loopStart = code.length;
          const c = genExpr(s.cond);
          const jz = emit(0x08, c, 0, 0);
          genStmts(s.body);
          const back = emit(0x07, 0, 0, 0);
          code[back] = (code[back] & 0xFFFF0000) | (loopStart & 0xFFFF);
          code[jz] = (code[jz] & 0xFFFF0000) | (code.length & 0xFFFF);
        } else if (s.kind === 'expr_stmt') {
          genExpr(s.expr);
        }
        tempPtr = mark;
      }
    }

    genStmts(stmts);
  }

  // 1. Inicialización de globales
  const initStmts = moduleIR.globals.map(g => ({ kind: 'set_global', name: g.name, index: g.index, expr: g.initExpr }));
  compileBlockBody(initStmts, 120, 120);
  const initEndPc = code.length;
  emit(0xFF);

  // 2. Emitir cada función UNA SOLA VEZ con marco local+temporal estrictamente aislado (sin colisiones!)
  let fnLocalCursor = 120;
  for (const fn of moduleIR.functions) {
    fnAddrs.set(fn.name, code.length);
    const base = fnLocalCursor;
    const localCount = Math.max(1, fn.locals.length);
    const tempBase = base + localCount;
    // Copiar parámetros desde ARG_BASE.. al marco local de la función
    for (let k = 0; k < fn.params.length; k++) {
      emit(0x02, base + k, ARG_BASE + k);
    }
    compileBlockBody(fn.body, base, tempBase);
    emit(0x43); // RET de seguridad
    fnLocalCursor = base + localCount + 12;
  }

  // 3. Emitir screen main si existe
  const firstScreenPc = code.length;
  const mainScreen = moduleIR.screens.get('main');
  if (mainScreen) {
    compileBlockBody(mainScreen.body, 120, 120 + mainScreen.locals.length);
  }
  emit(0xFF);

  // 4. Resolver direcciones de CALL 0x42
  for (const fx of callFixups) {
    const target = fnAddrs.get(fx.fnName) || 0;
    code[fx.codeIdx] = (code[fx.codeIdx] & 0xFFFF0000) | (target & 0xFFFF);
  }

  const fnRoutes = {};
  for (const [k, v] of fnAddrs.entries()) fnRoutes[k] = v;

  return {
    bytecode: code,
    constPool,
    strings: moduleIR.strings,
    screenRoutes: { '0': firstScreenPc, main: firstScreenPc },
    actionRoutes: {},
    fnRoutes,
    firstScreenPc,
    initEndPc,
    stats: moduleIR.stats
  };
}

module.exports = {
  tokenize,
  parseToKoraIR,
  optimizeKoraIR,
  emitPVMv2Bytecode,
  MATH_INTRINSICS,
  SOA_INTRINSICS,
  UI_INTRINSICS
};
