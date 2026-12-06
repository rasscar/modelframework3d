import { elasticOut } from '../../engine/easing';
import { EntranceEvaluator } from './types';

/**
 * Elastic pop-in from scale 0 to 1 with natural overshoot.
 */
export const scalePopElasticEntrance: EntranceEvaluator = (localProgress) => {
  const s = Math.max(0.001, elasticOut(localProgress));
  return {
    scale: [s, s, s],
    positionOffset: [0, 0, 0],
    rotationOffset: [0, 0, 0],
    opacity: Math.min(1, localProgress * 2.5),
    emissiveBoost: 0,
    wireframeMix: 0,
  };
};
