import { IdleEvaluator } from './types';

/**
 * Seamless periodic vertical float + subtle tilt driven by timeline progress.
 */
export const gentleFloatIdle: IdleEvaluator = (timeline, index) => {
  const phase = timeline.progress * Math.PI * 2 * 2 + index * 0.65;
  return {
    positionOffset: [0, Math.sin(phase) * 0.08, 0],
    rotationOffset: [Math.cos(phase) * 0.02, 0, Math.sin(phase) * 0.02],
  };
};
