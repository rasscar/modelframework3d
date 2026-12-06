import fs from 'node:fs';
import path from 'node:path';
import { getRegisteredObjectIds } from '../packages/registry';
import {
  OBJECT_3D_IDS,
  ANIMATION_ENTRANCE_IDS,
  ANIMATION_IDLE_IDS,
  ANIMATION_EMPHASIS_IDS,
  ANIMATION_EXIT_IDS,
  CAMERA_RIG_IDS,
  OBJECT_PATH_IDS,
  PALETTE_IDS,
  PRESET_IDS,
  MOOD_PRESET_IDS,
  LIGHTING_RIG_IDS,
  TARGET_PLATFORM_IDS,
  RENDER_MODE_IDS,
} from '../packages/schema/enums';

const manifest = {
  version: '0.1.0',
  presets: PRESET_IDS,
  implemented: {
    objects: getRegisteredObjectIds(),
  },
  catalog: {
    object_3d: OBJECT_3D_IDS,
    animation: {
      entrance: ANIMATION_ENTRANCE_IDS,
      idle: ANIMATION_IDLE_IDS,
      emphasis: ANIMATION_EMPHASIS_IDS,
      exit: ANIMATION_EXIT_IDS,
    },
    movement: {
      camera_rig: CAMERA_RIG_IDS,
      object_path: OBJECT_PATH_IDS,
    },
    environment: {
      mood_preset: MOOD_PRESET_IDS,
      lighting_rig: LIGHTING_RIG_IDS,
    },
    platforms: TARGET_PLATFORM_IDS,
    render_modes: RENDER_MODE_IDS,
    palettes: PALETTE_IDS,
  },
};

const outPath = path.resolve(process.cwd(), 'manifest.json');
fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2), 'utf-8');
console.log('Generated manifest.json successfully at:', outPath);
