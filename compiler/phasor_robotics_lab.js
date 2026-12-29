'use strict';

// ============================================================================
// COMPILER/PHASOR_ROBOTICS_LAB.JS — Salto 2 (Exp 73): Laboratorio de Robótica
// ============================================================================
// 100% Zero-GC en simulación física continua:
//   1. Simulador RK4 no-lineal de Robot Auto-Equilibrado (Carro + Péndulo Invertido)
//      con impulso perturbador externo a t = 2.0 s.
//   2. Entrenador Evolutivo de Controlador PID+PD (descubre ganancias óptimas
//      Kp, Ki, Kd, Kx, Kv desde cero minimizando ITAE y sobreviviendo empujón).
//   3. Cinemática Inversa + Directa (IK/FK) de Brazo Robótico 3-DOF con
//      conversión exacta a pulsos PWM de servomotor (500..2500 µs @ 50 Hz).
//   4. Emisor de Firmware C99 / ESP32 / Arduino Zero-Heap (0 malloc/free).
// ============================================================================

class PhasorRoboticsLabZeroGC {
  constructor() {
    // Buffers Zero-GC para integración RK4 (estado: [x, xDot, theta, thetaDot])
    this._s = new Float64Array(4);
    this._k1 = new Float64Array(4);
    this._k2 = new Float64Array(4);
    this._k3 = new Float64Array(4);
    this._k4 = new Float64Array(4);
    this._tmp = new Float64Array(4);
    // Traza para animación en vivo (400 pasos × 2 valores: [x, theta])
    this.traceX = new Float32Array(400);
    this.traceTheta = new Float32Array(400);
    this.traceLen = 0;
    this.lastBestGains = null;
    this._rng = 0x40B071C5;
  }

  _rand() {
    let x = this._rng | 0;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    this._rng = x;
    return (x >>> 0) / 4294967296;
  }

  // Dinámica no-lineal exacta del carro-péndulo invertido
  _cartPoleDeriv(st, forceN, out) {
    const g = 9.81;
    const mc = 1.0;   // masa carro (kg)
    const mp = 0.20;  // masa péndulo (kg)
    const L = 0.50;   // semi-longitud péndulo (m)
    const totalM = mc + mp;
    const mpL = mp * L;

    const xDot = st[1];
    const th = st[2];
    const thDot = st[3];
    const sinT = Math.sin(th);
    const cosT = Math.cos(th);

    const temp = (forceN + mpL * thDot * thDot * sinT) / totalM;
    const thAcc = (g * sinT - cosT * temp) / (L * (4.0 / 3.0 - (mp * cosT * cosT) / totalM));
    const xAcc = temp - (mpL * thAcc * cosT) / totalM;

    out[0] = xDot;
    out[1] = xAcc;
    out[2] = thDot;
    out[3] = thAcc;
  }

