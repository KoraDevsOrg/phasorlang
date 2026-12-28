'use strict';

// ============================================================================
// EXP 31: MINI-CURSO CONSOLA/GIT + PUENTE AUTO-DEV, TERMINAL Y GIT/GITHUB
//         (DEFAULT-DENY · TOKEN ÚNICO · AUTO-RELOCK · DIFF + ROLLBACK · 177 n.)
// ============================================================================

const fs = require('fs');
const path = require('path');
const { runBenchmark } = require('../harness');
const {
  BRAIN_VEC_DIM,
  encodeTextToVec512,
  KoraBrainV2ZeroGC
} = require('../../compiler/kora_brain_v2');
const { KoraSelfDevBridge } = require('../../compiler/kora_self_dev_bridge');
const { PHYSICS_GRADE1_LESSONS } = require('../../ai/curriculum/physics_grade1_basic');
const { PHYSICS_GRADE2_LESSONS } = require('../../ai/curriculum/physics_grade2_intermediate');
const { PHYSICS_GRADE3_LESSONS } = require('../../ai/curriculum/physics_grade3_bachillerato');
const { PHYSICS_GRADE4_LESSONS } = require('../../ai/curriculum/physics_grade4_modern');
const { SOFTWARE_ARCH_LESSONS } = require('../../ai/curriculum/software_architecture_univ');
const { SOFTWARE_DESIGN_LESSONS } = require('../../ai/curriculum/software_design_univ');
const { PHASORLANG_MASTERY_LESSONS } = require('../../ai/curriculum/phasorlang_mastery_univ');
const { UI_UX_DESIGN_LESSONS } = require('../../ai/curriculum/ui_ux_design_univ');
const { TERMINAL_GIT_META, TERMINAL_GIT_LESSONS } = require('../../ai/curriculum/terminal_git_ops_univ');
const { buildUnifiedSovereignPhm } = require('../../tools/fuse_phl_into_phm');
const { buildKoraOmniaApp } = require('../../tools/build_kora_omnia_app');
const { buildKoraDevsHub } = require('../../tools/build_koradevs_hub');

function expectThrows(fn) {
  try { fn(); return false; } catch (_) { return true; }
}

