import {
  EMPHASIS_ANIMATIONS,
  ENTRANCE_ANIMATIONS,
  EXIT_ANIMATIONS,
  IDLE_ANIMATIONS,
  evaluateItemAnimation,
} from './animations';
import { CAMERA_RIGS, OBJECT_PATHS } from './movements';
import { OBJECT_3D_COMPONENTS, Object3DRenderer } from './objects';
import { BASE_PRESETS } from './presets';
import { PALETTES } from '../engine/palettes';
import { Object3DId } from '../schema/enums';

export * from './animations';
export * from './movements';
export * from './objects';
export { BASE_PRESETS } from './presets';

export const REGISTRY = {
  objects: OBJECT_3D_COMPONENTS,
  animations: {
    entrance: ENTRANCE_ANIMATIONS,
    idle: IDLE_ANIMATIONS,
    emphasis: EMPHASIS_ANIMATIONS,
    exit: EXIT_ANIMATIONS,
    evaluate: evaluateItemAnimation,
  },
  movements: {
    camera_rig: CAMERA_RIGS,
    object_path: OBJECT_PATHS,
  },
  palettes: PALETTES,
  presets: BASE_PRESETS,
} as const;

export function getRegisteredObjectIds(): Object3DId[] {
  return Object.keys(OBJECT_3D_COMPONENTS) as Object3DId[];
}

export function getObject3DRenderer(id: Object3DId): Object3DRenderer | undefined {
  return OBJECT_3D_COMPONENTS[id];
}
