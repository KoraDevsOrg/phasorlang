'use strict';

const { LOGIC_IQ_LESSONS } = require('../../ai/curriculum/logic_iq_course.js');
const { PhasorLogicDeductionLobeZeroGC } = require('../../compiler/phasor_logic_lobes.js');

function runExperiment58() {
  const lobe = new PhasorLogicDeductionLobeZeroGC();

  const tests = [
    { name: 'Serie cuadrática (2,6,12,20,30 -> 42)', q: 'Completa la secuencia: 2, 6, 12, 20, 30', expect: 42 },
    { name: 'Serie cúbica (1,8,27,64,125 -> 216)', q: '¿Qué número sigue en la serie: 1, 8, 27, 64, 125?', expect: 216 },
    { name: 'Progresión geométrica (3,6,12,24 -> 48)', q: 'Completa el patrón: 3, 6, 12, 24', expect: 48 },
    { name: 'Fibonacci (1,1,2,3,5,8,13 -> 21)', q: 'Siguiente número en la secuencia: 1, 1, 2, 3, 5, 8, 13', expect: 21 },
    { name: 'Onda periódica (5,-5,5,-5,5 -> -5)', q: 'Completa la serie periódica: 5, -5, 5, -5, 5', expect: -5 },
    { name: 'Modular AIME (2^100 mod 7 = 2)', q: 'Encuentra el residuo de dividir 2^100 entre 7', expect: 2 },
    { name: 'Modular grande (3^50 mod 11 = 1)', q: 'Calcula 3^50 mod 11', expect: 1 },
    { name: 'GSM8K Tren 2 tramos (400 km)', q: 'Un tren va a 80 km/h durante 3.5 horas y luego a 60 km/h por 2 horas, ¿cuántos km recorre?', expect: 400 },
    { name: 'CRT Tasas Paralelas (5 min)', q: 'Si 5 máquinas hacen 5 piezas en 5 minutos, ¿cuánto tardan 100 máquinas en hacer 100 piezas?', expect: 5 },
    { name: 'Ordenamiento carrera (2do)', q: 'En una carrera adelantas al segundo lugar, ¿en qué posición quedas?', expectStr: 'segundo' },
    { name: 'Silogismo Celarent (Ningún A es C)', q: 'Si todos los A son B y ningún B es C, ¿puede algún A ser C?', expectStr: 'ningún a puede ser c' },
    { name: 'Silogismo Barbara (Todos A son C)', q: 'Si todos los perros son mamiferos y todos los mamiferos son vertebrados', expectStr: 'todos los perros son vertebrados' }
  ];

  let passed = 0, verifiedCount = 0;
  for (const tc of tests) {
    const r = lobe.solveLogicOrIq(tc.q);
    if (r && r.solved && r.verified) {
      verifiedCount++;
      if (tc.expect !== undefined && Math.abs(r.numericValue - tc.expect) < 1e-4) passed++;
      else if (tc.expectStr && r.answer.toLowerCase().includes(tc.expectStr)) passed++;
    }
  }

  // Benchmark de velocidad (< 100 µs/consulta)
  const N = 5000;
  const t0 = performance.now();
  for (let i = 0; i < N; i++) lobe.solveLogicOrIq('Completa la secuencia: 2, 6, 12, 20, 30');
  const avgUs = Number((((performance.now() - t0) * 1000) / N).toFixed(2));

  const pct = Number(((passed / tests.length) * 100).toFixed(1));
  const gates = {
    all12LogicIqTestsPassedAndVerified: passed === tests.length && verifiedCount === tests.length,
    logicCourse12LessonsReady: LOGIC_IQ_LESSONS.length === 12,
    ultraFastLatencyUnder100Us: avgUs < 100.0
  };

  return {
    id: 'exp58_logic_iq_multilobe_validator',
    title: 'Exp 58: 3 Lóbulos de Lógica/IQ (Ondas/Diferencias Finitas + Deducción + Validador Independiente)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      passed,
      total: tests.length,
      accuracyPct: pct,
      verifiedCount,
      courseLessons: LOGIC_IQ_LESSONS.length,
      avgSolveUs: avgUs
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment58();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment58 };
