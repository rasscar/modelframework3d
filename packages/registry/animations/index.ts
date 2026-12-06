import { TimelineState, getWindowProgress } from '../../engine/TimelineContext';
import { backOut, easeInOutCubic, easeOutCubic, smoothstep, springCritical } from '../../engine/easing';
import {
  AnimationEmphasisId,
  AnimationEntranceId,
  AnimationExitId,
  AnimationIdleId,
} from '../../schema/enums';
import { CompositionConfig } from '../../schema/types';
import { gentleFloatIdle } from './gentle_float';
import { growExtrudeEntrance } from './grow_extrude';
import { scalePopElasticEntrance } from './scale_pop_elastic';
import {
  DEFAULT_TRANSFORM,
  EmphasisEvaluator,
  EntranceEvaluator,
  ExitEvaluator,
  IdleEvaluator,
  ItemAnimationTransform,
} from './types';

export * from './types';
export { growExtrudeEntrance } from './grow_extrude';
export { scalePopElasticEntrance } from './scale_pop_elastic';
export { gentleFloatIdle } from './gentle_float';

export const ENTRANCE_ANIMATIONS: Record<AnimationEntranceId, EntranceEvaluator> = {
  grow_extrude: growExtrudeEntrance,
  scale_pop_elastic: scalePopElasticEntrance,
  fade_slide_up: (p) => {
    const e = easeOutCubic(p);
    return {
      ...DEFAULT_TRANSFORM,
      positionOffset: [0, (1 - e) * -0.8, 0],
      opacity: e,
    };
  },
  wireframe_to_solid: (p) => {
    const e = smoothstep(p);
    return {
      ...DEFAULT_TRANSFORM,
      scale: [0.95 + 0.05 * e, 0.95 + 0.05 * e, 0.95 + 0.05 * e],
      opacity: 0.4 + 0.6 * e,
      wireframeMix: 1 - e,
    };
  },
  slice_unfold: (p) => {
    const e = backOut(p, 1.2);
    return {
      ...DEFAULT_TRANSFORM,
      scale: [Math.max(0.001, e), 1, Math.max(0.001, e)],
      rotationOffset: [0, (1 - smoothstep(p)) * (Math.PI / 2), 0],
      opacity: Math.min(1, p * 2),
    };
  },
  stagger_cascade: (p) => {
    const e = springCritical(p, 7);
    return {
      ...DEFAULT_TRANSFORM,
      scale: [0.85 + 0.15 * e, 0.85 + 0.15 * e, 0.85 + 0.15 * e],
      positionOffset: [0, (1 - e) * 0.9, 0],
      opacity: Math.min(1, p * 2.2),
    };
  },
};

export const IDLE_ANIMATIONS: Record<AnimationIdleId, IdleEvaluator> = {
  none: () => ({}),
  gentle_float: gentleFloatIdle,
  slow_turntable: (timeline) => ({
    rotationOffset: [0, timeline.progress * Math.PI * 2, 0],
  }),
  pulse_glow: (timeline, index) => {
    const wave = 0.5 + 0.5 * Math.sin(timeline.progress * Math.PI * 4 + index * 0.5);
    return {
      emissiveBoost: wave * 0.45,
      scale: [1 + wave * 0.02, 1 + wave * 0.02, 1 + wave * 0.02],
    };
  },
  wave_ripple: (timeline, index) => {
    const phase = timeline.progress * Math.PI * 4 - index * 0.7;
    return {
      positionOffset: [0, Math.sin(phase) * 0.12, 0],
    };
  },
};

export const EMPHASIS_ANIMATIONS: Record<AnimationEmphasisId, EmphasisEvaluator> = {
  none: () => ({}),
  focus_elevate: (p, isTarget) => {
    const bell = Math.sin(p * Math.PI);
    if (!isTarget) {
      return { opacity: 1 - bell * 0.35 };
    }
    return {
      positionOffset: [0, bell * 0.35, bell * 0.3],
      scale: [1 + bell * 0.1, 1 + bell * 0.1, 1 + bell * 0.1],
      emissiveBoost: bell * 0.6,
    };
  },
  shake_alert: (p, isTarget) => {
    if (!isTarget) return {};
    const decay = Math.sin(p * Math.PI);
    return {
      positionOffset: [Math.sin(p * Math.PI * 10) * 0.12 * decay, 0, 0],
      rotationOffset: [0, 0, Math.cos(p * Math.PI * 10) * 0.06 * decay],
      emissiveBoost: decay * 0.5,
    };
  },
  color_shift_alert: (p, isTarget) => {
    if (!isTarget) return {};
    const bell = Math.sin(p * Math.PI);
    return {
      emissiveBoost: bell * 0.9,
      scale: [1 + bell * 0.05, 1 + bell * 0.05, 1 + bell * 0.05],
    };
  },
};

