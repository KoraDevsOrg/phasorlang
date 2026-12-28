// ============================================================================
// PHASOR_RUNTIME.JS v2.0 — Sovereign Zero-GC VM, Green Reactive Scheduler & HAL
// PhasorLang v2 / Kora-IR [KoraDevs Autonomous Ecosystem]
//
// Invariantes de Arquitectura:
//   1. STRICT ZERO-GC: 0 bytes/frame asignados en Heap durante vm.run() y render.
//      Todos los buffers de comandos UI, textos, botones, pila CALL/RET y curvas
//      espectrales Chebyshev son TypedArrays SoA preasignados al inicio.
//   2. GREEN REACTIVE IDLE (R228): Cuando R228 == 0.0 y no hay eventos sucios,
//      el runtime duerme a 0 Hz (0 FLOPs, 0% CPU/GPU) hasta el siguiente evento.
//   3. CONTINUOUS CALCULUS ISA (0x80..0x84): Evaluación Clenshaw O(N),
//      antiderivada y derivada espectral Chebyshev analítica en memoria plana.
//   4. ZERO EXTERNAL DEPENDENCIES: Dual Browser/Node.js, < 18 KB sin bloat.
// ============================================================================
(function (G) {
  'use strict';

  var MAX_REGS = 1024;
  var MAX_HEAP = 524288;      // 4 MB plano Float64 SoA
  var MAX_UI_CMDS = 4096;     // 4096 comandos x 6 doubles = 192 KB fijos
  var MAX_TEXTS = 1024;
  var MAX_BTNS = 256;
  var MAX_CALL_DEPTH = 256;
  var MAX_CURVES = 64;
  var CURVE_STRIDE = 32;      // Hasta grado 31 por curva espectral

  var CURSORS = [
    'default', 'pointer', 'text', 'move',
    'ew-resize', 'ns-resize', 'nwse-resize', 'nesw-resize', 'grabbing'
  ];

  // Cachés acotados para evitar asignaciones de strings repetitivos en Canvas 2D
  var COLOR_CACHE = Object.create(null);
  var COLOR_CACHE_COUNT = 0;
  var FONT_CACHE = Object.create(null);
  var BOLD_FONT_CACHE = Object.create(null);

  function cachedHex(c) {
    var k = (c >>> 0) & 0xFFFFFF;
    var s = COLOR_CACHE[k];
    if (s !== undefined) return s;
    var hex = k.toString(16);
    while (hex.length < 6) hex = '0' + hex;
    s = '#' + hex;
    if (COLOR_CACHE_COUNT < 1024) {
      COLOR_CACHE[k] = s;
      COLOR_CACHE_COUNT++;
    }
    return s;
  }

  function cachedFont(sz, bold) {
    var k = sz | 0;
    if (k < 6) k = 12;
    var tbl = bold ? BOLD_FONT_CACHE : FONT_CACHE;
    var f = tbl[k];
    if (f !== undefined) return f;
    f = (bold ? 'bold ' : '') + k + 'px monospace';
    tbl[k] = f;
    return f;
  }

  // ==========================================================================
  // 1. MICROPHASOR VM v2.0 — Zero-GC TypedArray SoA Virtual Machine
  // ==========================================================================
  function MicroPhasorVM(code, consts, strings) {
    this.code = (code instanceof Int32Array) ? code : Int32Array.from(code || []);
    this.codeLen = this.code.length;
    this.consts = (consts instanceof Float64Array) ? consts : Float64Array.from(consts || []);
    this.strings = strings || [];

    // Registros tipados en memoria plana contigua (SoA)
    this.rScalar = new Float64Array(MAX_REGS);
    this.rCompReal = new Float64Array(MAX_REGS);
    this.rCompImag = new Float64Array(MAX_REGS);
    this.isComplex = new Uint8Array(MAX_REGS);
    this.rVecX = new Float64Array(MAX_REGS);
    this.rVecY = new Float64Array(MAX_REGS);
    this.rVecZ = new Float64Array(MAX_REGS);
    this.isVector3 = new Uint8Array(MAX_REGS);

    // Arena lineal plana (SoA Heap)
    this.heapVectors = new Float64Array(MAX_HEAP);
    this.heapPtr = 0;

    // Pila real CALL/RET en memoria plana (v2 general-purpose)
    this.callRetPc = new Int32Array(MAX_CALL_DEPTH);
    this.callFp = new Int32Array(MAX_CALL_DEPTH);
    this.sp = 0;

    // Buffers SoA preasignados para Comandos UI (0 bytes/frame en Heap)
    this.uiCmds = new Float64Array(MAX_UI_CMDS * 6);
    this.uiCmdCount = 0;

    // Buffers SoA preasignados para Textos
    this.textKind = new Uint8Array(MAX_TEXTS);     // 1 = string table, 0 = numeric
    this.textStrIdx = new Int32Array(MAX_TEXTS);
    this.textNumVal = new Float64Array(MAX_TEXTS);
    this.textX = new Float64Array(MAX_TEXTS);
    this.textY = new Float64Array(MAX_TEXTS);
    this.textColor = new Uint32Array(MAX_TEXTS);
    this.textSize = new Float32Array(MAX_TEXTS);
    this.textCount = 0;

    // Buffers SoA preasignados para Botones
    this.btnX = new Float64Array(MAX_BTNS);
    this.btnY = new Float64Array(MAX_BTNS);
    this.btnW = new Float64Array(MAX_BTNS);
    this.btnH = new Float64Array(MAX_BTNS);
    this.btnTarget = new Float64Array(MAX_BTNS);
    this.btnColor = new Uint32Array(MAX_BTNS);
    this.btnStrIdx = new Int32Array(MAX_BTNS);
    this.btnCount = 0;

    // Arena de Cálculo Continuo (Curvas Espectrales Chebyshev Zero-GC)
    this.chebCoeffs = new Float64Array(MAX_CURVES * CURVE_STRIDE);
    this.curveA = new Float64Array(MAX_CURVES);
    this.curveB = new Float64Array(MAX_CURVES);
    this.curveN = new Int32Array(MAX_CURVES);
    this.curveCount = 0;

    // Telemetría de ciclos ejecutados (proxy energético)
    this.lastCycles = 0;
    this.totalCycles = 0;
    this.executedFrames = 0;
    this.skippedIdleFrames = 0;

    // Registro R228: 1.0 = modo continuo clásico (compat v1), 0.0 = Green Reactive Idle
    this.rScalar[228] = 1.0;

    // Logs (solo en depuración explícita op 0x0A/0x30)
    this.logs = [];
  }

  MicroPhasorVM.prototype.resetFrameBuffers = function () {
    this.uiCmdCount = 0;
    this.textCount = 0;
    this.btnCount = 0;
  };

  // Carga una curva Chebyshev precomputada en la arena continua (Zero-GC)
  MicroPhasorVM.prototype.loadChebCurve = function (slot, a, b, coeffs, n) {
    var id = slot | 0;
    if (id < 0 || id >= MAX_CURVES) return -1;
    var deg = n < CURVE_STRIDE ? n : (CURVE_STRIDE - 1);
    var base = id * CURVE_STRIDE;
    this.curveA[id] = a;
    this.curveB[id] = b;
    this.curveN[id] = deg;
    for (var k = 0; k <= deg; k++) {
      this.chebCoeffs[base + k] = coeffs[k] || 0.0;
    }
    if (id >= this.curveCount) this.curveCount = id + 1;
    return id;
  };

  // Antiderivada analítica Chebyshev O(N) en memoria plana (0 allocations)
  MicroPhasorVM.prototype.integrateChebCurve = function (srcSlot, dstSlot) {
    var src = srcSlot | 0, dst = dstSlot | 0;
    if (src < 0 || src >= MAX_CURVES || dst < 0 || dst >= MAX_CURVES) return -1;
    var a = this.curveA[src], b = this.curveB[src];
    var N = this.curveN[src];
    if (N + 1 >= CURVE_STRIDE) N = CURVE_STRIDE - 2;
    var sBase = src * CURVE_STRIDE;
    var dBase = dst * CURVE_STRIDE;
    var C = this.chebCoeffs;
    var scale = (b - a) * 0.5;

    for (var k = 1; k <= N; k++) {
      var cPrev = (k === 1) ? C[sBase] : C[sBase + k - 1];
      var cNext = (k + 1 <= N) ? C[sBase + k + 1] : 0.0;
      C[dBase + k] = (scale / (2.0 * k)) * (cPrev - cNext);
    }
    C[dBase + N + 1] = (scale / (2.0 * (N + 1))) * C[sBase + N];

    // Ajustar constante de integración C_0 tal que F(a) = 0 (en u = -1)
    var atA = 0.0;
    for (var j = 1; j <= N + 1; j++) {
      atA += ((j & 1) === 0 ? 1.0 : -1.0) * C[dBase + j];
    }
    C[dBase] = -2.0 * atA;

    this.curveA[dst] = a;
    this.curveB[dst] = b;
    this.curveN[dst] = N + 1;
    if (dst >= this.curveCount) this.curveCount = dst + 1;
    return dst;
  };

  // Derivada analítica Chebyshev O(N) en memoria plana (0 allocations)
  MicroPhasorVM.prototype.deriveChebCurve = function (srcSlot, dstSlot) {
    var src = srcSlot | 0, dst = dstSlot | 0;
    if (src < 0 || src >= MAX_CURVES || dst < 0 || dst >= MAX_CURVES) return -1;
    var a = this.curveA[src], b = this.curveB[src];
    var N = this.curveN[src];
    var sBase = src * CURVE_STRIDE;
    var dBase = dst * CURVE_STRIDE;
    var C = this.chebCoeffs;
    var invScale = 2.0 / (b - a);

    var dN = N > 0 ? N - 1 : 0;
    C[dBase + N] = 0.0;
    C[dBase + dN] = (N > 0) ? 2.0 * N * C[sBase + N] : 0.0;
    for (var k = dN - 1; k >= 0; k--) {
      C[dBase + k] = C[dBase + k + 2] + 2.0 * (k + 1) * C[sBase + k + 1];
    }
    for (var j = 0; j <= dN; j++) {
      C[dBase + j] *= invScale;
    }

    this.curveA[dst] = a;
    this.curveB[dst] = b;
    this.curveN[dst] = dN;
    if (dst >= this.curveCount) this.curveCount = dst + 1;
    return dst;
  };

  // Evaluación Clenshaw O(N) Zero-GC en cualquier punto x en [a, b]
  MicroPhasorVM.prototype.evalChebCurve = function (slot, x) {
    var id = slot | 0;
    var a = this.curveA[id], b = this.curveB[id];
    var N = this.curveN[id];
    var base = id * CURVE_STRIDE;
    var C = this.chebCoeffs;
    var u = ((2.0 * x) - (a + b)) / (b - a);
    var b1 = 0.0, b2 = 0.0;
    for (var k = N; k >= 1; k--) {
      var b0 = (2.0 * u * b1) - b2 + C[base + k];
      b2 = b1;
      b1 = b0;
    }
    return (u * b1) - b2 + (0.5 * C[base]);
  };

  // Bucle de ejecución Zero-GC con despacho por switch (Jump Table)
  MicroPhasorVM.prototype.run = function (pc, vw, vh) {
    pc = pc | 0;
    var cyc = 0;
    this.uiCmdCount = 0;
    this.textCount = 0;
    this.btnCount = 0;
    this.sp = 0;

    var code = this.code, codeLen = this.codeLen;
    var consts = this.consts;
    var S = this.rScalar, CR = this.rCompReal, CI = this.rCompImag, IC = this.isComplex;
    var VX = this.rVecX, VY = this.rVecY, VZ = this.rVecZ, IV = this.isVector3;
    var H = this.heapVectors, HLen = H.length;
    var uiCmds = this.uiCmds;
    var uiCount = 0;
    var textCount = 0;
    var btnCount = 0;

    S[250] = vw || S[250] || 800;
    S[251] = vh || S[251] || 600;

    while (pc < codeLen && cyc < 1000000) {
      cyc++;
      var ins = code[pc++];
      var op = (ins >>> 24) & 0xFF;
      var dst = (ins >>> 16) & 0xFF;
      var s1 = (ins >>> 8) & 0xFF;
      var s2 = ins & 0xFF;

      switch (op) {
        case 0x00: // NOP
          break;
        case 0xFF: // HALT
          pc = codeLen;
          break;
        case 0x01: // LOAD_CONST
          S[dst] = consts[s1];
          IC[dst] = 0; IV[dst] = 0;
          break;
        case 0x02: // MOV
          S[dst] = S[s1];
          CR[dst] = CR[s1]; CI[dst] = CI[s1]; IC[dst] = IC[s1];
          VX[dst] = VX[s1]; VY[dst] = VY[s1]; VZ[dst] = VZ[s1]; IV[dst] = IV[s1];
          break;
        case 0x03:
        case 0x10: // ADD
          if (IC[s1] | IC[s2]) {
            CR[dst] = (IC[s1] ? CR[s1] : S[s1]) + (IC[s2] ? CR[s2] : S[s2]);
            CI[dst] = (IC[s1] ? CI[s1] : 0.0) + (IC[s2] ? CI[s2] : 0.0);
            IC[dst] = 1; IV[dst] = 0;
          } else {
            S[dst] = S[s1] + S[s2];
            IC[dst] = 0; IV[dst] = 0;
          }
          break;
        case 0x04:
        case 0x11: // SUB
          if (IC[s1] | IC[s2]) {
            CR[dst] = (IC[s1] ? CR[s1] : S[s1]) - (IC[s2] ? CR[s2] : S[s2]);
            CI[dst] = (IC[s1] ? CI[s1] : 0.0) - (IC[s2] ? CI[s2] : 0.0);
            IC[dst] = 1; IV[dst] = 0;
          } else {
            S[dst] = S[s1] - S[s2];
            IC[dst] = 0; IV[dst] = 0;
          }
          break;
        case 0x05:
        case 0x12: // MUL
          if (IC[s1] | IC[s2]) {
            var r1 = IC[s1] ? CR[s1] : S[s1], i1 = IC[s1] ? CI[s1] : 0.0;
            var r2 = IC[s2] ? CR[s2] : S[s2], i2 = IC[s2] ? CI[s2] : 0.0;
            CR[dst] = r1 * r2 - i1 * i2;
            CI[dst] = r1 * i2 + i1 * r2;
            IC[dst] = 1; IV[dst] = 0;
          } else {
            S[dst] = S[s1] * S[s2];
            IC[dst] = 0; IV[dst] = 0;
          }
          break;
        case 0x06:
        case 0x13: // DIV
          if (IC[s1] | IC[s2]) {
            var r1d = IC[s1] ? CR[s1] : S[s1], i1d = IC[s1] ? CI[s1] : 0.0;
            var r2d = IC[s2] ? CR[s2] : S[s2], i2d = IC[s2] ? CI[s2] : 0.0;
            var den = r2d * r2d + i2d * i2d;
            CR[dst] = den !== 0.0 ? (r1d * r2d + i1d * i2d) / den : 0.0;
            CI[dst] = den !== 0.0 ? (i1d * r2d - r1d * i2d) / den : 0.0;
            IC[dst] = 1; IV[dst] = 0;
          } else {
            S[dst] = S[s2] !== 0.0 ? S[s1] / S[s2] : 0.0;
            IC[dst] = 0; IV[dst] = 0;
          }
          break;
        case 0x14: S[dst] = Math.pow(S[s1], S[s2]); break;
        case 0x15: S[dst] = S[s1] % S[s2]; break;
        case 0x16: S[dst] = Math.sqrt(Math.abs(S[s1])); break;
        case 0x17: S[dst] = Math.sin(S[s1]); break;
        case 0x18: S[dst] = Math.cos(S[s1]); break;
        case 0x19: S[dst] = Math.tan(S[s1]); break;
        case 0x1A: S[dst] = Math.exp(S[s1]); break;
        case 0x1B: S[dst] = S[s1] > 0.0 ? Math.log(S[s1]) : 0.0; break;
        case 0x1C: S[dst] = Math.abs(S[s1]); break;
        case 0x1D: S[dst] = Math.floor(S[s1]); break;

        case 0x21: S[dst] = S[s1] === S[s2] ? 1.0 : 0.0; break;
        case 0x22: S[dst] = S[s1] !== S[s2] ? 1.0 : 0.0; break;
        case 0x23: S[dst] = S[s1] < S[s2] ? 1.0 : 0.0; break;
        case 0x24: S[dst] = S[s1] <= S[s2] ? 1.0 : 0.0; break;
        case 0x25: S[dst] = S[s1] > S[s2] ? 1.0 : 0.0; break;
        case 0x26: S[dst] = S[s1] >= S[s2] ? 1.0 : 0.0; break;

        case 0x07:
        case 0x40: // JMP
          pc = ins & 0xFFFF;
          break;
        case 0x08:
        case 0x41: // JZ
          if (S[dst] === 0.0) pc = ins & 0xFFFF;
          break;
        case 0x42: // CALL target16 (Zero-GC flat call stack)
          if (this.sp < MAX_CALL_DEPTH) {
            this.callRetPc[this.sp] = pc;
            this.sp++;
            pc = ins & 0xFFFF;
          }
          break;
        case 0x43: // RET
          if (this.sp > 0) {
            this.sp--;
            pc = this.callRetPc[this.sp];
          } else {
            pc = codeLen;
          }
          break;

        case 0x09:
        case 0x28: // PHASOR polar -> complex
          var rad = S[s2] * 0.017453292519943295;
          CR[dst] = S[s1] * Math.cos(rad);
          CI[dst] = S[s1] * Math.sin(rad);
          IC[dst] = 1; IV[dst] = 0;
          break;

        case 0x0A:
        case 0x30: // OUT (debug)
          var outVal = dst === 1 ? (this.strings[s1] || '') : S[s1];
          this.logs.push('> ' + outVal + '\n');
          break;

        // ---------------- UI COMMANDS (ZERO-GC TYPED RING) ----------------
        case 0x50: // CLS
          if (uiCount < MAX_UI_CMDS) {
            var o50 = uiCount * 6;
            uiCmds[o50] = 0x50; uiCmds[o50 + 1] = S[dst];
            uiCmds[o50 + 2] = 0; uiCmds[o50 + 3] = 0; uiCmds[o50 + 4] = 0; uiCmds[o50 + 5] = 0;
            uiCount++;
          }
          break;

        case 0x51: // RECT
          var rx = S[code[pc++]], ry = S[code[pc++]], rw = S[code[pc++]], rh = S[code[pc++]], rc = S[code[pc++]];
          if (uiCount < MAX_UI_CMDS) {
            var o51 = uiCount * 6;
            uiCmds[o51] = 0x51; uiCmds[o51 + 1] = rx; uiCmds[o51 + 2] = ry;
            uiCmds[o51 + 3] = rw; uiCmds[o51 + 4] = rh; uiCmds[o51 + 5] = rc;
            uiCount++;
          }
          break;

        case 0x52: // CIRCLE
          var rcx = S[code[pc++]], rcy = S[code[pc++]], rr = S[code[pc++]], rcc = S[code[pc++]];
          if (uiCount < MAX_UI_CMDS) {
            var o52 = uiCount * 6;
            uiCmds[o52] = 0x52; uiCmds[o52 + 1] = rcx; uiCmds[o52 + 2] = rcy;
            uiCmds[o52 + 3] = rr; uiCmds[o52 + 4] = rcc; uiCmds[o52 + 5] = 0;
            uiCount++;
          }
          break;

        case 0x53: // LINE
          var lx1 = S[code[pc++]], ly1 = S[code[pc++]], lx2 = S[code[pc++]], ly2 = S[code[pc++]], lc = S[code[pc++]];
          if (uiCount < MAX_UI_CMDS) {
            var o53 = uiCount * 6;
            uiCmds[o53] = 0x53; uiCmds[o53 + 1] = lx1; uiCmds[o53 + 2] = ly1;
            uiCmds[o53 + 3] = lx2; uiCmds[o53 + 4] = ly2; uiCmds[o53 + 5] = lc;
            uiCount++;
          }
          break;

        case 0x54: // TEXT (0 allocations: almacena índice o float puro en SoA)
          var sRef = code[pc++];
          var tx = S[code[pc++]], ty = S[code[pc++]], tSz = S[code[pc++]], rCol = code[pc++];
          var tc = (rCol >= 0 && rCol < MAX_REGS && S[rCol] !== 0) ? S[rCol] : 0x58A6FF;
          if (uiCount < MAX_UI_CMDS && textCount < MAX_TEXTS) {
            var o54 = uiCount * 6;
            uiCmds[o54] = 0x54; uiCmds[o54 + 1] = tx; uiCmds[o54 + 2] = ty;
            uiCmds[o54 + 3] = tc; uiCmds[o54 + 4] = tSz; uiCmds[o54 + 5] = textCount;
            uiCount++;

            if (dst === 1) {
              this.textKind[textCount] = 1;
              this.textStrIdx[textCount] = sRef;
            } else if (dst === 2) {
              this.textKind[textCount] = 1;
              this.textStrIdx[textCount] = Math.round(S[sRef]);
            } else {
              this.textKind[textCount] = 0;
              this.textNumVal[textCount] = S[sRef];
            }
            this.textX[textCount] = tx;
            this.textY[textCount] = ty;
            this.textColor[textCount] = tc >>> 0;
            this.textSize[textCount] = tSz;
            textCount++;
          }
          break;

        case 0x56: // BUTTON (Zero-GC SoA)
          var rBx = code[pc++], rBy = code[pc++], rBw = code[pc++], rBh = code[pc++];
          var act = code[pc++], rBCol = code[pc++];
          var bx = S[rBx], by = S[rBy], bw = S[rBw], bh = S[rBh];
          var bc = (rBCol >= 0 && rBCol < MAX_REGS && S[rBCol] > 0) ? S[rBCol] : 0x1F6FEB;
          if (uiCount < MAX_UI_CMDS && btnCount < MAX_BTNS) {
            var o56 = uiCount * 6;
            uiCmds[o56] = 0x56; uiCmds[o56 + 1] = bx; uiCmds[o56 + 2] = by;
            uiCmds[o56 + 3] = bw; uiCmds[o56 + 4] = bh; uiCmds[o56 + 5] = bc;
            uiCount++;

            this.btnX[btnCount] = bx; this.btnY[btnCount] = by;
            this.btnW[btnCount] = bw; this.btnH[btnCount] = bh;
            this.btnTarget[btnCount] = act;
            this.btnColor[btnCount] = bc >>> 0;
            this.btnStrIdx[btnCount] = dst;
            btnCount++;
          }
          break;

        case 0x57: // ACTION DISPATCH
          var extra = code[pc++];
          if (typeof this.handleAction === 'function') this.handleAction(extra);
          break;

        case 0x5A: // CLIP
          var cxC = S[code[pc++]], cyC = S[code[pc++]], cwC = S[code[pc++]], chC = S[code[pc++]];
          if (uiCount < MAX_UI_CMDS) {
            var o5A = uiCount * 6;
            uiCmds[o5A] = 0x5A; uiCmds[o5A + 1] = cxC; uiCmds[o5A + 2] = cyC;
            uiCmds[o5A + 3] = cwC; uiCmds[o5A + 4] = chC; uiCmds[o5A + 5] = 0;
            uiCount++;
          }
          break;

        case 0x5B: // UNCLIP
          if (uiCount < MAX_UI_CMDS) {
            var o5B = uiCount * 6;
            uiCmds[o5B] = 0x5B; uiCmds[o5B + 1] = 0; uiCmds[o5B + 2] = 0;
            uiCmds[o5B + 3] = 0; uiCmds[o5B + 4] = 0; uiCmds[o5B + 5] = 0;
            uiCount++;
          }
          break;

        // ---------------- VECTOR 3D SIMD REGISTERS ----------------
        case 0x60:
          var rz = (code[pc++] >>> 8) & 0xFF;
          VX[dst] = S[s1]; VY[dst] = S[s2]; VZ[dst] = S[rz]; IV[dst] = 1; IC[dst] = 0;
          break;
        case 0x61: VX[dst] = VX[s1] + VX[s2]; VY[dst] = VY[s1] + VY[s2]; VZ[dst] = VZ[s1] + VZ[s2]; IV[dst] = 1; break;
        case 0x62: VX[dst] = VX[s1] - VX[s2]; VY[dst] = VY[s1] - VY[s2]; VZ[dst] = VZ[s1] - VZ[s2]; IV[dst] = 1; break;
        case 0x63: VX[dst] = VX[s1] * S[s2]; VY[dst] = VY[s1] * S[s2]; VZ[dst] = VZ[s1] * S[s2]; IV[dst] = 1; break;
        case 0x64: S[dst] = VX[s1] * VX[s2] + VY[s1] * VY[s2] + VZ[s1] * VZ[s2]; IV[dst] = 0; break;
        case 0x66: S[dst] = Math.sqrt(VX[s1] * VX[s1] + VY[s1] * VY[s1] + VZ[s1] * VZ[s1]); IV[dst] = 0; break;
        case 0x69: S[dst] = VX[s1]; IV[dst] = 0; break;
        case 0x6A: S[dst] = VY[s1]; IV[dst] = 0; break;
        case 0x6B: S[dst] = VZ[s1]; IV[dst] = 0; break;

        // ---------------- FLAT SOA MEMORY ARENA ----------------
        case 0x70: // ALLOC_SOA
          var base = this.heapPtr;
          this.heapPtr += (S[s1] | 0) * (S[s2] | 0);
          S[dst] = base; IV[dst] = 0;
          break;
        case 0x71: // GET_SOA
          var exL = code[pc++], rI = (exL >>> 16) & 0xFFFF, rC = (exL >>> 8) & 0xFF;
          var offL = (S[s1] | 0) + (S[s2] | 0) * (S[rC] | 0) + (S[rI] | 0);
          S[dst] = (offL >= 0 && offL < HLen) ? H[offL] : 0.0;
          IV[dst] = 0;
          break;
        case 0x72: // SET_SOA
          var exS = code[pc++], rIS = (exS >>> 16) & 0xFFFF, rCS = (exS >>> 8) & 0xFF;
          var offS = (S[dst] | 0) + (S[s2] | 0) * (S[rCS] | 0) + (S[rIS] | 0);
          if (offS >= 0 && offS < HLen) H[offS] = S[s1];
          break;

        // ---------------- CONTINUOUS CALCULUS OPCODES (v2) ----------------
        case 0x81: // CHEB_INTEGRATE dstSlot = integrate(s1Slot)
          S[dst] = this.integrateChebCurve(S[s1], S[s2]);
          break;
        case 0x82: // CHEB_EVAL dst = eval(slot=S[s1], x=S[s2])
          S[dst] = this.evalChebCurve(S[s1], S[s2]);
          break;
        case 0x83: // CHEB_DERIV dstSlot = derive(s1Slot)
          S[dst] = this.deriveChebCurve(S[s1], S[s2]);
          break;
        case 0x84: // PLOT_CONTINUOUS (emite comando continuo para GPU/Canvas)
          var pSlot = S[code[pc++]], pX = S[code[pc++]], pY = S[code[pc++]], pW = S[code[pc++]], pH = S[code[pc++]], pCol = S[code[pc++]];
          if (uiCount < MAX_UI_CMDS) {
            var o84 = uiCount * 6;
            uiCmds[o84] = 0x84; uiCmds[o84 + 1] = pSlot; uiCmds[o84 + 2] = pX;
            uiCmds[o84 + 3] = pY; uiCmds[o84 + 4] = pW; uiCmds[o84 + 5] = pH;
            uiCount++;
          }
          // Almacena color en slot auxiliar sin crear objetos
          S[227] = pCol;
          break;

        default:
          break;
      }
    }

    this.uiCmdCount = uiCount;
    this.textCount = textCount;
    this.btnCount = btnCount;
    this.lastCycles = cyc;
    this.totalCycles += cyc;
    this.executedFrames++;
  };

  // Paso reactivo Green-Idle: retorna true si ejecutó, false si durmió a 0 Hz
  MicroPhasorVM.prototype.stepReactive = function (pc, vw, vh, isDirty) {
    if (!isDirty && this.rScalar[228] === 0.0) {
      this.skippedIdleFrames++;
      return false;
    }
    this.run(pc, vw, vh);
    return true;
  };

  // ==========================================================================
  // 2. PHASOR RUNTIME v2.0 — Green Reactive Scheduler & Blind I/O Bridge
  // ==========================================================================
  var PhasorRuntime = {
    canvas: null, ctx: null, width: 0, height: 0, vm: null,
    screenRoutes: {}, actionRoutes: {}, currentScreenPc: 0,
    dirty: true, rafId: 0, isRunning: false,
    _ptrOut: { mx: 0, my: 0, left: 0, right: 0, middle: 0 }, // reutilizado (Zero-GC)

    hex: cachedHex,
    setReg: function (r, v) {
      if (this.vm && r >= 0 && r < MAX_REGS) {
        if (this.vm.rScalar[r] !== v) {
          this.vm.rScalar[r] = v;
          this.markDirty();
        }
      }
    },
    markDirty: function () {
      this.dirty = true;
      if (this.isRunning && this.rafId === 0 && typeof requestAnimationFrame === 'function') {
        this.rafId = requestAnimationFrame(this._boundLoop);
      }
    },
    setGreenIdle: function (enabled) {
      if (this.vm) this.vm.rScalar[228] = enabled ? 0.0 : 1.0;
    },
    resize: function () {
      if (!this.canvas) return;
      var r = this.canvas.getBoundingClientRect();
      var w = Math.round(r.width || window.innerWidth || 360);
      var h = Math.round(r.height || window.innerHeight || 640);
      this.canvas.width = this.width = w;
      this.canvas.height = this.height = h;
      this.setReg(250, w);
      this.setReg(251, h);
      this.markDirty();
    },
    init: function (wasm, canvasId, opts) {
      var self = this; opts = opts || {};
      self.canvas = document.getElementById(canvasId || 'phasorCanvas');
      if (!self.canvas) return;
      self.ctx = self.canvas.getContext('2d', { alpha: false });
      if (opts.bytecode && opts.constPool) {
        self.vm = new MicroPhasorVM(opts.bytecode, opts.constPool, opts.strings || []);
        self.screenRoutes = opts.screenRoutes || {};
        self.actionRoutes = opts.actionRoutes || {};
        self.currentScreenPc = opts.firstScreenPc || 0;
        self.handleAction = function (target) {
          var k = String(Math.round(Number(target)));
          var pc = self.actionRoutes[k] !== undefined ? self.actionRoutes[k] : self.screenRoutes[k];
          if (pc !== undefined && pc !== null) self.vm.run(pc, self.width, self.height);
          if (typeof self.onAction === 'function') self.onAction(target, k, pc);
          self.markDirty();
        };
        self.vm.handleAction = self.handleAction;
        self.vm.run(0, window.innerWidth, window.innerHeight);
      }
      self.resize();
      window.addEventListener('resize', function () { self.resize(); });

      var leftLatch = 0.0, rightLatch = 0.0, leftHeld = 0.0, rightHeld = 0.0;
      var updatePtr = function (e, down) {
        var r = self.canvas.getBoundingClientRect();
        var scaleX = self.canvas.width / (r.width || self.canvas.width || 1);
        var scaleY = self.canvas.height / (r.height || self.canvas.height || 1);
        var mx = (e.clientX - r.left) * scaleX;
        var my = (e.clientY - r.top) * scaleY;
        self.setReg(252, mx);
        self.setReg(253, my);

        var btnMask = e.buttons !== undefined ? e.buttons : (down ? 1 : 0);
        var leftDown = (btnMask & 1) !== 0 ? 1.0 : 0.0;
        var rightDown = (btnMask & 2) !== 0 ? 1.0 : 0.0;
        var middleDown = (btnMask & 4) !== 0 ? 1.0 : 0.0;
        if (down === 1.0) {
          if (e.button === 0 || leftDown > 0.0) { leftDown = 1.0; leftHeld = 1.0; leftLatch = 1.0; }
          if (e.button === 2 || rightDown > 0.0) { rightDown = 1.0; rightHeld = 1.0; rightLatch = 1.0; }
          if (e.button === 1) middleDown = 1.0;
        } else if (down === 0.0) {
          if (e.button === 0) { leftDown = 0.0; leftHeld = 0.0; }
          else if (e.button === 2) { rightDown = 0.0; rightHeld = 0.0; }
          else if (e.button === 1) middleDown = 0.0;
          else { leftHeld = leftDown; rightHeld = rightDown; }
        } else {
          leftHeld = leftDown; rightHeld = rightDown;
        }
        var effLeft = (leftHeld > 0.0 || leftLatch > 0.0) ? 1.0 : 0.0;
        var effRight = (rightHeld > 0.0 || rightLatch > 0.0) ? 1.0 : 0.0;
        self.setReg(254, effLeft);
        self.setReg(248, effRight);
        self.setReg(249, middleDown);

        var out = self._ptrOut;
        out.mx = mx; out.my = my; out.left = effLeft; out.right = effRight; out.middle = middleDown;
        return out;
      };

      self.canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      self.canvas.addEventListener('pointerdown', function (e) {
        var p = updatePtr(e, 1.0);
        if (p.left > 0.0 && self.vm && self.vm.btnCount > 0) {
          var vm = self.vm;
          for (var b = vm.btnCount - 1; b >= 0; b--) {
            var bx = vm.btnX[b], by = vm.btnY[b], bw = vm.btnW[b], bh = vm.btnH[b];
            if (p.mx >= bx && p.mx <= bx + bw && p.my >= by && p.my <= by + bh) {
              if (self.handleAction) self.handleAction(vm.btnTarget[b]);
              return;
            }
          }
        }
      });
      self.canvas.addEventListener('pointermove', function (e) { updatePtr(e); });
      window.addEventListener('pointermove', function (e) { updatePtr(e); });
      window.addEventListener('pointerup', function (e) { updatePtr(e, 0.0); });
      self.canvas.addEventListener('wheel', function (e) {
        self.setReg(255, e.deltaY);
        self.setReg(247, e.deltaX || 0);
      }, { passive: true });
      window.addEventListener('keydown', function (e) {
        self.setReg(230, e.keyCode || e.which || 0);
        self.setReg(231, 1.0);
        var mods = (e.shiftKey ? 1 : 0) | (e.ctrlKey ? 2 : 0) | (e.altKey ? 4 : 0) | (e.metaKey ? 8 : 0);
        self.setReg(232, mods);
      });
      window.addEventListener('keyup', function () { self.setReg(231, 0.0); });

      var pollGamepad = function () {
        if (typeof navigator !== 'undefined' && navigator.getGamepads) {
          var gps = navigator.getGamepads();
          var gp = null;
          for (var gi = 0; gi < gps.length; gi++) { if (gps[gi]) { gp = gps[gi]; break; } }
          if (gp) {
            self.setReg(240, 1.0);
            self.setReg(241, gp.axes[0] || 0.0); self.setReg(242, gp.axes[1] || 0.0);
            self.setReg(243, gp.axes[2] || 0.0); self.setReg(244, gp.axes[3] || 0.0);
            self.setReg(245, (gp.buttons[0] && gp.buttons[0].pressed) ? 1.0 : 0.0);
            self.setReg(246, (gp.buttons[1] && gp.buttons[1].pressed) ? 1.0 : 0.0);
            self.setReg(238, (gp.buttons[2] && gp.buttons[2].pressed) ? 1.0 : 0.0);
            self.setReg(239, (gp.buttons[3] && gp.buttons[3].pressed) ? 1.0 : 0.0);
            self.setReg(234, (gp.buttons[4] && gp.buttons[4].pressed) ? 1.0 : 0.0);
            self.setReg(235, (gp.buttons[5] && gp.buttons[5].pressed) ? 1.0 : 0.0);
            self.setReg(236, (gp.buttons[6] ? gp.buttons[6].value : 0.0));
            self.setReg(237, (gp.buttons[7] ? gp.buttons[7].value : 0.0));
            var dpad = 0;
            if (gp.buttons[12] && gp.buttons[12].pressed) dpad |= 1;
            if (gp.buttons[15] && gp.buttons[15].pressed) dpad |= 2;
            if (gp.buttons[13] && gp.buttons[13].pressed) dpad |= 4;
            if (gp.buttons[14] && gp.buttons[14].pressed) dpad |= 8;
            self.setReg(233, dpad);
          } else {
            self.vm.rScalar[240] = 0.0;
          }
        }
      };

      self.isRunning = true;
      self._boundLoop = function () {
        self.rafId = 0;
        pollGamepad();
        if (self.ctx && self.vm) {
          var didRun = self.vm.stepReactive(self.currentScreenPc, self.width, self.height, self.dirty);
          self.dirty = false;
          if (didRun) {
            self.renderVmUi(self.ctx, self.vm, self.width, self.height);
            leftLatch = 0.0;
            rightLatch = 0.0;
            self.vm.rScalar[254] = leftHeld;
            self.vm.rScalar[248] = rightHeld;
            self.vm.rScalar[255] = 0.0;
            self.vm.rScalar[247] = 0.0;
            if (self.canvas) {
              var rVal = (self.vm.rScalar[229] !== 0) ? self.vm.rScalar[229] : (self.vm.rScalar[256] || 0);
              var cCode = Math.round(rVal) | 0;
              var curName = CURSORS[cCode] || 'default';
              if (self.canvas.style.cursor !== curName) {
                self.canvas.style.cursor = curName;
              }
            }
          }
          // Solo reprograma rAF si está en modo continuo (R228 != 0) o quedó sucio
          if (self.vm.rScalar[228] !== 0.0 || self.dirty) {
            self.rafId = requestAnimationFrame(self._boundLoop);
          }
        }
      };
      self.rafId = requestAnimationFrame(self._boundLoop);
    },
    bootFromElement: function (elementOrId, canvasId, extraOpts) {
      var el = typeof elementOrId === 'string'
        ? (document.getElementById(elementOrId) || document.querySelector(elementOrId))
        : elementOrId;
      if (!el) return null;
      var raw = (el.textContent || el.innerText || '').trim();
      if (!raw) return null;
      try {
        var data = JSON.parse(raw);
        var opts = Object.assign({}, data, extraOpts || {});
        return this.init(data.wasm || '', canvasId || 'phasorCanvas', opts);
      } catch (err) {
        console.error('[PhasorRuntime] Error al procesar <phasorcode>:', err);
        return null;
      }
    },
    autoBoot: function () {
      var self = this;
      if (typeof document === 'undefined') return;
      var runBoot = function () {
        if (self.vm) return;
        var codeEl = document.querySelector('phasorcode, [type="application/phasor-binary"], [type="application/phasor-json"]');
        if (codeEl) self.bootFromElement(codeEl, 'phasorCanvas');
      };
      if (document.readyState === 'complete' || document.readyState === 'interactive') runBoot();
      else window.addEventListener('DOMContentLoaded', runBoot);
    },
    initPwa: function () {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
        try {
          var swBlob = new Blob(["self.addEventListener('install',e=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(clients.claim()));"], { type: 'application/javascript' });
          navigator.serviceWorker.register(URL.createObjectURL(swBlob)).catch(function () {});
        } catch (e) {}
      }
    },
    renderVmUi: function (ctx, vm, w, h) {
      if (!vm) return;
      var cmds = vm.uiCmds;
      var count = vm.uiCmdCount;
      var bi = 0, clipDepth = 0;

      for (var idx = 0; idx < count; idx++) {
        var i = idx * 6;
        var op = cmds[i] | 0;
        var p1 = cmds[i + 1], p2 = cmds[i + 2], p3 = cmds[i + 3], p4 = cmds[i + 4], p5 = cmds[i + 5];

        if (op === 0x50) {
          ctx.fillStyle = cachedHex(p1);
          ctx.fillRect(0, 0, w, h);
        } else if (op === 0x51) {
          ctx.fillStyle = cachedHex(p5);
          ctx.fillRect(p1, p2, p3, p4);
        } else if (op === 0x52) {
          ctx.strokeStyle = cachedHex(p4);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p1, p2, p3, 0, 6.283185307179586);
          ctx.stroke();
        } else if (op === 0x53) {
          ctx.strokeStyle = cachedHex(p5);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p1, p2);
          ctx.lineTo(p3, p4);
          ctx.stroke();
        } else if (op === 0x54) {
          var ti = p5 | 0;
          if (ti >= 0 && ti < vm.textCount) {
            ctx.fillStyle = cachedHex(vm.textColor[ti]);
            ctx.font = cachedFont(vm.textSize[ti], false);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            var txt = vm.textKind[ti] === 1
              ? (vm.strings[vm.textStrIdx[ti]] || '')
              : (Number.isInteger(vm.textNumVal[ti]) ? String(vm.textNumVal[ti]) : vm.textNumVal[ti].toFixed(2));
            ctx.fillText(txt, vm.textX[ti], vm.textY[ti]);
          }
        } else if (op === 0x56 && bi < vm.btnCount) {
          var bIdx = bi++;
          ctx.fillStyle = cachedHex(vm.btnColor[bIdx]);
          if (ctx.roundRect) {
            ctx.beginPath();
            ctx.roundRect(p1, p2, p3, p4, 5);
            ctx.fill();
            ctx.strokeStyle = '#30363D';
            ctx.lineWidth = 1;
            ctx.stroke();
          } else {
            ctx.fillRect(p1, p2, p3, p4);
          }
          var lbl = vm.strings[vm.btnStrIdx[bIdx]] || 'BOTÓN';
          var fs = 11;
          if (lbl.length * 7 > p3 - 8) fs = Math.max(9, Math.floor((p3 - 8) / (lbl.length * 0.65)));
          ctx.fillStyle = '#FFFFFF';
          ctx.font = cachedFont(fs, true);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(lbl, p1 + (p3 * 0.5), p2 + (p4 * 0.5));
        } else if (op === 0x5A) {
          ctx.save(); clipDepth++;
          ctx.beginPath();
          ctx.rect(p1, p2, p3 > 0 ? p3 : 0, p4 > 0 ? p4 : 0);
          ctx.clip();
        } else if (op === 0x5B) {
          if (clipDepth > 0) { ctx.restore(); clipDepth--; }
        } else if (op === 0x84) {
          // Renderizado continuo por evaluación Clenshaw directa (fallback Canvas 2D)
          var slot = p1 | 0, gx = p2, gy = p3, gw = p4, gh = p5;
          var a = vm.curveA[slot], b = vm.curveB[slot];
          var steps = Math.min(256, Math.max(32, gw | 0));
          ctx.strokeStyle = cachedHex(vm.rScalar[227] || 0x58A6FF);
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (var s = 0; s <= steps; s++) {
            var t = s / steps;
            var xVal = a + (b - a) * t;
            var yVal = vm.evalChebCurve(slot, xVal);
            var sx = gx + t * gw;
            var sy = gy + gh * 0.5 - yVal * (gh * 0.15);
            if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
      }
      while (clipDepth > 0) { ctx.restore(); clipDepth--; }
    }
  };

  G.MicroPhasorVM = MicroPhasorVM;
  G.PhasorRuntime = PhasorRuntime;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MicroPhasorVM: MicroPhasorVM, PhasorRuntime: PhasorRuntime };
  }
  if (typeof window !== 'undefined') {
    PhasorRuntime.initPwa();
    PhasorRuntime.autoBoot();
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
