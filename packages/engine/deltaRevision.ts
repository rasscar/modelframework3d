import { LayerId } from '../schema/enums';
import { SceneConfig, SceneConfigSchema, ScenePatchConfig, ScenePatchSchema } from '../schema/types';
import { deepMerge } from './deepMerge';

export class LockedLayerViolationError extends Error {
  readonly lockedLayers: LayerId[];
  constructor(violatedLayers: LayerId[]) {
    super(`Delta revision blocked: attempted to modify locked layer(s): ${violatedLayers.join(', ')}`);
    this.name = 'LockedLayerViolationError';
    this.lockedLayers = violatedLayers;
  }
}

export interface RevisionSnapshot {
  version: number;
  scene: SceneConfig;
  feedbackIntent?: string;
  timestampIso: string;
}

/**
 * Applies a targeted delta patch on top of an existing resolved SceneConfig,
 * enforcing `locked_layers` so AI revisions cannot overwrite user-locked layers.
 */
export function applyDeltaRevision(
  baseScene: SceneConfig,
  rawPatch: ScenePatchConfig | Record<string, unknown>
): { nextScene: SceneConfig; snapshot: RevisionSnapshot } {
  const patch = ScenePatchSchema.parse(rawPatch);
  const locked = new Set<LayerId>([
    ...(baseScene.revision?.locked_layers ?? []),
    ...(patch.revision?.locked_layers ?? []),
  ]);

  const violated: LayerId[] = [];
  const compPatch = patch.composition as Record<string, unknown> | undefined;

  if (compPatch) {
    if (locked.has('environment') && compPatch.environment !== undefined) {
      violated.push('environment');
    }
    if (
      locked.has('object_3d') &&
      (compPatch.object_3d !== undefined || compPatch.additional_objects !== undefined)
    ) {
      violated.push('object_3d');
    }
    if (locked.has('animation') && compPatch.animation !== undefined) {
      violated.push('animation');
    }
    if (locked.has('movement') && compPatch.movement !== undefined) {
      violated.push('movement');
    }
  }

  if (violated.length > 0) {
    throw new LockedLayerViolationError(violated);
  }

  const nextVersion = (baseScene.revision?.version ?? 1) + 1;
  const merged = deepMerge(baseScene as Record<string, unknown>, patch as Record<string, unknown>);
  merged.revision = {
    ...(merged.revision ?? {}),
    version: nextVersion,
    base_scene_id: patch.revision?.base_scene_id ?? baseScene.scene_id,
    feedback_intent: patch.revision?.feedback_intent,
    locked_layers: Array.from(locked),
  };

  const nextScene = SceneConfigSchema.parse(merged);
  return {
    nextScene,
    snapshot: {
      version: nextVersion,
      scene: nextScene,
      feedbackIntent: nextScene.revision?.feedback_intent,
      timestampIso: new Date().toISOString(),
    },
  };
}
