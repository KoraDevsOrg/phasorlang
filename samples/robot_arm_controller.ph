// ============================================================================
// SAMPLES/ROBOT_ARM_CONTROLLER.PH — Controlador Robótico SCARA 2-Ejes Zero-GC
// PhasorLang v2 / Kora-IR [Fase 7: Compilación Dual WASM + C99 Embebido]
//
// Este MISMO código fuente compila sin cambios a:
//   1. WebAssembly binario (.wasm) -> Gemelo Digital 120 FPS en Navegador/Móvil
//   2. C99 Zero-Heap (.c)          -> Firmware determinista para ESP32/STM32/ROS2
// ============================================================================

signal L1 = 1.2
signal L2 = 1.0
signal kp = 38.0
signal ki = 5.0
signal kd = 7.2

// Arena SoA de 16 slots f64 para telemetría compartida Zero-GC con Host/HAL:
//   [0]=th1, [1]=th2, [2]=vel1, [3]=vel2, [4]=int1, [5]=int2,
//   [6]=prevErr1, [7]=prevErr2, [8]=targetTh1, [9]=targetTh2,
//   [10]=elbowX, [11]=elbowY, [12]=effX, [13]=effY,
//   [14]=pwm1_us, [15]=pwm2_us
signal state_arena = alloc_soa(1.0, 16.0)

fn clamp(v: f64, lo: f64, hi: f64) -> f64 {
    if (v < lo) { return lo }
    if (v > hi) { return hi }
    return v
}

// Aproximación minimax de alta precisión para atan(z) en [-1, 1] (error < 0.0005 rad)
fn atan_unit(z: f64) -> f64 {
    let z2 = z * z
    return z * (0.9998660 + z2 * (-0.3302995 + z2 * (0.1801410 + z2 * (-0.0851330 + z2 * 0.0208351))))
}

fn atan2_fast(y: f64, x: f64) -> f64 {
    let ax = abs(x)
    let ay = abs(y)
    let pi = 3.141592653589793
    let half_pi = 1.5707963267948966
    if (ax < 0.0000001 && ay < 0.0000001) { return 0.0 }
    if (ax >= ay) {
        let a = atan_unit(y / x)
        if (x < 0.0) {
            if (y >= 0.0) { return a + pi }
            return a - pi
        }
        return a
    }
    let a = atan_unit(x / y)
    if (y > 0.0) { return half_pi - a }
    return -half_pi - a
}

// Cinemática Directa (FK)
fn fk_elbow_x(th1: f64) -> f64 { return L1 * cos(th1) }
fn fk_elbow_y(th1: f64) -> f64 { return L1 * sin(th1) }
fn fk_eff_x(th1: f64, th2: f64) -> f64 { return (L1 * cos(th1)) + (L2 * cos(th1 + th2)) }
fn fk_eff_y(th1: f64, th2: f64) -> f64 { return (L1 * sin(th1)) + (L2 * sin(th1 + th2)) }

// Cinemática Inversa Analítica (IK) con acotamiento seguro del espacio de trabajo
fn solve_ik_th2(tx: f64, ty: f64, elbow_up: f64) -> f64 {
    let dist = sqrt((tx * tx) + (ty * ty))
    let max_r = (L1 + L2) - 0.02
    let min_r = abs(L1 - L2) + 0.02
    let r = clamp(dist, min_r, max_r)
    let cos_th2 = clamp(((r * r) - (L1 * L1) - (L2 * L2)) / (2.0 * L1 * L2), -1.0, 1.0)
    let sin_th2 = sqrt(clamp(1.0 - (cos_th2 * cos_th2), 0.0, 1.0))
    if (elbow_up == 0.0) { sin_th2 = -sin_th2 }
    return atan2_fast(sin_th2, cos_th2)
}

fn solve_ik_th1(tx: f64, ty: f64, th2: f64) -> f64 {
    let k1 = L1 + (L2 * cos(th2))
    let k2 = L2 * sin(th2)
    return atan2_fast(ty, tx) - atan2_fast(k2, k1)
}

// Conversión ángulo [-pi, pi] -> Pulso PWM estándar de Servo 50Hz (500..2500 µs)
fn rad_to_pwm_us(rad: f64) -> f64 {
    let norm = clamp((rad + 3.141592653589793) / 6.283185307179586, 0.0, 1.0)
    return 500.0 + (norm * 2000.0)
}

