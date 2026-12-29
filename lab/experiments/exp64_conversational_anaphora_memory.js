'use strict';

// ============================================================================
// EXP 64: MEMORIA DE TRABAJO CONVERSACIONAL Y RESOLUCIÓN DE ANÁFORA / ELIPSIS
//         ("¿cómo lo hago?", "explícame más", "resúmelo", "dame un ejemplo")
//         sin perder Honestidad Radical ([NO LO SÉ]) en temas desconocidos.
// ============================================================================

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../../compiler/kora_brain_v2');
const { PhasorWorkingMemoryZeroGC } = require('../../compiler/phasor_global_workspace');

function runExperiment64() {
  console.log('\n==============================================================================================');
  console.log('  EXP 64: MEMORIA DE TRABAJO CONVERSACIONAL Y ANÁFORA EN ESPAÑOL ("¿cómo lo hago?")           ');
  console.log('==============================================================================================');

  const brain = new KoraBrainV2ZeroGC(false);
  const phbPath = path.join(__dirname, '..', '..', 'ai', 'models', 'kora_brain_weights.phb');
  if (fs.existsSync(phbPath)) {
    brain.importPhbWeightsBinary(new Uint8Array(fs.readFileSync(phbPath)));
  }

  const wm = new PhasorWorkingMemoryZeroGC();

  // Escenario 1 (exacto de la captura del usuario): Maillard -> "como lo hago?"
  const q1 = '¿Qué es la reacción de Maillard en cocina y por qué lo dorado sabe mejor?';
  const r1 = brain.query(q1, 'amigo');
  wm.rememberTurn(q1, r1.answer, r1.source, r1.neuron);
  const f1 = wm.resolveFollowUp('como lo hago?', brain);
  const howToOk = Boolean(
    f1 && f1.resolved && f1.intent === 'how_to' &&
    /maillard/i.test(f1.answer) &&
    /(cocciones secas|saltear|hornear|140|superficie seca)/i.test(f1.answer)
  );

  // Escenario 2: Revolución Francesa -> "explicame mas" (amplía sin repetir la misma neurona)
  const q2 = '¿Cuáles fueron las causas económicas y políticas de la Revolución Francesa de 1789?';
  const r2 = brain.query(q2, 'cientifico');
  wm.rememberTurn(q2, r2.answer, r2.source, r2.neuron);
  const f2 = wm.resolveFollowUp('explicame mas', brain);
  const elaborateOk = Boolean(
    f2 && f2.resolved && f2.intent === 'elaborate' &&
    Array.isArray(f2.relatedIds) && f2.relatedIds.length >= 1 &&
    !f2.relatedIds.includes(r2.neuron.id)
  );

  // Escenario 3: Ceviche peruano -> "resumelo"
  const q3 = '¿Cómo se prepara un ceviche peruano y qué hace el limón al pescado?';
  const r3 = brain.query(q3, 'amigo');
  wm.rememberTurn(q3, r3.answer, r3.source, r3.neuron);
  const f3 = wm.resolveFollowUp('resumelo', brain);
  const summarizeOk = Boolean(f3 && f3.resolved && f3.intent === 'summarize' && f3.answer.length < r3.answer.length + 120);

  // Escenario 4: Pregunta nueva desconocida NO debe ser secuestrada por anáfora -> sigue siendo [NO LO SÉ]
  const f4 = wm.resolveFollowUp('¿Cuál es la contraseña secreta de mi caja fuerte xyz99?', brain);
  const r4 = brain.query('¿Cuál es la contraseña secreta de mi caja fuerte xyz99?', 'amigo');
  const honestyPreserved = (f4 === null) && !r4.matched;

  console.log(`  [Anáfora ]  Maillard -> "como lo hago?" | OK=${howToOk} | Rel=${f1 ? (f1.relatedIds || []).join(',') : 'null'}`);
  console.log(`  [Ampliar ]  Rev. 1789 -> "explicame mas"| OK=${elaborateOk} | Rel=${f2 ? (f2.relatedIds || []).join(',') : 'null'}`);
  console.log(`  [Resumen ]  Ceviche -> "resumelo"       | OK=${summarizeOk}`);
  console.log(`  [Honest. ]  Pregunta desconocida        | Preserved=${honestyPreserved} (f4=${f4}, matched=${r4.matched})`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    maillardHowToAnaphoraResolved: howToOk,
    elaborateWithoutSelfRepetition: elaborateOk,
    summarizeFollowUpWorks: summarizeOk,
    radicalHonestyPreservedOnUnknown: honestyPreserved
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp64_conversational_anaphora_memory',
    title: 'Exp 64: Memoria de Trabajo Conversacional y Resolución de Anáfora/Elipsis en Español',
    pass: Object.values(gates).every(Boolean),
    metrics: { howToOk, elaborateOk, summarizeOk, honestyPreserved },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment64();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment64 };
