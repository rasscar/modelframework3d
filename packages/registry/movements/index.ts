import { easeInOutCubic, focalLengthToVerticalFovDeg, lerp, smoothstep } from '../../engine/easing';
import { CameraRigId, ObjectPathId } from '../../schema/enums';
import { dollyPushInRig } from './dolly_push_in';
import { orbit360SmoothRig } from './orbit_360_smooth';
import { staticHeroRig } from './static_hero';
import { CameraRigEvaluator, ObjectPathEvaluator } from './types';

export * from './types';
export { staticHeroRig } from './static_hero';
export { orbit360SmoothRig } from './orbit_360_smooth';
export { dollyPushInRig } from './dolly_push_in';

export const CAMERA_RIGS: Record<CameraRigId, CameraRigEvaluator> = {
  static_hero: staticHeroRig,
  orbit_360_smooth: orbit360SmoothRig,
  dolly_push_in: dollyPushInRig,
  dolly_pull_out: (timeline, intensity) => {
    const e = easeInOutCubic(timeline.progress);
    const startZ = Math.max(3.8, 5.2 - intensity * 0.5);
    const endZ = 8.5 + intensity * 0.8;
    return {
      position: [lerp(0, 0.8, e), lerp(1.6, 2.8, e), lerp(startZ, endZ, e)],
      lookAt: [0, 0.8, 0],
      fovDeg: focalLengthToVerticalFovDeg(42, 24),
    };
  },
  pan_lateral_track: (timeline, intensity) => {
    const e = easeInOutCubic(timeline.progress);
    const span = 2.6 * intensity;
    const x = lerp(-span, span, e);
    return {
      position: [x, 2.0, 7.0],
      lookAt: [x * 0.25, 0.8, 0],
      fovDeg: focalLengthToVerticalFovDeg(42, 24),
    };
  },
  crane_top_to_eye: (timeline, intensity) => {
    const e = easeInOutCubic(timeline.progress);
    const topY = 6.2 + intensity * 1.4;
    return {
      position: [lerp(1.2, 2.2, e), lerp(topY, 1.7, e), lerp(4.8, 6.8, e)],
      lookAt: [0, 0.9, 0],
      fovDeg: focalLengthToVerticalFovDeg(42, 24),
    };
  },
  target_hop_focus: (timeline, intensity) => {
    const hop = Math.sin(timeline.progress * Math.PI * 2);
    const x = hop * 1.8 * intensity;
    return {
      position: [x * 0.9, 2.1 + Math.abs(hop) * 0.4, 6.4],
      lookAt: [x * 0.45, 0.9, 0],
      fovDeg: focalLengthToVerticalFovDeg(48, 24),
    };
  },
};

export const OBJECT_PATHS: Record<ObjectPathId, ObjectPathEvaluator> = {
  none: () => [0, 0, 0],
  explode_view: (timeline, index, totalCount, intensity) => {
    const center = (totalCount - 1) / 2;
    const expand = smoothstep(Math.min(1, timeline.progress * 1.6));
    const offset = (index - center) * 0.55 * intensity * expand;
    return [0, offset, 0];
  },
  linear_conveyor: (timeline, index, totalCount, intensity) => {
    const span = 3.5 * intensity;
    const offset = ((timeline.progress + index / Math.max(1, totalCount)) % 1) - 0.5;
    return [offset * span, 0, 0];
  },
  spline_follow: (timeline, index, totalCount, intensity) => {
    const t = timeline.progress * Math.PI * 2 + (index / Math.max(1, totalCount)) * 0.6;
    return [Math.sin(t) * 0.8 * intensity, Math.sin(t * 2) * 0.25 * intensity, 0];
  },
  orbital_ring: (timeline, index, totalCount, intensity) => {
    const angle = timeline.progress * Math.PI * 2 + (index * Math.PI * 2) / Math.max(1, totalCount);
    const r = 1.4 * intensity;
    return [Math.cos(angle) * r, 0, Math.sin(angle) * r];
  },
  magnetic_assemble: (timeline, index, totalCount, intensity) => {
    const settle = 1 - smoothstep(Math.min(1, timeline.progress * 2.2));
    const dir = index - (totalCount - 1) / 2;
    return [dir * 1.2 * intensity * settle, settle * 0.8 * intensity, -dir * 0.5 * settle];
  },
};
