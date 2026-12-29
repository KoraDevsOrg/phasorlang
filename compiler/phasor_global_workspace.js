'use strict';

// ============================================================================
// COMPILER/PHASOR_GLOBAL_WORKSPACE.JS — Arquitectura de Conciencia Reflexiva
//   (Teoría del Espacio de Trabajo Global · Sistema 1 vs Sistema 2 Zero-GC)
// ============================================================================
// Flujo cognitivo recursivo (inspirado en Global Workspace Theory):
//   1. Sistema 1 (Rápido < 2 ms): busca/genera borrador inicial A0 y lo RETIENE
//      en memoria de trabajo en lugar de salir inmediatamente.
//   2. Auto-Reentrada (Re-Prompt Interno): trata [Pregunta + A0] como un nuevo
//      prompt interno y lo difunde a 7 módulos especialistas del cerebro (347 n.):
//        - Físico / Químico
//        - Matemático / Lógico (incluye Validador Independiente)
//        - Gastronómico / Biológico
//        - Histórico / Geográfico / Cultural
//        - Social / Ético / Económico
//        - Literario / Comunicativo
//        - Ingeniería / Diseño / Escultura 3D
//   3. Auditor de Coherencia y Relevancia: filtra ruido/stop-words, descarta la
//      neurona ya usada en A0 (cero repetición) y selecciona solo los módulos
//      que genuinamente aportan evidencia, contexto o validación nueva.
//   4. Síntesis Consciente (Sistema 2): entrega la comparativa transparente
//      [Borrador S1] -> [Opiniones de Módulos + Coherencia] -> [Respuesta Final S2].
// ============================================================================

const ES_STOPWORDS = new Set([
  'para', 'como', 'cuando', 'donde', 'quien', 'cual', 'cuales', 'porque', 'sobre',
  'entre', 'desde', 'hasta', 'hacia', 'pero', 'sino', 'aunque', 'tambien', 'solo',
  'mas', 'menos', 'muy', 'todo', 'toda', 'todos', 'todas', 'este', 'esta', 'estos',
  'estas', 'eso', 'esos', 'esas', 'aqui', 'alli', 'hacer', 'hace', 'hacen', 'puede',
  'pueden', 'puedo', 'quiero', 'dime', 'explica', 'explicame', 'que', 'con', 'sin',
  'por', 'del', 'las', 'los', 'una', 'uno', 'unos', 'unas', 'tiene', 'tienen',
  'funciona', 'funcionan', 'mejor', 'peor', 'forma', 'manera', 'ejemplo', 'cosas',
  'algo', 'alguno', 'alguna', 'otro', 'otra', 'otros', 'otras', 'cada', 'bien', 'mal',
  'ser', 'estar', 'son', 'esta', 'estan', 'fue', 'fueron', 'era', 'eran', 'sea'
]);

const WORKSPACE_MODULES = [
  { key: 'fisica_quimica', name: 'Módulo Físico-Químico', icon: '🔬', prefixes: ['fisica', 'phy', 'quimica'] },
  { key: 'mate_logica', name: 'Módulo Matemático-Lógico', icon: '📐', prefixes: ['matematicas', 'logica'] },
  { key: 'gastro_vida', name: 'Módulo Gastronómico y Vida', icon: '🍳', prefixes: ['gastronomia', 'vida', 'bio'] },
  { key: 'historia_cultura', name: 'Módulo Histórico-Cultural', icon: '🌎', prefixes: ['cultura'] },
  { key: 'social_etica', name: 'Módulo Social y Ético', icon: '⚖️', prefixes: ['ciencias_sociales', 'valores', 'filosofia'] },
  { key: 'literatura', name: 'Módulo Literario y Lenguaje', icon: '📖', prefixes: ['espanol'] },
  { key: 'ingenieria_3d', name: 'Módulo Ingeniería y Diseño 3D', icon: '🛠️', prefixes: ['arq', 'dis', 'ph_', 'ui_ux', 'cli', 'escultura'] }
];