export const EXIT_ANIMATIONS: Record<AnimationExitId, ExitEvaluator> = {
  none: () => ({}),
  shrink_implode: (p) => {
    const e = easeInOutCubic(p);
    const s = Math.max(0.001, 1 - e);
    return {
      scale: [s, s, s],
      opacity: 1 - e,
    };
  },
  scatter_dissolve: (p, index, totalCount) => {
    const e = easeInOutCubic(p);
    const dir = index - (totalCount - 1) / 2;
    return {
      positionOffset: [dir * e * 0.8, e * 0.9, -e * 0.5],
      rotationOffset: [e * 0.4, e * 0.6, 0],
      opacity: 1 - e,
    };
  },
};

/**
 * Evaluates the full deterministic local animation transform for an item at a given frame.
 */
export function evaluateItemAnimation(
  timeline: TimelineState,
  index: number,
  totalCount: number,
  animConfig: CompositionConfig['animation']
): ItemAnimationTransform {
  const stagger = animConfig.stagger_delay_sec ?? 0.1;
  const entranceStart = index * stagger;
  const entranceDuration = Math.min(1.2, Math.max(0.4, timeline.durationSec * 0.35));
  const entranceProgress = getWindowProgress(timeline.timeSec, entranceStart, entranceDuration);

  const entranceFn = ENTRANCE_ANIMATIONS[animConfig.entrance] ?? ENTRANCE_ANIMATIONS.fade_slide_up;
  const base = entranceFn(entranceProgress, index, totalCount);

  const idleWeight = smoothstep(entranceProgress);
  const idleFn = IDLE_ANIMATIONS[animConfig.idle] ?? IDLE_ANIMATIONS.none;
  const idle = idleFn(timeline, index, totalCount);

  const emphasisType = animConfig.emphasis?.type ?? 'none';
  const targetIndex = animConfig.emphasis?.target_index ?? 0;
  const emphasisStart = timeline.durationSec * 0.42;
  const emphasisDuration = Math.max(0.8, timeline.durationSec * 0.4);
  const emphasisProgress = getWindowProgress(timeline.timeSec, emphasisStart, emphasisDuration);
  const emphasisFn = EMPHASIS_ANIMATIONS[emphasisType] ?? EMPHASIS_ANIMATIONS.none;
  const emphasis =
    emphasisProgress > 0 && emphasisProgress < 1
      ? emphasisFn(emphasisProgress, index === targetIndex)
      : {};

  const exitDuration = Math.min(0.8, timeline.durationSec * 0.2);
  const exitProgress =
    animConfig.exit === 'none'
      ? 0
      : getWindowProgress(timeline.timeSec, timeline.durationSec - exitDuration, exitDuration);
  const exitFn = EXIT_ANIMATIONS[animConfig.exit] ?? EXIT_ANIMATIONS.none;
  const exit = exitProgress > 0 ? exitFn(exitProgress, index, totalCount) : {};

  const idleScale = idle.scale ?? [1, 1, 1];
  const empScale = emphasis.scale ?? [1, 1, 1];
  const exitScale = exit.scale ?? [1, 1, 1];

  const idlePos = idle.positionOffset ?? [0, 0, 0];
  const empPos = emphasis.positionOffset ?? [0, 0, 0];
  const exitPos = exit.positionOffset ?? [0, 0, 0];

  const idleRot = idle.rotationOffset ?? [0, 0, 0];
  const empRot = emphasis.rotationOffset ?? [0, 0, 0];
  const exitRot = exit.rotationOffset ?? [0, 0, 0];

  return {
    scale: [
      base.scale[0] * (1 + (idleScale[0] - 1) * idleWeight) * empScale[0] * exitScale[0],
      base.scale[1] * (1 + (idleScale[1] - 1) * idleWeight) * empScale[1] * exitScale[1],
      base.scale[2] * (1 + (idleScale[2] - 1) * idleWeight) * empScale[2] * exitScale[2],
    ],
    positionOffset: [
      base.positionOffset[0] + idlePos[0] * idleWeight + empPos[0] + exitPos[0],
      base.positionOffset[1] + idlePos[1] * idleWeight + empPos[1] + exitPos[1],
      base.positionOffset[2] + idlePos[2] * idleWeight + empPos[2] + exitPos[2],
    ],
    rotationOffset: [
      base.rotationOffset[0] + idleRot[0] * idleWeight + empRot[0] + exitRot[0],
      base.rotationOffset[1] + idleRot[1] * idleWeight + empRot[1] + exitRot[1],
      base.rotationOffset[2] + idleRot[2] * idleWeight + empRot[2] + exitRot[2],
    ],
    opacity: Math.max(
      0,
      Math.min(1, base.opacity * (emphasis.opacity ?? 1) * (exit.opacity ?? 1))
    ),
    emissiveBoost:
      base.emissiveBoost +
      (idle.emissiveBoost ?? 0) * idleWeight +
      (emphasis.emissiveBoost ?? 0),
    wireframeMix: base.wireframeMix,
  };
}
