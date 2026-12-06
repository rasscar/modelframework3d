import { easeInOutCubic, focalLengthToVerticalFovDeg, lerp } from '../../engine/easing';
import { CameraRigEvaluator } from './types';

/**
 * Deterministic dolly push-in from wide establishing distance to hero framing.
 */
export const dollyPushInRig: CameraRigEvaluator = (timeline, intensity) => {
  const e = easeInOutCubic(timeline.progress);
  const startZ = 8.6 + intensity * 0.8;
  const endZ = Math.max(3.6, 5.4 - intensity * 0.6);
  return {
    position: [lerp(0.6, 0, e), lerp(2.6, 1.6, e), lerp(startZ, endZ, e)],
    lookAt: [0, 0.8, 0],
    fovDeg: focalLengthToVerticalFovDeg(45, 24),
  };
};
