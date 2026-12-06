import { z } from 'zod';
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
  TARGET_PLATFORM_IDS,
  RENDER_MODE_IDS,
  MOOD_PRESET_IDS,
  LIGHTING_RIG_IDS,
  HDRI_REFLECTION_IDS,
  AR_ANCHOR_IDS,
  TRIGGER_EVENT_IDS,
  VIDEO_FORMAT_IDS,
  LAYER_IDS,
} from './enums';

export const EnvironmentSchema = z.object({
  mood_preset: z.enum(MOOD_PRESET_IDS).default('dark_luxury_emerald'),
  lighting_rig: z.enum(LIGHTING_RIG_IDS).default('three_point_dramatic'),
  hdri_reflection: z.enum(HDRI_REFLECTION_IDS).default('studio_softbox_01'),
  fog: z
    .object({
      enabled: z.boolean().default(false),
      color: z.string().default('#0b192c'),
      density: z.number().min(0).max(1).default(0.03),
    })
    .optional(),
});

export const MaterialPbrSchema = z.object({
  metalness: z.number().min(0).max(1).default(0.3),
  roughness: z.number().min(0).max(1).default(0.4),
  emissive_intensity: z.number().min(0).max(5).default(0.0),
});

export const OpticsConfigSchema = z.object({
  focal_length_mm: z.number().min(12).max(200).default(42),
  f_number: z.number().min(1.2).max(22).default(4.0),
  shutter_angle_deg: z.number().min(45).max(360).default(180),
  dof_enabled: z.boolean().default(false),
  bloom_intensity: z.number().min(0).max(2).default(0.25),
  vignette_intensity: z.number().min(0).max(1).default(0.2),
  auto_frame: z.boolean().default(true),
});

export const ObjectLayerSchema = z.object({
  id: z.string().optional(),
  type: z.enum(OBJECT_3D_IDS),
  palette: z.enum(PALETTE_IDS).default('emerald-gold'),
  material_pbr: MaterialPbrSchema.optional(),
  ar_anchor: z.enum(AR_ANCHOR_IDS).default('none').optional(),
  position_offset: z.tuple([z.number(), z.number(), z.number()]).optional(),
  scale: z.number().min(0.1).max(10).optional(),
  data: z.record(z.string(), z.any()).optional(),
});

export const CompositionSchema = z.object({
  environment: EnvironmentSchema.optional(),
  optics: OpticsConfigSchema.optional(),
  object_3d: ObjectLayerSchema,
  additional_objects: z.array(ObjectLayerSchema).optional(),
  animation: z.object({
    entrance: z.enum(ANIMATION_ENTRANCE_IDS).default('fade_slide_up'),
    idle: z.enum(ANIMATION_IDLE_IDS).default('none'),
    emphasis: z
      .object({
        type: z.enum(ANIMATION_EMPHASIS_IDS).default('none'),
        target_index: z.number().int().min(0).optional(),
      })
      .optional(),
    exit: z.enum(ANIMATION_EXIT_IDS).default('none'),
    trigger_event: z.enum(TRIGGER_EVENT_IDS).default('on_timeline_start').optional(),
    stagger_delay_sec: z.number().min(0).max(2).default(0.1),
  }),
  movement: z.object({
    camera_rig: z.enum(CAMERA_RIG_IDS).default('static_hero'),
    object_path: z.enum(OBJECT_PATH_IDS).default('none'),
    intensity: z.number().min(0.1).max(2.0).default(1.0),
  }),
});

export const RevisionSchema = z.object({
  version: z.number().int().min(1).default(1),
  base_scene_id: z.string().optional(),
  feedback_intent: z.string().optional(),
  locked_layers: z.array(z.enum(LAYER_IDS)).optional(),
});

export const ExportConfigSchema = z.object({
  include_environment_bundle: z.boolean().default(true),
  bake_animations_to_clips: z.boolean().default(true),
  max_polygon_budget: z.number().int().min(1000).default(50000),
  video_format: z.enum(VIDEO_FORMAT_IDS).default('mp4_h264'),
});

export const SceneConfigSchema = z.object({
  scene_id: z.string().min(1),
  target_platform: z.enum(TARGET_PLATFORM_IDS).default('raw_video_mp4').optional(),
  extends: z.enum(PRESET_IDS).optional(),
  duration_sec: z.number().min(1).max(60).default(5),
  fps: z.union([z.literal(15), z.literal(24), z.literal(30), z.literal(60)]).default(30),
  render_mode: z.enum(RENDER_MODE_IDS).default('preview_viewport_scrub').optional(),
  revision: RevisionSchema.optional(),
  composition: CompositionSchema,
  export_config: ExportConfigSchema.optional(),
});

export const ScenePatchSchema = z.object({
  scene_id: z.string().min(1),
  target_platform: z.enum(TARGET_PLATFORM_IDS).optional(),
  extends: z.enum(PRESET_IDS).optional(),
  duration_sec: z.number().min(1).max(60).optional(),
  fps: z.union([z.literal(15), z.literal(24), z.literal(30), z.literal(60)]).optional(),
  render_mode: z.enum(RENDER_MODE_IDS).optional(),
  revision: RevisionSchema.deepPartial().optional(),
  composition: CompositionSchema.deepPartial().optional(),
  export_config: ExportConfigSchema.deepPartial().optional(),
});

export const SequenceShotSchema = z.object({
  shot_id: z.string().min(1),
  scene: ScenePatchSchema,
  transition: z.enum(['cut', 'crossfade']).default('crossfade'),
  transition_duration_sec: z.number().min(0).max(2).default(0.5),
  subtitle: z.string().optional(),
  audio_cue: z
    .object({
      src: z.string().optional(),
      volume: z.number().min(0).max(1).default(1),
      label: z.string().optional(),
    })
    .optional(),
});

export const SequenceConfigSchema = z.object({
  sequence_id: z.string().min(1),
  fps: z.union([z.literal(15), z.literal(24), z.literal(30), z.literal(60)]).default(30),
  shots: z.array(SequenceShotSchema).min(1),
});

export type EnvironmentConfig = z.infer<typeof EnvironmentSchema>;
export type MaterialPbrConfig = z.infer<typeof MaterialPbrSchema>;
export type OpticsConfig = z.infer<typeof OpticsConfigSchema>;
export type ObjectLayerConfig = z.infer<typeof ObjectLayerSchema>;
export type CompositionConfig = z.infer<typeof CompositionSchema>;
export type SceneConfig = z.infer<typeof SceneConfigSchema>;
export type ScenePatchConfig = z.infer<typeof ScenePatchSchema>;
export type SequenceShotConfig = z.infer<typeof SequenceShotSchema>;
export type SequenceConfig = z.infer<typeof SequenceConfigSchema>;
