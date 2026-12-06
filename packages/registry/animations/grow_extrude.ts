import { easeOutCubic } from '../../engine/easing';
import { EntranceEvaluator } from './types';

/**
 * Grows an object upward along the Y axis from 0 to 1 while maintaining X/Z footprint.
 */
export const growExtrudeEntrance: EntranceEvaluator = (localProgress) => {
  const eased = easeOutCubic(localProgress);
  const scaleY = Math.max(0.001, eased);
  return {
    scale: [1, scaleY, 1],
    positionOffset: [0, 0, 0],
    rotationOffset: [0, 0, 0],
    opacity: Math.min(1, eased * 1.4),
    emissiveBoost: 0,
    wireframeMix: 0,
  };
};
