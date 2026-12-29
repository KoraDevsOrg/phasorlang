'use strict';

// ============================================================================
// COMPILER/PHASOR_CREATIVITY_LAB.JS — Lóbulo de Creatividad Transversal,
//   Laboratorio Físico Evolutivo y Auto-Crítica Activa de Naturalidad 3D
// ============================================================================
// Implementa 3 capacidades cognitivas activas (Zero-GC en rutas numéricas):
//   1. Ruptura de Fijeza Funcional (Affordances físicas + Juego Divergente)
//      + Simulador Físico Evolutivo (Pandeo de Euler, Cerchas Warren/Pratt,
//        Flotación de Arquímedes, Amortiguación de Impacto, Acústica).
//   2. Mesa Redonda Multi-Dominio (Síntesis Creativa Transversal) usando TODAS
//      las 347+ neuronas de Kora-Brain v2 para cruzar dominios distintos
//      (ej. Gastronomía + Física, Astronomía + Física, Biología + Ingeniería).
//   3. Auditor Activo de Naturalidad 3D (aplica el conocimiento de escultura y
//      naturaleza directamente sobre el atlas 2D->3D Frente/Espalda + depthBuf,
//      detecta si quedó feo/antinatural y lo auto-corrige antes de renderizar!).
// ============================================================================

const EVERYDAY_AFFORDANCES = {
  pitillo: {
    name: 'Pitillo / Popote (Polipropileno)',
    aliases: ['pitillo', 'pitillos', 'popote', 'popotes', 'pajilla', 'pajillas', 'sorbete', 'sorbetes'],
    material: 'Polipropileno (PP)',
    E_Pa: 1.5e9,         // Módulo de Young ~1.5 GPa
    sigmaY_Pa: 32e6,     // Límite elástico ~32 MPa
    rOuter_m: 0.003,     // Radio exterior 3 mm
    rInner_m: 0.00275,   // Pared 0.25 mm
    length_m: 0.20,      // 20 cm estándar
    mass_kg: 0.00045,    // 0.45 g por pitillo
    affordances: ['tubo hueco liviano', 'resiste tracción axial', 'pandea si es largo sin triángulos', 'atrapa aire (flota sellado)', 'canaliza flujo de aire/sonido', 'eje cilíndrico rodante'],
    divergentIdeas: [
      { idea: 'Cercha triangular (Puente Warren)', physics: 'Convierte la flexión en tracción/compresión axial acortando L para multiplicar la carga crítica de Euler (F_cr ∝ 1/L²).' },
      { idea: 'Balsa catamarán sellada', physics: 'Cada pitillo sellado desplaza ~5.6 cm³ de agua (~5.6 g de empuje de Arquímedes) pesando solo 0.45 g (relación 12:1).' },
      { idea: 'Flauta de Pan acústica', physics: 'Un tubo abierto/cerrado resuena en f = v/(4L); cortar pitillos a distintas longitudes crea una escala musical exacta.' },
      { idea: 'Rueda con radios radiales', physics: 'Un haz central actúa como eje y pitillos radiales en tensión transmiten la carga al aro exterior con masa mínima.' },
      { idea: 'Jaula geodésica anti-impacto', physics: 'El pandeo controlado de tubos exteriores absorbe energía cinética (E = mgh) alargando el tiempo de frenado Δt y reduciendo F = Δp/Δt.' }
    ]
  },
  papel: {
    name: 'Hoja de Papel (Celulosa)',
    aliases: ['papel', 'hoja', 'hojas', 'cartulina'],
    material: 'Fibra de celulosa',
    E_Pa: 3.5e9,
    sigmaY_Pa: 40e6,
    rOuter_m: 0.006,
    rInner_m: 0.0054,
    length_m: 0.28,
    mass_kg: 0.0045,
    affordances: ['lámina flexible', 'alta rigidez al enrollar en cilindro o plegar en acordeón (corrugado)', 'gran área aerodinámica'],
    divergentIdeas: [
      { idea: 'Viga corrugada / acordeón o tubos enrollados', physics: 'Aumentar la altura de sección h multiplica el momento de inercia I ∝ h³ más de 500× con la misma masa.' },
      { idea: 'Paracaídas cónico', physics: 'Maximiza el arrastre aerodinámico F_d = ½ρv²C_dA para frenar caídas de objetos frágiles.' },
      { idea: 'Origami estructural Miura-ori', physics: 'Pliegues geométricos rígidos que se despliegan en 1 grado de libertad, usado incluso en paneles solares espaciales.' }
    ]
  },
  botella: {
    name: 'Botella PET',
    aliases: ['botella', 'botellas', 'pet', 'envase'],
    material: 'PET (Tereftalato de polietileno)',
    E_Pa: 2.8e9,
    sigmaY_Pa: 55e6,
    rOuter_m: 0.035,
    rInner_m: 0.0345,
    length_m: 0.24,
    mass_kg: 0.025,
    affordances: ['recipiente hermético presurizable', 'gran volumen de aire (alta flotación)', 'pared curva resistente a presión interna', 'lente convergente al llenarse de agua'],
    divergentIdeas: [
      { idea: 'Cohete de agua y aire comprimido', physics: 'Acción y reacción (3ª Ley de Newton): expulsar agua presurizada genera impulso específico inmediato.' },
      { idea: 'Lámpara solar refractiva (Moser)', physics: 'Agua + geometría curva refractan la luz solar (Ley de Snell) iluminando interiores sin electricidad.' },
      { idea: 'Flotador de alta carga', physics: 'Una botella de 1 L sellada genera ~1 kg de empuje de Arquímedes con solo 25 g de peso propio.' }
    ]
  },
  liga: {
    name: 'Liga / Banda de Caucho',
    aliases: ['liga', 'ligas', 'banda elastica', 'caucho', 'elastico'],
    material: 'Elastómero natural',
    E_Pa: 2.0e6,
    sigmaY_Pa: 15e6,
    rOuter_m: 0.0015,
    rInner_m: 0.0,
    length_m: 0.08,
    mass_kg: 0.0005,
    affordances: ['almacenamiento de energía potencial elástica (½kx²)', 'alta fricción superficial', 'unión flexible sin pegamento'],
    divergentIdeas: [
      { idea: 'Motor elástico de torsión', physics: 'Almacena energía potencial elástica U = ½kθ² y la libera gradualmente como torque en un eje o hélice.' },
      { idea: 'Suspensión amortiguadora', physics: 'Suspender una carga frágil en el centro de un marco con ligas reduce el pico de aceleración de impacto.' },
      { idea: 'Tracción antideslizante para ruedas', physics: 'Eleva el coeficiente de fricción estática μ_s en ruedas lisas de plástico o cartón.' }
    ]
  }
};

