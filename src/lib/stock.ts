// Pure maths for the Stockbridge-damper scenes (no Three or Remotion imports, unit-tested).

export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Standing wave on a span: x01 in 0..1 along the span, `mode` loops, amplitude amp (peak), frequency f (Hz, slow-motion). */
export const standing = (x01: number, t: number, amp: number, mode: number, f: number): number =>
  amp * Math.sin(mode * Math.PI * x01) * Math.sin(2 * Math.PI * f * t);

/** Displacement of the damper weights relative to the clamp when they move out of step with the line:
 *  weights go the opposite way to the cable and further (ratio > 1), so the relative bend is -(1 + ratio) x cable. */
export const weightRelative = (cableDisp: number, ratio = 1.6): number => -(1 + ratio) * cableDisp;

/** Angle (radians) of each half of the messenger cable for a relative weight displacement d and half-length l. */
export const messengerAngle = (d: number, l: number, droop = 0.25): number => -droop + Math.asin(clamp(d / l, -0.95, 0.95));

/** Vortex k is shed every `period` seconds, alternating sides (+1 top, -1 bottom); age in seconds, null if not alive. */
export const vortex = (k: number, t: number, period = 0.6, life = 3) => {
  const age = t - k * period;
  if (age < 0 || age > life) return null;
  return { side: k % 2 === 0 ? 1 : -1, age, u: age / life };
};

/** Cycles counted at a vibration frequency f (Hz) after seconds s. */
export const cycles = (f: number, s: number) => f * s;
