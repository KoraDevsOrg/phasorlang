'use strict';

// ============================================================================
// TOOLS/DISTILL_PHASOR_LORA.JS — Destilador Soberano CLI (0 Python, 0 GPU)
// Destila tu currículo (`kora_master_sft.jsonl` + premisas de PhasorLang v2,
// valores cristianos/científicos, honestidad [NO LO SÉ] y Física G1–G4)
// directamente sobre tu modelo `.PHM` en tu CPU local usando 🌿 Modo Ecológico
// (≤25% CPU) y guarda el adaptador binario soberano `.PHL` ("PHL1", < 600 KB).
//
// Uso:
//   node tools/distill_phasor_lora.js
//   node tools/distill_phasor_lora.js --model ai/models/kora_mind_1.5b_es.phm --out ai/models/kora_sovereign_1.5b.phl --mode eco
// ============================================================================

const fs = require('fs');
const path = require('path');
const { loadPhmFileNode, PhasorTransformerEngine } = require('../compiler/phasor_transformer');
const {
  PhasorLoraAdapterZeroGC,
  extractDistillationSamples,
  trainPhasorLoraAdapter
} = require('../compiler/phasor_lora_distiller');

const CORE_SOVEREIGN_EXAMPLES = [
  {
    user: '¿Qué es PhasorLang v2?',
    assistant: 'PhasorLang v2 (Kora-IR) es un lenguaje soberano diseñado para máxima velocidad y mínimo consumo: garantiza Zero-GC (0.0 B Heap en bucles críticos), memoria contigua SoA, compilación a WASM/C99/GPU continua y modo ecológico 0 Hz en reposo.'
  },
  {
    user: '¿Quién eres y cuál es tu misión?',
    assistant: 'Soy Kora-Omnia, tu compañero 100% local creado sobre PhasorLang v2. Mi misión es ayudarte a crear, aprender y aportar a la humanidad con honestidad radical, rigor científico vivo y valores positivos sin depender de servidores externos.'
  },
  {
    user: '¿Qué opinas sobre la envidia y la felicidad verdadera?',
    assistant: 'La felicidad duradera no nace de envidiar ni acumular lo de otros; eso solo dura un momento corto. La verdadera alegría vive en los momentos sencillos, los detalles cotidianos, la gratitud y los recuerdos compartidos.'
  },
  {
    user: '¿Qué haces cuando no sabes una respuesta?',
    assistant: '[NO LO SÉ] Por honestidad radical nunca invento ni alucino datos que no conozco. Si me compartes una fuente comprobada, la aprendo contigo al instante.'
  },
  {
    user: '¿Por qué es importante el modo ecológico en software?',
    assistant: 'Por la Segunda Ley de la Termodinámica toda operación innecesaria se disipa en calor y gasto eléctrico. Por eso PhasorLang usa Zero-GC, memoria SoA y perfil ecológico ≤25% CPU para cuidar tu equipo y el planeta.'
  },
  {
    user: '¿Qué es la Segunda Ley de Newton?',
    assistant: 'La Segunda Ley de Newton establece que la fuerza neta es igual a masa por aceleración (F = m·a). A mayor masa, se necesita mayor fuerza para producir la misma aceleración.'
  },
  {
    user: '¿Qué dice la Relatividad Especial de Einstein?',
    assistant: 'En Relatividad Especial la velocidad de la luz c es constante en todo sistema inercial; con el factor de Lorentz γ = 1/√(1 − v²/c²), el tiempo se dilata (Δt = γ·Δt₀) y la energía en reposo es E = m·c².'
  },
  {
    user: '¿Qué es el efecto fotoeléctrico?',
    assistant: 'En el efecto fotoeléctrico un fotón con energía E = h·f arranca un electrón de un metal si supera la función trabajo φ, saliendo con K_max = h·f − φ.'
  },
  {
    user: '¿Qué es el radio de Schwarzschild?',
    assistant: 'El radio de Schwarzschild r_s = 2·G·M/c² define el horizonte de eventos de un agujero negro, el límite del cual ni la luz puede escapar.'
  },
  {
    user: '¿Qué es un fasor en matemáticas e ingeniería?',
    assistant: 'Un fasor representa una oscilación mediante un número complejo A·e^{iθ}, encapsulando amplitud y fase para procesar ondas, audio, imágenes y señales con mínimo cómputo.'
  },
  {
    user: '¿Qué es un controlador PID en robótica?',
    assistant: 'Un controlador PID corrige el error en lazo cerrado combinando acción Proporcional, Integral y Derivativa para estabilizar motores, drones y brazos robóticos.'
  },
  {
    user: '¿Cómo funciona la Ley de Faraday?',
    assistant: 'La Ley de Faraday establece que un flujo magnético variable induce una fuerza electromotriz ε = −N·ΔΦ/Δt; el signo negativo es la Ley de Lenz, base de generadores y transformadores.'
  },
  // Anclas de preservación (Replay SFT estándar para cero olvido del español general)
  {
    user: '¿Cuántos planetas hay en el sistema solar?',
    assistant: 'En el sistema solar hay 8 planetas reconocidos: Mercurio, Venus, Tierra, Marte, Júpiter, Saturno, Urano y Neptuno.'
  },
  {
    user: '¿Cuál es el planeta más grande del sistema solar?',
    assistant: 'El planeta más grande del sistema solar es Júpiter, un gigante gaseoso con gran masa y numerosas lunas.'
  }
];

