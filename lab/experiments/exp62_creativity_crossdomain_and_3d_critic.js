'use strict';

// ============================================================================
// EXP 62: LÓBULO DE CREATIVIDAD TRANSVERSAL ("MESA REDONDA") + SIMULADOR
//         FÍSICO EVOLUTIVO DE INVENTOS + AUDITOR ACTIVO DE NATURALIDAD 3D
// ============================================================================

const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');
const { KoraBrainV2ZeroGC } = require('../../compiler/kora_brain_v2');
const { PhasorCreativityEngineZeroGC } = require('../../compiler/phasor_creativity_lab');

function runExperiment62() {
  console.log('\n==============================================================================================');
  console.log('  EXP 62: CREATIVIDAD EVOLUTIVA + MESA REDONDA MULTI-DOMINIO + AUTO-CRÍTICA NATURALIDAD 3D    ');
  console.log('==============================================================================================');

  const engine = new PhasorCreativityEngineZeroGC();

  // 1. Prueba de Ingeniería Creativa: Puente de 30 cm con 25 pitillos para soportar 3 kg
  const t0 = performance.now();
  const bridge = engine.solveCreativeRequest('Inventa un puente de 30 cm con 25 pitillos que soporte 3 kg');
  const bridgeMs = Number((performance.now() - t0).toFixed(3));
  const bridgeOk = Boolean(
    bridge && bridge.solved && bridge.evo &&
    bridge.evo.flatBaselineKg < 3.0 &&
    bridge.evo.evolvedLoadKg >= 3.0 &&
    bridge.evo.evolvedLoadKg > bridge.evo.flatBaselineKg * 3
  );

  // 2. Prueba de Juego Divergente (romper fijeza funcional)
  const play = engine.solveCreativeRequest('¿Qué cosas nuevas puedo inventar jugando con pitillos?');
  const playOk = Boolean(play && play.solved && play.answer.includes('Flauta de Pan') && play.answer.includes('Balsa'));

  // 3. Prueba de Mesa Redonda Multi-Dominio sobre el cerebro real de 347 neuronas (.PHB)
  const brain = new KoraBrainV2ZeroGC(false);
  const phbPath = path.join(__dirname, '..', '..', 'ai', 'models', 'kora_brain_weights.phb');
  if (fs.existsSync(phbPath)) {
    brain.importPhbWeightsBinary(new Uint8Array(fs.readFileSync(phbPath)));
  }
  const cross1 = engine.solveCreativeRequest('Junta gastronomía y física para explicar la reacción de Maillard y el calor al cocinar carne', brain);
  const cross2 = engine.solveCreativeRequest('Combina astronomía y física para explicar los planetas, la luz y la relatividad', brain);
  const crossOk = Boolean(
    cross1 && cross1.solved && cross1.expertsCount >= 2 &&
    cross2 && cross2.solved && cross2.expertsCount >= 2
  );

  // 4. Prueba del Auditor Activo de Naturalidad 3D (sobre caso deliberadamente antinatural/feo)
  // Creamos una imagen 64x64 donde la espalda DUPLICA un rostro rojo/negro + escalón brusco en depth
  const W = 64, H = 64;
  const front = new Uint8ClampedArray(W * H * 4);
  const back = new Uint8ClampedArray(W * H * 4);
  const depth = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x, p = idx * 4;
      const dx = (x - 32) / 24, dy = (y - 32) / 24;
      const r = Math.hypot(dx, dy);
      if (r <= 1.0) {
        // Borde orgánico marrón (pelaje), centro con "boca/lengua roja" y ojos negros
        let cr = 135, cg = 110, cb = 90;
        if (r < 0.45 && (x % 4 < 2)) { cr = 235; cg = 40; cb = 45; } // anomalía facial roja/alto contraste
        front[p] = cr; front[p + 1] = cg; front[p + 2] = cb; front[p + 3] = 255;
        // Espalda inicialmente FEA (duplica el frente idéntico!)
        back[p] = cr; back[p + 1] = cg; back[p + 2] = cb; back[p + 3] = 255;
        // Relieve con escalón artificial brusco
        depth[idx] = r < 0.5 ? 0.95 : 0.30;
      }
    }
  }
  const audit = engine.auditAndRefine3DNaturalnessZeroGC(front, back, depth, W, H, true);
  const criticOk = audit.beforeScore < 70 && audit.afterScore >= 88 && audit.improved && audit.appliedFixes >= 2;

  console.log(`  [Puente  ]   Viga plana=${bridge.evo.flatBaselineKg} kg -> Cercha=${bridge.evo.evolvedLoadKg} kg (${bridge.evo.safetyFactor}x) en ${bridgeMs} ms`);
  console.log(`  [Juego   ]   Ruptura fijeza funcional| OK=${playOk}`);
  console.log(`  [M.Redond]   Cruce ${brain.count} neuronas     | Cocina+Fís=${cross1 ? cross1.domains.join(' + ') : 'null'} | Astro+Fís=${cross2 ? cross2.domains.join(' + ') : 'null'}`);
  console.log(`  [Crítico ]   Auto-Crítica 3D Activa  | Naturalidad ${audit.beforeScore}% -> ${audit.afterScore}% (${audit.appliedFixes} fixes, ${audit.verdict})`);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    evolutionaryBridgePhysicsSolvesTarget: bridgeOk,
    divergentPlayBreaksFunctionalFixedness: playOk,
    crossDomainRoundtableActiveOn347Neurons: crossOk,
    active3DNaturalnessCriticDetectsAndFixes: criticOk,
    sub10MsCreativeEvolution: bridgeMs < 10
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    id: 'exp62_creativity_crossdomain_and_3d_critic',
    title: 'Exp 62: Lóbulo Creativo Transversal + Simulador Físico Evolutivo + Auto-Crítica Naturalidad 3D',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      flatBaselineKg: bridge.evo.flatBaselineKg,
      evolvedLoadKg: bridge.evo.evolvedLoadKg,
      bridgeMs,
      criticBeforePct: audit.beforeScore,
      criticAfterPct: audit.afterScore
    },
    gates
  };
}

if (require.main === module) {
  const r = runExperiment62();
  if (!r.pass) process.exit(1);
}

module.exports = { runExperiment62 };
