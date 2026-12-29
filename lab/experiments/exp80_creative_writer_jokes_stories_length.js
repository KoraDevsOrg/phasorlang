'use strict';

// ============================================================================
// EXP 80: ESCRITOR CREATIVO SIN .PHM (CHISTES + VARIANTES + CUENTOS INVENTADOS
//         + CONTROL ESTANDARIZADO DE LONGITUD: CORTO, LARGO, RENGLONES, LETRAS)
// ============================================================================

const { PhasorCreativeWriterZeroGC } = require('../../compiler/phasor_creative_writer');

function runExperiment80() {
  console.log('\n==============================================================================================');
  console.log('  EXP 80: ESCRITOR CREATIVO SIN .PHM (CHISTES + CUENTOS + CONTROL EXACTO DE LONGITUD)         ');
  console.log('==============================================================================================');

  const w = new PhasorCreativeWriterZeroGC();

  // 1. Chistes variados sin repetir consecutivamente
  const j1 = w.handlePrompt('crea un chiste de programadores');
  const j2 = w.handlePrompt('crea otro chiste de programadores');
  const jCoc = w.handlePrompt('crea un chiste de cocina');
  const jokesOk = j1 && j2 && j1.body !== j2.body && jCoc && jCoc.category === 'cocina';

  // 2. Cuento CORTO (2 a 3 párrafos)
  const sShort = w.handlePrompt('crea un cuento corto sobre un perro astronauta');
  const shortOk = sShort && sShort.metrics.paragraphs >= 2 && sShort.metrics.paragraphs <= 3 && sShort.body.toLowerCase().includes('perro astronauta');

  // 3. Cuento LARGO (> 4 párrafos largos!)
  const sLong = w.handlePrompt('inventa un cuento largo sobre un dragón pastelero');
  const longOk = sLong && sLong.metrics.paragraphs >= 5 && sLong.metrics.chars >= 1100;

  // 4. Control exacto de RENGLONES (8 renglones exactos!)
  const sLines = w.handlePrompt('crea un cuento de 8 renglones sobre un robot músico');
  const linesOk = sLines && sLines.body.split('\n').length === 8;

  // 5. Control exacto de LETRAS (exactamente 300 letras!)
  const sChars = w.handlePrompt('escribe un cuento de 300 letras sobre un gato pirata');
  const charsOk = sChars && sChars.body.length === 300;

  // 6. Acción sobre el cuento justo anterior ("toma el cuento anterior y ponlo para visualizar" / "en 6 renglones")
  const prevVis = w.detectPreviousTurnAction('toma el cuento anterior y ponlo para visualizar');
  const prevRef = w.detectPreviousTurnAction('toma el cuento anterior y ponlo en 6 renglones');
  const prevActionOk = prevVis && prevVis.action === 'visualize' && prevVis.sourceText.length === 300
    && prevRef && prevRef.action === 'reformat_length' && prevRef.result.body.split('\n').length === 6;

  console.log(`  [Chistes ]  Prog1!=Prog2=${j1.body !== j2.body} | Cocina=${jCoc.category}`);
  console.log(`  [Corto   ]  Párrafos=${sShort.metrics.paragraphs} (2..3) | Letras=${sShort.metrics.chars}`);
  console.log(`  [Largo   ]  Párrafos=${sLong.metrics.paragraphs} (>4) | Letras=${sLong.metrics.chars}`);
  console.log(`  [Renglon ]  Solicitado=8 -> Generado=${sLines.body.split('\n').length}`);
  console.log(`  [Letras  ]  Solicitado=300 -> Generado=${sChars.body.length}`);
  console.log(`  [Encaden.]  Visualizar=${prevVis.action} (${prevVis.sourceText.length} chars) | Re-estandarizar=6 renglones (${prevRef.result.body.split('\n').length})`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    jokesVariedNoImmediateRepeat: jokesOk,
    shortStoryTwoToThreeParagraphs: shortOk,
    longStoryMoreThanFourLongParagraphs: longOk,
    exactLineCountStandardized: linesOk,
    exactCharCountStandardized: charsOk,
    previousTurnVisualizeAndReformatAction: prevActionOk
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp80_creative_writer_jokes_stories_length',
    title: 'Exp 80: Escritor Creativo Sin .PHM (Chistes, Cuentos y Control Exacto de Longitud)',
    pass: Object.values(gates).every(Boolean),
    metrics: { shortParas: sShort.metrics.paragraphs, longParas: sLong.metrics.paragraphs, exactLines: sLines.body.split('\n').length, exactChars: sChars.body.length },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment80();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment80 };