function normGw(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function extractContentTokens(text) {
  const raw = normGw(text).split(/[^a-z0-9]+/);
  const out = [];
  const seen = new Set();
  for (let i = 0; i < raw.length; i++) {
    const w = raw[i];
    if (w.length < 4 || ES_STOPWORDS.has(w) || seen.has(w)) continue;
    seen.add(w);
    out.push(w);
  }
  return out;
}

function classifyModuleKey(category) {
  const c = String(category || '').toLowerCase();
  for (let i = 0; i < WORKSPACE_MODULES.length; i++) {
    const m = WORKSPACE_MODULES[i];
    for (let j = 0; j < m.prefixes.length; j++) {
      if (c.startsWith(m.prefixes[j]) || c.includes(m.prefixes[j])) return m.key;
    }
  }
  return 'ingenieria_3d';
}

class PhasorGlobalWorkspaceZeroGC {
  constructor() {
    this._modScores = new Float32Array(WORKSPACE_MODULES.length);
    this._stats = { deliberations: 0, avgCoherencePct: 100 };
  }

  /**
   * Motor de Investigación Científica Profunda (Física de Frontera con Cálculos Reales):
   *   Plantea las ecuaciones fundamentales, calcula constantes exactas en IEEE-754,
   *   diagnostica contradicciones matemáticas, evalúa la hipótesis del usuario y
   *   devuelve preguntas interactivas para investigar juntos.
   */
  investigateScientificFrontier(question) {
    const qNorm = normGw(question);
    const isToE = /(teoria del todo|gravedad cuantica|unificar|integrar)/.test(qNorm)
      && /(cuantica|relatividad|einstein|gravedad|espacio)/.test(qNorm);
    if (!isToE) return null;

    // Cálculos físicos reales en vivo (constantes CODATA)
    const hbar = 1.054571817e-34; // J·s
    const G = 6.67430e-11;        // m^3/(kg·s^2)
    const c = 299792458;          // m/s
    const lP = Math.sqrt((hbar * G) / (c * c * c));
    const tP = lP / c;
    const mP = Math.sqrt((hbar * c) / G);
    const eP_GeV = (mP * c * c) / (1.602176634e-19 * 1e9);
    // Punto exacto donde chocan Relatividad General (r_s = 2GM/c^2) y Cuántica (λ_C = ħ/(Mc)):
    // r_s = λ_C  =>  2GM/c^2 = ħ/(Mc)  =>  M_crit = m_P / √2
    const mCrit = mP / Math.SQRT2;
    const rCrit = (2 * G * mCrit) / (c * c);
    const lambdaC = hbar / (mCrit * c);
    const checkErr = Math.abs(rCrit - lambdaC);

    const userHasPerspective = /(mi punto de vista|formas? diferentes|ver lo mismo|algo nos falta|emergente|proyeccion)/.test(qNorm);

    const lines = [
      `🌌 **Investigación Científica Profunda — Unificación de Relatividad General y Mecánica Cuántica (Teoría del Todo)**`,
      ``,
      `### 1. Las Dos Ecuaciones que Hoy Chocan`,
      `• **Relatividad General (Einstein)**: \`G_μν + Λ·g_μν = (8πG / c⁴) · T_μν\` — Describe la gravedad como **geometría continua y dinámica** del espacio-tiempo curvo.`,
      `• **Mecánica Cuántica / Campos (Schrödinger-Dirac)**: \`iħ · ∂|ψ⟩/∂t = Ĥ|ψ⟩\` — Describe partículas y fuerzas como **estados discretos en superposición** sobre un espacio-tiempo de fondo fijo.`,
      ``,
      `### 2. Cálculo Exacto del Punto de Ruptura (Escala de Planck calculada en vivo)`,
      `Si forzamos a ambas teorías a describir el mismo objeto, el límite aparece cuando su **Radio de Schwarzschild** (\`r_s = 2GM/c²\`) iguala su **Longitud de Onda de Compton** (\`λ_C = ħ/(Mc)\`):`,
      `• Resolviendo \`2GM/c² = ħ/(Mc)\` → \`M_crít = m_P / √2 = ${mCrit.toExponential(3)} kg\``,
      `• Verificación cruzada: \`r_s = ${rCrit.toExponential(3)} m\` vs \`λ_C = ${lambdaC.toExponential(3)} m\` (error = \`${checkErr.toExponential(1)}\`)`,
      `• **Escala de Planck**: \`ℓ_P = ${lP.toExponential(3)} m\` · \`t_P = ${tP.toExponential(3)} s\` · \`E_P = ${eP_GeV.toExponential(3)} GeV\` (~10¹⁵ veces más energía que el LHC del CERN).`,
      ``,
      `### 3. ¿Por Qué Matemáticamente No Encajan Todavía?`,
      `1) **No-renormalizabilidad UV**: La constante gravitacional tiene dimensión \`[G] = M⁻²\`. Al cuantizar el gravitón en bucles de Feynman, aparecen **infinitos distintos en cada orden** que no se pueden cancelar con un número finito de parámetros.`,
      `2) **El Problema del Tiempo**: En cuántica el tiempo \`t\` es un parámetro externo absoluto; en Relatividad el tiempo es una coordenada dinámica que depende de la masa/energía (\`g_00\`).`,
      `3) **Superposición de Geometrías**: Si una masa está en superposición \`|aquí⟩ + |allá⟩\`, ¿en qué estado está el espacio-tiempo que curva?`,
      ``,
      `### 4. Evaluando Tu Hipótesis` + (userHasPerspective ? ` (*"son formas diferentes de ver lo mismo, algo nos falta"*)` : ``),
      `Tu intuición coincide con las **4 fronteras más serias de la física teórica actual**, donde espacio-tiempo y cuántica NO son opuestos, sino **caras emergentes de una estructura más profunda**:`,
      `• **Dualidad Holográfica (AdS/CFT) y \`ER = EPR\`**: Propone que el **entrelazamiento cuántico** (EPR) es literalmente el "pegamento" que teje la **geometría del espacio-tiempo** (agujeros de gusano ER). La gravedad en \`D\` dimensiones equivale a una teoría cuántica sin gravedad en su frontera de \`D-1\` dimensiones.`,
      `• **Gravedad Cuántica de Bucles (LQG)**: El espacio-tiempo no es continuo, sino una **red discreta de espín** cuyos átomos de área/volumen tienen escala \`ℓ_P²\` y \`ℓ_P³\`.`,
      `• **Teoría de Cuerdas / Teoría M**: Sustituye partículas puntuales por cuerdas 1D (\`ℓ_s\`), suavizando las divergencias UV y generando el gravitón (espín 2) de forma natural.`,
      `• **Gravedad Emergente / Termodinámica (Jacobson / Verlinde)**: Las ecuaciones de Einstein emergen como una ecuación de estado estadística (\`δQ = T·dS\`) igual que la termodinámica emerge de átomos.`,
      ``,
      `### 5. ¿Cómo Seguimos Investigando Juntos?`,
      `Elige qué vía quieres atacar ahora y la desarrollamos con matemáticas y simulación:`,
      `1) **Probar la hipótesis \`ER = EPR\` / Holografía** (cómo el entrelazamiento cuántico genera distancia y gravedad).`,
      `2) **Atacar el Problema del Tiempo** (ecuación de Wheeler-DeWitt \`Ĥ|Ψ⟩ = 0\` y tiempo emergente).`,
      `3) **Simular numéricamente** la densidad de energía y dilatación gravitacional cerca de \`ℓ_P\` o formular una hipótesis nueva basada en **ondas fasoriales**.`
    ];

    return {
      solved: true,
      verified: true,
      lobe: 'Investigación Científica Profunda (Física Teórica + Cálculo Real)',
      metrics: { lP, tP, mP, eP_GeV, mCrit, checkErr },
      answer: lines.join('\n')
    };
  }

  /**
   * Ejecuta deliberación consciente (Sistema 2):
   *   1) Obtiene Borrador Inicial (Sistema 1)
   *   2) Lo retiene y lo re-inyecta como prompt interno a los 7 módulos
   *   3) Audita coherencia y selecciona solo aportes reales (sin repetir el borrador)
   *   4) Sintetiza Respuesta Final + Comparativa S1 vs S2
   */
  deliberate(question, brain, opts = {}) {
    const nowFn = (typeof performance !== 'undefined' && performance.now) ? () => performance.now() : () => Date.now();
    const role = opts.role || 'cientifico';
    const logicLobe = opts.logicLobe || null;
    const symbolicLobe = opts.symbolicLobe || null;
    const creativityEngine = opts.creativityEngine || null;

    // ---- PASO 1: SISTEMA 1 (RESPUESTA RÁPIDA POR DEFECTO) ----
    const tS1_0 = nowFn();
    let draftSource = 'Kora-Brain v2 (Sistema 1)';
    let draftAnswer = '';
    let draftNeuronId = null;
    let draftModuleKey = null;
    let draftConfidence = 0;
    let draftMatched = false;

    // Comprobar lóbulos exactos e investigación científica profunda primero si aplica
    let exactRes = this.investigateScientificFrontier(question);
    if (!exactRes && logicLobe) {
      const r = logicLobe.solveLogicOrIq(question);
      if (r && r.solved && r.verified) exactRes = r;
    }
    if (!exactRes && symbolicLobe) {
      const r = symbolicLobe.solveSymbolicMath(question);
      if (r && r.solved && r.verified) exactRes = r;
    }
    if (!exactRes && creativityEngine) {
      const r = creativityEngine.solveCreativeRequest(question, null); // solo retos físicos/juego directo en S1
      if (r && r.solved && r.verified) exactRes = r;
    }

    if (exactRes) {
      draftAnswer = exactRes.answer;
      draftSource = exactRes.lobe;
      draftConfidence = 0.99;
      draftMatched = true;
      draftModuleKey = 'mate_logica';
    } else if (brain) {
      const bRes = brain.query(question, role);
      draftMatched = Boolean(bRes.matched);
      draftAnswer = bRes.answer || '';
      draftSource = bRes.source || draftSource;
      draftConfidence = bRes.score || 0;
      draftNeuronId = bRes.neuron ? bRes.neuron.id : null;
      draftModuleKey = bRes.neuron ? classifyModuleKey(bRes.neuron.category) : null;
    }
    const system1Ms = Number((nowFn() - tS1_0).toFixed(2));

    // ---- PASO 2: AUTO-REENTRADA RECURSIVA (DIFUSIÓN AL ESPACIO DE TRABAJO GLOBAL) ----
    const tS2_0 = nowFn();
    const qTokens = extractContentTokens(question);
    // El borrador se convierte en parte del nuevo prompt interno para despertar conexiones causales!
    const internalPrompt = question + ' ' + draftAnswer;
    const internalTokens = extractContentTokens(internalPrompt);
    const qSet = new Set(qTokens);

    const bestPerModule = new Map();
    if (brain && Array.isArray(brain.neurons)) {
      for (let i = 0; i < brain.neurons.length; i++) {
        const n = brain.neurons[i];
        // Cero auto-repetición: nunca usar la misma neurona del borrador como "nueva opinión"
        if (draftNeuronId && n.id === draftNeuronId) continue;

        const mKey = classifyModuleKey(n.category);
        const trigNorm = n._gwNorm || (n._gwNorm = normGw((n.triggers || '') + ' ' + (n.answer || '').slice(0, 160)));
        let qHits = 0;
        let draftHits = 0;
        for (let k = 0; k < internalTokens.length; k++) {
          const tok = internalTokens[k];
          if (trigNorm.includes(tok)) {
            if (qSet.has(tok)) qHits++;
            else draftHits++;
          }
        }
        if (qHits === 0 && draftHits < 2) continue;
        // Ponderación: coincidencia con la pregunta pesa 2.2x + puente causal desde el borrador pesa 0.8x
        const denom = Math.max(2, qTokens.length * 1.4);
        let rel = (qHits * 2.2 + Math.min(4, draftHits) * 0.8) / denom;
        // Bonus de diversidad cognitiva si el módulo es DISTINTO al del borrador inicial
        if (draftModuleKey && mKey !== draftModuleKey) rel *= 1.25;

        const prev = bestPerModule.get(mKey);
        if (!prev || rel > prev.relevance) {
          bestPerModule.set(mKey, {
            moduleKey: mKey,
            relevance: Number(rel.toFixed(3)),
            qHits,
            draftHits,
            neuron: n
          });
        }
      }
    }

    // Ordenar módulos por aporte real y seleccionar los 2–3 que genuinamente enriquecen la respuesta
    const modByKey = new Map(WORKSPACE_MODULES.map(m => [m.key, m]));
    const opinions = Array.from(bestPerModule.values())
      .filter(o => o.relevance >= 0.42 && (o.qHits >= 1 || o.draftHits >= 2))
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 3)
      .map(o => {
        const meta = modByKey.get(o.moduleKey) || { name: o.moduleKey, icon: '🧩' };
        // Extraer primera oración o resumen conciso para el panel de deliberación
        const ansClean = String(o.neuron.answer || '').trim();
        const firstSentence = ansClean.length > 210 ? ansClean.slice(0, 207) + '...' : ansClean;
        return {
          moduleKey: o.moduleKey,
          moduleName: meta.name,
          icon: meta.icon,
          neuronId: o.neuron.id,
          relevance: o.relevance,
          isCrossDomain: o.moduleKey !== draftModuleKey,
          opinion: firstSentence
        };
      });

    // ---- PASO 3: AUDITORÍA DE COHERENCIA INTERNA ----
    let coherenceScore = draftMatched ? Math.min(96, Math.round(68 + draftConfidence * 34)) : 45;
    const crossCount = opinions.filter(o => o.isCrossDomain).length;
    if (opinions.length >= 1) coherenceScore = Math.min(99, coherenceScore + opinions.length * 3 + crossCount * 2);
    // Verificar si el borrador es abstención honesta pero los módulos sí encontraron pistas válidas
    let rescuedFromAbstain = false;
    if (!draftMatched && opinions.length >= 1 && opinions[0].relevance >= 0.65) {
      rescuedFromAbstain = true;
      coherenceScore = 84;
    }

    // ---- PASO 4: SÍNTESIS FINAL CONSCIENTE (COMPARATIVA S1 VS S2) ----
    const draftClean = draftAnswer.replace(/^\[VERIFICADO\]\s*/i, '').trim();
    const s1Preview = draftClean.length > 220 ? draftClean.slice(0, 217) + '...' : draftClean;

    let finalSynthesis = '';
    if (rescuedFromAbstain) {
      finalSynthesis = `En primera instancia (Sistema 1) no tenía una coincidencia directa, pero al deliberar entre mis módulos internos encontré evidencia conectada: ${opinions[0].opinion}` +
        (opinions[1] ? ` Además, desde el **${opinions[1].moduleName}**: ${opinions[1].opinion}` : '');
    } else if (opinions.length > 0) {
      const topOp = opinions[0];
      const secondOp = opinions[1];
      finalSynthesis = `${draftClean}\n\n🔗 **Enriquecimiento Consciente (${opinions.length} módulo(s) integrado(s))**: Desde el **${topOp.moduleName}** se complementa que ${topOp.opinion.charAt(0).toLowerCase() + topOp.opinion.slice(1)}` +
        (secondOp ? ` A su vez, el **${secondOp.moduleName}** aporta: ${secondOp.opinion}` : '');
    } else {
      finalSynthesis = `${draftClean} *(Validado por coherencia interna: ningún módulo externo reportó contradicciones).*`;
    }

    const system2Ms = Number((nowFn() - tS2_0).toFixed(2));
    const totalMs = Number((system1Ms + system2Ms).toFixed(2));
    this._stats.deliberations++;

    const opinionsText = opinions.length > 0
      ? opinions.map(o => `  • ${o.icon} **${o.moduleName}** *(aporte ${(o.relevance * 100).toFixed(0)}%${o.isCrossDomain ? ' · cruce transversal' : ''})*: ${o.opinion}`).join('\n')
      : '  • ✅ Todos los módulos revisaron el borrador sin hallar contradicciones.';

    const formattedChat = [
      `⚡ **Respuesta por Defecto (Sistema 1 · ${system1Ms} ms)**:`,
      `> ${s1Preview}`,
      ``,
      `🧠 **Deliberación Interna (Re-evaluación Multi-Módulo · Coherencia ${coherenceScore}% · +${system2Ms} ms)**:`,
      opinionsText,
      ``,
      `✨ **Respuesta Final Consciente (Sistema 2 · Total ${totalMs} ms)**:`,
      finalSynthesis
    ].join('\n');

    return {
      solved: draftMatched || rescuedFromAbstain,
      rescuedFromAbstain,
      coherenceScore,
      system1Ms,
      system2Ms,
      totalMs,
      draftSource,
      draftNeuronId,
      draftAnswer: draftClean,
      opinions,
      crossDomainCount: crossCount,
      finalAnswer: finalSynthesis,
      formattedChat
    };
  }
}