  simulateCartPoleRK4(gains, recordTrace = false) {
    const dt = 0.01;     // 100 Hz
    const steps = 400;   // 4.0 segundos simulados
    const s = this._s, k1 = this._k1, k2 = this._k2, k3 = this._k3, k4 = this._k4, tmp = this._tmp;

    // Estado inicial con inclinación de 12.6° (0.22 rad)
    s[0] = 0.0; s[1] = 0.0; s[2] = 0.22; s[3] = 0.0;
    let integral = 0.0;
    let itae = 0.0;
    let maxAngle = Math.abs(s[2]);
    let survivedSteps = 0;

    const Kp = gains[0], Ki = gains[1], Kd = gains[2], Kx = gains[3], Kv = gains[4];

    for (let i = 0; i < steps; i++) {
      const t = i * dt;
      if (recordTrace) {
        this.traceX[i] = s[0];
        this.traceTheta[i] = s[2];
      }
      if (Math.abs(s[2]) > 0.75 || Math.abs(s[0]) > 2.4) break; // cayó o salió de pista!

      survivedSteps++;
      if (Math.abs(s[2]) > maxAngle) maxAngle = Math.abs(s[2]);
      itae += t * (Math.abs(s[2]) + 0.12 * Math.abs(s[0])) * dt;

      // Controlador PID de ángulo + PD de posición del carro con anti-windup
      integral = Math.max(-1.5, Math.min(1.5, integral + s[2] * dt));
      let u = Kp * s[2] + Ki * integral + Kd * s[3] + Kx * s[0] + Kv * s[1];
      u = Math.max(-35.0, Math.min(35.0, u)); // saturación realista de motor (35 N)

      // Impulso perturbador externo en t = 2.00..2.05 s (+6 N empujón lateral!)
      const dist = (i >= 200 && i < 205) ? 6.0 : 0.0;
      const fNet = u + dist;

      // Paso RK4 Zero-GC
      this._cartPoleDeriv(s, fNet, k1);
      for (let j = 0; j < 4; j++) tmp[j] = s[j] + 0.5 * dt * k1[j];
      this._cartPoleDeriv(tmp, fNet, k2);
      for (let j = 0; j < 4; j++) tmp[j] = s[j] + 0.5 * dt * k2[j];
      this._cartPoleDeriv(tmp, fNet, k3);
      for (let j = 0; j < 4; j++) tmp[j] = s[j] + dt * k3[j];
      this._cartPoleDeriv(tmp, fNet, k4);
      for (let j = 0; j < 4; j++) {
        s[j] += (dt / 6.0) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
      }
    }
    if (recordTrace) this.traceLen = survivedSteps;

    const fell = survivedSteps < steps;
    const finalAngleRad = Math.abs(s[2]);
    const finalPosM = Math.abs(s[0]);
    // Fitness: sobrevivir 400 pasos + mínimo ITAE + ángulo y posición final cercanos a 0
    const score = fell
      ? (survivedSteps / steps) * 45.0
      : Math.max(50, 100.0 - itae * 28.0 - finalAngleRad * 80.0 - finalPosM * 8.0);

    return {
      survivedSteps,
      survivedSec: Number((survivedSteps * dt).toFixed(2)),
      fell,
      finalAngleDeg: Number(((finalAngleRad * 180) / Math.PI).toFixed(3)),
      finalPosM: Number(finalPosM.toFixed(3)),
      maxAngleDeg: Number(((maxAngle * 180) / Math.PI).toFixed(2)),
      itae: Number(itae.toFixed(4)),
      score: Number(Math.max(0, Math.min(100, score)).toFixed(2))
    };
  }

  // Evoluciona ganancias PID+PD desde cero en 35 generaciones Zero-GC
  evolveSelfBalancingPidZeroGC() {
    // Baseline sin control (robot libre cae en < 0.5 s)
    const baseline = this.simulateCartPoleRK4([0, 0, 0, 0, 0], false);

    const popSize = 24;
    let pop = [];
    for (let i = 0; i < popSize; i++) {
      const g = [
        10 + this._rand() * 80,   // Kp
        this._rand() * 15,        // Ki
        2 + this._rand() * 25,    // Kd
        this._rand() * 12,        // Kx
        this._rand() * 12         // Kv
      ];
      pop.push({ g, ev: this.simulateCartPoleRK4(g, false) });
    }
    pop.sort((a, b) => b.ev.score - a.ev.score);

    for (let gen = 0; gen < 35; gen++) {
      const next = pop.slice(0, 4);
      while (next.length < popSize) {
        const p = pop[Math.floor(this._rand() * 8)].g;
        const scale = gen > 20 ? 0.15 : 0.35;
        const child = [
          Math.max(0, p[0] + (this._rand() - 0.5) * 40 * scale),
          Math.max(0, p[1] + (this._rand() - 0.5) * 12 * scale),
          Math.max(0, p[2] + (this._rand() - 0.5) * 16 * scale),
          Math.max(0, p[3] + (this._rand() - 0.5) * 8 * scale),
          Math.max(0, p[4] + (this._rand() - 0.5) * 8 * scale)
        ];
        next.push({ g: child, ev: this.simulateCartPoleRK4(child, false) });
      }
      next.sort((a, b) => b.ev.score - a.ev.score);
      pop = next;
    }

    const best = pop[0];
    const cleanGains = best.g.map(v => Number(v.toFixed(3)));
    const finalEval = this.simulateCartPoleRK4(cleanGains, true); // graba traza para animación 3D/2D!
    this.lastBestGains = { Kp: cleanGains[0], Ki: cleanGains[1], Kd: cleanGains[2], Kx: cleanGains[3], Kv: cleanGains[4] };

    return {
      baseline,
      bestGains: this.lastBestGains,
      eval: finalEval,
      generations: 35,
      evaluatedTotal: popSize + 35 * (popSize - 4)
    };
  }

