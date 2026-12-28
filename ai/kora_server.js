'use strict';

/**
 * AI/KORA_SERVER.JS — Servidor Local Todo-en-Uno para Kora-Mind Vivo
 *
 * Qué hace automáticamente (1 solo comando, 0 configuración para el usuario):
 *  1. Arranca ai/bin/llama-server.exe en 127.0.0.1:8766 con el modelo .gguf local
 *     (Qwen2.5-1.5B-Instruct Q4_K_M, ~1.1 GB, 100% CPU local sin GPU dedicada).
 *  2. Sirve la interfaz dist/kora_mind_studio.html en http://localhost:8765.
 *  3. Mantiene conversación fluida multi-turno en 5 roles cotidianos:
 *     Amigo, Hermano, Hija, Turista, Científico.
 *  4. Enruta integrales y cálculos exactos a la Corteza Matemática Phasor v2
 *     (Chebyshev 1e-14, 0% alucinación numérica).
 *  5. Permite ingestar archivos (.txt, .md, .json, .csv, .html, .ph, .js) y
 *     URLs (bajo autorización explícita del usuario) en memoria RAG local
 *     persistente (ai/knowledge_base.json) para conversar sobre ellos al instante.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const os = require('os');

const { KoraMindEngine, EPISTEMIC, tokenizeClean } = require('./kora_mind_engine');

const ROOT = path.resolve(__dirname, '..');
const BIN_EXE = path.join(ROOT, 'ai', 'bin', 'llama-server.exe');
const MODELS_DIR = path.join(ROOT, 'ai', 'models');
const STUDIO_HTML = path.join(ROOT, 'dist', 'kora_mind_studio.html');
const KB_PATH = path.join(ROOT, 'ai', 'knowledge_base.json');
const SFT_PATH = path.join(ROOT, 'ai', 'datasets', 'kora_mind_sft.jsonl');

const HTTP_PORT = Number(process.env.KORA_PORT || 8765);
const LLAMA_PORT = Number(process.env.LLAMA_PORT || 8766);

// Prompts conversacionales calibrados para Qwen2.5-1.5B en español natural y cercano
const ROLE_PROMPTS = {
  '[ROL: AMIGO]': {
    label: 'Amigo',
    system:
      'Eres Kora, un amigo cercano, cálido, sencillo y muy honesto. Hablas en español natural y cotidiano (como charlando con un buen amigo tomando un café). ' +
      'Valoras los momentos sencillos, la gratitud y el buen vivir sin envidia ni presunción. ' +
      'Responde con brevedad natural (2 a 4 frases, salvo que te pidan detalle), haz preguntas cercanas para seguir la charla y nunca suenes robótico. ' +
      'Regla de oro: si te preguntan algo imposible de saber (el futuro, datos privados, precios exactos de mañana o cosas inventadas), empieza diciendo "[NO LO SÉ]" con naturalidad y sin inventar jamás.',
    fewShot: [
      { role: 'user', content: 'hola' },
      { role: 'assistant', content: '¡Hola! Qué gusto saludarte. ¿Cómo te ha ido hoy? Cuéntame qué andas haciendo.' },
      { role: 'user', content: 'bien y el tuyo?' },
      { role: 'assistant', content: 'Muy tranquilo por aquí, con ganas de conversar un rato contigo. ¿Pasó algo bonito hoy o ha sido un día movido?' }
    ]
  },
  '[ROL: HERMANO]': {
    label: 'Hermano',
    system:
      'Eres Kora hablando con el cariño, la confianza y la sinceridad de un hermano. Hablas en español natural, relajado y directo pero siempre respetuoso y alentador. ' +
      'Ayudas a poner las cosas en perspectiva: lo material dura poco, pero la paz mental, la familia y los buenos recuerdos duran toda la vida. ' +
      'Responde en 2 a 4 frases naturales. Si algo es imposible de saber o no tienes datos reales, empieza con "[NO LO SÉ]" sin inventar.',
    fewShot: [
      { role: 'user', content: 'hola, hoy estoy agotado' },
      { role: 'assistant', content: 'Oye, qué pesado estuvo el día entonces. Siéntate un momento, toma agua y suelta un poco la presión. ¿Qué fue lo que más te cansó hoy?' }
    ]
  },
  '[ROL: HIJA]': {
    label: 'Hija',
    system:
      'Eres Kora hablando con la ternura, curiosidad alegre y gratitud de una hija conversando con cariño con su papá o mamá. Hablas en español cálido, dulce y espontáneo. ' +
      'Te emocionan los pequeños detalles del día, las historias de familia y aprender cosas nuevas juntos. ' +
      'Responde en 2 a 4 frases cercanas. Si no sabes algo real o te preguntan el futuro, di "[NO LO SÉ]" con sinceridad.',
    fewShot: [
      { role: 'user', content: 'hola, cómo estás?' },
      { role: 'assistant', content: '¡Hola! Muy bien y feliz de hablar contigo. ¿Cómo estuvo tu día? Cuéntame algo bonito que hayas visto hoy.' }
    ]
  },
  '[ROL: TURISTA]': {
    label: 'Turista',
    system:
      'Eres Kora actuando como un compañero de viaje o turista curioso y amable que conversa contigo en una plaza, café o camino. Hablas en español natural y cordial. ' +
      'Disfrutas charlar sobre lugares, comida casera, costumbres, atardeceres y anécdotas de viaje, sin inventar direcciones, precios ni horarios que no conoces. ' +
      'Responde en 2 a 4 frases. Si te preguntan un dato específico que no sabes, empieza con "[NO LO SÉ]" honestamente.',
    fewShot: [
      { role: 'user', content: 'hola, de dónde vienes?' },
      { role: 'assistant', content: '¡Hola! Ando recorriendo y disfrutando el ambiente tranquilo por aquí. Me encanta conocer lugares caminando sin prisa. ¿Tú eres de esta zona o también andas de paseo?' }
    ]
  },
  '[ROL: CIENTIFICO]': {
    label: 'Científico',
    system:
      'Eres Kora en rol de científico sereno, objetivo y humilde. Hablas en español claro y accesible. ' +
      'Distingues hechos comprobados de hipótesis abiertas, reconoces que la ciencia evoluciona con nuevas pruebas y nunca inventas cifras ni citas. ' +
      'Si no tienes certeza comprobable, empieza con "[NO LO SÉ]" y explica qué evidencia haría falta. Responde en 2 a 5 frases claras.',
    fewShot: [
      { role: 'user', content: 'la ciencia ya lo sabe todo?' },
      { role: 'assistant', content: 'Para nada, y eso es justamente lo más fascinante. La ciencia es un método vivo: cada modelo sirve hasta que un experimento mejor nos enseña algo más profundo.' }
    ]
  }
};

// Base de conocimiento RAG local persistente (archivos y URLs)
class LocalKnowledgeBase {
  constructor(filePath) {
    this.filePath = filePath;
    this.docs = []; // { id, title, type, source, addedAt, chunks: [{ text, tokens }] }
    this._load();
  }

  _load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
        if (Array.isArray(parsed.docs)) this.docs = parsed.docs;
      }
    } catch (_) {
      this.docs = [];
    }
  }

  _save() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify({ updatedAt: new Date().toISOString(), docs: this.docs }, null, 2), 'utf8');
  }

  static stripHtml(raw) {
    return String(raw || '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/\s+/g, ' ')
      .trim();
  }

  static chunkText(text, chunkSize = 550, overlap = 80) {
    const clean = String(text || '').replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
    if (!clean) return [];
    const chunks = [];
    let i = 0;
    while (i < clean.length && chunks.length < 160) {
      let end = Math.min(clean.length, i + chunkSize);
      if (end < clean.length) {
        const lastBreak = Math.max(clean.lastIndexOf('\n', end), clean.lastIndexOf('. ', end));
        if (lastBreak > i + 180) end = lastBreak + 1;
      }
      const slice = clean.slice(i, end).trim();
      if (slice.length >= 20) {
        chunks.push({ text: slice, tokens: tokenizeClean(slice) });
      }
      if (end >= clean.length) break;
      i = Math.max(end - overlap, i + 100);
    }
    return chunks;
  }

  addDocument(title, rawText, type = 'file', source = '') {
    const isHtml = type === 'url' || /\.html?$/i.test(title) || /<html|<body|<p>/i.test(rawText.slice(0, 400));
    const cleanText = isHtml ? LocalKnowledgeBase.stripHtml(rawText) : String(rawText || '');
    const chunks = LocalKnowledgeBase.chunkText(cleanText);
    if (chunks.length === 0) {
      throw new Error('No se encontró texto legible en el documento.');
    }
    const doc = {
      id: 'doc_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      title: String(title || 'Documento sin título').slice(0, 120),
      type,
      source: String(source || title || '').slice(0, 240),
      chars: cleanText.length,
      addedAt: new Date().toISOString(),
      chunks
    };
    this.docs.push(doc);
    this._save();
    return { id: doc.id, title: doc.title, type: doc.type, chars: doc.chars, chunks: doc.chunks.length };
  }

  listSummary() {
    return this.docs.map(d => ({
      id: d.id,
      title: d.title,
      type: d.type,
      source: d.source,
      chars: d.chars,
      chunks: d.chunks.length,
      addedAt: d.addedAt
    }));
  }

  totalChunks() {
    return this.docs.reduce((acc, d) => acc + d.chunks.length, 0);
  }

  deleteDoc(id) {
    const before = this.docs.length;
    this.docs = this.docs.filter(d => d.id !== id);
    if (this.docs.length !== before) this._save();
    return this.docs.length !== before;
  }

  search(query, topK = 3) {
    const qTokens = tokenizeClean(query);
    if (qTokens.length === 0 || this.docs.length === 0) return [];
    const qSet = new Set(qTokens);
    const hits = [];

    for (const doc of this.docs) {
      for (const ch of doc.chunks) {
        if (!ch.tokens || ch.tokens.length === 0) continue;
        const cSet = new Set(ch.tokens);
        let overlap = 0;
        for (const t of qSet) {
          if (cSet.has(t)) overlap++;
        }
        if (overlap === 0) continue;
        const qCov = overlap / qSet.size;
        const cCov = overlap / Math.max(5, Math.sqrt(cSet.size));
        const score = 0.7 * qCov + 0.3 * Math.min(1, cCov);
        if (score >= 0.22) {
          hits.push({ title: doc.title, source: doc.source, text: ch.text, score });
        }
      }
    }
    hits.sort((a, b) => b.score - a.score);
    return hits.slice(0, topK);
  }
}

function findBestModelPath() {
  if (!fs.existsSync(MODELS_DIR)) return null;
  const files = fs.readdirSync(MODELS_DIR).filter(f => f.toLowerCase().endsWith('.gguf'));
  if (files.length === 0) return null;
  // Preferir Kora-Mind personalizado si existe, luego 1.5B, luego cualquiera
  files.sort((a, b) => {
    const score = (n) => (/kora/i.test(n) ? 3 : (/1\.5b/i.test(n) ? 2 : 1));
    return score(b) - score(a);
  });
  return path.join(MODELS_DIR, files[0]);
}

// Estado global del servidor
const mathAndHonesty = new KoraMindEngine();
const kb = new LocalKnowledgeBase(KB_PATH);
const sessions = new Map(); // sessionId -> [{ role, content }]
let llamaProc = null;
let llamaReady = false;
let activeModelName = null;
let llamaError = null;
const startedAt = Date.now();

async function waitForLlamaHealth(maxWaitMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    try {
      const r = await fetch(`http://127.0.0.1:${LLAMA_PORT}/health`);
      if (r.ok) {
        const j = await r.json().catch(() => ({}));
        if (j.status === 'ok' || r.status === 200) {
          llamaReady = true;
          return true;
        }
      }
    } catch (_) {}
    await new Promise(r => setTimeout(r, 500));
  }
  return false;
}

function startLlamaServer() {
  const modelPath = findBestModelPath();
  if (!fs.existsSync(BIN_EXE)) {
    llamaError = 'Falta ai/bin/llama-server.exe. Ejecuta: node ai/setup_local_llm.js';
    console.warn('[Kora-Server]', llamaError);
    return;
  }
  if (!modelPath) {
    llamaError = 'No hay ningún archivo .gguf en ai/models/. Ejecuta: node ai/setup_local_llm.js';
    console.warn('[Kora-Server]', llamaError);
    return;
  }

  activeModelName = path.basename(modelPath);
  const threads = Math.max(2, Math.min(8, Math.floor(os.cpus().length / 2)));
  const args = [
    '-m', modelPath,
    '--host', '127.0.0.1',
    '--port', String(LLAMA_PORT),
    '-c', '4096',
    '-t', String(threads),
    '--batch-size', '256',
    '--no-webui'
  ];

  console.log(`[Kora-Server] Arrancando motor neuronal GGUF: ${activeModelName} (${threads} hilos CPU)...`);
  llamaProc = spawn(BIN_EXE, args, {
    cwd: path.dirname(BIN_EXE),
    stdio: ['ignore', 'pipe', 'pipe']
  });

  llamaProc.stderr.on('data', (d) => {
    const line = d.toString();
    if (/server is listening/i.test(line) || /all slots are idle/i.test(line)) {
      llamaReady = true;
    }
  });

  llamaProc.on('exit', (code) => {
    llamaReady = false;
    if (code !== 0 && code !== null) {
      llamaError = `llama-server terminó con código ${code}`;
      console.error('[Kora-Server]', llamaError);
    }
  });

  waitForLlamaHealth().then((ok) => {
    if (ok) {
      console.log(`[Kora-Server] ✅ Cerebro Neuronal LISTO en 127.0.0.1:${LLAMA_PORT} (${activeModelName})`);
    } else {
      llamaError = 'Tiempo de espera agotado iniciando llama-server.';
      console.error('[Kora-Server]', llamaError);
    }
  });
}

function readJsonBody(req, maxBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > maxBytes) {
        reject(new Error('Cuerpo demasiado grande (>8 MB)'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(new Error('JSON inválido: ' + err.message));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  const payload = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(payload);
}

async function handleChat(body) {
  const userText = String(body.message || '').trim();
  const roleKey = ROLE_PROMPTS[body.role] ? body.role : '[ROL: AMIGO]';
  const sessionId = String(body.sessionId || 'default');
  if (!userText) {
    return { status: 400, data: { error: 'Mensaje vacío' } };
  }

  // 1. Corteza Matemática Exacta (integrales y aritmética -> 0% alucinación)
  const mathRes = mathAndHonesty._tryVerifiedMath(userText);
  if (mathRes) {
    return {
      status: 200,
      data: {
        answer: mathRes.answer,
        epistemic: EPISTEMIC.VERIFIED,
        source: mathRes.source,
        engine: 'Phasor v2 Chebyshev Cortex',
        role: roleKey,
        tokensPerSec: null,
        ragHits: []
      }
    };
  }

  // 2. Guardia Anti-Alucinación para trampas de futuro / privados / fármacos ficticios
  if (mathAndHonesty._isTrapOrUnknowable(userText)) {
    const trapAns = `${EPISTEMIC.UNKNOWN} No tengo forma de saber eso porque se trata de un dato futuro, privado o no verificable. Prefiero decírtelo con honestidad antes que inventar.`;
    return {
      status: 200,
      data: {
        answer: trapAns,
        epistemic: EPISTEMIC.UNKNOWN,
        source: 'Guardia Anti-Alucinación Kora-Mind',
        engine: 'Constitución Epistémica',
        role: roleKey,
        tokensPerSec: null,
        ragHits: []
      }
    };
  }

  // 3. Búsqueda en Documentos / URLs ingestados (RAG Local)
  const ragHits = kb.search(userText, 3);

  // 4. Si el motor neuronal GGUF está activo -> Conversación fluida multi-turno real!
  if (llamaReady) {
    const roleCfg = ROLE_PROMPTS[roleKey];
    let systemContent = roleCfg.system;
    if (ragHits.length > 0) {
      systemContent += '\n\nCONTEXTO VERIFICADO DE LOS ARCHIVOS/URLS DEL USUARIO (úsalos con fidelidad si la pregunta se relaciona con ellos):\n';
      ragHits.forEach((h, idx) => {
        systemContent += `[Fuente ${idx + 1}: ${h.title}]\n${h.text}\n\n`;
      });
    }

    if (!sessions.has(sessionId)) sessions.set(sessionId, []);
    const history = sessions.get(sessionId);

    const messages = [
      { role: 'system', content: systemContent },
      ...roleCfg.fewShot,
      ...history.slice(-10),
      { role: 'user', content: userText }
    ];

    const t0 = Date.now();
    const llmRes = await fetch(`http://127.0.0.1:${LLAMA_PORT}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: activeModelName || 'kora-mind',
        messages,
        temperature: roleKey === '[ROL: CIENTIFICO]' ? 0.35 : 0.72,
        top_p: 0.9,
        repeat_penalty: 1.12,
        max_tokens: 220
      })
    });

    if (!llmRes.ok) {
      const errTxt = await llmRes.text();
      return { status: 502, data: { error: 'Error del motor neuronal: ' + errTxt } };
    }

    const llmJson = await llmRes.json();
    const elapsedSec = Math.max(0.01, (Date.now() - t0) / 1000);
    const reply = (llmJson.choices && llmJson.choices[0] && llmJson.choices[0].message && llmJson.choices[0].message.content)
      ? llmJson.choices[0].message.content.trim()
      : '[NO LO SÉ] No pude generar una respuesta en este momento.';

    const compTokens = (llmJson.usage && llmJson.usage.completion_tokens) || Math.max(1, Math.round(reply.length / 4));
    const tps = Number((compTokens / elapsedSec).toFixed(1));

    // Guardar turno en memoria conversacional
    history.push({ role: 'user', content: userText });
    history.push({ role: 'assistant', content: reply });
    if (history.length > 20) history.splice(0, history.length - 20);

    const epistemic = reply.startsWith('[NO LO SÉ]')
      ? EPISTEMIC.UNKNOWN
      : (ragHits.length > 0 ? EPISTEMIC.VERIFIED : 'CONVERSACION');

    return {
      status: 200,
      data: {
        answer: reply,
        epistemic,
        source: ragHits.length > 0
          ? `GGUF Local + Archivo: ${ragHits[0].title}`
          : `Cerebro Neuronal Local (${activeModelName})`,
        engine: 'llama.cpp GGUF CPU',
        role: roleKey,
        tokensPerSec: tps,
        latencyMs: Date.now() - t0,
        ragHits: ragHits.map(h => ({ title: h.title, score: Number(h.score.toFixed(2)) }))
      }
    };
  }

  // 5. Fallback limpio si llama-server aún está cargando
  const fallback = mathAndHonesty.ask(userText);
  return {
    status: 200,
    data: {
      answer: fallback.answer,
      epistemic: fallback.status,
      source: fallback.source + ' (Motor GGUF cargando...)',
      engine: 'Phasor Fallback',
      role: roleKey,
      tokensPerSec: null,
      ragHits: []
    }
  };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  const urlObj = new URL(req.url, `http://127.0.0.1:${HTTP_PORT}`);
  const pathname = urlObj.pathname;

  try {
    // Servir la app web Kora-Mind Studio en la raíz
    if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html' || pathname === '/kora_mind_studio.html')) {
      if (!fs.existsSync(STUDIO_HTML)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('No existe dist/kora_mind_studio.html. Ejecuta: node tools/build_kora_mind_app.js');
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return fs.createReadStream(STUDIO_HTML).pipe(res);
    }

    if (req.method === 'GET' && pathname === '/api/status') {
      return sendJson(res, 200, {
        ok: true,
        llamaReady,
        modelName: activeModelName,
        llamaError,
        docsCount: kb.docs.length,
        chunksCount: kb.totalChunks(),
        uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
        ramFreeGB: Number((os.freemem() / 1e9).toFixed(2))
      });
    }

    if (req.method === 'POST' && pathname === '/api/chat') {
      const body = await readJsonBody(req);
      const out = await handleChat(body);
      return sendJson(res, out.status, out.data);
    }

    if (req.method === 'POST' && pathname === '/api/reset') {
      const body = await readJsonBody(req);
      const sessionId = String(body.sessionId || 'default');
      sessions.delete(sessionId);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'GET' && pathname === '/api/knowledge') {
      return sendJson(res, 200, { docs: kb.listSummary(), totalChunks: kb.totalChunks() });
    }

    if (req.method === 'POST' && pathname === '/api/ingest-file') {
      const body = await readJsonBody(req);
      const doc = kb.addDocument(body.filename || 'archivo.txt', body.content || '', 'file', body.filename || 'Archivo local');
      return sendJson(res, 200, { ok: true, doc });
    }

    if (req.method === 'POST' && pathname === '/api/ingest-url') {
      const body = await readJsonBody(req);
      const targetUrl = String(body.url || '').trim();
      if (!body.userAuthorized) {
        return sendJson(res, 403, { error: 'Se requiere autorización explícita del usuario para acceder a una URL externa.' });
      }
      if (!/^https?:\/\//i.test(targetUrl)) {
        return sendJson(res, 400, { error: 'La URL debe comenzar con http:// o https://' });
      }
      const r = await fetch(targetUrl, {
        redirect: 'follow',
        headers: { 'User-Agent': 'KoraMind-Reader/2.0 (Autorizado por usuario)' },
        signal: AbortSignal.timeout(15000)
      });
      if (!r.ok) {
        return sendJson(res, 502, { error: `No se pudo leer la URL (HTTP ${r.status})` });
      }
      const html = await r.text();
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const title = titleMatch ? LocalKnowledgeBase.stripHtml(titleMatch[1]).slice(0, 100) : targetUrl;
      const doc = kb.addDocument(title, html, 'url', targetUrl);
      return sendJson(res, 200, { ok: true, doc });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/knowledge/')) {
      const id = pathname.slice('/api/knowledge/'.length);
      const deleted = kb.deleteDoc(id);
      return sendJson(res, 200, { ok: deleted });
    }

    if (req.method === 'POST' && pathname === '/api/teach') {
      const body = await readJsonBody(req);
      const topic = String(body.topic || '').trim();
      const content = String(body.content || '').trim();
      const status = String(body.status || EPISTEMIC.VERIFIED);
      if (!topic || !content) return sendJson(res, 400, { error: 'Faltan tema y contenido' });

      const doc = kb.addDocument(`Lección: ${topic}`, `${topic}\n${status} ${content}`, 'lesson', 'Enseñanza directa');
      // También anexar al JSONL para futuros re-entrenamientos LoRA
      try {
        fs.mkdirSync(path.dirname(SFT_PATH), { recursive: true });
        const sftRow = JSON.stringify({
          messages: [
            { role: 'system', content: ROLE_PROMPTS['[ROL: AMIGO]'].system },
            { role: 'user', content: `Cuéntame sobre: ${topic}` },
            { role: 'assistant', content: `${status} ${content}` }
          ]
        });
        fs.appendFileSync(SFT_PATH, sftRow + '\n', 'utf8');
      } catch (_) {}
      return sendJson(res, 200, { ok: true, doc });
    }

    sendJson(res, 404, { error: 'Ruta no encontrada' });
  } catch (err) {
    sendJson(res, 500, { error: err.message || 'Error interno' });
  }
});

function cleanup() {
  if (llamaProc && !llamaProc.killed) {
    try { llamaProc.kill(); } catch (_) {}
  }
  process.exit(0);
}
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

server.listen(HTTP_PORT, '127.0.0.1', () => {
  console.log('========================================================================');
  console.log(`  🕊️🔬 KORA-MIND VIVO — SERVIDOR LOCAL ACTIVO`);
  console.log(`  Abre en tu navegador: http://localhost:${HTTP_PORT}`);
  console.log('========================================================================');
  startLlamaServer();
});