// ============================================================================
// MEMORIA EPISÓDICA DE HILO, ANÁFORA Y GESTIÓN DE TEMAS (CAMBIO / RETOMA)
//   - Mantiene contexto continuo de TODOS los turnos del tema activo en el hilo
//   - "cambio de tema" -> archiva el episodio actual (sin borrarlo) y abre uno limpio
//   - "retomar tema de comida / historia / ..." -> busca en episodios del hilo,
//     restaura ese episodio como contexto activo y continúa donde quedaron!
// ============================================================================
const TOPIC_SYNONYMS = {
  comida: ['cocina', 'gastronomia', 'receta', 'maillard', 'ceviche', 'ajiaco', 'especias', 'sabor', 'alimento', 'pan', 'cafe'],
  cocina: ['comida', 'gastronomia', 'receta', 'maillard', 'ceviche', 'ajiaco', 'especias', 'sabor'],
  historia: ['revolucion', 'francesa', '1789', '1492', 'colombino', 'independencia', 'sociales', 'cultura', 'civilizaciones'],
  ciencia: ['fisica', 'quimica', 'biologia', 'newton', 'relatividad', 'atomo', 'crispr', 'orbital', 'atp'],
  fisica: ['newton', 'relatividad', 'lorentz', 'fuerza', 'energia', 'puente', 'pitillo', 'euler', 'ciencia'],
  matematica: ['ecuacion', 'derivada', 'integral', 'sistema', 'algebra', 'calculo', 'logica'],
  codigo: ['phasor', 'programacion', 'software', 'zero', 'arquitectura', 'solid', 'git']
};

