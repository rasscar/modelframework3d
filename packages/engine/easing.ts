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

/**
 * Volume-preserving Squash & Stretch scale vector (V = L * W * H = const).
 * When factorY > 1 (stretch), X and Z narrow by 1 / sqrt(factorY);
 * when factorY < 1 (squash), X and Z widen correspondingly.
 */
export function squashStretchScale(factorY: number): [number, number, number] {
  const clampedY = Math.max(0.25, Math.min(3.0, factorY));
  const radial = 1 / Math.sqrt(clampedY);
  return [radial, clampedY, radial];
}

/**
 * Quadratic Bezier arc interpolation: P(t) = (1-t)^2*P0 + 2(1-t)t*P1 + t^2*P2.
 */
export function quadraticBezierVec3(
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  t: number
): [number, number, number] {
  const u = clamp01(t);
  const inv = 1 - u;
  const a = inv * inv;
  const b = 2 * inv * u;
  const c = u * u;
  return [
    a * p0[0] + b * p1[0] + c * p2[0],
    a * p0[1] + b * p1[1] + c * p2[1],
    a * p0[2] + b * p1[2] + c * p2[2],
  ];
}

/**
 * Deterministic damped gravity bounce from initialHeight -> 0.
 * Uses restitution coefficient e in [0, 0.95].
 */
export function evaluateBounceY(
  timeSec: number,
  initialHeight = 2.0,
  restitution = 0.65,
  gravity = 9.81
): number {
  if (timeSec <= 0 || initialHeight <= 0) return 0;
  const e = Math.max(0, Math.min(0.95, restitution));
  const tFirstFall = Math.sqrt((2 * initialHeight) / gravity);
  if (timeSec < tFirstFall) {
    return Math.max(0, initialHeight - 0.5 * gravity * timeSec * timeSec);
  }

  let elapsed = timeSec - tFirstFall;
  let vBounce = Math.sqrt(2 * gravity * initialHeight) * e;
  for (let bounce = 0; bounce < 12; bounce++) {
    const tFlight = (2 * vBounce) / gravity;
    if (tFlight < 0.01) return 0;
    if (elapsed <= tFlight) {
      return Math.max(0, vBounce * elapsed - 0.5 * gravity * elapsed * elapsed);
    }
    elapsed -= tFlight;
    vBounce *= e;
  }
  return 0;
}

export interface TwoBoneIKResult {
  jointPos: [number, number, number];
  endPos: [number, number, number];
  angle1Rad: number;
  angle2Rad: number;
}

/**
 * Analytical 2-bone Inverse Kinematics solver (from suasana.json):
 * cos(theta2) = (|T|^2 - L1^2 - L2^2) / (2 * L1 * L2).
 */
export function solveTwoBoneIK(
  root: [number, number, number],
  target: [number, number, number],
  l1: number,
  l2: number,
  bendSign: 1 | -1 = 1
): TwoBoneIKResult {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const dz = target[2] - root[2];
  const planarDist = Math.hypot(dx, dz);
  const rawDist = Math.hypot(planarDist, dy);
  const maxReach = Math.max(0.001, l1 + l2 - 0.0001);
  const minReach = Math.abs(l1 - l2) + 0.0001;
  const d = Math.max(minReach, Math.min(maxReach, rawDist));

  const cosTheta2 = Math.max(
    -1,
    Math.min(1, (d * d - l1 * l1 - l2 * l2) / (2 * l1 * l2))
  );
  const angle2Rad = bendSign * Math.acos(cosTheta2);
  const baseAngle = Math.atan2(dy, planarDist);
  const k1 = l1 + l2 * Math.cos(angle2Rad);
  const k2 = l2 * Math.sin(angle2Rad);
  const angle1Rad = baseAngle - Math.atan2(k2, k1);

  const yaw = planarDist > 1e-6 ? Math.atan2(dz, dx) : 0;
  const localJointR = l1 * Math.cos(angle1Rad);
  const localJointY = l1 * Math.sin(angle1Rad);
  const jointPos: [number, number, number] = [
    root[0] + localJointR * Math.cos(yaw),
    root[1] + localJointY,
    root[2] + localJointR * Math.sin(yaw),
  ];

  const localEndR = localJointR + l2 * Math.cos(angle1Rad + angle2Rad);
  const localEndY = localJointY + l2 * Math.sin(angle1Rad + angle2Rad);
  const endPos: [number, number, number] = [
    root[0] + localEndR * Math.cos(yaw),
    root[1] + localEndY,
    root[2] + localEndR * Math.sin(yaw),
  ];

  return { jointPos, endPos, angle1Rad, angle2Rad };
}
