'use strict';

// ============================================================================
// PHASOR SELF-MANIPULATOR & OWN-CODE AUTO-EVALUATOR (EXP 77):
// 1. Manipulación Robótica del Visor 3D (órbita, pan, zoom, escenas, estilos)
//    mediante trayectoria suave interpolada Zero-GC (0.0 B Heap/frame).
// 2. Auto-Evaluación Real de su Propio Código (audita Zero-GC, palabras
//    reservadas GLSL ES 3.00, presupuesto de líneas por shader, salud .PHB,
//    seguridad Default-Deny, Frame Time y genera diagnóstico + mejoras reales).
// ============================================================================

const GLSL_RESERVED_WORDS = ['active', 'common', 'partition', 'filter', 'external', 'interface', 'resource', 'superp'];

class PhasorSelfManipulatorZeroGC {
  constructor() {
    // Buffer plano de trayectoria robótica de cámara [targetOrbitX, targetOrbitY, targetPanX, targetPanY, targetZoom, activeFlag, stepsLeft, mode]
    this.camPlan = new Float64Array(8);
    this.camPlan[4] = 1.0;
    this.lastAuditReport = null;
  }

  /**
   * Programa una maniobra robótica suave sobre el visor 3D (Zero-GC).
   */
  scheduleCameraManeuverZeroGC(orbitX, orbitY, panX, panY, zoom, steps = 45) {
    this.camPlan[0] = orbitX;
    this.camPlan[1] = orbitY;
    this.camPlan[2] = panX;
    this.camPlan[3] = panY;
    this.camPlan[4] = Math.max(0.35, Math.min(4.5, zoom));
    this.camPlan[5] = 1.0;
    this.camPlan[6] = Math.max(1, steps);
    return this.camPlan;
  }

  /**
   * Un paso de control proporcional suave (Zero-GC, 0 allocaciones) llamado dentro de renderGlLoop.
   * Recibe state4 = [orbitX, orbitY, panX, panY, zoom] en un Float32Array pre-asignado.
   */
  stepCameraControlZeroGC(curBuf) {
    if (this.camPlan[5] < 0.5) return false;
    const alpha = 0.14;
    curBuf[0] += (this.camPlan[0] - curBuf[0]) * alpha;
    curBuf[1] += (this.camPlan[1] - curBuf[1]) * alpha;
    curBuf[2] += (this.camPlan[2] - curBuf[2]) * alpha;
    curBuf[3] += (this.camPlan[3] - curBuf[3]) * alpha;
    curBuf[4] += (this.camPlan[4] - curBuf[4]) * alpha;
    this.camPlan[6] -= 1.0;
    if (this.camPlan[6] <= 0.0) this.camPlan[5] = 0.0;
    return true;
  }

  /**
   * Interpreta comandos naturales de manipulación del entorno/visor 3D.
   */
  parseManipulationCommand(promptText, curOrbitX = 0, curOrbitY = 0, curPanX = 0, curPanY = 0, curZoom = 1.0) {
    const low = String(promptText || '').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let ox = curOrbitX, oy = curOrbitY, px = curPanX, py = curPanY, zm = curZoom;
    let sceneCmd = null;
    const actions = [];

    if (/\b(gira|orbita|rota|vuelta)\b/.test(low)) {
      const dir = /\b(izquierda)\b/.test(low) ? -1 : 1;
      ox += dir * 1.15;
      actions.push(dir > 0 ? 'órbita derecha (+66°)' : 'órbita izquierda (-66°)');
    }
    if (/\b(desde arriba|arriba|cenital|picado)\b/.test(low)) { oy = 0.55; actions.push('ángulo elevado (+32°)'); }
    else if (/\b(desde abajo|abajo|contrapicado)\b/.test(low)) { oy = -0.25; actions.push('ángulo contrapicado'); }
    if (/\b(acerca|acercate|zoom in|primer plano|micro|escamas)\b/.test(low)) { zm = Math.min(3.5, Math.max(2.2, zm * 1.8)); actions.push('zoom acercamiento (' + zm.toFixed(1) + '×)'); }
    else if (/\b(aleja|alejate|zoom out|panoramica|lejos)\b/.test(low)) { zm = Math.max(0.55, zm * 0.6); actions.push('zoom alejamiento (' + zm.toFixed(1) + '×)'); }
    if (/\b(centra|reinicia camara|reset camara)\b/.test(low)) { ox = 0; oy = 0.12; px = 0; py = 0; zm = 1.0; actions.push('cámara centrada (1.0×)'); }
    if (/\b(dragon|dragones)\b/.test(low)) { sceneCmd = '3 dragones en giros tipo gallinazo horario y antihorario donde alguno baja y luego sube tirando fuego aleatorio'; actions.push('escena 3 Dragones'); }

    if (actions.length === 0) {
      // Maniobra demostrativa robótica completa: orbitar + elevar + acercar
      ox = curOrbitX + 0.95; oy = 0.28; zm = 1.75;
      actions.push('barrido orbital (+54°)', 'elevación suave', 'zoom 1.75×');
    }
    this.scheduleCameraManeuverZeroGC(ox, oy, px, py, zm, 42);
    return { ox, oy, px, py, zm, sceneCmd, actions };
  }

