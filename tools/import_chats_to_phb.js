'use strict';

// ============================================================================
// CLI: IMPORTAR CONVERSACIONES (GEMINI TAKEOUT / NOTEBOOKLM / MD / IPYNB) -> .PHB
// Uso: node tools/import_chats_to_phb.js <archivo_o_carpeta> [--rebuild]
// Entrena directamente en ai/models/kora_brain_weights.phb SIN requerir .PHM.
// ============================================================================

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../compiler/kora_brain_v2');
const { distillContentToPairs, trainDistilledPairsIntoBrain } = require('../compiler/phasor_chat_distiller');

const SUPPORTED_EXT = new Set(['.json', '.html', '.htm', '.md', '.txt', '.ipynb']);

function collectFiles(targetPath, out = []) {
  const st = fs.statSync(targetPath);
  if (st.isFile()) {
    const ext = path.extname(targetPath).toLowerCase();
    if (SUPPORTED_EXT.has(ext)) out.push(targetPath);
    return out;
  }
  if (st.isDirectory()) {
    for (const entry of fs.readdirSync(targetPath)) {
      collectFiles(path.join(targetPath, entry), out);
    }
  }
  return out;
}

function main() {
  const args = process.argv.slice(2);
  const target = args.find(a => !a.startsWith('--'));
  const shouldRebuild = args.includes('--rebuild');
  if (!target || !fs.existsSync(target)) {
    console.log('Uso: node tools/import_chats_to_phb.js <archivo_o_carpeta> [--rebuild]');
    process.exit(1);
  }

  const phbPath = path.resolve(__dirname, '../ai/models/kora_brain_weights.phb');
  const brain = new KoraBrainV2ZeroGC();
  if (fs.existsSync(phbPath)) {
    const raw = fs.readFileSync(phbPath);
    brain.importPhbWeightsBinary(new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength));
  }
  const beforeCount = brain.neurons.length;

  const files = collectFiles(path.resolve(target));
  const allPairs = [];
  for (const f of files) {
    try {
      const content = fs.readFileSync(f, 'utf8');
      const pairs = distillContentToPairs(content, path.basename(f));
      for (const p of pairs) allPairs.push(p);
    } catch (e) {
      console.warn('⚠️ Omitido', f, ':', e.message);
    }
  }

  const stats = trainDistilledPairsIntoBrain(brain, allPairs, 10000);
  const bin = brain.exportPhbWeightsBinary();
  fs.writeFileSync(phbPath, Buffer.from(bin));

  console.log(`✅ Destilación completada SIN .PHM:`);
  console.log(`   Archivos leídos   : ${files.length}`);
  console.log(`   Pares extraídos   : ${stats.parsedCount}`);
  console.log(`   Neuronas nuevas   : +${stats.trainedCount} (${beforeCount} -> ${stats.totalNeurons})`);
  console.log(`   Duplicados omitid.: ${stats.skippedDuplicates}`);
  console.log(`   Guardado en       : ${phbPath} (${(bin.length / 1024).toFixed(1)} KB)`);

  if (shouldRebuild) {
    require('./build_kora_omnia_app');
  }
}

if (require.main === module) main();
