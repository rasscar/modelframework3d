import { TimelineState } from '../../engine/TimelineContext';

export interface CameraRigState {
  position: [number, number, number];
  lookAt: [number, number, number];
  fovDeg: number;
}

export type CameraRigEvaluator = (
  timeline: TimelineState,
  intensity: number
) => CameraRigState;

export type ObjectPathEvaluator = (
  timeline: TimelineState,
  index: number,
  totalCount: number,
  intensity: number
) => [number, number, number];
