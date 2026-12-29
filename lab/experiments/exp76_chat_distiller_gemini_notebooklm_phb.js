'use strict';

// ============================================================================
// EXP 76: DESTILADOR UNIVERSAL DE CONVERSACIONES (GEMINI TAKEOUT JSON/HTML,
//         NOTEBOOKLM MARKDOWN, IPYNB) -> CEREBRO .PHB 512-D (SIN .PHM!)
// ============================================================================

const { KoraBrainV2ZeroGC } = require('../../compiler/kora_brain_v2');
const { distillContentToPairs, trainDistilledPairsIntoBrain } = require('../../compiler/phasor_chat_distiller');

function runExperiment76() {
  console.log('\n==============================================================================================');
  console.log('  EXP 76: DESTILADOR DE CHATS (GEMINI TAKEOUT / NOTEBOOKLM / IPYNB) -> .PHB SIN .PHM         ');
  console.log('==============================================================================================');

  // 1. Muestra realista de Google Takeout Gemini JSON
  const geminiJson = JSON.stringify([
    {
      header: 'Aplicaciones de Gemini',
      title: 'Preguntaste ¿Cómo funciona una carta de Smith en telecomunicaciones?',
      safeHtmlItem: [{ html: '<p>La Carta de Smith es un ábaco polar que mapea el plano complejo de impedancias al plano del coeficiente de reflexión Gamma dentro del círculo unitario.</p>' }]
    },
    {
      header: 'Aplicaciones de Gemini',
      title: 'Prompted What is PhasorLang Zero-GC invariant?',
      subtitles: [{ name: 'The Zero-GC invariant forbids heap allocations inside tick and render loops, using flat SoA TypedArrays for stable 60-120 FPS.' }]
    }
  ]);

  // 2. Muestra realista de NotebookLM Markdown (Study Guide)
  const notebookMd = `# Principio de Mínima Acción en Física\nToda trayectoria física clásica hace estacionaria la integral de la acción S = ∫ L(q, q̇, t) dt, de donde emergen las ecuaciones de Euler-Lagrange.\n\n## Fermentación de Masa Madre\nUna masa madre activa combina levaduras salvajes y bacterias lácticas que degradan el gluten y generan ácidos orgánicos que mejoran la digestibilidad del pan.`;

  // 3. Muestra realista de Jupyter Notebook (.ipynb)
  const sampleIpynb = JSON.stringify({
    cells: [
      { cell_type: 'markdown', source: ['# Cálculo de Inductancia de Bobina\n', 'La inductancia de un solenoide largo es L = μ0 * N^2 * A / l en henrios.'] }
    ]
  });

  const p1 = distillContentToPairs(geminiJson, 'MyActivity.json');
  const p2 = distillContentToPairs(notebookMd, 'guia_notebooklm.md');
  const p3 = distillContentToPairs(sampleIpynb, 'Grafico de bobina.ipynb');
  const all = [...p1, ...p2, ...p3];

  const brain = new KoraBrainV2ZeroGC();
  const st1 = trainDistilledPairsIntoBrain(brain, all);
  const st2 = trainDistilledPairsIntoBrain(brain, all); // Segunda pasada -> 100% deduplicación!

  // 4. Consulta directa SIN .PHM
  const t0 = performance.now();
  const rSmith = brain.query('¿Cómo funciona una carta de Smith en telecomunicaciones?');
  const rBobina = brain.query('Cálculo de Inductancia de Bobina');
  const rMasa = brain.query('Fermentación de Masa Madre');
  const qMs = performance.now() - t0;

  const parseOk = p1.length === 2 && p2.length === 2 && p3.length === 1;
  const dedupOk = st1.trainedCount === 5 && st2.trainedCount === 0 && st2.skippedDuplicates === 5;
  const recallOk = rSmith.matched && rSmith.answer.includes('reflexión')
    && rBobina.matched && rBobina.answer.includes('solenoide')
    && rMasa.matched && rMasa.answer.includes('levaduras');

  console.log(`  [Parse   ]  GeminiJSON=${p1.length} | NotebookMD=${p2.length} | IPYNB=${p3.length} | Total=${all.length}`);
  console.log(`  [Entreno ]  Pasada1=+${st1.trainedCount} neuronas | Pasada2=+${st2.trainedCount} (${st2.skippedDuplicates} dup omitidos)`);
  console.log(`  [Recall  ]  3/3 temas recuperados SIN .PHM en ${qMs.toFixed(2)} ms`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    multiFormatDistillationOk: parseOk,
    deduplicationZeroDupOk: dedupOk,
    instantPhbRecallWithoutPhm: recallOk && qMs < 50
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp76_chat_distiller_gemini_notebooklm_phb',
    title: 'Exp 76: Destilador Universal de Chats (Gemini / NotebookLM / IPYNB) -> .PHB sin .PHM',
    pass: Object.values(gates).every(Boolean),
    metrics: { parsed: all.length, trained: st1.trainedCount, qMs: Number(qMs.toFixed(2)) },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment76();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment76 };
