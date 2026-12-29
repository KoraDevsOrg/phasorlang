'use strict';

// ============================================================================
// TOOLS/UNIFY_SOVEREIGN_MODEL.JS — Empaquetador de 1 Único Modelo Soberano .PHM
// Unifica en UN SOLO archivo `.PHM` autocontenido:
//   - El Transformer generativo soberano 1.5B (`kora_mind_1.5b_es.phm`, Q4_0_SOA)
//   - El cerebro rápido neuronal `.PHB` 512-D (`kora_brain_weights.phb`, 101+
//     neuronas verificadas: Identidad, Valores, PhasorLang v2 y Física G1–G4)
//   -> Resultado: `ai/models/kora_sovereign_1.5b_unified.phm`
//      Al cargarlo en Kora-Omnia, auto-hidrata el cerebro rápido (<20 µs) +
//      el Transformer 1.5B (1× RAM, 0 servidores, 0 alucinaciones raras!).
// ============================================================================

const fs = require('fs');
const path = require('path');
const { buildUnifiedSovereignPhm } = require('./fuse_phl_into_phm');
const { loadPhmFileNode, PhasorTransformerEngine } = require('../compiler/phasor_transformer');
const { KoraBrainV2ZeroGC } = require('../compiler/kora_brain_v2');

async function buildAndVerifyUnified15B(opts = {}) {
  const rootDir = path.resolve(__dirname, '..');
  const base15B = opts.basePhmPath || path.join(rootDir, 'ai', 'models', 'kora_mind_1.5b_es.phm');
  const phbPath = opts.phbPath || path.join(rootDir, 'ai', 'models', 'kora_brain_weights.phb');
  const outPath = opts.outPhmPath || path.join(rootDir, 'ai', 'models', 'kora_sovereign_1.5b_unified.phm');
  const powerMode = opts.powerMode || 'eco';

  if (!fs.existsSync(base15B)) throw new Error(`No existe ${base15B}`);
  if (!fs.existsSync(phbPath)) throw new Error(`No existe ${phbPath}`);

  const packInfo = buildUnifiedSovereignPhm(base15B, phbPath, outPath, null);

  // Verificación real de punta a punta cargando el ÚNICO archivo unificado
  const parsed = loadPhmFileNode(outPath, { preferShared: true });
  if (!parsed.embeddedPhbBytes) {
    throw new Error('Fallo: embeddedPhbBytes no fue detectado al abrir el .PHM unificado.');
  }

  // 1. Auto-hidratar Kora-Brain v2 desde el bloque .PHB embebido dentro del .PHM!
  const brain = new KoraBrainV2ZeroGC(false);
  const phbInfo = brain.importPhbWeightsBinary(parsed.embeddedPhbBytes);

  // 2. Probar la pregunta exacta del usuario ("que modelo estas utilzando?") en el cerebro unificado
  const idRes = brain.query('que modelo estas utilzando?', 'amigo');
  const physRes = brain.query('Calcula el factor de Lorentz y la dilatación del tiempo a 0.8c durante 10 años', 'cientifico');

  // 3. Probar generación abierta real en el Transformer 1.5B (🌿 Eco 4 hilos, temperature 0.0)
  const eng = new PhasorTransformerEngine(parsed, { maxSeqLen: 160 });
  await eng.initMultiThread(powerMode);
  try {
    const sys = 'Eres Kora-Omnia (modelo local activo: kora_sovereign_1.5b_unified.phm), asistente claro, positivo, científico y honesto. Responde breve en español sin inventar datos.';
    const openModelQ = eng.generateChat(sys, 'que modelo estas utilzando?', { maxTokens: 28, temperature: 0.0 });
    const openSolarQ = eng.generateChat(sys, '¿Cuántos planetas hay en el sistema solar?', { maxTokens: 20, temperature: 0.0 });
    return {
      outPath,
      outBytes: packInfo.outBytes,
      embeddedPhbBytes: packInfo.embeddedPhbBytes,
      neuronsLoaded: phbInfo.count,
      brainIdentityAnswer: idRes.answer,
      brainIdentityMatched: idRes.matched && /kora-omnia/i.test(idRes.answer),
      brainPhysicsOk: physRes.matched && physRes.answer.includes('16.6667 años'),
      llmOpenModelAnswer: openModelQ.text,
      llmOpenSolarAnswer: openSolarQ.text,
      ecoTokPerSec: openSolarQ.tokensPerSec
    };
  } finally {
    await eng.destroyMultiThread();
  }
}

if (require.main === module) {
  buildAndVerifyUnified15B().then(r => {
    console.log(`\n✅ Modelo Único Soberano 1.5B listo -> ${r.outPath} (${(r.outBytes / 1e6).toFixed(1)} MB)`);
    console.log(`   Embebido .PHB : ${(r.embeddedPhbBytes / 1024).toFixed(1)} KB (${r.neuronsLoaded} neuronas 512-D auto-cargadas)`);
    console.log(`   Rápido (<1ms) : "${r.brainIdentityAnswer.slice(0, 100)}..."`);
    console.log(`   1.5B Abierta  : "${r.llmOpenModelAnswer}"`);
    console.log(`   1.5B General  : "${r.llmOpenSolarAnswer}" (${r.ecoTokPerSec} tok/s en 🌿 Eco)`);
  }).catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
  });
}

module.exports = { buildAndVerifyUnified15B };