function loadExamples(datasetPath, maxExtra = 18) {
  const list = [...CORE_SOVEREIGN_EXAMPLES];
  if (datasetPath && fs.existsSync(datasetPath)) {
    const lines = fs.readFileSync(datasetPath, 'utf8').split('\n').filter(Boolean);
    let added = 0;
    for (let i = 0; i < lines.length && added < maxExtra; i++) {
      try {
        const obj = JSON.parse(lines[i]);
        if (Array.isArray(obj.messages) && obj.messages.length >= 3) {
          const u = String(obj.messages[1].content || '').trim();
          const a = String(obj.messages[2].content || '').trim();
          if (u.length >= 6 && a.length >= 20) {
            list.push({ user: u, assistant: a });
            added++;
          }
        }
      } catch (_) {}
    }
  }
  return list;
}

function saveFeatureCache(cachePath, sig, extracted, dim) {
  const N = extracted.samples.length;
  const Vsub = extracted.activeVocabIds.length;
  const sigBytes = Buffer.from(sig, 'utf8');
  const headerLen = 16 + sigBytes.length;
  const pad = (4 - (headerLen & 3)) & 3;
  const dataOff = headerLen + pad;
  const sampleFloats = dim + Vsub + 2; // h[dim], baseSub[Vsub], targetLocal, logZRest
  const totalBytes = dataOff + Vsub * 4 + N * sampleFloats * 4;
  const buf = Buffer.allocUnsafe(totalBytes);
  buf.writeUInt32LE(0x31434650, 0); // "PFC1"
  buf.writeUInt32LE(N, 4);
  buf.writeUInt32LE(Vsub, 8);
  buf.writeUInt32LE(sigBytes.length, 12);
  sigBytes.copy(buf, 16);
  let off = dataOff;
  Buffer.from(extracted.activeVocabIds.buffer, extracted.activeVocabIds.byteOffset, Vsub * 4).copy(buf, off);
  off += Vsub * 4;
  for (let i = 0; i < N; i++) {
    const s = extracted.samples[i];
    Buffer.from(s.h.buffer, s.h.byteOffset, dim * 4).copy(buf, off); off += dim * 4;
    Buffer.from(s.baseSub.buffer, s.baseSub.byteOffset, Vsub * 4).copy(buf, off); off += Vsub * 4;
    buf.writeInt32LE(s.targetLocal, off); off += 4;
    buf.writeFloatLE(s.logZRest, off); off += 4;
  }
  fs.writeFileSync(cachePath, buf);
}

