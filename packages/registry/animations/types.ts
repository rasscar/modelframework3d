import { TimelineState, getWindowProgress } from '../../engine/TimelineContext';
import {
  AnimationEmphasisId,
  AnimationEntranceId,
  AnimationExitId,
  AnimationIdleId,
} from '../../schema/enums';
import { CompositionConfig } from '../../schema/types';

export interface ItemAnimationTransform {
  scale: [number, number, number];
  positionOffset: [number, number, number];
  rotationOffset: [number, number, number];
  opacity: number;
  emissiveBoost: number;
  wireframeMix: number;
}

export const DEFAULT_TRANSFORM: ItemAnimationTransform = {
  scale: [1, 1, 1],
  positionOffset: [0, 0, 0],
  rotationOffset: [0, 0, 0],
  opacity: 1,
  emissiveBoost: 0,
  wireframeMix: 0,
};

export type EntranceEvaluator = (
  localProgress: number,
  index: number,
  totalCount: number
) => ItemAnimationTransform;

export type IdleEvaluator = (
  timeline: TimelineState,
  index: number,
  totalCount: number
) => Partial<ItemAnimationTransform>;

export type EmphasisEvaluator = (
  localProgress: number,
  isTarget: boolean
) => Partial<ItemAnimationTransform>;

export type ExitEvaluator = (
  localProgress: number,
  index: number,
  totalCount: number
) => Partial<ItemAnimationTransform>;