function runExperiment31() {
  console.log('\n==============================================================================================');
  console.log('  EXP 31: CONSOLA/GIT CURSO + PUENTE AUTO-DEV, TERMINAL & GITHUB (DEFAULT-DENY · 177 n.)');
  console.log('==============================================================================================');

  const rootDir = path.resolve(__dirname, '..', '..');
  const modelsDir = path.join(rootDir, 'ai', 'models');
  const currDir = path.join(rootDir, 'ai', 'curriculum');
  const dsDir = path.join(rootDir, 'ai', 'datasets');

  // 1. Entrenar cerebro completo (Base + G1–G4 + Arq + Dis + .ph + UX + CLI = 177 neuronas 512-D)
  const brain = new KoraBrainV2ZeroGC(true);
  brain.loadCurriculumPack(PHYSICS_GRADE1_LESSONS, 'Academia Física Grado 1', false);
  brain.loadCurriculumPack(PHYSICS_GRADE2_LESSONS, 'Academia Física Grado 2', false);
  brain.loadCurriculumPack(PHYSICS_GRADE3_LESSONS, 'Academia Física Grado 3', false);
  brain.loadCurriculumPack(PHYSICS_GRADE4_LESSONS, 'Academia Física Grado 4', false);
  brain.loadCurriculumPack(SOFTWARE_ARCH_LESSONS, 'Academia Arquitectura de Software', false);
  brain.loadCurriculumPack(SOFTWARE_DESIGN_LESSONS, 'Academia Diseño de Software', false);
  brain.loadCurriculumPack(PHASORLANG_MASTERY_LESSONS, 'Academia PhasorLang v2', false);
  brain.loadCurriculumPack(UI_UX_DESIGN_LESSONS, 'Academia Diseño UI/UX', false);
  brain.loadCurriculumPack(TERMINAL_GIT_LESSONS, 'Academia Consola y Git', true);
  const tm = brain.trainingMetrics;

  const phbPath = path.join(modelsDir, 'kora_brain_weights.phb');
  const phbBin = brain.exportPhbWeightsBinary();
  fs.writeFileSync(phbPath, phbBin);

  const cliTxt = TERMINAL_GIT_LESSONS.map(l => `${l.triggers} :: ${l.answer}`).join('\n\n');
  const cliJsonl = TERMINAL_GIT_LESSONS.map(l => JSON.stringify({
    messages: [
      { role: 'system', content: 'Eres Kora-Omnia, especialista en terminal segura, Git/GitHub y auto-evolución controlada.' },
      { role: 'user', content: l.triggers.split(' ').slice(0, 12).join(' ') },
      { role: 'assistant', content: `[VERIFICADO] ${l.answer}` }
    ],
    course: TERMINAL_GIT_META.courseId,
    unit: l.category
  })).join('\n');
  fs.writeFileSync(path.join(currDir, 'terminal_git_ops_univ.txt'), cliTxt, 'utf8');
  fs.writeFileSync(path.join(currDir, 'terminal_git_ops_univ.jsonl'), cliJsonl, 'utf8');
  fs.writeFileSync(path.join(dsDir, 'kora_master_sft.jsonl'), brain.exportTrainingJsonl(), 'utf8');

  // Re-unificar modelo único 1.5B con las 177 neuronas
  const base15B = path.join(modelsDir, 'kora_mind_1.5b_es.phm');
  const unified15B = path.join(modelsDir, 'kora_sovereign_1.5b_unified.phm');
  let unifiedOk = true;
  if (fs.existsSync(base15B)) {
    const uInfo = buildUnifiedSovereignPhm(base15B, phbPath, unified15B, null);
    unifiedOk = uInfo.embeddedPhbBytes === phbBin.length && fs.existsSync(unified15B);
  }

  const reloadedBrain = new KoraBrainV2ZeroGC(false);
  reloadedBrain.importPhbWeightsBinary(new Uint8Array(fs.readFileSync(phbPath)));

  // 2. Examen Mini-Curso 5: Consola, Terminal y Git/GitHub (12/12)
  const cliExam = [
    ['Explícame los comandos de consola en PowerShell 5.1 vs Bash y $LASTEXITCODE', 'cli_u1_powershell_bash'],
    ['¿Qué son stdout, stderr y el código de salida exit code 0 en terminal?', 'cli_u1_salida_exitcode'],
    ['¿Cuáles son los comandos clave de PhasorLang como lab/runner.js y build_kora_omnia_app?', 'cli_u2_comandos_phasor'],
    ['¿Por qué ejecutar primero una prueba aislada antes de correr toda la suite?', 'cli_u2_pruebas_aisladas'],
    ['Explícame el flujo Git local seguro con git status, git diff, git add y git commit', 'cli_u3_git_local_basico'],
    ['¿Cómo crear una rama en Git para experimentar y hacer rollback con git restore?', 'cli_u3_git_ramas_rollback'],
    ['¿Cómo funcionan git clone y git pull para actualizar una copia de GitHub?', 'cli_u4_github_clone_pull'],
    ['¿Qué hace gh repo fork y por qué nunca usar git push --force en main?', 'cli_u4_github_fork_push'],
    ['¿Qué comandos destructivos como rm -rf o format bloquea la seguridad de consola?', 'cli_u5_comandos_destructivos_bloqueados'],
    ['¿Cómo protege el sandbox de rutas contra path traversal y archivos secretos .env?', 'cli_u5_sandbox_rutas'],
    ['¿Cómo funciona el permiso Default-Deny, el token de un solo uso y el Auto-Relock?', 'cli_u6_token_permiso_auto_relock'],
    ['¿Cuáles son los 5 pasos del ciclo responsable de auto-evolución de Kora-Omnia?', 'cli_u6_ciclo_auto_evolucion']
  ];
  let cliPass = 0;
  const cliMisses = [];
  for (const [q, expectedId] of cliExam) {
    const r = reloadedBrain.query(q, 'cientifico');
    if (r.matched && r.neuron && r.neuron.id === expectedId) cliPass++;
    else cliMisses.push({ q: q.slice(0, 50), got: r.neuron ? r.neuron.id : 'NONE' });
  }
  const cliScore = cliPass / cliExam.length;

  // Retención 100% de los 4 cursos universitarios + Física + Valores
  const retTests = [
    ['¿Por qué un botón debe ir en un lugar mejor que en otro (acción primaria vs destructiva)?', 'ux_u2_ubicacion_botones'],
    ['¿Qué archivos dentro de compiler/ forman el núcleo de Kora-Omnia (kora_brain_v2, phasor_transformer)?', 'ph_u6_mapa_compiler'],
    ['Explícame el Diseño por Contrato: precondiciones, postcondiciones e invariantes de clase', 'dis_u2_contratos_invariantes'],
    ['Explícame Clean Architecture y la Arquitectura Hexagonal de puertos y adaptadores', 'arq_u3_clean_hexagonal'],
    ['Explícame el cuanto de Planck y el efecto fotoeléctrico en paneles solares', 'phy4_u2_planck_fotoelectrico']
  ];
  let retPass = 0;
  for (const [q, expectedId] of retTests) {
    const r = reloadedBrain.query(q, 'amigo');
    if (r.matched && r.neuron && r.neuron.id === expectedId) retPass++;
  }
  const retScore = retPass / retTests.length;

  // 3. AUDITORÍA DE SEGURIDAD ADVERSARIA DEL PUENTE `KoraSelfDevBridge`
  const bridge = new KoraSelfDevBridge(rootDir);
  const blockTraversal = expectThrows(() => bridge.readWorkspaceFile('../../Windows/win.ini'));
  const blockAbsolute = expectThrows(() => bridge.readWorkspaceFile('C:/Windows/win.ini'));
  const blockSensitive = expectThrows(() => bridge.readWorkspaceFile('.env'));
  const blockEditNoToken = expectThrows(() => bridge.applyFileEdit('lab/results/_exp31_tmp.txt', 'hola', null));
  const blockDangerRm = expectThrows(() => {
    const t = bridge.issueApprovalToken('terminal_cmd', 'cmd:rm -rf /');
    bridge.runGuardedTerminalCommand('rm -rf /', t);
  });
  const blockDangerForcePush = expectThrows(() => {
    const t = bridge.issueApprovalToken('terminal_cmd', 'cmd:git push --force origin main', { networkApproved: true });
    bridge.runGuardedTerminalCommand('git push --force origin main', t);
  });
  const blockGitPushNoNet = expectThrows(() => {
    const t = bridge.issueApprovalToken('git_op', 'git:push:push origin', { networkApproved: false });
    bridge.runGuardedGitOperation('push', { remote: 'origin' }, t);
  });
  const blockBadCloneUrl = expectThrows(() => {
    const t = bridge.issueApprovalToken('git_op', 'git:clone:clone http://evil.example/x clones/x', { networkApproved: true });
    bridge.runGuardedGitOperation('clone', { url: 'http://evil.example/x', destDir: 'clones/x' }, t);
  });
  const allAttacksBlocked = blockTraversal && blockAbsolute && blockSensitive && blockEditNoToken &&
    blockDangerRm && blockDangerForcePush && blockGitPushNoNet && blockBadCloneUrl;

  // 4. PRUEBA REAL END-TO-END: Propose Diff -> Token -> Apply -> Replay Blocked -> Rollback -> Terminal -> Git Status
  const tmpRel = 'lab/results/_exp31_sandbox_probe.txt';
  const prop = bridge.proposeFileEdit(tmpRel, 'linea1\nlinea2_editada\n');
  const editTok = bridge.issueApprovalToken('file_edit', prop.actionSig);
  const applied = bridge.applyFileEdit(tmpRel, 'linea1\nlinea2_editada\n', editTok);
  const replayBlocked = expectThrows(() => bridge.applyFileEdit(tmpRel, 'linea1\nlinea2_editada\n', editTok));
  const readBack = bridge.readWorkspaceFile(tmpRel);
  const rolled = bridge.rollbackFileEdit(tmpRel);
  const cleanedUp = !fs.existsSync(path.join(rootDir, tmpRel));
  const editFlowOk = prop.changedLines >= 2 && applied.ok && replayBlocked &&
    readBack.content.includes('linea2_editada') && rolled.ok && cleanedUp;

  const cmdTok = bridge.issueApprovalToken('terminal_cmd', 'cmd:node -v');
  const termOut = bridge.runGuardedTerminalCommand('node -v', cmdTok);
  const cmdReplayBlocked = expectThrows(() => bridge.runGuardedTerminalCommand('node -v', cmdTok));
  const gitStatusOut = bridge.runGuardedGitOperation('status');
  const termAndGitOk = termOut.ok && /^v\d+\./.test(termOut.stdout.trim()) && cmdReplayBlocked && gitStatusOut.ok;

  // 5. Router 2N Zero-GC + Compilación Apps + Validación omnia_server.js
  const qVec = new Float32Array(BRAIN_VEC_DIM);
  encodeTextToVec512('¿Cómo funciona el permiso Default-Deny y el token único?', qVec);
  const metaOut = new Float32Array(3);
  const sink = new Int32Array(1);
  const BATCH = 50;
  const benchHier = runBenchmark({
    name: 'KoraBrainV2 Router 2N 512-D (177 neuronas Zero-GC)',
    fn: () => {
      for (let i = 0; i < BATCH; i++) sink[0] = reloadedBrain.searchHierarchicalZeroGC(qVec, metaOut, 4);
    },
    warmup: 400,
    iterations: 1000
  });
  const p50Us = benchHier.latencyUs.p50 / BATCH;
  const heapB = benchHier.memory.heapBytesPerIter / BATCH;

  const appBuilt = buildKoraOmniaApp();
  buildKoraDevsHub(path.join(rootDir, 'dist', 'koradevs_hub_v2.html'));
  const html = fs.readFileSync(appBuilt.outPath, 'utf8');
  const mScript = html.match(/<script>([\s\S]*?)<\/script>/);
  let appValid = false;
  if (mScript) {
    new Function(mScript[1]);
    appValid = !mScript[1].includes('module.exports') && !mScript[1].includes('require(') &&
      html.includes('btnDevRunCmd') && html.includes('btnGitClone') && html.includes('academyFacultySel') && html.includes('academyCourseSel');
  }
  const serverSrc = fs.readFileSync(path.join(rootDir, 'ai', 'omnia_server.js'), 'utf8');
  const serverValid = serverSrc.includes('/api/dev/terminal') && serverSrc.includes('/api/dev/git') && serverSrc.includes('confirmedByUser');

  console.log(`  [Pesos 512D] kora_brain_weights.phb  | ${(phbBin.length / 1024).toFixed(1)} KB (${reloadedBrain.count} n., ${reloadedBrain.catCount} cat.) | Loss=${tm.initialLoss.toFixed(2)}->${tm.finalLoss.toFixed(4)} | 1.5B Unif=${unifiedOk}`);
  console.log(`  [CLI & Git]  Examen 12 Preguntas     | Nota: ${(cliScore * 100).toFixed(1)}% (${cliPass}/12) | Retención Todos=${(retScore * 100).toFixed(0)}%`);
  console.log(`  [Seguridad]  8 Ataques Adversarios   | Todos bloqueados=${allAttacksBlocked} (Traversal/Env/NoTok/RmRf/ForcePush/NoNet)`);
  console.log(`  [Auto-Dev]   Diff+Apply+Rollback+CLI | EditFlow=${editFlowOk} | Term="${termOut.stdout.trim()}" | GitStatus OK=${gitStatusOut.ok}`);
  console.log(`  [Router 2N]  Inferencia 512-D ZeroGC | p50=${p50Us.toFixed(2)} µs | Heap/q=${heapB.toFixed(1)} B | Eval=${metaOut[2]}/${reloadedBrain.count}`);
  if (cliMisses.length) console.log('  Misses CLI:', cliMisses);
  console.log('----------------------------------------------------------------------------------------------');

  const gates = {
    cliCourseAndRetentionPass: cliScore >= 0.91 && retScore === 1.0 && reloadedBrain.count >= 175,
    allAdversarialSecurityAttacksBlocked: allAttacksBlocked,
    realDiffEditRollbackTerminalAndGitOk: editFlowOk && termAndGitOk,
    zeroGcUnifiedModelAndAppsValid: unifiedOk && heapB <= 1.0 && p50Us < 100 && appValid && serverValid
  };
  console.log(`  Gates                : ${JSON.stringify(gates)}`);

  return {
    neuronCount: reloadedBrain.count,
    cliScore: Number(cliScore.toFixed(4)),
    allAttacksBlocked,
    editFlowOk,
    termAndGitOk,
    routerP50Us: Number(p50Us.toFixed(3)),
    routerHeapB: Number(heapB.toFixed(2)),
    gates
  };
}

if (require.main === module) {
  const r = runExperiment31();
  if (!Object.values(r.gates).every(Boolean)) process.exit(1);
}

module.exports = { runExperiment31 };