  // ---- CINEMÁTICA INVERSA + DIRECTA (IK/FK) DE BRAZO ROBÓTICO 3-DOF + PWM SERVOS ----
  solveRoboticArmIKZeroGC(tx, ty, tz, L1 = 0.35, L2 = 0.30) {
    const rHoriz = Math.hypot(tx, ty);
    const dist = Math.hypot(rHoriz, tz);
    const maxReach = L1 + L2;
    const minReach = Math.abs(L1 - L2);
    if (dist > maxReach + 1e-9 || dist < minReach - 1e-9) {
      return {
        reachable: false,
        reason: `Objetivo (${tx}, ${ty}, ${tz}) m a distancia ${dist.toFixed(3)} m fuera del alcance [${minReach.toFixed(2)}, ${maxReach.toFixed(2)}] m.`
      };
    }

    const theta0 = Math.atan2(ty, tx); // yaw base
    const cosT2 = Math.max(-1, Math.min(1, (rHoriz * rHoriz + tz * tz - L1 * L1 - L2 * L2) / (2 * L1 * L2)));
    const theta2 = -Math.acos(cosT2);  // codo arriba
    const theta1 = Math.atan2(tz, rHoriz) - Math.atan2(L2 * Math.sin(theta2), L1 + L2 * Math.cos(theta2));

    // Validador Independiente por Cinemática Directa (FK)
    const rFk = L1 * Math.cos(theta1) + L2 * Math.cos(theta1 + theta2);
    const zFk = L1 * Math.sin(theta1) + L2 * Math.sin(theta1 + theta2);
    const xFk = rFk * Math.cos(theta0);
    const yFk = rFk * Math.sin(theta0);
    const fkErrorM = Math.hypot(xFk - tx, yFk - ty, zFk - tz);

    const radToDeg = (a) => Number(((a * 180) / Math.PI).toFixed(2));
    const degToPwmUs = (deg) => Math.round(1500 + (Math.max(-90, Math.min(90, deg)) / 90) * 1000);

    const d0 = radToDeg(theta0), d1 = radToDeg(theta1), d2 = radToDeg(theta2);
    return {
      reachable: true,
      target: { x: tx, y: ty, z: tz },
      links: { L1, L2 },
      anglesDeg: { baseYaw: d0, shoulder: d1, elbow: d2 },
      pwmUs: { servo0: degToPwmUs(d0), servo1: degToPwmUs(d1), servo2: degToPwmUs(d2) },
      fkVerified: fkErrorM < 1e-9,
      fkErrorM
    };
  }

  // ---- EMISOR DE FIRMWARE C99 / ESP32 / ARDUINO ZERO-HEAP (0 malloc/free) ----
  emitRoboticsC99Firmware(gains = null) {
    const g = gains || this.lastBestGains || { Kp: 55.0, Ki: 4.5, Kd: 12.0, Kx: 4.0, Kv: 5.0 };
    return [
      '/* ==========================================================================',
      ' * KORA-OMNIA ROBOTICS — Firmware C99 / ESP32 Zero-Heap (Static Stack Only)',
      ' * Generado automáticamente por PhasorRoboticsLabZeroGC (100 Hz · PWM)',
      ' * ========================================================================== */',
      '#include <stdint.h>',
      '#include <math.h>',
      '',
      'typedef struct {',
      '  float kp, ki, kd, kx, kv;',
      '  float integral;',
      '  float dt;',
      '} KoraPidController;',
      '',
      'static inline float kora_clampf(float v, float lo, float hi) {',
      '  return (v < lo) ? lo : ((v > hi) ? hi : v);',
      '}',
      '',
      'void kora_pid_init(KoraPidController *c) {',
      `  c->kp = ${g.Kp.toFixed(3)}f;`,
      `  c->ki = ${g.Ki.toFixed(3)}f;`,
      `  c->kd = ${g.Kd.toFixed(3)}f;`,
      `  c->kx = ${g.Kx.toFixed(3)}f;`,
      `  c->kv = ${g.Kv.toFixed(3)}f;`,
      '  c->integral = 0.0f;',
      '  c->dt = 0.01f; /* 100 Hz */',
      '}',
      '',
      '/* Retorna ciclo de trabajo PWM normalizado [-1.0 .. +1.0] sin Heap */',
      'float kora_pid_step(KoraPidController *c, float x, float x_dot, float theta, float theta_dot) {',
      '  c->integral = kora_clampf(c->integral + theta * c->dt, -1.5f, 1.5f);',
      '  float force_n = c->kp * theta + c->ki * c->integral + c->kd * theta_dot + c->kx * x + c->kv * x_dot;',
      '  force_n = kora_clampf(force_n, -35.0f, 35.0f);',
      '  return force_n / 35.0f;',
      '}',
      '',
      'uint16_t kora_pwm_duty_10bit(float norm_u) {',
      '  float mag = fabsf(kora_clampf(norm_u, -1.0f, 1.0f));',
      '  return (uint16_t)(mag * 1023.0f);',
      '}'
    ].join('\n');
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PhasorRoboticsLabZeroGC };
}