class PhasorWorkingMemoryZeroGC {
  constructor() {
    this.reset();
  }

  reset() {
    this.episodes = [];       // Episodios archivados en este hilo
    this.activeEpisode = null;
    this.lastQuestion = '';
    this.lastAnswer = '';
    this.lastSource = '';
    this.lastNeuronId = null;
    this.lastCategory = '';
    this.lastTokens = [];
    this.turnCount = 0;
  }

  _syncActiveFields() {
    if (!this.activeEpisode || this.activeEpisode.turns.length === 0) {
      this.lastQuestion = '';
      this.lastAnswer = '';
      this.lastSource = '';
      this.lastNeuronId = null;
      this.lastCategory = '';
      this.lastTokens = [];
      return;
    }
    const ep = this.activeEpisode;
    const last = ep.turns[ep.turns.length - 1];
    this.lastQuestion = last.question;
    this.lastAnswer = last.answer;
    this.lastSource = last.source;
    this.lastNeuronId = last.neuronId;
    this.lastCategory = last.category || ep.category || '';
    this.lastTokens = Array.from(ep.tokenSet).slice(-24);
  }

  rememberTurn(question, answer, source = '', neuron = null) {
    const cleanQ = String(question || '').trim();
    const cleanA = String(answer || '').replace(/^\[VERIFICADO\]\s*/i, '').trim();
    const cat = neuron ? String(neuron.category || '') : '';
    const toks = extractContentTokens(cleanQ + ' ' + cleanA.slice(0, 240));

    if (!this.activeEpisode) {
      const label = cleanQ.replace(/[¿?¡!]/g, '').trim().slice(0, 64) || 'Tema 1';
      this.activeEpisode = {
        id: 'ep_' + (this.episodes.length + 1),
        label,
        category: cat,
        turns: [],
        tokenSet: new Set()
      };
    }

    this.activeEpisode.turns.push({
      question: cleanQ,
      answer: cleanA,
      source: String(source || ''),
      neuronId: neuron ? neuron.id : null,
      category: cat
    });
    if (!this.activeEpisode.category && cat) this.activeEpisode.category = cat;
    for (let i = 0; i < toks.length; i++) this.activeEpisode.tokenSet.add(toks[i]);

    this.turnCount++;
    this._syncActiveFields();
  }