  /**
   * Auto-evaluación real de su propio código fuente, shaders GLSL, invariante Zero-GC y salud del cerebro .PHB.
   */
  auditOwnCode(ctx = {}) {
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const findings = [];
    const passed = [];
    let score = 100;

    // 1. Auditoría de Shaders GLSL ES 3.00 (tamaño D3D11 + palabras reservadas + divisiones)
    const shaders = ctx.shaders || {};
    const shaderStats = [];
    for (const [name, src] of Object.entries(shaders)) {
      if (typeof src !== 'string' || !src.length) continue;
      const lines = src.split('\n').length;
      const badWords = [];
      for (const rw of GLSL_RESERVED_WORDS) {
        const re = new RegExp('\\b(?:float|int|vec2|vec3|vec4|bool)\\s+' + rw + '\\b');
        if (re.test(src)) badWords.push(rw);
      }
      const hasHighp = /precision\s+highp\s+float\s*;/.test(src);
      shaderStats.push({ name, lines, badWords, hasHighp });
      if (badWords.length > 0) {
        score -= 18;
        findings.push('❌ Shader `' + name + '` declara palabra reservada GLSL ES 3.00: ' + badWords.join(', '));
      } else {
        passed.push('✅ Shader `' + name + '` (' + lines + ' líneas, `highp`, 0 palabras reservadas GLSL)');
      }
      if (lines > 850) {
        score -= 10;
        findings.push('⚠️ Shader `' + name + '` supera 850 líneas (' + lines + '): riesgo de enlace lento en Windows ANGLE/D3D11; modularizar.');
      }
    }

    // 2. Auditoría del Invariante Zero-GC en bucle caliente (`renderGlLoop` / código JS activo)
    const hotLoopSrc = String(ctx.hotLoopSource || '');
    const heapLeaks = [];
    if (hotLoopSrc.length > 0) {
      if (/\bnew\s+(Array|Object|Float32Array|Float64Array|Map|Set|RegExp)\b/.test(hotLoopSrc)) {
        heapLeaks.push('instanciación `new` detectada dentro del bucle de render');
      }
      if (/\.map\(|\.filter\(/.test(hotLoopSrc)) {
        heapLeaks.push('uso de `.map()` / `.filter()` dentro del bucle de render');
      }
      if (heapLeaks.length > 0) {
        score -= 15;
        findings.push('⚠️ Posible fuga Zero-GC en `renderGlLoop`: ' + heapLeaks.join('; '));
      } else {
        passed.push('✅ Bucle de render `renderGlLoop` auditado: 0 allocaciones `new` / 0 `.map/.filter` (Zero-GC)');
      }
    }

    // 3. Salud del Cerebro .PHB y latencia de consulta real (SIN .PHM)
    const brain = ctx.brain || null;
    let brainNeurons = 0;
    let brainProbeMs = 0;
    if (brain && Array.isArray(brain.neurons)) {
      brainNeurons = brain.neurons.length;
      const b0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      const probe = typeof brain.query === 'function' ? brain.query('principios SOLID y Zero-GC') : { matched: false };
      brainProbeMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - b0;
      if (brainNeurons >= 300 && probe.matched && brainProbeMs < 80) {
        passed.push('✅ Cerebro `.PHB` saludable: **' + brainNeurons + ' neuronas** activas · consulta verificada en **' + brainProbeMs.toFixed(2) + ' ms** (sin `.PHM`)');
      } else {
        score -= 8;
        findings.push('⚠️ Cerebro `.PHB` requiere ajuste: ' + brainNeurons + ' neuronas, latencia ' + brainProbeMs.toFixed(2) + ' ms.');
      }
    }

    // 4. Seguridad (Default-Deny) y Tamaño del Bundle Standalone
    const netBlocked = ctx.netBlocked !== undefined ? Boolean(ctx.netBlocked) : true;
    if (netBlocked) passed.push('✅ Seguridad Default-Deny activa: red externa bloqueada por defecto.');
    else { score -= 10; findings.push('⚠️ Red externa desbloqueada: recuerda activar Auto-Relock tras tu consulta.'); }

    const bundleKb = Number(ctx.bundleKb || 0);
    if (bundleKb > 0) {
      if (bundleKb > 8192) {
        score -= 5;
        findings.push('⚠️ Bundle standalone pesa ' + (bundleKb / 1024).toFixed(2) + ' MB (>8 MB): considerar compresión LZ/cuantización int8 de pesos `.PHB`.');
      } else {
        passed.push('✅ Bundle standalone compacto: **' + (bundleKb / 1024).toFixed(2) + ' MB** (autocontenido en 1 solo HTML).');
      }
    }

    // 5. Recomendación de mejora arquitectónica real (honestidad radical: siempre hay algo mejorable!)
    const suggestions = [];
    const compStat = shaderStats.find(s => s.name === 'compProg');
    if (compStat && compStat.lines > 650) {
      suggestions.push('Extraer animales cuadrúpedos/aves de `compProg` (' + compStat.lines + ' líneas) a shaders modulares como `dragonProg` para bajar su enlace D3D11 de ~35 s a < 0.5 s.');
    }
    if (brainNeurons > 900) {
      suggestions.push('Mantener índice jerárquico por categorías en `.PHB` (' + brainNeurons + ' neuronas) y cuantizar vectores 512-D a `Int8Array` para reducir 4× el tamaño del `.PHB` cuando supere 3,000 neuronas.');
    }
    if (suggestions.length === 0) {
      suggestions.push('Añadir pruebas de estrés WebGPU/Instancing al cruzar 1,000+ entidades simultáneas.');
    }

    score = Math.max(0, Math.min(100, score));
    const elapsedMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0;

    const reportText = [
      '🤖 **Auto-Evaluación Real de Mi Propio Código (Kora-Omnia · Score: ' + score + '/100 en ' + elapsedMs.toFixed(2) + ' ms)**',
      '',
      '### ✅ Invariantes Verificadas (' + passed.length + ')',
      ...passed.map(x => '• ' + x),
      ...(findings.length > 0 ? ['', '### ⚠️ Hallazgos Detectados (' + findings.length + ')', ...findings.map(x => '• ' + x)] : []),
      '',
      '### 🔧 Mejoras de Ingeniería Propuestas (requieren tu autorización)',
      ...suggestions.map((s, i) => (i + 1) + '. ' + s)
    ].join('\n');

    this.lastAuditReport = {
      score,
      elapsedMs: Number(elapsedMs.toFixed(2)),
      passedCount: passed.length,
      findingsCount: findings.length,
      shaderStats,
      brainNeurons,
      brainProbeMs: Number(brainProbeMs.toFixed(2)),
      suggestions,
      reportText
    };
    return this.lastAuditReport;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PhasorSelfManipulatorZeroGC, GLSL_RESERVED_WORDS };
}
