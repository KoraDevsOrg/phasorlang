'use strict';

// ============================================================================
// EXP 65: MEMORIA EPISÓDICA DE HILO, CAMBIO DE TEMA Y RETOMA POR DOMINIO
//         Hilo continuo -> "cambio de tema" (archiva) -> Nuevo tema ->
//         "retomar tema de comida" (restaura episodio exacto) -> "resumelo"
// ============================================================================

const fs = require('fs');
const path = require('path');
const { KoraBrainV2ZeroGC } = require('../../compiler/kora_brain_v2');
const { PhasorWorkingMemoryZeroGC } = require('../../compiler/phasor_global_workspace');

function runExperiment65() {
  console.log('\n==============================================================================================');
  console.log('  EXP 65: MEMORIA EPISÓDICA DE HILO ("cambio de tema" + "retomar tema de comida")             ');
  console.log('==============================================================================================');

  const brain = new KoraBrainV2ZeroGC(false);
  const phbPath = path.join(__dirname, '..', '..', 'ai', 'models', 'kora_brain_weights.phb');
  if (fs.existsSync(phbPath)) {
    brain.importPhbWeightsBinary(new Uint8Array(fs.readFileSync(phbPath)));
  }

  const wm = new PhasorWorkingMemoryZeroGC();

  // Turno 1: Tema A (Comida / Maillard)
  const q1 = '¿Qué es la reacción de Maillard en cocina y por qué lo dorado sabe mejor?';
  const r1 = brain.query(q1, 'amigo');
  wm.rememberTurn(q1, r1.answer, r1.source, r1.neuron);

  // Turno 2: Seguimiento dentro del mismo hilo ("como lo hago?")
  const f1 = wm.resolveFollowUp('como lo hago?', brain);
  if (f1 && f1.resolved) wm.rememberTurn('como lo hago?', f1.answer, 'Memoria Conversacional', null);
  const sameThreadOk = Boolean(f1 && f1.resolved && wm.activeEpisode.turns.length === 2);

  // Turno 3: "cambio de tema" -> archiva Comida y deja contexto limpio
  const sw = wm.handleTopicCommand('cambio de tema');
  const switchOk = Boolean(sw && sw.handled && sw.action === 'switch_topic' && wm.activeEpisode === null && wm.episodes.length === 1);
  // Verificar que tras "cambio de tema", "como lo hago?" ya NO contamina con el tema anterior!
  const cleanAfterSwitch = wm.resolveFollowUp('como lo hago?', brain) === null;

  // Turno 4: Tema B (Historia / Revolución Francesa)
  const q2 = '¿Cuáles fueron las causas económicas y políticas de la Revolución Francesa de 1789?';
  const r2 = brain.query(q2, 'cientifico');
  wm.rememberTurn(q2, r2.answer, r2.source, r2.neuron);
  const topicBActive = Boolean(wm.activeEpisode && /revoluci[oó]n/i.test(wm.activeEpisode.label));

  // Turno 5: "retomar tema de comida" -> busca por sinónimo (comida -> cocina/maillard), archiva Historia y restaura Comida!
  const rec = wm.handleTopicCommand('retomar tema de comida');
  const recallOk = Boolean(
    rec && rec.handled && rec.action === 'recall_topic' &&
    /maillard/i.test(rec.recalledLabel) &&
    rec.turnsInEpisode === 2 &&
    wm.episodes.length === 1 // Historia quedó archivada!
  );

  // Turno 6: "resumelo" ahora debe resumir MAILLARD (Comida), NO Revolución Francesa!
  const sumAfterRecall = wm.resolveFollowUp('resumelo', brain);
  const resumeMatchesRecalled = Boolean(
    sumAfterRecall && sumAfterRecall.resolved &&
    /maillard/i.test(sumAfterRecall.answer) &&
    !/1789/.test(sumAfterRecall.answer)
  );

  console.log(`  [Hilo A  ]  Maillard (2 turnos)       | OK=${sameThreadOk}`);
  console.log(`  [Cambio  ]  "cambio de tema"          | OK=${switchOk} | Limpio=${cleanAfterSwitch}`);
  console.log(`  [Hilo B  ]  Revolución Francesa 1789  | OK=${topicBActive}`);
  console.log(`  [Retoma  ]  "retomar tema de comida"  | OK=${recallOk} (Restauró: "${rec ? rec.recalledLabel : 'null'}")`);
  console.log(`  [Continu.]  "resumelo" -> Maillard    | OK=${resumeMatchesRecalled}`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    continuousThreadMemoryTracksTurns: sameThreadOk,
    topicSwitchArchivesAndCleansContext: switchOk && cleanAfterSwitch,
    secondTopicRunsIndependently: topicBActive,
    topicRecallBySynonymRestoresEpisode: recallOk,
    followUpContinuesRestoredEpisode: resumeMatchesRecalled
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp65_episodic_thread_topic_memory',
    title: 'Exp 65: Memoria Episódica de Hilo, Cambio de Tema y Retoma por Dominio',
    pass: Object.values(gates).every(Boolean),
    metrics: { sameThreadOk, switchOk, recallOk, resumeMatchesRecalled },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment65();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment65 };