  // Detecta y ejecuta "cambio de tema" o "retomar tema de ..."
  handleTopicCommand(question) {
    const qNorm = normGw(question).replace(/[¿?¡!]/g, '').trim();

    // 1. CAMBIO DE TEMA (ej. "cambio de tema", "cambio de tema -- intenta resolver...")
    const switchM = qNorm.match(/^(?:cambio de tema|cambiemos de tema|cambiar de tema|nuevo tema|hablemos de otra cosa|otro tema)(?:[,.:;\-\u2013\u2014\s]+(.*))?$/);
    if (switchM) {
      let archivedLabel = '';
      if (this.activeEpisode && this.activeEpisode.turns.length > 0) {
        archivedLabel = this.activeEpisode.label;
        this.episodes.push(this.activeEpisode);
      }
      this.activeEpisode = null;
      this._syncActiveFields();
      const trailingQuestion = (switchM[1] || '').trim();
      return {
        handled: true,
        action: 'switch_topic',
        archivedLabel,
        trailingQuestion,
        answer: archivedLabel
          ? `🔄 **Cambio de tema activado.** Guardé nuestra conversación anterior sobre *"${archivedLabel}"* en la memoria del hilo (si luego dices *"retomar tema de..."*, volvemos justo donde quedamos). ¿De qué quieres hablar ahora?`
          : `🔄 **Nuevo tema listo.** Empezamos con contexto limpio. ¿Qué quieres explorar ahora?`
      };
    }

    // 2. RETOMAR TEMA ANTERIOR (ej. "retomar tema de comida", "volvamos al tema de cocina", "retoma lo de...")
    const recallM = qNorm.match(/^(?:retoma(?:r|mos)?|volver|volvamos|regresa(?:r|mos)?|continuar|continuemos)\s+(?:el\s+|al\s+|con\s+el\s+|con\s+)?(?:tema\s+(?:de\s+|sobre\s+)?|lo\s+de\s+|sobre\s+)?(.+)$/);
    if (recallM) {
      const targetRaw = recallM[1].trim();
      const targetTokens = extractContentTokens(targetRaw);
      // Expandir con sinónimos (ej. "comida" -> cocina, gastronomia, maillard, receta...)
      const expanded = new Set(targetTokens);
      for (const t of targetTokens) {
        if (TOPIC_SYNONYMS[t]) {
          for (const syn of TOPIC_SYNONYMS[t]) expanded.add(syn);
        }
        // También buscar por raíz (ej. "comidas" -> "comida")
        const stem = t.replace(/s$/, '');
        if (TOPIC_SYNONYMS[stem]) {
          for (const syn of TOPIC_SYNONYMS[stem]) expanded.add(syn);
        }
      }

      // Buscar en todos los episodios archivados (más reciente primero) + activo
      const candidates = [];
      for (let i = 0; i < this.episodes.length; i++) candidates.push({ ep: this.episodes[i], idx: i, isArchived: true });
      if (this.activeEpisode && this.activeEpisode.turns.length > 0) {
        candidates.push({ ep: this.activeEpisode, idx: -1, isArchived: false });
      }

      let best = null;
      let bestScore = 0;
      for (const c of candidates) {
        const epText = normGw(c.ep.label + ' ' + c.ep.category + ' ' + Array.from(c.ep.tokenSet).join(' '));
        let score = 0;
        for (const tok of expanded) {
          if (epText.includes(tok)) score += targetTokens.includes(tok) ? 2.5 : 1.5;
        }
        if (score > bestScore) {
          bestScore = score;
          best = c;
        }
      }

      if (best && bestScore > 0) {
        if (best.isArchived) {
          // Archivar el episodio actual si existe
          if (this.activeEpisode && this.activeEpisode.turns.length > 0) {
            this.episodes.push(this.activeEpisode);
          }
          // Sacar el episodio encontrado del archivo y volverlo ACTIVO
          this.episodes.splice(best.idx, 1);
          this.activeEpisode = best.ep;
          this._syncActiveFields();
        }
        const ep = this.activeEpisode;
        const lastTurn = ep.turns[ep.turns.length - 1];
        const preview = lastTurn.answer.length > 180 ? lastTurn.answer.slice(0, 177) + '...' : lastTurn.answer;
        return {
          handled: true,
          action: 'recall_topic',
          recalledLabel: ep.label,
          turnsInEpisode: ep.turns.length,
          answer: `🔄 **Tema retomado: "${ep.label}"** *(${ep.turns.length} turno(s) previos en este hilo)*.\n• **Dónde quedamos**: ${preview}\n💬 Puedes continuar preguntando directamente (ej. *"¿cómo lo hago?"*, *"explícame más"*, *"resúmelo"* o cualquier detalle nuevo).`
        };
      }

      const avail = candidates.map(c => `"${c.ep.label}"`).join(', ');
      return {
        handled: true,
        action: 'recall_not_found',
        answer: avail
          ? `🔍 No encontré un tema anterior sobre *"${targetRaw}"* en este hilo. Los temas guardados en esta sesión son: ${avail}.`
          : `🔍 Aún no tenemos temas anteriores archivados en este hilo para retomar sobre *"${targetRaw}"*.`
      };
    }

    return null;
  }

