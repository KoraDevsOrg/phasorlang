'use strict';

// ============================================================================
// PHASOR CHAT DISTILLER (EXP 76):
// Destilador Universal de Conversaciones (Gemini Takeout JSON/HTML,
// NotebookLM Markdown/TXT, JSON genérico y Jupyter .ipynb) -> Cerebro .PHB
// 100% Local, Privado, Sin .PHM y compatible con Node + Browser Standalone.
// ============================================================================

function stripHtmlClean(html) {
  if (!html) return '';
  return String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function normalizeDedupKey(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

function inferChatDomain(q, a) {
  const s = normalizeDedupKey(q + ' ' + a);
  if (/\b(ecuacion|integral|derivada|matriz|vector|teorema|polinomio|calculo|algebra|geometria|riemann|primo|probabilidad)\b/.test(s)) return 'matematicas_importado';
  if (/\b(fisica|cuantica|relatividad|atomo|energia|gravedad|fotones|electron|termodinamica|bobina|voltaje|impedancia)\b/.test(s)) return 'ciencia_importado';
  if (/\b(codigo|javascript|python|phasor|algoritmo|funcion|clase|shader|webgl|html|api|git|servidor|sql)\b/.test(s)) return 'programacion_importado';
  if (/\b(receta|cocina|ingrediente|sabor|horno|salsa|cafe|pan|comida)\b/.test(s)) return 'gastronomia_importado';
  if (/\b(historia|geografia|guerra|pais|ciudad|economia|filosofia|literatura|cuento)\b/.test(s)) return 'cultura_importado';
  return 'conocimiento_personal';
}

function cleanPair(q, a, sourceLabel) {
  const cleanQ = stripHtmlClean(q).replace(/^(prompted|preguntaste|consultaste|usuario|user|t[uú])\s*:?\s*/i, '').trim();
  const cleanA = stripHtmlClean(a).replace(/^(gemini|modelo|model|assistant|respuesta|notebooklm)\s*:?\s*/i, '').trim();
  if (cleanQ.length < 6 || cleanA.length < 18) return null;
  // Recorte seguro para neuronas rápidas .PHB (máximo 1200 chars por respuesta destilada)
  const boundedQ = cleanQ.length > 260 ? (cleanQ.slice(0, 257).trim() + '...') : cleanQ;
  const boundedA = cleanA.length > 1200 ? (cleanA.slice(0, 1197).trim() + '...') : cleanA;
  return {
    q: boundedQ,
    a: boundedA,
    domain: inferChatDomain(boundedQ, boundedA),
    source: sourceLabel || 'Chat Importado'
  };
}

/**
 * Extrae pares (q, a) desde Google Takeout Gemini JSON (`MyActivity.json` / `MiActividad.json`)
 * o desde JSON genérico de conversaciones (`messages`, `conversations`, `[{q,a}]`).
 */
function parseJsonConversations(rawText, fileName = 'chat.json') {
  const pairs = [];
  let data;
  try { data = JSON.parse(rawText); } catch (_) { return pairs; }
  const items = Array.isArray(data) ? data : (Array.isArray(data.conversations) ? data.conversations : (Array.isArray(data.items) ? data.items : [data]));

  for (const it of items) {
    if (!it || typeof it !== 'object') continue;
    // Formato 1: Google Takeout Gemini MyActivity.json
    if (typeof it.title === 'string' && (Array.isArray(it.safeHtmlItem) || Array.isArray(it.subtitles))) {
      const q = it.title.replace(/^(Prompted|Preguntaste|Consultaste|Asked)\s+/i, '');
      let a = '';
      if (Array.isArray(it.safeHtmlItem) && it.safeHtmlItem.length > 0) {
        a = it.safeHtmlItem.map(x => (x && x.html) ? x.html : '').join('\n');
      } else if (Array.isArray(it.subtitles) && it.subtitles.length > 0) {
        a = it.subtitles.map(x => (x && x.name) ? x.name : '').join('\n');
      }
      const p = cleanPair(q, a, 'Gemini Takeout · ' + fileName);
      if (p) pairs.push(p);
      continue;
    }
    // Formato 1b: Google Keep / Conservar JSON ({ title, textContent, isTrashed })
    if (typeof it.textContent === 'string' && !it.isTrashed) {
      const lines = it.textContent.split('\n').map(l => l.trim()).filter(Boolean);
      const q = (it.title && it.title.trim()) || (lines[0] || fileName.replace(/\.json$/i, ''));
      const a = it.textContent.trim();
      const p = cleanPair(q, a, 'Google Keep · ' + fileName);
      if (p) pairs.push(p);
      continue;
    }
    // Formato 1c: Gemini en Workspace ({ conversation_turns: [{ user_turn, system_turn }] })
    if (Array.isArray(it.conversation_turns)) {
      let lastU = '';
      for (const t of it.conversation_turns) {
        if (t && t.user_turn && typeof t.user_turn.prompt === 'string') lastU = t.user_turn.prompt;
        else if (lastU && t && t.system_turn) {
          const ans = t.system_turn.response || t.system_turn.text || (Array.isArray(t.system_turn.model_thoughts) ? t.system_turn.model_thoughts.map(m => m.description || '').join('\n') : '');
          const p = cleanPair(lastU, ans, 'Gemini Workspace · ' + fileName);
          if (p) pairs.push(p);
          lastU = '';
        }
      }
      continue;
    }
    // Formato 2: Par directo { prompt/question/q, response/answer/a }
    const directQ = it.prompt || it.question || it.q || it.input || it.title;
    const directA = it.response || it.answer || it.a || it.output || it.content || it.text;
    if (typeof directQ === 'string' && typeof directA === 'string') {
      const p = cleanPair(directQ, directA, 'JSON Importado · ' + fileName);
      if (p) pairs.push(p);
      continue;
    }
    // Formato 3: Historial de mensajes [{ role: 'user'|'model'|'assistant', content/text/parts }]
    const msgs = Array.isArray(it.messages) ? it.messages : (Array.isArray(it.turns) ? it.turns : null);
    if (msgs) {
      let pendingUser = '';
      for (const m of msgs) {
        if (!m) continue;
        const role = String(m.role || m.author || '').toLowerCase();
        const txt = typeof m.content === 'string' ? m.content
          : (typeof m.text === 'string' ? m.text
          : (Array.isArray(m.parts) ? m.parts.map(pt => (typeof pt === 'string' ? pt : (pt && pt.text) || '')).join('\n') : ''));
        if (role === 'user' || role === 'human' || role === 'usuario') {
          pendingUser = txt;
        } else if (pendingUser && (role === 'model' || role === 'assistant' || role === 'gemini' || role === 'ai')) {
          const p = cleanPair(pendingUser, txt, 'Conversación · ' + fileName);
          if (p) pairs.push(p);
          pendingUser = '';
        }
      }
    }
  }
  return pairs;
}

/**
 * Extrae pares desde Google Takeout Gemini HTML (`MyActivity.html` / `MiActividad.html`).
 */
function parseTakeoutHtml(rawHtml, fileName = 'MyActivity.html') {
  const pairs = [];
  const src = String(rawHtml || '');
  // 1. Formato real de NotebookLM Chat History: bloques `USER:` / `MODEL:` (a veces en orden cronológico inverso!)
  if (/(?:^|\n)\s*(?:USER|MODEL)\s*:/i.test(src)) {
    const segs = src.split(/(?:^|\n)\s*(USER|MODEL)\s*:/i);
    const turns = [];
    for (let i = 1; i + 1 < segs.length; i += 2) {
      turns.push({ role: segs[i].toUpperCase(), text: stripHtmlClean(segs[i + 1]) });
    }
    const isReversed = turns.length >= 2 && turns[0].role === 'MODEL' && turns[1].role === 'USER';
    if (isReversed) turns.reverse();
    let pendingU = '';
    for (const t of turns) {
      if (t.role === 'USER') pendingU = t.text;
      else if (t.role === 'MODEL' && pendingU) {
        const p = cleanPair(pendingU, t.text, 'NotebookLM Chat · ' + fileName);
        if (p) pairs.push(p);
        pendingU = '';
      }
    }
    if (pairs.length > 0) return pairs;
  }
  // 2. Formato Google Takeout Gemini MyActivity.html (`content-cell`)
  const blocks = src.split(/<div[^>]*class="[^"]*content-cell[^"]*"[^>]*>/i);
  for (let i = 1; i < blocks.length; i++) {
    const clean = stripHtmlClean(blocks[i]);
    if (clean.length < 30) continue;
    const lines = clean.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;
    const first = lines[0];
    if (/^(prompted|preguntaste|consultaste|asked)\b/i.test(first)) {
      const q = first.replace(/^(prompted|preguntaste|consultaste|asked)\s*:?\s*/i, '');
      const a = lines.slice(1).filter(l => !/^\d{1,2}\s+\w+\s+\d{4}/.test(l)).join(' ');
      const p = cleanPair(q, a, 'Gemini HTML · ' + fileName);
      if (p) pairs.push(p);
    }
  }
  return pairs;
}

/**
 * Extrae pares desde Jupyter Notebook (`.ipynb`): celdas Markdown + explicación/código.
 */
function parseIpynbNotebook(rawText, fileName = 'notebook.ipynb') {
  const pairs = [];
  let nb;
  try { nb = JSON.parse(rawText); } catch (_) { return pairs; }
  if (!nb || !Array.isArray(nb.cells)) return pairs;
  let lastTitle = fileName.replace(/\.ipynb$/i, '');
  for (const cell of nb.cells) {
    if (!cell || !Array.isArray(cell.source)) continue;
    const src = cell.source.join('').trim();
    if (!src) continue;
    if (cell.cell_type === 'markdown') {
      const lines = src.split('\n').map(l => l.trim()).filter(Boolean);
      const head = lines[0].replace(/^#+\s*/, '').trim();
      if (lines.length >= 2) {
        const p = cleanPair(head, lines.slice(1).join(' '), 'Notebook · ' + fileName);
        if (p) pairs.push(p);
      }
      if (head.length >= 4) lastTitle = head;
    } else if (cell.cell_type === 'code' && src.length >= 20) {
      const p = cleanPair('Código y explicación sobre ' + lastTitle, src, 'Notebook Código · ' + fileName);
      if (p) pairs.push(p);
    }
  }
  return pairs;
}

/**
 * Extrae pares desde NotebookLM / Markdown / Texto plano:
 *  - Turnos explícitos: `Usuario:` / `Gemini:` / `Pregunta:` / `Respuesta:` / `Q:` / `A:`
 *  - Secciones Markdown: `# Título` o `## Tema` seguido de párrafos (típico de Guías de Estudio NotebookLM!)
 */
function parseMarkdownOrPlainText(rawText, fileName = 'notas.md') {
  const pairs = [];
  const txt = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!txt) return pairs;

  // 1. Intentar bloques de diálogo Usuario/Gemini o Pregunta/Respuesta
  const turnRegex = /(?:^|\n)(?:usuario|user|t[uú]|pregunta|q)\s*:\s*([\s\S]*?)(?:\n(?:gemini|modelo|model|assistant|notebooklm|respuesta|a)\s*:\s*([\s\S]*?))(?=\n(?:usuario|user|t[uú]|pregunta|q)\s*:|$)/gi;
  let m;
  while ((m = turnRegex.exec(txt)) !== null) {
    const p = cleanPair(m[1], m[2], 'Diálogo · ' + fileName);
    if (p) pairs.push(p);
  }
  if (pairs.length > 0) return pairs;

  // 2. Secciones Markdown `## Tema` -> contenido (NotebookLM Study Guide / Brief / FAQ)
  const sections = txt.split(/\n(?=#{1,4}\s+)/);
  for (const sec of sections) {
    const lines = sec.split('\n');
    const first = (lines[0] || '').trim();
    if (/^#{1,4}\s+/.test(first)) {
      const title = first.replace(/^#{1,4}\s+/, '').trim();
      const body = lines.slice(1).join('\n').trim();
      const p = cleanPair(title, body, 'NotebookLM/MD · ' + fileName);
      if (p) pairs.push(p);
    }
  }
  if (pairs.length > 0) return pairs;

  // 3. Bloques separados por línea en blanco donde la primera línea es pregunta o título
  const blocks = txt.split(/\n{2,}/).map(b => b.trim()).filter(Boolean);
  for (let i = 0; i < blocks.length; i++) {
    const lines = blocks[i].split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length >= 2 && lines[0].length <= 160) {
      const p = cleanPair(lines[0], lines.slice(1).join(' '), 'Notas · ' + fileName);
      if (p) pairs.push(p);
    } else if (i + 1 < blocks.length && (blocks[i].endsWith('?') || blocks[i].length <= 140)) {
      const p = cleanPair(blocks[i], blocks[i + 1], 'Notas · ' + fileName);
      if (p) { pairs.push(p); i++; }
    }
  }
  return pairs;
}

/**
 * Detector automático multi-formato: recibe el texto y nombre de archivo, y retorna pares destilados deduplicados.
 */
function distillContentToPairs(rawText, fileName = 'importado.txt') {
  const lowName = String(fileName || '').toLowerCase();
  const trimmed = String(rawText || '').trim();
  let rawPairs = [];

  if (lowName.endsWith('.ipynb') || (trimmed.startsWith('{') && trimmed.includes('"cells"'))) {
    rawPairs = parseIpynbNotebook(trimmed, fileName);
  } else if (lowName.endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    rawPairs = parseJsonConversations(trimmed, fileName);
  } else if (lowName.endsWith('.html') || lowName.endsWith('.htm') || /<div[^>]*content-cell/i.test(trimmed)) {
    rawPairs = parseTakeoutHtml(trimmed, fileName);
  }
  if (rawPairs.length === 0) {
    rawPairs = parseMarkdownOrPlainText(trimmed, fileName);
  }

  // Deduplicar por clave normalizada de la pregunta
  const seen = new Set();
  const unique = [];
  for (const p of rawPairs) {
    const key = normalizeDedupKey(p.q);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(p);
  }
  return unique;
}

/**
 * Entrena los pares destilados directamente en `brainV2` (PhasorBrainV2ZeroGC / .PHB) sin requerir .PHM.
 */
function trainDistilledPairsIntoBrain(brainV2, pairs, maxBatch = 2000) {
  const existingKeys = new Set();
  if (brainV2 && Array.isArray(brainV2.neurons)) {
    for (let i = 0; i < brainV2.neurons.length; i++) {
      existingKeys.add(normalizeDedupKey(brainV2.neurons[i].triggers || brainV2.neurons[i].q || ''));
    }
  }
  let trained = 0;
  let skippedDup = 0;
  const domainCounts = {};
  const limit = Math.min(pairs.length, maxBatch);

  for (let i = 0; i < limit; i++) {
    const p = pairs[i];
    const key = normalizeDedupKey(p.q);
    if (!key || existingKeys.has(key)) {
      skippedDup++;
      continue;
    }
    existingKeys.add(key);
    if (brainV2 && typeof brainV2.teachNeuron === 'function') {
      brainV2.teachNeuron({
        category: p.domain || 'conocimiento_personal',
        triggers: p.q,
        answer: p.a,
        confidenceTag: 'VERIFICADO',
        source: p.source || 'Chat Importado'
      }, false);
      trained++;
      const d = p.domain || 'conocimiento_personal';
      domainCounts[d] = (domainCounts[d] || 0) + 1;
    }
  }
  if (trained > 0 && brainV2 && typeof brainV2.trainNeuralWeights === 'function') {
    brainV2.trainNeuralWeights(18);
  }
  return {
    parsedCount: pairs.length,
    trainedCount: trained,
    skippedDuplicates: skippedDup,
    totalNeurons: brainV2 && brainV2.neurons ? brainV2.neurons.length : trained,
    domains: domainCounts
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    stripHtmlClean,
    normalizeDedupKey,
    inferChatDomain,
    parseJsonConversations,
    parseTakeoutHtml,
    parseIpynbNotebook,
    parseMarkdownOrPlainText,
    distillContentToPairs,
    trainDistilledPairsIntoBrain
  };
}
