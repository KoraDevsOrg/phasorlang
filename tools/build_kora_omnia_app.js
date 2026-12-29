'use strict';

// ============================================================================
// TOOLS/BUILD_KORA_OMNIA_APP.JS — Ensamblador Standalone Modular de Kora-Omnia
// Refactorizado tras el Auto-Análisis de Kora (Exp 32 — Adiós God File!):
//   - tools/omnia_ui/styles.js     : Design Tokens CSS y estilos responsivos
//   - tools/omnia_ui/markup.js     : HTML semántico + Academia Ley de Hick
//   - tools/omnia_ui/controller.js : Controlador UI, Chat Tool-Calling y 1024-ctx
// ============================================================================

const fs = require('fs');
const path = require('path');
const { getOmniaStyles } = require('./omnia_ui/styles');
const { getOmniaMarkup } = require('./omnia_ui/markup');
const { getOmniaControllerScript } = require('./omnia_ui/controller');

function stripModuleBoilerplate(src) {
  return src
    .replace(/^'use strict';\s*/m, '')
    .replace(/const\s+fs\s*=\s*require\([^)]+\);?/g, '')
    .replace(/const\s+path\s*=\s*require\([^)]+\);?/g, '')
    .replace(/const\s+os\s*=\s*require\('os'\);?/g, 'const os = { cpus: () => [] };')
    .replace(/const\s*\{\s*Worker\s*\}\s*=\s*require\('worker_threads'\);?/g, 'const Worker = self.Worker;')
    .replace(/const\s*\{\s*parentPort,\s*workerData\s*\}\s*=\s*require\('worker_threads'\);?/g, '')
    .replace(/const\s*\{[^}]*\}\s*=\s*require\('\.\/gguf_to_phasor'\);?/g, '')
    .replace(/const\s*\{[^}]*\}\s*=\s*require\('\.\/phasor_mt_pool'\);?/g, '')
    .replace(/const\s+_koraPlanner\s*=\s*require\('\.\/kora_physics_planner'\);?/g, '')
    .replace(/const\s+_phlDistiller\s*=\s*require\('\.\/phasor_lora_distiller'\);?/g, '')
    .replace(/const\s+exported\s*=\s*\{[\s\S]*$/m, '')
    .replace(/if\s*\(typeof module\s*!==\s*'undefined'[\s\S]*$/m, '')
    .replace(/module\.exports\s*=[\s\S]*$/m, '');
}

function loadInlineModules(rootDir) {
  const read = (...parts) => stripModuleBoilerplate(fs.readFileSync(path.join(rootDir, ...parts), 'utf8'));
  const omniaCoreSrc = read('compiler', 'kora_omnia_core.js');
  const curricula = [
    read('ai', 'curriculum', 'physics_grade1_basic.js'),
    read('ai', 'curriculum', 'physics_grade2_intermediate.js'),
    read('ai', 'curriculum', 'physics_grade3_bachillerato.js'),
    read('ai', 'curriculum', 'physics_grade4_modern.js'),
    read('ai', 'curriculum', 'software_architecture_univ.js'),
    read('ai', 'curriculum', 'software_design_univ.js'),
    read('ai', 'curriculum', 'phasorlang_mastery_univ.js'),
    read('ai', 'curriculum', 'ui_ux_design_univ.js'),
    read('ai', 'curriculum', 'terminal_git_ops_univ.js'),
    read('ai', 'curriculum', 'math_grades_1_to_4.js'),
    read('ai', 'curriculum', 'life_sciences_grades_1_to_4.js'),
    read('ai', 'curriculum', 'spanish_literature_univ.js'),
    read('ai', 'curriculum', 'social_sciences_grades_1_to_4.js'),
    read('ai', 'curriculum', 'chemistry_grades_1_to_4.js'),
    read('ai', 'curriculum', 'general_culture_world_2026.js'),
    read('ai', 'curriculum', 'culinary_gastronomy_world.js'),
    read('ai', 'curriculum', 'sculpture_3d_course.js'),
    read('ai', 'curriculum', 'logic_iq_course.js')
  ].join('\n');
  const plannerSrc = read('compiler', 'kora_physics_planner.js');
  const brainV2Src = read('compiler', 'kora_brain_v2.js');
  const safeImagSrc = read('compiler', 'phasor_imagination_engine.js')
    .replace(/function normalizeText\(/g, 'function normalizeImagText(')
    .replace(/normalizeText\(/g, 'normalizeImagText(');
  const voiceSrc = read('compiler', 'phasor_voice_engine.js');
  const safeOcrSrc = read('compiler', 'phasor_ocr_engine.js')
    .replace(/\bconst WALSH_LOW8\b/g, 'const OCR_WALSH_LOW8')
    .replace(/\bWALSH_LOW8\b/g, 'OCR_WALSH_LOW8');
  const speciesCompSrc = read('compiler', 'phasor_species_composer.js');
  const neuralSynthSrc = read('compiler', 'phasor_neural_tex_synth.js');
  const bioBrainSrc = read('compiler', 'phasor_bio_brain.js');
  const visDescSrc = read('compiler', 'phasor_visual_descriptor.js');
  const storyTheaterSrc = read('compiler', 'phasor_story_theater.js');
  const groomingSrc = read('compiler', 'phasor_grooming_primitives.js');
  const funcCurvesSrc = read('compiler', 'phasor_functional_curves.js');
  const morseIndexSrc = read('compiler', 'phasor_morse_index.js');
  const drawAcademySrc = read('compiler', 'phasor_drawing_academy.js');
  const imgTo3dSrc = read('compiler', 'phasor_image_to_3d.js');
  const logicLobesSrc = read('compiler', 'phasor_logic_lobes.js');
  const mathSymbolicLobeSrc = read('compiler', 'phasor_math_symbolic_lobe.js');
  const creativityLabSrc = read('compiler', 'phasor_creativity_lab.js');
  const globalWorkspaceSrc = read('compiler', 'phasor_global_workspace.js');
  const agenticLabSrc = read('compiler', 'phasor_agentic_lab.js');
  const theoremProverSrc = read('compiler', 'phasor_theorem_prover.js');
  const cognitivePipelineSrc = read('compiler', 'phasor_cognitive_pipeline.js');
  const memConsolidatorSrc = read('compiler', 'phasor_memory_consolidator.js');
  const roboticsLabSrc = read('compiler', 'phasor_robotics_lab.js');
  const cinemaDirSrc = read('compiler', 'phasor_cinema_director.js');
  const chatDistillerSrc = read('compiler', 'phasor_chat_distiller.js');
  const selfManipSrc = read('compiler', 'phasor_self_manipulator.js');
  const moviePropsSrc = read('compiler', 'phasor_movie_props_studio.js');
  const creativeWriterSrc = read('compiler', 'phasor_creative_writer.js');
  const phbFile = path.join(rootDir, 'ai', 'models', 'kora_brain_weights.phb');
  const pretrainedPhbB64 = fs.existsSync(phbFile) ? fs.readFileSync(phbFile).toString('base64') : '';
  const phsFile = path.join(rootDir, 'ai', 'models', 'kora_species_breeds.phs');
  const pretrainedPhsB64 = fs.existsSync(phsFile) ? fs.readFileSync(phsFile).toString('base64') : '';
  const phnFile = path.join(rootDir, 'ai', 'models', 'kora_neural_visuals.phn');
  const pretrainedPhnB64 = fs.existsSync(phnFile) ? fs.readFileSync(phnFile).toString('base64') : '';
  const phwFile = path.join(rootDir, 'ai', 'models', 'kora_visual_world.phw');
  const pretrainedPhwB64 = fs.existsSync(phwFile) ? fs.readFileSync(phwFile).toString('base64') : '';
  const pretrainedPhsSrc = `const PRETRAINED_PHB_B64 = '${pretrainedPhbB64}';\nconst PRETRAINED_PHS_B64 = '${pretrainedPhsB64}';\nconst PRETRAINED_PHN_B64 = '${pretrainedPhnB64}';\nconst PRETRAINED_PHW_B64 = '${pretrainedPhwB64}';`;
  const loraSrc = read('compiler', 'phasor_lora_distiller.js');
  const mtPoolSrc = read('compiler', 'phasor_mt_pool.js');
  const transformerSrc = read('compiler', 'phasor_transformer.js');

  const ggufHelperSrc = `
  const _f32Buf = new Float32Array(1);
  const _u32Buf = new Uint32Array(_f32Buf.buffer);
  function fp16ToF32(h) {
    const s = (h & 0x8000) << 16;
    const e = (h >> 10) & 0x1F;
    const m = h & 0x03FF;
    if (e === 0) {
      if (m === 0) { _u32Buf[0] = s; return _f32Buf[0]; }
      const f = m * 5.960464477539063e-8;
      return s ? -f : f;
    }
    if (e === 31) { _u32Buf[0] = s | 0x7F800000 | (m << 13); return _f32Buf[0]; }
    _u32Buf[0] = s | ((e + 112) << 23) | (m << 13);
    return _f32Buf[0];
  }
  const GPT2_B2C = new Array(256);
  const GPT2_C2B = new Map();
  (function initGpt2ByteMaps() {
    const bs = [];
    for (let i = 33; i <= 126; i++) bs.push(i);
    for (let i = 161; i <= 172; i++) bs.push(i);
    for (let i = 174; i <= 255; i++) bs.push(i);
    const cs = bs.slice();
    let n = 0;
    for (let b = 0; b < 256; b++) {
      if (!bs.includes(b)) { bs.push(b); cs.push(256 + n); n++; }
    }
    for (let i = 0; i < bs.length; i++) {
      const ch = String.fromCharCode(cs[i]);
      GPT2_B2C[bs[i]] = ch;
      GPT2_C2B.set(ch, bs[i]);
    }
  })();`;

  return [
    omniaCoreSrc, curricula, plannerSrc, brainV2Src,
    safeImagSrc, voiceSrc, safeOcrSrc, speciesCompSrc, neuralSynthSrc, bioBrainSrc, visDescSrc, storyTheaterSrc, groomingSrc, funcCurvesSrc, morseIndexSrc, drawAcademySrc, imgTo3dSrc, logicLobesSrc, mathSymbolicLobeSrc, creativityLabSrc, globalWorkspaceSrc, agenticLabSrc, theoremProverSrc, cognitivePipelineSrc, memConsolidatorSrc, roboticsLabSrc, cinemaDirSrc, chatDistillerSrc, selfManipSrc, moviePropsSrc, creativeWriterSrc, pretrainedPhsSrc, loraSrc,
    ggufHelperSrc, mtPoolSrc, transformerSrc
  ].join('\n');
}

function buildKoraOmniaApp() {
  const rootDir = path.resolve(__dirname, '..');
  const distDir = path.join(rootDir, 'dist');
  if (!fs.existsSync(distDir)) fs.mkdirSync(distDir, { recursive: true });

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Kora-Omnia — Agente Multimodal Soberano (PhasorLang v2)</title>
<style>
${getOmniaStyles()}
</style>
</head>
${getOmniaMarkup()}
<script>
${loadInlineModules(rootDir)}
${getOmniaControllerScript()}
</script>
</body>
</html>`;

  const outPath = path.join(distDir, 'kora_omnia_agent.html');
  fs.writeFileSync(outPath, html, 'utf8');
  return { outPath, bytes: Buffer.byteLength(html, 'utf8') };
}

if (require.main === module) {
  const res = buildKoraOmniaApp();
  console.log(`✅ Kora-Omnia compilado: ${res.outPath} (${(res.bytes / 1024).toFixed(1)} KB)`);
}

module.exports = { buildKoraOmniaApp };