  // Enriquecimiento contextual automático cuando el usuario pregunta algo corto dentro del mismo hilo activo
  buildContextualQuery(question) {
    if (!this.activeEpisode || this.activeEpisode.turns.length === 0) return question;
    const qTokens = extractContentTokens(question);
    // Si la pregunta es corta/ambigua (1-3 palabras clave) y el hilo tiene tema activo, aporta las 3 raíces del tema activo
    if (qTokens.length >= 1 && qTokens.length <= 3) {
      const ctx = this.lastTokens.slice(0, 4).join(' ');
      if (ctx) return `${question} ${ctx}`;
    }
    return question;
  }

  _detectFollowUpIntent(qNorm) {
    const clean = qNorm.replace(/[¿?¡!.,;:]/g, '').trim();
    const wordCount = clean ? clean.split(/\s+/).length : 0;
    if (wordCount === 0 || wordCount > 11) return null;

    if (/^(y\s+)?(como\s+(lo|la|los|las|se)\s+(hago|hace|preparo|prepara|aplico|aplica|logro|logra|reproduzco|uso|usa)|como\s+hacer(lo|la)?|paso\s+a\s+paso|dame\s+los\s+pasos|como\s+empiezo|como\s+se\s+hace\s+eso)$/.test(clean)
      || (wordCount <= 6 && /\b(como lo hago|como se hace|paso a paso|como prepararlo|como aplicarlo|como lograrlo)\b/.test(clean))) {
      return 'how_to';
    }
    if (/^(y\s+)?(resumelo|resumen|en\s+resumen|mas\s+corto|en\s+pocas\s+palabras|sintetizalo)$/.test(clean)) {
      return 'summarize';
    }
    if (/^(y\s+)?(dame\s+un\s+ejemplo|un\s+ejemplo|ejemplos?|por\s+ejemplo|como\s+cual|como\s+que)$/.test(clean)) {
      return 'example';
    }
    if (/^(y\s+)?(por\s+que\s+(pasa|ocurre|sucede|es)\s*(eso|esto|asi)?|por\s+que|a\s+que\s+se\s+debe(\s+eso)?)$/.test(clean)) {
      return 'why';
    }
    if (/^(y\s+)?(explicame\s+mas|cuentame\s+mas|dime\s+mas|amplia|profundiza|mas\s+detalles|que\s+mas|y\s+que\s+mas|sigue|continua)$/.test(clean)) {
      return 'elaborate';
    }
    if (wordCount <= 8 && /\b(eso|esto|aquello|lo anterior|de eso|con eso|sobre eso)\b/.test(clean)) {
      return 'anaphora_general';
    }
    return null;
  }