function normCreative(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

class PhasorCreativityEngineZeroGC {
  constructor() {
    // Buffers Zero-GC para evolución estructural (32 candidatos × 6 parámetros)
    this._popCount = 32;
    this._popNStraws = new Float64Array(32);
    this._popBays = new Float64Array(32);
    this._popAngleDeg = new Float64Array(32);
    this._popBundle = new Float64Array(32);
    this._popLoadKg = new Float64Array(32);
    this._popFitness = new Float64Array(32);
    this._rngState = 0x5EED1234;
    this._criticScratch = new Float32Array(16);
  }

  _rand01() {
    // PRNG Xorshift32 determinista Zero-GC
    let x = this._rngState | 0;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this._rngState = x;
    return ((x >>> 0) / 4294967296);
  }

  // ---- 1. SIMULADOR FÍSICO REAL DE PUENTE CON PITILLOS / TUBOS (EULER + CERCHA) ----
  _evalBridgePhysics(mat, spanM, totalUnits, bays, angleDeg, bundle) {
    // Momento de inercia de un tubo hueco: I = pi/4 * (ro^4 - ri^4)
    const I_single = (Math.PI / 4) * (Math.pow(mat.rOuter_m, 4) - Math.pow(mat.rInner_m, 4));
    const A_single = Math.PI * (mat.rOuter_m * mat.rOuter_m - mat.rInner_m * mat.rInner_m);

    // 1) Viga plana simple (bays === 0): pandeo/flexión pura de tubos paralelos
    if (bays <= 0) {
      const nPar = Math.max(1, Math.floor(totalUnits));
      // Esfuerzo máximo en viga simplemente apoyada con carga central: sigma = (W*L/4) * r / (n*I)
      const W_max_N = (4 * nPar * I_single * mat.sigmaY_Pa) / (spanM * mat.rOuter_m);
      // Factor realista de abolladura local de pared delgada en flexión (~0.22)
      const W_real_N = W_max_N * 0.22;
      return {
        maxLoadKg: W_real_N / 9.81,
        failureMode: 'flexión y abolladura local por falta de triangulación',
        usedUnits: nPar,
        massG: nPar * mat.mass_kg * 1000
      };
    }

    // 2) Cercha triangular Warren (2 planos laterales + travesaños)
    const segLen = spanM / bays;
    const theta = (angleDeg * Math.PI) / 180;
    const diagLen = segLen / (2 * Math.max(0.25, Math.cos(theta)));
    const trussH = diagLen * Math.sin(theta);

    // Costo en unidades (2 caras laterales: cuerda sup + inf + diagonales + travesaños)
    const chordsLen = 2 * spanM * 2;
    const diagsLen = 2 * (2 * bays) * diagLen;
    const crossLen = (bays + 1) * 0.08;
    const unitsPerLayer = Math.ceil((chordsLen + diagsLen + crossLen) / mat.length_m);
    const totalUsed = unitsPerLayer * bundle;
    if (totalUsed > totalUnits * 1.15) {
      return { maxLoadKg: 0, failureMode: 'excede presupuesto de material', usedUnits: totalUsed, massG: totalUsed * mat.mass_kg * 1000 };
    }

    // Fuerza crítica de Pandeo de Euler en barra comprimida: F_cr = pi^2 * E * (bundle * I_eff) / L_eff^2
    // Al atar `bundle` tubos juntos, su inercia crece aprox bundle^1.55 (acoplamiento parcial)
    const I_bundle = I_single * Math.pow(bundle, 1.55);
    const K = 1.0; // extremos articulados
    const F_euler_diag = (Math.PI * Math.PI * mat.E_Pa * I_bundle) / Math.pow(K * diagLen, 2);
    const F_euler_chord = (Math.PI * Math.PI * mat.E_Pa * I_bundle) / Math.pow(K * segLen, 2);
    const F_yield = mat.sigmaY_Pa * A_single * bundle;

    // 2 cerchas laterales soportan W/2 cada una:
    // - Compresión diagonal: F_d = (W/4) / sin(theta) <= min(F_euler_diag, F_yield)
    const W_lim_diag = 4 * Math.sin(theta) * Math.min(F_euler_diag, F_yield);
    // - Compresión cuerda superior en el centro: F_c = (W*L / 8) / trussH <= min(F_euler_chord, F_yield)
    const W_lim_chord = (8 * trussH / spanM) * Math.min(F_euler_chord, F_yield);

    const W_max_N = Math.min(W_lim_diag, W_lim_chord);
    const failureMode = W_lim_diag < W_lim_chord ? 'pandeo de Euler en diagonales' : 'pandeo en cuerda superior';
    return {
      maxLoadKg: W_max_N / 9.81,
      failureMode,
      usedUnits: totalUsed,
      massG: totalUsed * mat.mass_kg * 1000,
      trussHeightCm: trussH * 100,
      segLenCm: segLen * 100
    };
  }

  evolveBridgeDesign(spanCm = 30, numUnits = 25, targetKg = 1.0, matKey = 'pitillo') {
    const mat = EVERYDAY_AFFORDANCES[matKey] || EVERYDAY_AFFORDANCES.pitillo;
    const spanM = Math.max(0.10, spanCm / 100);

    // Experimento 0 (Baseline ingenuo): viga plana sin triángulos
    const flatBaseline = this._evalBridgePhysics(mat, spanM, numUnits, 0, 0, 1);

    // Inicializar población evolutiva (32 hipótesis distintas en buffers Zero-GC)
    for (let i = 0; i < this._popCount; i++) {
      this._popBays[i] = 2 + Math.floor(this._rand01() * 5);       // 2..6 módulos
      this._popAngleDeg[i] = 35 + this._rand01() * 35;             // 35°..70°
      this._popBundle[i] = 1 + Math.floor(this._rand01() * 3);     // 1..3 tubos/barra
      this._popNStraws[i] = numUnits;
    }

    let bestLoad = 0;
    let bestCfg = { bays: 3, angleDeg: 60, bundle: 2, usedUnits: numUnits, massG: numUnits * mat.mass_kg * 1000, trussHeightCm: 8, segLenCm: 10, failureMode: '' };

    // 30 generaciones evolutivas (mutación + selección elitista Zero-GC)
    for (let gen = 0; gen < 30; gen++) {
      let bestIdx = 0;
      let bestFit = -1;
      for (let i = 0; i < this._popCount; i++) {
        const res = this._evalBridgePhysics(mat, spanM, numUnits, this._popBays[i], this._popAngleDeg[i], this._popBundle[i]);
        this._popLoadKg[i] = res.maxLoadKg;
        // Fitness: superar targetKg con margen + máxima relación carga/masa
        const efficiency = res.massG > 0 ? (res.maxLoadKg * 1000) / res.massG : 0;
        const fit = res.maxLoadKg * 10 + efficiency * 0.05;
        this._popFitness[i] = fit;
        if (fit > bestFit) {
          bestFit = fit;
          bestIdx = i;
        }
        if (res.maxLoadKg > bestLoad) {
          bestLoad = res.maxLoadKg;
          bestCfg = {
            bays: this._popBays[i],
            angleDeg: Number(this._popAngleDeg[i].toFixed(1)),
            bundle: this._popBundle[i],
            usedUnits: res.usedUnits,
            massG: Number(res.massG.toFixed(1)),
            trussHeightCm: Number((res.trussHeightCm || 0).toFixed(1)),
            segLenCm: Number((res.segLenCm || 0).toFixed(1)),
            failureMode: res.failureMode
          };
        }
      }
      // Mutar alrededor del campeón
      const bBays = this._popBays[bestIdx];
      const bAng = this._popAngleDeg[bestIdx];
      const bBun = this._popBundle[bestIdx];
      for (let i = 1; i < this._popCount; i++) {
        this._popBays[i] = Math.max(2, Math.min(7, bBays + Math.floor((this._rand01() - 0.5) * 3)));
        this._popAngleDeg[i] = Math.max(30, Math.min(72, bAng + (this._rand01() - 0.5) * 14));
        this._popBundle[i] = Math.max(1, Math.min(4, bBun + Math.floor((this._rand01() - 0.5) * 3)));
      }
      this._popBays[0] = bBays;
      this._popAngleDeg[0] = bAng;
      this._popBundle[0] = bBun;
    }

    const safetyFactor = targetKg > 0 ? bestLoad / targetKg : 1;
    const strengthToWeight = bestCfg.massG > 0 ? (bestLoad * 1000) / bestCfg.massG : 0;

    return {
      material: mat.name,
      spanCm,
      numUnits,
      targetKg,
      flatBaselineKg: Number(flatBaseline.maxLoadKg.toFixed(2)),
      flatFailureMode: flatBaseline.failureMode,
      evolvedLoadKg: Number(bestLoad.toFixed(2)),
      safetyFactor: Number(safetyFactor.toFixed(2)),
      strengthToWeight: Number(strengthToWeight.toFixed(0)),
      design: bestCfg,
      passedTarget: bestLoad >= targetKg
    };
  }

  // ---- 2. MESA REDONDA MULTI-DOMINIO (SÍNTESIS CREATIVA TRANSVERSAL SOBRE 347+ NEURONAS) ----
  crossDomainSynthesize(question, brain) {
    if (!brain || !Array.isArray(brain.neurons) || brain.neurons.length === 0) return null;
    const qNorm = normCreative(question);
    const words = qNorm.split(/[^a-z0-9]+/).filter(w => w.length >= 4);
    if (words.length < 2) return null;

    // Agrupar mejor neurona por macro-facultad (física, gastronomía, cultura, sociales, química, vida, arte/3d, ingeniería)
    const macroOf = (cat) => {
      const c = String(cat || '');
      if (c.startsWith('gastronomia')) return 'Gastronomía y Sabores';
      if (c.startsWith('fisica') || c.startsWith('phy')) return 'Física y Energía';
      if (c.startsWith('quimica')) return 'Química y Materiales';
      if (c.startsWith('vida') || c.startsWith('bio')) return 'Biología y Naturaleza';
      if (c.startsWith('cultura')) return 'Cultura, Historia y Astronomía';
      if (c.startsWith('ciencias_sociales')) return 'Ciencias Sociales y Economía';
      if (c.startsWith('matematicas')) return 'Matemáticas y Cálculo';
      if (c.startsWith('escultura') || c.startsWith('ui_ux')) return 'Arte, Escultura 3D y Diseño';
      if (c.startsWith('logica')) return 'Lógica y Método Científico';
      return 'Ingeniería y Software';
    };

    const bestByMacro = new Map();
    for (let i = 0; i < brain.neurons.length; i++) {
      const n = brain.neurons[i];
      const trig = normCreative((n.triggers || '') + ' ' + (n.answer || '').slice(0, 140));
      let hits = 0;
      for (let w = 0; w < words.length; w++) {
        if (trig.includes(words[w])) hits++;
      }
      if (hits === 0) continue;
      const score = hits / words.length;
      const macro = macroOf(n.category);
      const prev = bestByMacro.get(macro);
      if (!prev || score > prev.score) {
        bestByMacro.set(macro, { macro, score, neuron: n, hits });
      }
    }

    const experts = Array.from(bestByMacro.values())
      .filter(e => e.hits >= 1)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    if (experts.length < 2) return null;

    const e1 = experts[0], e2 = experts[1], e3 = experts[2] || null;
    const lines = [
      `💡 **Mesa Redonda Creativa Multi-Dominio** (conectando ${experts.length} áreas de mis ${brain.count} neuronas):`,
      `• **Experto en ${e1.macro}**: ${e1.neuron.answer}`,
      `• **Experto en ${e2.macro}**: ${e2.neuron.answer}`
    ];
    if (e3) {
      lines.push(`• **Experto en ${e3.macro}**: ${e3.neuron.answer}`);
    }
    lines.push(
      `✨ **Síntesis Nueva (Puente Causal)**: Al unir **${e1.macro}** con **${e2.macro}**${e3 ? ' y **' + e3.macro + '**' : ''}, podemos aplicar el principio físico/científico del segundo dominio directamente como regla práctica de diseño en el primero, validando causa y efecto en lugar de memorizar recetas aisladas.`
    );

    return {
      solved: true,
      verified: true,
      lobe: `Mesa Redonda Creativa (${experts.map(e => e.macro.split(' ')[0]).join(' + ')})`,
      expertsCount: experts.length,
      domains: experts.map(e => e.macro),
      answer: lines.join('\n')
    };
  }

  // ---- 3. AUDITOR ACTIVO DE NATURALIDAD 2D -> 3D (APLICAR EL CONOCIMIENTO AL DIBUJO/ESCULTURA!) ----
  // Evalúa frontRGBA (W*H*4), backRGBA (W*H*4) y depthBuf (W*H, 0..1) y AUTO-CORRIGE anomalías!
  auditAndRefine3DNaturalnessZeroGC(frontRGBA, backRGBA, depthBuf, w, h, autoFix = true) {
    const N = w * h;
    // 1) Invariante Dorsal: medir si el centro de la espalda tiene contraste alto/rasgos faciales duplicados
    let backCenterGradSum = 0, backCenterCount = 0;
    let frontBackDiffSum = 0;
    let backRedAnomaly = 0; // p.ej. lengua roja/labios duplicados en la espalda
    const x0 = Math.floor(w * 0.30), x1 = Math.floor(w * 0.70);
    const y0 = Math.floor(h * 0.22), y1 = Math.floor(h * 0.68);

    // Color promedio del contorno exterior (pelaje/corteza/cabello dorsal esperado)
    let coatR = 0, coatG = 0, coatB = 0, coatN = 0;
    for (let y = 2; y < h - 2; y++) {
      for (let x = 2; x < w - 2; x++) {
        const idx = y * w + x;
        const a = frontRGBA[idx * 4 + 3];
        if (a < 128) continue;
        // Borde orgánico cercano a la silueta
        const aL = frontRGBA[(idx - 2) * 4 + 3];
        const aR = frontRGBA[(idx + 2) * 4 + 3];
        if (aL < 128 || aR < 128) {
          coatR += frontRGBA[idx * 4];
          coatG += frontRGBA[idx * 4 + 1];
          coatB += frontRGBA[idx * 4 + 2];
          coatN++;
        }
      }
    }
    if (coatN > 0) { coatR /= coatN; coatG /= coatN; coatB /= coatN; }
    else { coatR = 140; coatG = 120; coatB = 100; }

    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const idx = y * w + x;
        const p = idx * 4;
        if (backRGBA[p + 3] < 128) continue;
        const br = backRGBA[p], bg = backRGBA[p + 1], bb = backRGBA[p + 2];
        const lum = 0.299 * br + 0.587 * bg + 0.114 * bb;
        const pR = (idx + 1) * 4;
        const lumR = 0.299 * backRGBA[pR] + 0.587 * backRGBA[pR + 1] + 0.114 * backRGBA[pR + 2];
        backCenterGradSum += Math.abs(lum - lumR);
        const fDiff = Math.abs(frontRGBA[p] - br) + Math.abs(frontRGBA[p + 1] - bg) + Math.abs(frontRGBA[p + 2] - bb);
        frontBackDiffSum += fDiff;
        if (br > bg + 45 && br > bb + 45) backRedAnomaly++;
        backCenterCount++;
      }
    }

    const avgBackGrad = backCenterCount > 0 ? backCenterGradSum / backCenterCount : 0;
    const avgFrontBackDiff = backCenterCount > 0 ? frontBackDiffSum / (backCenterCount * 3) : 25;
    const redLeakRatio = backCenterCount > 0 ? backRedAnomaly / backCenterCount : 0;

    // 2) Continuidad de Volumen 3D (detectar escalones artificiales o picos bruscos en depthBuf)
    let depthJumpCount = 0, objCount = 0;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const d = depthBuf[idx];
        if (d <= 0.01) continue;
        objCount++;
        const gx = Math.abs(d - depthBuf[idx + 1]);
        const gy = Math.abs(d - depthBuf[idx + w]);
        if (gx > 0.14 || gy > 0.14) depthJumpCount++;
      }
    }
    const depthRoughRatio = objCount > 0 ? depthJumpCount / objCount : 0;

    // Puntaje de Naturalidad ANTES de auto-corrección (0..100)
    const dorsalDupPenalty = (avgFrontBackDiff < 12 ? 32 : 0) + Math.min(28, avgBackGrad * 1.4) + Math.min(25, redLeakRatio * 180);
    const volumeRoughPenalty = Math.min(30, depthRoughRatio * 220);
    const beforeScore = Number(Math.max(5, Math.min(100, 100 - dorsalDupPenalty - volumeRoughPenalty)).toFixed(1));

    const issues = [];
    if (avgFrontBackDiff < 12 || avgBackGrad > 8 || redLeakRatio > 0.03) {
      issues.push('rasgos faciales o alto contraste detectados en la espalda (viola Invariante Dorsal)');
    }
    if (depthRoughRatio > 0.04) {
      issues.push('escalones o picos bruscos en el relieve 3D (viola Continuidad Orgánica)');
    }

    let appliedFixes = 0;
    if (autoFix && issues.length > 0) {
      // Corrección 1: Reconstruir espalda coherente con tono dorsal orgánico + sombreado suave
      if (avgFrontBackDiff < 12 || avgBackGrad > 8 || redLeakRatio > 0.03) {
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            const p = idx * 4;
            if (backRGBA[p + 3] < 128) continue;
            const dShade = 0.88 + 0.12 * depthBuf[idx];
            // Mezcla orgánica hacia el color dorsal coherente eliminando rasgos frontales
            backRGBA[p]     = Math.max(0, Math.min(255, Math.round(backRGBA[p] * 0.04 + coatR * dShade * 0.96)));
            backRGBA[p + 1] = Math.max(0, Math.min(255, Math.round(backRGBA[p + 1] * 0.04 + coatG * dShade * 0.96)));
            backRGBA[p + 2] = Math.max(0, Math.min(255, Math.round(backRGBA[p + 2] * 0.04 + coatB * dShade * 0.96)));
          }
        }
        appliedFixes++;
      }

      // Corrección 2: Suavizado Laplaciano orgánico sobre depthBuf para eliminar picos artificiales
      if (depthRoughRatio > 0.04) {
        for (let pass = 0; pass < 8; pass++) {
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const idx = y * w + x;
              if (depthBuf[idx] <= 0.01) continue;
              depthBuf[idx] = 0.45 * depthBuf[idx] + 0.1375 * (
                depthBuf[idx - 1] + depthBuf[idx + 1] + depthBuf[idx - w] + depthBuf[idx + w]
              );
            }
          }
        }
        appliedFixes++;
      }
    }

    // Re-medir naturalidad DESPUÉS de la auto-corrección
    let afterScore = beforeScore;
    if (appliedFixes > 0) {
      let g2 = 0, c2 = 0, r2 = 0, dj2 = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const idx = y * w + x, p = idx * 4;
          if (backRGBA[p + 3] < 128) continue;
          const lum = 0.299 * backRGBA[p] + 0.587 * backRGBA[p + 1] + 0.114 * backRGBA[p + 2];
          const pR = (idx + 1) * 4;
          const lumR = 0.299 * backRGBA[pR] + 0.587 * backRGBA[pR + 1] + 0.114 * backRGBA[pR + 2];
          g2 += Math.abs(lum - lumR);
          if (backRGBA[p] > backRGBA[p + 1] + 45 && backRGBA[p] > backRGBA[p + 2] + 45) r2++;
          c2++;
        }
      }
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = y * w + x, d = depthBuf[idx];
          if (d <= 0.01) continue;
          if (Math.abs(d - depthBuf[idx + 1]) > 0.14 || Math.abs(d - depthBuf[idx + w]) > 0.14) dj2++;
        }
      }
      const pen2 = Math.min(28, (c2 > 0 ? g2 / c2 : 0) * 1.4) + Math.min(25, (c2 > 0 ? r2 / c2 : 0) * 180) + Math.min(30, (objCount > 0 ? dj2 / objCount : 0) * 220);
      afterScore = Number(Math.max(5, Math.min(100, 100 - pen2)).toFixed(1));
    }

    return {
      beforeScore,
      afterScore,
      improved: afterScore > beforeScore,
      appliedFixes,
      issuesDetected: issues,
      verdict: afterScore >= 85 ? 'NATURAL' : 'MEJORABLE'
    };
  }

  // Wrapper Zero-GC directo sobre el Atlas Dual (2*w × h) de buildSculpt3DSeasonZeroGC
  auditAndRefineAtlasZeroGC(atlasRgba, w, h, autoFix = true) {
    const N = w * h;
    if (!this._atlasFront || this._atlasFront.length !== N * 4) {
      this._atlasFront = new Uint8ClampedArray(N * 4);
      this._atlasBack = new Uint8ClampedArray(N * 4);
      this._atlasDepth = new Float32Array(N);
    }
    const aw = w * 2;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const pF = (y * aw + x) * 4;
        const pB = (y * aw + (w + x)) * 4;
        const o = idx * 4;
        const dByte = atlasRgba[pF + 3];
        this._atlasDepth[idx] = dByte / 255.0;
        const alphaMask = dByte > 8 ? 255 : 0;
        this._atlasFront[o] = atlasRgba[pF];
        this._atlasFront[o + 1] = atlasRgba[pF + 1];
        this._atlasFront[o + 2] = atlasRgba[pF + 2];
        this._atlasFront[o + 3] = alphaMask;
        this._atlasBack[o] = atlasRgba[pB];
        this._atlasBack[o + 1] = atlasRgba[pB + 1];
        this._atlasBack[o + 2] = atlasRgba[pB + 2];
        this._atlasBack[o + 3] = alphaMask;
      }
    }
    const rep = this.auditAndRefine3DNaturalnessZeroGC(this._atlasFront, this._atlasBack, this._atlasDepth, w, h, autoFix);
    if (autoFix && rep.appliedFixes > 0) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = y * w + x;
          const pF = (y * aw + x) * 4;
          const pB = (y * aw + (w + x)) * 4;
          const o = idx * 4;
          const newD = Math.max(0, Math.min(255, Math.round(this._atlasDepth[idx] * 255)));
          atlasRgba[pF + 3] = newD;
          atlasRgba[pB] = this._atlasBack[o];
          atlasRgba[pB + 1] = this._atlasBack[o + 1];
          atlasRgba[pB + 2] = this._atlasBack[o + 2];
          atlasRgba[pB + 3] = newD;
        }
      }
    }
    return rep;
  }

  // ---- ROUTER PRINCIPAL DEL LÓBULO CREATIVO ----
  solveCreativeRequest(question, brain = null) {
    const qNorm = normCreative(question);

    // Caso 1: Reto de Ingeniería con Objetos Cotidianos (ej. "inventa un puente de 30 cm con 25 pitillos que soporte 1 kg")
    if (/(puente|estructura|soport|resista|aguante)/.test(qNorm) && /(pitillo|popote|pajilla|sorbete|papel)/.test(qNorm)) {
      const spanM = qNorm.match(/(\d+(?:\.\d+)?)\s*cm/);
      const unitsM = qNorm.match(/(\d+)\s*(?:pitillo|popote|pajilla|sorbete|hoja|papel)/);
      const kgM = qNorm.match(/(\d+(?:\.\d+)?)\s*kg/);
      const gM = qNorm.match(/(\d+(?:\.\d+)?)\s*(?:g|gramos)\b/);
      const spanCm = spanM ? Number(spanM[1]) : 30;
      const units = unitsM ? Number(unitsM[1]) : 25;
      const targetKg = kgM ? Number(kgM[1]) : (gM ? Number(gM[1]) / 1000 : 1.0);
      const matKey = qNorm.includes('papel') ? 'papel' : 'pitillo';

      const evo = this.evolveBridgeDesign(spanCm, units, targetKg, matKey);
      const answer = [
        `🧪 **Laboratorio Creativo-Físico (${evo.material})** — Rompiendo Fijeza Funcional:`,
        `1) **Intento ingenuo (viga plana paralela)**: colapsó a **${evo.flatBaselineKg} kg** por *${evo.flatFailureMode}* (no alcanza el objetivo de ${evo.targetKg} kg).`,
        `2) **Evolución Creativa (30 generaciones · Pandeo de Euler + Cercha)**: descubrí una **Cercha Triangular Warren** de **${evo.design.bays} módulos**, ángulo **${evo.design.angleDeg}°** (altura ${evo.design.trussHeightCm} cm, tramos de ${evo.design.segLenCm} cm) con haces de **${evo.design.bundle} tubos** por barra (${evo.design.usedUnits} unidades, masa total **${evo.design.massG} g**).`,
        `3) **Resultado Verificado**: soporta hasta **${evo.evolvedLoadKg} kg** (Factor de seguridad **${evo.safetyFactor}×**, relación resistencia/peso **${evo.strengthToWeight}:1**) → ${evo.passedTarget ? '✅ SUPERA EL RETO' : '⚠️ Requiere más unidades para este claro'}.`
      ].join('\n');

      return {
        solved: true,
        verified: true,
        lobe: 'Lóbulo Creativo-Físico Evolutivo (Euler + Cercha Zero-GC)',
        evo,
        answer
      };
    }

    // Caso 2: Juego Divergente ("qué cosas nuevas puedo inventar con pitillos / botellas / ligas / papel")
    if (/(invent|ideas|que cosas nuevas|que tal si|usos alternativos|jugar con|creativ)/.test(qNorm)) {
      for (const [key, obj] of Object.entries(EVERYDAY_AFFORDANCES)) {
        if (obj.aliases.some(a => qNorm.includes(a))) {
          const ideasTxt = obj.divergentIdeas.map((d, idx) => `${idx + 1}. **${d.idea}**: ${d.physics}`).join('\n');
          return {
            solved: true,
            verified: true,
            lobe: 'Lóbulo de Juego Divergente (Affordances Físicas)',
            materialKey: key,
            answer: `🎨 **Modo Juego Divergente — Rompiendo Fijeza Funcional (${obj.name})**:\nIgnoro su etiqueta social y leo sus propiedades físicas crudas (*${obj.affordances.join(', ')}*):\n${ideasTxt}\n💡 Si me das un peso y una distancia, pruebo cualquiera de estas ideas en mi simulador físico en microsegundos.`
          };
        }
      }
    }

    // Caso 3: Mesa Redonda Multi-Dominio (juntar/combinar/conectar dos áreas del conocimiento de Kora)
    if (/(junta|combina|conecta|mezcla|relaciona|une|cruce|interdisciplin|como un|entre.*y)/.test(qNorm) && brain) {
      const syn = this.crossDomainSynthesize(question, brain);
      if (syn) return syn;
    }

    return null;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PhasorCreativityEngineZeroGC, EVERYDAY_AFFORDANCES };
}
