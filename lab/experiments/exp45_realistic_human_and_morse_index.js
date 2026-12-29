'use strict';

const {
  ENV_IDS,
  SPECIES_IDS,
  PhasorSpeciesBankZeroGC,
  emitCompositionalGlsl300
} = require('../../compiler/phasor_species_composer.js');
const { PhasorGroomingCompilerZeroGC } = require('../../compiler/phasor_grooming_primitives.js');
const { PHX_BYTES, PhasorMorseIndexCodecZeroGC } = require('../../compiler/phasor_morse_index.js');

function runExperiment45() {
  const bank = new PhasorSpeciesBankZeroGC();
  const groom = new PhasorGroomingCompilerZeroGC();
  const codec = new PhasorMorseIndexCodecZeroGC('clave-soberana-koradevs-2026');
  const wrongCodec = new PhasorMorseIndexCodecZeroGC('clave-atacante-incorrecta');

  const comp = new Float32Array(48);
  const gVec = new Float32Array(16);

  // 1. Validar detección femenina vs masculina y parámetros de cabello
  bank.composeSceneZeroGC('una mujer con cabello corto negro y ojos verdes en la ciudad', comp);
  groom.compileFromPromptZeroGC('una mujer con cabello corto negro y ojos verdes en la ciudad', Math.round(comp[1]), gVec);
  const womanIsFem = gVec[14] === 1.0;
  const womanShortHair = gVec[1] <= 0.35;

  const compMan = new Float32Array(48);
  const gMan = new Float32Array(16);
  bank.composeSceneZeroGC('un hombre con cabello corto negro y barba en el campo', compMan);
  groom.compileFromPromptZeroGC('un hombre con cabello corto negro y barba en el campo', Math.round(compMan[1]), gMan);
  const manIsMale = gMan[14] === 0.0 && gMan[5] === 1.0;

  // 2. Validar shader: corte frontal despejado (faceCut), ojos humanos con esclerótica, labios, cejas y busto femenino
  const glsl = emitCompositionalGlsl300();
  const hasFaceCut = glsl.includes('float faceCut') && !glsl.includes('-(h.x - 0.095)');
  const hasHumanFaceAndBody = glsl.includes('float isFem') && glsl.includes('float bust')
    && glsl.includes('float brow') && glsl.includes('float lip') && glsl.includes('float eyeFront');

  // 3. Validar codificación Morse-Posicional de 6 bytes (48 bits) + cifrado por permutación de clave
  const encBytes = new Uint8Array(PHX_BYTES);
  codec.encodeSceneZeroGC(comp, gVec, encBytes);
  const decComp = new Float32Array(48);
  const decGroom = new Float32Array(16);
  const okRightKey = codec.decodeToStateZeroGC(encBytes, decComp, decGroom);
  const okWrongKey = wrongCodec.decodeToStateZeroGC(encBytes, decComp, decGroom);
  const exactRestore = okRightKey && !okWrongKey
    && decComp[1] === SPECIES_IDS.HUMAN
    && decComp[0] === ENV_IDS.CITY
    && decGroom[14] === 1.0
    && decGroom[0] === 1.0;

  // 4. Benchmark de lectura rápida en memoria indexada (50,000 decodificaciones Zero-GC!)
  for (let i = 0; i < 2000; i++) codec.decodeToStateZeroGC(encBytes, decComp, decGroom);
  if (global.gc) global.gc();
  const h0 = process.memoryUsage().heapUsed;
  const N = 50000;
  const t0 = performance.now();
  for (let i = 0; i < N; i++) {
    codec.decodeToStateZeroGC(encBytes, decComp, decGroom);
  }
  const decodeUs = Number((((performance.now() - t0) * 1000) / N).toFixed(3));
  if (global.gc) global.gc();
  const heapDeltaPerIter = Math.max(0, (process.memoryUsage().heapUsed - h0) / N);
  const morseVis = codec.toMorseDisplay(encBytes);

  const gates = {
    genderAndHairRouting: womanIsFem && womanShortHair && manIsMale,
    glslFaceHairAndFemaleBody: hasFaceCut && hasHumanFaceAndBody,
    morseIndex6BytesAndCryptoReject: exactRestore && encBytes.byteLength === 6,
    fastZeroGcMemoryIndexRead: decodeUs < 5.0 && heapDeltaPerIter < 1.0
  };

  return {
    id: 'exp45_realistic_human_and_morse_index',
    title: 'Exp 45: Anatomía/Rostro Humano Realista + Memoria Indexada Morse-Posicional (6 B cifrados)',
    pass: Object.values(gates).every(Boolean),
    metrics: {
      phxBytes: encBytes.byteLength,
      morseSample: morseVis.morse,
      hexSample: morseVis.hex,
      decodeUs,
      heapDeltaPerIter: Number(heapDeltaPerIter.toFixed(3)),
      compressionVs500KBScene: Number(((500 * 1024) / PHX_BYTES).toFixed(0))
    },
    gates
  };
}

if (require.main === module) {
  const res = runExperiment45();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
}

module.exports = { runExperiment45 };
