import { BASE_PRESETS } from '../registry/presets';
import {
  SceneConfig,
  SceneConfigSchema,
  ScenePatchConfig,
  ScenePatchSchema,
} from '../schema/types';
import { deepMerge } from './deepMerge';

/**
 * Resolves a scene JSON (possibly using `extends` Clone & Patch) into a fully
 * validated `SceneConfig` with all defaults populated.
 */
export function resolveSceneConfig(rawInput: unknown): SceneConfig {
  const patch: ScenePatchConfig = ScenePatchSchema.parse(rawInput);

  if (patch.extends) {
    const preset = BASE_PRESETS[patch.extends];
    const merged = deepMerge(
      { scene_id: patch.scene_id, ...preset } as Record<string, unknown>,
      patch as Record<string, unknown>
    );
    return SceneConfigSchema.parse(merged);
  }

  return SceneConfigSchema.parse(rawInput);
}
