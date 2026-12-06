import { focalLengthToVerticalFovDeg } from '../../engine/easing';
import { CameraRigEvaluator } from './types';

/**
 * Clean heroic three-quarter perspective with subtle breathing drift.
 */
export const staticHeroRig: CameraRigEvaluator = (timeline, intensity) => {
  const drift = Math.sin(timeline.progress * Math.PI * 2) * 0.12 * intensity;
  return {
    position: [drift, 2.2, 7.2],
    lookAt: [0, 0.8, 0],
    fovDeg: focalLengthToVerticalFovDeg(42, 24),
  };
};
