'use strict';

// ============================================================================
// COMPILER/ROBOTICS_HAL.JS — Protocolo Binario Determinista 16-Bytes (PHR2)
//                            para WebSerial / WebUSB / BLE / UART / CAN / ROS2
// PhasorLang v2 / Kora-IR [Fase 7: HAL Multi-Dispositivo & Robótica Zero-GC]
//
// Formato de Trama de 16 bytes exactos (0 allocations en ruta caliente):
//   [0..1]   Magic u16  = 0x5048 ("PH")
//   [2..3]   Seq   u16  = contador monotónico de trama
//   [4..5]   PWM0  u16  = pulso servo 1 en microsegundos (500..2500 µs)
//   [6..7]   PWM1  u16  = pulso servo 2 en microsegundos (500..2500 µs)
//   [8..9]   PWM2  u16  = pulso servo 3 en microsegundos (500..2500 µs)
//   [10..11] PWM3  u16  = pulso servo 4 en microsegundos (500..2500 µs)
//   [12..13] Flags u16  = bit0=ENABLE, bit1=ESTOP, bit2=CLOSED_LOOP
//   [14..15] CRC16 u16  = CRC-16/CCITT-FALSE sobre bytes [0..13]
// ============================================================================

const ROBOT_FRAME_BYTES = 16;
const ROBOT_MAGIC_HI = 0x50;
const ROBOT_MAGIC_LO = 0x48;

function crc16Ccitt(buf, len) {
  let crc = 0xFFFF;
  for (let i = 0; i < len; i++) {
    crc ^= (buf[i] << 8);
    for (let b = 0; b < 8; b++) {
      if ((crc & 0x8000) !== 0) crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
      else crc = (crc << 1) & 0xFFFF;
    }
  }
  return crc;
}

/**
 * Empaqueta 4 canales PWM + secuencia + flags en un Uint8Array(16) preasignado (0 B Heap).
 */
function encodeRobotFrameZeroGC(seq, pwm0, pwm1, pwm2, pwm3, flags, out16) {
  const s = seq & 0xFFFF;
  const p0 = Math.max(500, Math.min(2500, pwm0 | 0));
  const p1 = Math.max(500, Math.min(2500, pwm1 | 0));
  const p2 = Math.max(500, Math.min(2500, pwm2 | 0));
  const p3 = Math.max(500, Math.min(2500, pwm3 | 0));
  const fl = flags & 0xFFFF;

  out16[0] = ROBOT_MAGIC_HI; out16[1] = ROBOT_MAGIC_LO;
  out16[2] = s & 0xFF;  out16[3] = (s >>> 8) & 0xFF;
  out16[4] = p0 & 0xFF; out16[5] = (p0 >>> 8) & 0xFF;
  out16[6] = p1 & 0xFF; out16[7] = (p1 >>> 8) & 0xFF;
  out16[8] = p2 & 0xFF; out16[9] = (p2 >>> 8) & 0xFF;
  out16[10] = p3 & 0xFF; out16[11] = (p3 >>> 8) & 0xFF;
  out16[12] = fl & 0xFF; out16[13] = (fl >>> 8) & 0xFF;

  const crc = crc16Ccitt(out16, 14);
  out16[14] = crc & 0xFF;
  out16[15] = (crc >>> 8) & 0xFF;
  return ROBOT_FRAME_BYTES;
}

/**
 * Decodifica y valida CRC-16 sobre un Uint8Array(16) escribiendo 6 valores en outU16[0..5]
 * ([seq, pwm0, pwm1, pwm2, pwm3, flags]). Retorna 1 si válido, 0 si corrupto (0 B Heap).
 */
function decodeRobotFrameZeroGC(in16, outU16) {
  if (in16[0] !== ROBOT_MAGIC_HI || in16[1] !== ROBOT_MAGIC_LO) return 0;
  const expected = crc16Ccitt(in16, 14);
  const got = in16[14] | (in16[15] << 8);
  if (expected !== got) return 0;

  outU16[0] = in16[2] | (in16[3] << 8);
  outU16[1] = in16[4] | (in16[5] << 8);
  outU16[2] = in16[6] | (in16[7] << 8);
  outU16[3] = in16[8] | (in16[9] << 8);
  outU16[4] = in16[10] | (in16[11] << 8);
  outU16[5] = in16[12] | (in16[13] << 8);
  return 1;
}

module.exports = {
  ROBOT_FRAME_BYTES,
  crc16Ccitt,
  encodeRobotFrameZeroGC,
  decodeRobotFrameZeroGC
};