// Reinicio determinista del brazo
fn robot_reset() -> void {
    let i = 0.0
    while (i < 16.0) {
        set_soa(state_arena, 0.0, i, 16.0, 0.0)
        i = i + 1.0
    }
    set_soa(state_arena, 0.0, 0.0, 16.0, 0.4)
    set_soa(state_arena, 0.0, 1.0, 16.0, 0.5)
}

// Bucle de Control en Lazo Cerrado (IK + PID Dual + Física + PWM) Zero-GC ABI void
fn robot_tick(tx: f64, ty: f64, dt: f64, elbow_up: f64) -> void {
    let safe_dt = clamp(dt, 0.001, 0.05)

    // 1. Calcular consigna articular por Cinemática Inversa (IK)
    let tgt2 = solve_ik_th2(tx, ty, elbow_up)
    let tgt1 = solve_ik_th1(tx, ty, tgt2)
    set_soa(state_arena, 0.0, 8.0, 16.0, tgt1)
    set_soa(state_arena, 0.0, 9.0, 16.0, tgt2)

    // 2. Leer estado físico actual del brazo desde Arena SoA
    let th1 = get_soa(state_arena, 0.0, 0.0, 16.0)
    let th2 = get_soa(state_arena, 0.0, 1.0, 16.0)
    let v1  = get_soa(state_arena, 0.0, 2.0, 16.0)
    let v2  = get_soa(state_arena, 0.0, 3.0, 16.0)
    let i1  = get_soa(state_arena, 0.0, 4.0, 16.0)
    let i2  = get_soa(state_arena, 0.0, 5.0, 16.0)
    let pe1 = get_soa(state_arena, 0.0, 6.0, 16.0)
    let pe2 = get_soa(state_arena, 0.0, 7.0, 16.0)

    // 3. Controlador PID Junta 1 (con anti-windup y saturación de torque)
    let e1 = tgt1 - th1
    let ni1 = clamp(i1 + (e1 * safe_dt), -2.5, 2.5)
    let d1 = (e1 - pe1) / safe_dt
    let u1 = clamp((kp * e1) + (ki * ni1) + (kd * d1), -40.0, 40.0)
    v1 = (v1 + (u1 * safe_dt)) * 0.92
    th1 = th1 + (v1 * safe_dt)

    // 4. Controlador PID Junta 2
    let e2 = tgt2 - th2
    let ni2 = clamp(i2 + (e2 * safe_dt), -2.5, 2.5)
    let d2 = (e2 - pe2) / safe_dt
    let u2 = clamp((kp * e2) + (ki * ni2) + (kd * d2), -40.0, 40.0)
    v2 = (v2 + (u2 * safe_dt)) * 0.92
    th2 = th2 + (v2 * safe_dt)

    // 5. Escribir estado actualizado, cinemática directa y pulsos PWM (50 Hz) en Arena SoA
    set_soa(state_arena, 0.0, 0.0, 16.0, th1)
    set_soa(state_arena, 0.0, 1.0, 16.0, th2)
    set_soa(state_arena, 0.0, 2.0, 16.0, v1)
    set_soa(state_arena, 0.0, 3.0, 16.0, v2)
    set_soa(state_arena, 0.0, 4.0, 16.0, ni1)
    set_soa(state_arena, 0.0, 5.0, 16.0, ni2)
    set_soa(state_arena, 0.0, 6.0, 16.0, e1)
    set_soa(state_arena, 0.0, 7.0, 16.0, e2)
    set_soa(state_arena, 0.0, 10.0, 16.0, fk_elbow_x(th1))
    set_soa(state_arena, 0.0, 11.0, 16.0, fk_elbow_y(th1))
    set_soa(state_arena, 0.0, 12.0, 16.0, fk_eff_x(th1, th2))
    set_soa(state_arena, 0.0, 13.0, 16.0, fk_eff_y(th1, th2))
    set_soa(state_arena, 0.0, 14.0, 16.0, rad_to_pwm_us(th1))
    set_soa(state_arena, 0.0, 15.0, 16.0, rad_to_pwm_us(th2))
}