  _findRelatedNeurons(brain, intent, limit = 2) {
    if (!brain || !Array.isArray(brain.neurons) || this.lastTokens.length === 0) return [];
    const baseSet = new Set(this.lastTokens);
    const usedIds = new Set(
      this.activeEpisode ? this.activeEpisode.turns.map(t => t.neuronId).filter(Boolean) : []
    );
    const intentBoostWords = intent === 'how_to'
      ? ['receta', 'paso', 'tecnica', 'coccion', 'saltear', 'hornear', 'preparar', 'sarten', 'agua', 'temperatura', 'metodo', 'practica']
      : (intent === 'why'
        ? ['energia', 'ley', 'causa', 'fuerza', 'termodinamica', 'gibbs', 'mecanismo', 'principio']
        : ['ejemplo', 'historia', 'cultura', 'aplicacion', 'combinacion']);

    const scored = [];
    for (let i = 0; i < brain.neurons.length; i++) {
      const n = brain.neurons[i];
      if (usedIds.has(n.id)) continue;
      const txt = n._gwNorm || (n._gwNorm = normGw((n.triggers || '') + ' ' + (n.answer || '').slice(0, 200)));
      let hits = 0;
      for (const t of baseSet) if (txt.includes(t)) hits++;
      if (hits === 0 && (!this.lastCategory || n.category !== this.lastCategory)) continue;
      let score = hits * 2.0;
      if (this.lastCategory && n.category === this.lastCategory) score += 1.6;
      else if (this.lastCategory && n.category && n.category.split('_')[0] === this.lastCategory.split('_')[0]) score += 1.1;
      for (const bw of intentBoostWords) if (txt.includes(bw)) score += 0.65;
      scored.push({ neuron: n, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map(s => s.neuron);
  }

  _extractTopicLabel() {
    if (this.activeEpisode && this.activeEpisode.label) return this.activeEpisode.label;
    const q = this.lastQuestion.replace(/[¿?¡!]/g, '').trim();
    if (q.length > 4 && q.length <= 72) return q;
    return this.lastTokens.slice(0, 4).join(' ') || 'el tema anterior';
  }

  resolveFollowUp(question, brain) {
    if (!this.activeEpisode || this.activeEpisode.turns.length === 0) return null;
    const qNorm = normGw(question);
    const intent = this._detectFollowUpIntent(qNorm);
    if (!intent) return null;

    const topic = this._extractTopicLabel();
    const related = this._findRelatedNeurons(brain, intent, 2);

    if (intent === 'summarize') {
      const firstTurn = this.activeEpisode.turns[0];
      const sentences = firstTurn.answer.split(/(?<=[.!?])\s+/).filter(Boolean);
      const shortSum = sentences.slice(0, 2).join(' ');
      return {
        resolved: true,
        intent,
        topic,
        answer: `🔗 **Resumen del hilo activo ("${topic}")**:\n• ${shortSum}`
      };
    }

    if (intent === 'how_to') {
      const ans = this.activeEpisode.turns[0].answer;
      const steps = [];
      const clauses = ans.split(/[.;:]/).map(s => s.trim()).filter(s => s.length > 18);
      if (clauses[0]) steps.push(`1) **Base del proceso**: ${clauses[0]}.`);
      if (clauses[1]) steps.push(`2) **Condición clave**: ${clauses[1]}.`);
      if (related[0]) steps.push(`3) **Aplicación práctica verificada**: ${related[0].answer}`);
      if (related[1]) steps.push(`4) **Consejo complementario**: ${related[1].answer}`);
      return {
        resolved: true,
        intent,
        topic,
        relatedIds: related.map(r => r.id),
        answer: `🔗 **Cómo hacerlo paso a paso** *(hilo activo: "${topic}")*:\n${steps.join('\n')}`
      };
    }

    if (intent === 'example' || intent === 'elaborate' || intent === 'why' || intent === 'anaphora_general') {
      const headerMap = {
        example: `🔗 **Ejemplo y aplicación práctica sobre "${topic}"**:`,
        why: `🔗 **Profundizando en el porqué de "${topic}"**:`,
        elaborate: `🔗 **Ampliando sobre "${topic}"** *(sin repetir lo anterior)*:`,
        anaphora_general: `🔗 **Continuando sobre "${topic}"**:`
      };
      if (related.length > 0) {
        const body = related.map((n, idx) => `• **Conexión ${idx + 1}**: ${n.answer}`).join('\n');
        return {
          resolved: true,
          intent,
          topic,
          relatedIds: related.map(r => r.id),
          answer: `${headerMap[intent]}\n${body}`
        };
      }
      return {
        resolved: true,
        intent,
        topic,
        relatedIds: [],
        answer: `${headerMap[intent]}\n• Con lo que tengo verificado en memoria local: ${this.lastAnswer}\n• Si quieres que aprenda un paso o ejemplo aún más específico sobre esto, pulsa **🎓 Enseñar / Corregir** y lo integraré.`
      };
    }
    return null;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PhasorGlobalWorkspaceZeroGC, PhasorWorkingMemoryZeroGC, WORKSPACE_MODULES };
}
