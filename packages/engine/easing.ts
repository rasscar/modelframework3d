/**
 * Deterministic easing, physics spring, and camera optics utilities
 * derived from the engine specification (3d.json & lengkap.json).
 */

export function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function linear(t: number): number {
  return clamp01(t);
}

export function smoothstep(t: number): number {
  const x = clamp01(t);
  return 3 * x * x - 2 * x * x * x;
}

export function smootherstep(t: number): number {
  const x = clamp01(t);
  return 6 * x ** 5 - 15 * x ** 4 + 10 * x ** 3;
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function backOut(t: number, overshoot = 1.70158): number {
  const x = clamp01(t);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

export function elasticOut(t: number): number {
  const x = clamp01(t);
  if (x === 0 || x === 1) return x;
  const c4 = (2 * Math.PI) / 3;
  return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1;
}

/**
 * Critically damped spring settle from 0 -> 1 over normalized t in [0, 1].
 * x(t) = 1 - (1 + omega * t) * exp(-omega * t), normalized at t = 1.
 */
export function springCritical(t: number, omega = 8): number {
  const x = clamp01(t);
  if (x === 0) return 0;
  if (x === 1) return 1;
  const endVal = 1 - (1 + omega) * Math.exp(-omega);
  const raw = 1 - (1 + omega * x) * Math.exp(-omega * x);
  return endVal > 0 ? raw / endVal : x;
}

/**
 * Damped oscillation for follow-through / secondary settle.
 */
export function followThroughOscillation(
  timeSec: number,
  amplitude = 0.08,
  damping = 3.5,
  angularFreq = 10
): number {
  if (timeSec <= 0) return 0;
  return amplitude * Math.exp(-damping * timeSec) * Math.cos(angularFreq * timeSec);
}

/**
 * Converts physical focal length (mm) and vertical sensor height (mm)
 * to vertical FOV in degrees: fov_v = 2 * atan(h_s / (2 * f)).
 */
export function focalLengthToVerticalFovDeg(
  focalLengthMm = 50,
  sensorHeightMm = 24
): number {
  const rad = 2 * Math.atan(sensorHeightMm / (2 * Math.max(1, focalLengthMm)));
  return (rad * 180) / Math.PI;
}
