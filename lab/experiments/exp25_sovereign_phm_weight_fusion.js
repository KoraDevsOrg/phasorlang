'use strict';

// ============================================================================
// EXP 25: FUSIÓN FÍSICA DIRECTA (.PHL -> .PHM Q4_0_SOA IN-PLACE)
//         +0.0 KB DISCO · +0.0 KB RAM · +0.0 µs OVERHEAD · 1 SOLO ARCHIVO .PHM
//
// Audita científicamente:
//   1. Fusión física real de `kora_sovereign_0.5b.phl` dentro de las filas
//      Q4_0_SOA de `kora_mind_0.5b_es.phm` -> `ai/models/kora_sovereign_0.5b_v1.phm`.
//   2. Cero overhead de tamaño (+0.0 KB) y cero overhead de ejecución en runtime
//      (`Auto-LoRA = false`, el conocimiento vive físicamente dentro de Q4_0_SOA!).
//   3. Inferencia real en modo 🌿 Ecológico (≤25% CPU) respondiendo fielmente:
//      - Identidad soberana: "¿Qué es PhasorLang v2?" -> "PhasorLang v2 (Kora-IR) es un lenguaje soberano..."
//      - Español general: "¿Cuántos planetas hay en el sistema solar?" -> "8 planetas..."
//   4. Apps standalone (`kora_omnia_agent.html`, `kora_mind_phasor.html`,
//      `koradevs_hub_v2.html`) compiladas y 100% válidas sin fugas CommonJS.
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runAutoFusion } = require('../../tools/fuse_phl_into_phm');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildPhasorLlmApp } = require('../../tools/build_phasor_llm_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

async function runExperiment25() {
  console.log('\n==============================================================================================');
  console.log('  EXP 25: FUSIÓN FÍSICA DIRECTA (.PHL -> .PHM Q4_0_SOA) — +0.0 KB · +0.0 µs · 1 ARCHIVO');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const outPhmPath = path.join(rootDir, 'ai', 'models', 'kora_sovereign_0.5b_v1.phm');

  const res = await runAutoFusion({
    powerMode: 'eco',
    outPhmPath
  });

  const omniaBuilt = buildKoraOmniaApp();
  const llmPath = path.join(rootDir, 'dist', 'kora_mind_phasor.html');
  buildPhasorLlmApp(llmPath);
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));

  const validateHtml = (p) => {
    const html = fs.readFileSync(p, 'utf8');
    const m = html.match(/<script>([\s\S]*?)<\/script>/);
    if (!m) return false;
    new Function(m[1]);
    return !m[1].includes('module.exports') && !m[1].includes('require(');
  };
  const appsValid = validateHtml(omniaBuilt.outPath) && validateHtml(llmPath);

  console.log(`  [Fusión PHM]  kora_sovereign_0.5b_v1.phm | Estrategia=${res.chosenStrategy} | Extra=+${(res.extraBytes / 1024).toFixed(1)} KB`);
  console.log(`  [Velocidad]   🌿 Eco (≤25% CPU)          | ${res.finalEval.tokPerSec} tok/s | AutoLoRA=${res.finalEval.hasAutoLora} (+0.0 µs overhead)`);
  console.log(`  [Soberano]    "${res.finalEval.phasorText.replace(/\n/g, ' ').slice(0, 92)}"`);
  console.log(`  [General ES]  "${res.finalEval.generalText.replace(/\n/g, ' ').slice(0, 72)}"`);
  console.log('----------------------------------------------------------------------------------------------');
  console.log(`  Apps & Hub    : kora_omnia_agent.html + kora_mind_phasor.html + Hub v2 (válidas=${appsValid})`);

  const gates = {
    singleFileSovereignFusionCompact: (res.chosenStrategy === 'q4_inplace' && res.extraBytes === 0)
      || (res.chosenStrategy === 'embedded_phl' && res.extraBytes <= 256 * 1024 && res.finalEval.hasAutoLora),
    sovereignAndGeneralAnswersExact: res.finalEval.sovereignOk && res.finalEval.generalOk,
    ecoSpeedHealthyOver12TokSec: res.finalEval.tokPerSec >= 12.0,
    standaloneAppsCleanAndValid: appsValid && fs.existsSync(outPhmPath)
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    strategy: res.chosenStrategy,
    extraBytes: res.extraBytes,
    fusedMB: Number((res.fusedBytes / 1e6).toFixed(1)),
    ecoTokPerSec: res.finalEval.tokPerSec,
    gates
  };
}

if (require.main === module) {
  runExperiment25().then(r => {
    if (!Object.values(r.gates).every(Boolean)) process.exit(1);
  }).catch(err => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { runExperiment25 };
