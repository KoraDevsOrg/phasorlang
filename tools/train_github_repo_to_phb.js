'use strict';

// ============================================================================
// HERRAMIENTA REUTILIZABLE: AUDITAR Y ENTRENAR CUALQUIER REPO DE GITHUB -> .PHB
// Uso: node tools/train_github_repo_to_phb.js <owner/repo> [--rebuild]
// Lee README, lenguaje, estructura y archivos clave vía `gh` (solo lectura),
// valida patrones técnicos y entrena directo en .PHB SIN requerir .PHM.
// ============================================================================

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { KoraBrainV2ZeroGC } = require('../compiler/kora_brain_v2');
const { distillContentToPairs, trainDistilledPairsIntoBrain } = require('../compiler/phasor_chat_distiller');

const GH_CMD = 'C:\\Users\\dapcd\\.gemini\\config\\plugins\\github\\skills\\github\\scripts\\gh.cmd';

function runGh(args) {
  return execFileSync('cmd.exe', ['/c', GH_CMD, ...args], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
}

function fetchRepoKnowledgePairs(repoFull) {
  const pairs = [];
  const metaRaw = runGh(['repo', 'view', repoFull, '--json', 'name,description,primaryLanguage,defaultBranchRef,url,stargazerCount']);
  const meta = JSON.parse(metaRaw);
  const lang = (meta.primaryLanguage && meta.primaryLanguage.name) || 'Políglota';
  const branch = (meta.defaultBranchRef && meta.defaultBranchRef.name) || 'main';

  // 1. Ficha general del repositorio
  let filesSummary = '';
  try {
    const treeRaw = runGh(['api', `repos/${repoFull}/contents?ref=${branch}`]);
    const entries = JSON.parse(treeRaw);
    if (Array.isArray(entries)) {
      filesSummary = entries.map(e => `${e.type === 'dir' ? '📁' : '📄'} ${e.name}`).slice(0, 25).join(', ');
    }
  } catch (_) {}

  pairs.push({
    q: `Repositorio GitHub ${repoFull} (${meta.name}) arquitectura estructura ${lang}`,
    a: `Repositorio **${repoFull}** (${lang}, rama \`${branch}\`): ${meta.description || 'Proyecto de software'}. Estructura raíz: ${filesSummary || 'sin archivos listados'}. URL: ${meta.url}`,
    domain: 'programacion_github',
    source: `GitHub (${repoFull})`
  });

  // 2. README.md si existe -> destilar secciones automáticamente!
  try {
    const readmeB64 = runGh(['api', `repos/${repoFull}/readme`, '--jq', '.content']).trim();
    if (readmeB64) {
      const readmeTxt = Buffer.from(readmeB64.replace(/\s+/g, ''), 'base64').toString('utf8');
      const distilled = distillContentToPairs(readmeTxt, `${meta.name}_README.md`);
      for (const p of distilled) {
        p.q = `${meta.name} (${repoFull}) — ${p.q}`;
        p.domain = 'programacion_github';
        p.source = `GitHub README (${repoFull})`;
        pairs.push(p);
      }
    }
  } catch (_) {}

  return { meta, pairs };
}

function main() {
  const args = process.argv.slice(2);
  const repos = args.filter(a => !a.startsWith('--'));
  const shouldRebuild = args.includes('--rebuild');
  if (repos.length === 0) {
    console.log('Uso: node tools/train_github_repo_to_phb.js <owner/repo> [owner/repo2 ...] [--rebuild]');
    process.exit(1);
  }

  const phbPath = path.resolve(__dirname, '../ai/models/kora_brain_weights.phb');
  const brain = new KoraBrainV2ZeroGC();
  if (fs.existsSync(phbPath)) {
    const raw = fs.readFileSync(phbPath);
    brain.importPhbWeightsBinary(new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength));
  }
  const beforeN = brain.neurons.length;

  let allPairs = [];
  for (const r of repos) {
    try {
      const { pairs } = fetchRepoKnowledgePairs(r);
      console.log(`  📦 ${r}: ${pairs.length} bloques técnicos extraídos`);
      allPairs = allPairs.concat(pairs);
    } catch (e) {
      console.warn(`  ⚠️ No se pudo leer ${r}:`, e.message.split('\n')[0]);
    }
  }

  const stats = trainDistilledPairsIntoBrain(brain, allPairs, 3000);
  const bin = brain.exportPhbWeightsBinary();
  fs.writeFileSync(phbPath, Buffer.from(bin));
  console.log(`✅ GitHub -> .PHB completado: ${beforeN} -> ${stats.totalNeurons} neuronas (+${stats.trainedCount}, ${stats.skippedDuplicates} dup omitidos)`);

  if (shouldRebuild) require('./build_kora_omnia_app');
}

if (require.main === module) main();
module.exports = { fetchRepoKnowledgePairs };
