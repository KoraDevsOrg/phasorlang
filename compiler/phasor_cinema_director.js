'use strict';

// ============================================================================
// COMPILER/PHASOR_CINEMA_DIRECTOR.JS — Salto 3 (Exp 74): Estudio de Cine
//   Procedural Zero-Storage (Guión / Documento -> Cámara 3D + Subtítulos + .WEBM)
// ============================================================================
// 100% Zero-GC en bucle de cámara (60/120 FPS):
//   - Compila cualquier guión o documento de texto en un Storyboard multi-plano
//   - Asigna movimientos de cámara cinematográficos automáticos (Establishing
//     Orbit, Dolly-In dramático, Pan Sweep, Close-Up emocional)
//   - Evalúa cámara continua por interpolación Hermite cúbica en Float32Array(6)
// ============================================================================

const CAMERA_SHOT_TYPES = {
  ESTABLISHING_ORBIT: 0,
  DOLLY_IN: 1,
  PAN_SWEEP: 2,
  CLOSEUP_EMOTION: 3
};

function smoothstep01(t) {
  const x = t < 0 ? 0 : (t > 1 ? 1 : t);
  return x * x * (3 - 2 * x);
}

class PhasorCinemaDirectorZeroGC {
  constructor() {
    this._camScratch = new Float32Array(6); // [orbitYaw, orbitPitch, zoom, panX, panY, shotIndex]
  }

  compileScriptToStoryboard(rawScript, maxShots = 100) {
    const clean = String(rawScript || '').trim();
    if (!clean) return { title: 'Corto Vacío', totalDurationSec: 0, shots: [] };

    // Dividir por párrafos o frases con punto/salto de línea (soporta cuentos y guiones enteros hasta 100 planos)
    const rawParts = clean
      .split(/\n+|(?<=[.!?])\s+/)
      .map(s => s.trim())
      .filter(s => s.length >= 6)
      .slice(0, maxShots);

    if (rawParts.length === 0) rawParts.push(clean);

    let cursorSec = 0;
    const shots = [];
    for (let i = 0; i < rawParts.length; i++) {
      const text = rawParts[i];
      const low = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const words = low.split(/\s+/).filter(Boolean).length;
      const durationSec = Number(Math.max(3.0, Math.min(12.0, words / 2.2)).toFixed(2));

      // Elegir plano cinematográfico según contenido dramático
      let shotType = CAMERA_SHOT_TYPES.ESTABLISHING_ORBIT;
      let shotLabel = 'Plano General (Órbita)';
      let yaw0 = -0.35, yaw1 = 0.35, pitch0 = 0.18, pitch1 = 0.14, z0 = 0.90, z1 = 1.12, px0 = 0.0, px1 = 0.0;

      if (i > 0 && /(sopl|corri|salt|lleg|ataqu|torment|rugi|ladr|fuerte|rapido)/.test(low)) {
        shotType = CAMERA_SHOT_TYPES.DOLLY_IN;
        shotLabel = 'Dolly-In Acción';
        yaw0 = -0.15; yaw1 = 0.18; pitch0 = 0.14; pitch1 = 0.08; z0 = 1.05; z1 = 1.72;
      } else if (/(dijo|habl|sonri|salud|feliz|ojos|rostro|amor|boda|anillo|abrazo)/.test(low)) {
        shotType = CAMERA_SHOT_TYPES.CLOSEUP_EMOTION;
        shotLabel = 'Primer Plano Emocional';
        yaw0 = -0.10; yaw1 = 0.10; pitch0 = 0.10; pitch1 = 0.10; z0 = 1.55; z1 = 1.95;
      } else if (/(mar|oceano|bosque|ciudad|campo|finca|atardecer|noche|viaje|camino)/.test(low)) {
        shotType = CAMERA_SHOT_TYPES.PAN_SWEEP;
        shotLabel = 'Paneo Panorámico';
        yaw0 = -0.45; yaw1 = 0.45; pitch0 = 0.22; pitch1 = 0.16; z0 = 0.85; z1 = 1.05; px0 = -0.18; px1 = 0.18;
      }

      shots.push({
        index: i,
        startSec: Number(cursorSec.toFixed(2)),
        endSec: Number((cursorSec + durationSec).toFixed(2)),
        durationSec,
        shotType,
        shotLabel,
        narration: text,
        scenePrompt: text,
        cam: { yaw0, yaw1, pitch0, pitch1, z0, z1, px0, px1 }
      });
      cursorSec += durationSec;
    }

    return {
      title: rawParts[0].slice(0, 44) + (rawParts[0].length > 44 ? '...' : ''),
      totalDurationSec: Number(cursorSec.toFixed(2)),
      shotCount: shots.length,
      shots
    };
  }

  // Evaluación Zero-GC de cámara continua en tSec -> outCam Float32Array(6)
  evalCameraAtTimeZeroGC(storyboard, tSec, outCam = null) {
    const out = outCam || this._camScratch;
    const shots = storyboard.shots;
    if (!shots || shots.length === 0) {
      out[0] = 0; out[1] = 0.15; out[2] = 1.0; out[3] = 0; out[4] = 0; out[5] = -1;
      return out;
    }
    let active = shots[shots.length - 1];
    for (let i = 0; i < shots.length; i++) {
      if (tSec < shots[i].endSec) { active = shots[i]; break; }
    }
    const localT = active.durationSec > 0 ? (tSec - active.startSec) / active.durationSec : 1;
    const s = smoothstep01(localT);
    const c = active.cam;
    out[0] = c.yaw0 + (c.yaw1 - c.yaw0) * s;
    out[1] = c.pitch0 + (c.pitch1 - c.pitch0) * s;
    out[2] = c.z0 + (c.z1 - c.z0) * s;
    out[3] = c.px0 + (c.px1 - c.px0) * s;
    out[4] = 0.0;
    out[5] = active.index;
    return out;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PhasorCinemaDirectorZeroGC, CAMERA_SHOT_TYPES };
}
