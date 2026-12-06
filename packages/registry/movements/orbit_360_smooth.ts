import { focalLengthToVerticalFovDeg, smootherstep } from '../../engine/easing';
import { CameraRigEvaluator } from './types';

/**
 * Smooth orbital camera trajectory around the scene center.
 */
export const orbit360SmoothRig: CameraRigEvaluator = (timeline, intensity) => {
  const eased = smootherstep(timeline.progress);
  const angle = Math.PI * 0.18 + eased * Math.PI * 2 * Math.min(1.5, intensity);
  const radius = 7.4;
  return {
    position: [Math.sin(angle) * radius, 2.6, Math.cos(angle) * radius],
    lookAt: [0, 0.8, 0],
    fovDeg: focalLengthToVerticalFovDeg(40, 24),
  };
};