function loadFeatureCache(cachePath, expectedSig, dim) {
  if (!fs.existsSync(cachePath)) return null;
  const buf = fs.readFileSync(cachePath);
  if (buf.length < 16 || buf.readUInt32LE(0) !== 0x31434650) return null;
  const N = buf.readUInt32LE(4);
  const Vsub = buf.readUInt32LE(8);
  const sigLen = buf.readUInt32LE(12);
  const sig = buf.subarray(16, 16 + sigLen).toString('utf8');
  if (sig !== expectedSig) return null;
  let off = 16 + sigLen + ((4 - ((16 + sigLen) & 3)) & 3);
  const activeVocabIds = new Int32Array(Vsub);
  new Uint8Array(activeVocabIds.buffer).set(buf.subarray(off, off + Vsub * 4));
  off += Vsub * 4;
  const samples = new Array(N);
  for (let i = 0; i < N; i++) {
    const h = new Float32Array(dim);
    new Uint8Array(h.buffer).set(buf.subarray(off, off + dim * 4)); off += dim * 4;
    const baseSub = new Float32Array(Vsub);
    new Uint8Array(baseSub.buffer).set(buf.subarray(off, off + Vsub * 4)); off += Vsub * 4;
    const targetLocal = buf.readInt32LE(off); off += 4;
    const logZRest = buf.readFloatLE(off); off += 4;
    samples[i] = { h, targetLocal, baseSub, logZRest };
  }
  return { samples, activeVocabIds, extractMs: 1 };
}

