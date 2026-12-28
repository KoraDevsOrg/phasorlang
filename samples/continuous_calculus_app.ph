// ============================================================================
// SAMPLES/CONTINUOUS_CALCULUS_APP.PH — Graficadora Continua GPU Zero-GC
// PhasorLang v2 / Kora-IR [Fase 4: Cálculo Continuo Sin Frames]
//
// Compilar a aplicativo standalone offline (Desktop + Móvil + WebGL2):
//   node tools/build_calculus_app.js
// ============================================================================

signal domain_a = -2.0
signal domain_b = 2.0
signal show_mask = 15.0  // bit0=f(x), bit1=F(x)=∫f, bit2=f'(x), bit3=area
signal green_idle_mode = 0.0 // R228 = 0.0 -> 0 Hz cuando no hay eventos sucios

fn target_curve(x: f64) -> f64 {
    return exp(-(x * x))
}

screen main {
    // Activar reposo energético 0 Hz cuando no haya cambios de cámara o ecuación
    R228 = green_idle_mode
}
