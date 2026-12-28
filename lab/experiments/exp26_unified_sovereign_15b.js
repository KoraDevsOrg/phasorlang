'use strict';

// ============================================================================
// EXP 26: MODELO ÚNICO SOBERANO UNIFICADO 1.5B (`kora_sovereign_1.5b_unified.phm`)
//         + AUDITORÍA ANTI-DELIRIO EN PREGUNTAS ABIERTAS ("que modelo estas utilzando?")
//
// Valida:
//   1. Empaquetado de 1 solo archivo soberano `kora_sovereign_1.5b_unified.phm`
//      que contiene el Transformer 1.5B (Q4_0_SOA) + los pesos reales `.PHB` 512-D
//      (101 neuronas: Identidad, Valores, PhasorLang v2 y Física G1–G4).
//   2. Auto-hidratación de `KoraBrainV2ZeroGC` desde el bloque `embeddedPhb` del
//      propio archivo `.PHM` (0 archivos extra, 1 clic).
//   3. Respuesta coherente y 0 delirios ante la pregunta exacta del usuario
//      ("que modelo estas utilzando?") tanto en ruta rápida (<1 ms) como en
//      generación abierta del Transformer 1.5B (🌿 Eco ≤25% CPU).
//   4. Apps `kora_omnia_agent.html` y `koradevs_hub_v2.html` actualizadas y válidas.
// ============================================================================

const fs = require('fs');
const path = require('path');
const { buildAndVerifyUnified15B } = require('../../tools/unify_sovereign_model');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

async function runExperiment26() {
  console.log('\n==============================================================================================');
  console.log('  EXP 26: MODELO ÚNICO SOBERANO 1.5B (.PHM + .PHB) & AUDITORÍA ANTI-DELIRIO EN ESPAÑOL');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const r = await buildAndVerifyUnified15B({ powerMode: 'eco' });

  const omniaBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(omniaBuilt.outPath, 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (m) {
    new Function(m[1]);
    appValid = !m[1].includes('module.exports') && !m[1].includes('require(') && html.includes('embeddedPhbBytes');
  }

  const noDelirium = !/asesinar|operacion 402|segunda fuente 3/i.test(r.llmOpenModelAnswer)
    && /kora|modelo|phasor|local|asistente/i.test(r.llmOpenModelAnswer);
  const solarOk = /8|ocho/i.test(r.llmOpenSolarAnswer) && /planeta/i.test(r.llmOpenSolarAnswer);

  console.log(`  [Unificado]   kora_sovereign_1.5b_unified.phm | ${(r.outBytes / 1e6).toFixed(1)} MB (incluye ${(r.embeddedPhbBytes / 1024).toFixed(1)} KB .PHB = ${r.neuronsLoaded} n.)`);
  console.log(`  [Ruta <1ms]   "que modelo estas utilzando?"   | OK=${r.brainIdentityMatched} | Física G4 OK=${r.brainPhysicsOk}`);
  console.log(`  [1.5B Libre]  "${r.llmOpenModelAnswer.replace(/\n/g, ' ').slice(0, 92)}"`);
  console.log(`  [1.5B Solar]  "${r.llmOpenSolarAnswer.replace(/\n/g, ' ').slice(0, 72)}" (${r.ecoTokPerSec} tok/s 🌿 Eco)`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    unifiedSingleFileContainsPhbAndPhm: fs.existsSync(r.outPath) && r.neuronsLoaded >= 100 && r.embeddedPhbBytes > 200000,
    fastBrainAnswersIdentityAndGrade4: r.brainIdentityMatched && r.brainPhysicsOk,
    open15BCoherentZeroDelirium: noDelirium && solarOk,
    omniaAutoLoadsEmbeddedPhbValid: appValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    unifiedMB: Number((r.outBytes / 1e6).toFixed(1)),
    neuronsEmbedded: r.neuronsLoaded,
    ecoTokPerSec: r.ecoTokPerSec,
    gates
  };
}

if (require.main === module) {
  runExperiment26().then(r => {
    if (!Object.values(r.gates).every(Boolean)) process.exit(1);
  }).catch(err => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { runExperiment26 };