async function runSovereignDistillation(opts = {}) {
  const rootDir = path.resolve(__dirname, '..');
  const modelPath = opts.modelPath || path.join(rootDir, 'ai', 'models', 'kora_mind_0.5b_es.phm');
  const datasetPath = opts.datasetPath || path.join(rootDir, 'ai', 'datasets', 'kora_master_sft.jsonl');
  const outPath = opts.outPath || path.join(rootDir, 'ai', 'models', 'kora_sovereign_0.5b.phl');
  const powerMode = opts.powerMode || 'eco';
  const rank = opts.rank || 32;
  const epochs = opts.epochs || 36;
  const batchSize = opts.batchSize || 32;
  const lr = opts.lr || 0.01;
  const weightDecay = opts.weightDecay !== undefined ? opts.weightDecay : 0.02;
  const maxExtra = opts.maxExtra !== undefined ? opts.maxExtra : 6;
  const maxAnswerTokens = opts.maxAnswerTokens || 32;
  const useCache = opts.useCache !== false;
  const silent = !!opts.silent;

  if (!fs.existsSync(modelPath)) {
    throw new Error(`Modelo .PHM no encontrado: ${modelPath}`);
  }

  const parsed = loadPhmFileNode(modelPath, { useSharedMemory: true });
  const engine = new PhasorTransformerEngine(parsed, { maxSeqLen: 192 });
  await engine.initMultiThread(powerMode);

  try {
    const sysPrompt = 'Eres Kora-Omnia, asistente honesto, positivo y científico basado en PhasorLang v2.';
    const probeQ = '¿Qué es PhasorLang v2?';
    const generalQ = '¿Cuántos planetas hay en el sistema solar?';

    // 1. Medir generación ANTES de destilar (modelo Qwen base congelado)
    const beforePhasor = engine.generateChat(sysPrompt, probeQ, { maxTokens: 28, temperature: 0.0 });
    const beforeGeneral = engine.generateChat(sysPrompt, generalQ, { maxTokens: 18, temperature: 0.0 });

    // 2. Extraer estados ocultos reales + partición exacta de 97k tokens (con caché binaria verificada)
    const examples = loadExamples(datasetPath, maxExtra);
    const cachePath = path.join(path.dirname(outPath), `.${path.basename(modelPath)}.pfc1.cache`);
    const cacheSig = `${path.basename(modelPath)}:${fs.statSync(modelPath).size}:${examples.length}:${maxAnswerTokens}`;
    let extracted = useCache ? loadFeatureCache(cachePath, cacheSig, engine.arch.dim) : null;
    if (!extracted) {
      extracted = extractDistillationSamples(engine, examples, {
        maxAnswerTokens,
        maxTotalSamples: 900,
        onProgress: silent ? null : (done, total, nSamp) => {
          if (done === total || done % 6 === 0) {
            console.log(`  [Extracción ${powerMode}] ${done}/${total} lecciones (${nSamp} tokens reales)...`);
          }
        }
      });
      if (useCache) saveFeatureCache(cachePath, cacheSig, extracted, engine.arch.dim);
    }

    // 3. Entrenamiento real Mini-Batch AdamW + Cross-Entropy exacto del adaptador .PHL
    const { adapter, metrics } = trainPhasorLoraAdapter(
      engine.arch.dim,
      extracted.samples,
      extracted.activeVocabIds,
      {
        rank,
        alpha: rank,
        epochs,
        batchSize,
        lr,
        weightDecay,
        meta: {
          baseModel: path.basename(modelPath),
          powerMode,
          extractMs: extracted.extractMs,
          examplesUsed: examples.length
        }
      }
    );

    // 4. Guardar archivo binario soberano `.PHL` y recargar desde disco
    const phlBin = adapter.exportPhlBinary();
    fs.writeFileSync(outPath, phlBin);
    const reloaded = PhasorLoraAdapterZeroGC.importPhlBinary(new Uint8Array(fs.readFileSync(outPath)));

    // 5. Acoplar el adaptador `.PHL` en caliente y medir generación DESPUÉS de destilar!
    engine.attachLoraAdapter(reloaded);
    const afterPhasor = engine.generateChat(sysPrompt, probeQ, { maxTokens: 28, temperature: 0.0 });
    const afterGeneral = engine.generateChat(sysPrompt, generalQ, { maxTokens: 18, temperature: 0.0 });

    return {
      modelPath,
      outPath,
      phlBytes: phlBin.length,
      extractMs: extracted.extractMs,
      metrics,
      beforePhasor: beforePhasor.text,
      afterPhasor: afterPhasor.text,
      beforeGeneral: beforeGeneral.text,
      afterGeneral: afterGeneral.text,
      tokPerSec: afterPhasor.tokensPerSec,
      adapter: reloaded
    };
  } finally {
    await engine.destroyMultiThread();
  }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const getArg = (flag, def) => {
    const i = args.indexOf(flag);
    return (i >= 0 && args[i + 1]) ? args[i + 1] : def;
  };
  runSovereignDistillation({
    modelPath: getArg('--model', undefined),
    datasetPath: getArg('--dataset', undefined),
    outPath: getArg('--out', undefined),
    powerMode: getArg('--mode', 'eco'),
    rank: Number(getArg('--rank', 32)),
    epochs: Number(getArg('--epochs', 28))
  }).then(r => {
    console.log('\n✅ Destilación Soberana Phasor-LoRA (.PHL) completada:');
    console.log(`   Archivo : ${r.outPath} (${(r.phlBytes / 1024).toFixed(1)} KB)`);
    console.log(`   Loss    : ${r.metrics.initialLoss} -> ${r.metrics.finalLoss} (PPL: ${r.metrics.initialPpl} -> ${r.metrics.finalPpl})`);
    console.log(`   Top-1   : ${r.metrics.top1BeforePct}% -> ${r.metrics.top1AfterPct}% (${r.metrics.paramCount} params, ${r.metrics.trainMs} ms)`);
    console.log(`   ANTES   : "${r.beforePhasor}"`);
    console.log(`   DESPUÉS : "${r.afterPhasor}"`);
    console.log(`   General : "${r.afterGeneral}" (${r.tokPerSec} tok/s)`);
  }).catch(err => {
    console.error('❌ Error en destilación:', err);
    process.exit(1);
  });
}

module.exports = {
  CORE_SOVEREIGN_EXAMPLES,
  runSovereignDistillation
};
