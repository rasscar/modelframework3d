import { ArAnchorId, TriggerEventId } from '../../schema/enums';
import { SceneConfig } from '../../schema/types';

export interface EffectHousePackageManifest {
  format: 'tiktok_effect_house_bundle_v1';
  scene_id: string;
  ar_anchor: ArAnchorId;
  trigger_event: TriggerEventId;
  max_polygon_budget: number;
  include_environment_bundle: boolean;
  asset_entrypoint: string;
  visual_scripting_nodes: Array<{
    node_type: string;
    trigger: TriggerEventId;
    action: string;
    target_object: string;
  }>;
}

export function buildEffectHouseManifest(scene: SceneConfig): EffectHousePackageManifest {
  const anchor = scene.composition.object_3d.ar_anchor ?? 'world_floor';
  const trigger = scene.composition.animation.trigger_event ?? 'on_timeline_start';
  const maxBudget = Math.min(50000, scene.export_config?.max_polygon_budget ?? 50000);

  return {
    format: 'tiktok_effect_house_bundle_v1',
    scene_id: scene.scene_id,
    ar_anchor: anchor,
    trigger_event: trigger,
    max_polygon_budget: maxBudget,
    include_environment_bundle: scene.export_config?.include_environment_bundle ?? true,
    asset_entrypoint: `${scene.scene_id}.glb`,
    visual_scripting_nodes: [
      {
        node_type: 'AnimationController',
        trigger,
        action: `play:${scene.composition.animation.entrance}`,
        target_object: scene.composition.object_3d.type,
      },
    ],
  };
}
