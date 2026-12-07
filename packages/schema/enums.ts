export const OBJECT_3D_IDS = [
  'bar_chart_3d',
  'pie_donut_ring',
  'line_ribbon_3d',
  'scatter_cloud_3d',
  'globe_network',
  'node_edge_graph',
  'layered_stack',
  'timeline_track',
  'funnel_pyramid',
  'extruded_3d_text',
  'floating_glass_cards',
  'device_mockup',
  'grid_floor_horizon',
  'particle_field',
  'geometric_cluster',
  'coin_stack',
  'desk_wood',
  'speech_bubble_3d',
  'gltf_model',
] as const;

export const ANIMATION_ENTRANCE_IDS = [
  'scale_pop_elastic',
  'grow_extrude',
  'fade_slide_up',
  'wireframe_to_solid',
  'slice_unfold',
  'stagger_cascade',
] as const;

export const ANIMATION_IDLE_IDS = [
  'none',
  'gentle_float',
  'slow_turntable',
  'pulse_glow',
  'wave_ripple',
] as const;

export const ANIMATION_EMPHASIS_IDS = [
  'none',
  'focus_elevate',
  'shake_alert',
  'color_shift_alert',
] as const;

export const ANIMATION_EXIT_IDS = [
  'none',
  'shrink_implode',
  'scatter_dissolve',
] as const;

export const CAMERA_RIG_IDS = [
  'static_hero',
  'orbit_360_smooth',
  'dolly_push_in',
  'dolly_pull_out',
  'pan_lateral_track',
  'crane_top_to_eye',
  'target_hop_focus',
] as const;

export const OBJECT_PATH_IDS = [
  'none',
  'linear_conveyor',
  'spline_follow',
  'orbital_ring',
  'magnetic_assemble',
  'explode_view',
] as const;

export const PALETTE_IDS = [
  'emerald-gold',
  'cyber-slate',
  'arctic-minimal',
  'sunset-coral',
] as const;

export const PRESET_IDS = [
  'preset_bar_chart_default',
  'preset_layered_stack_default',
  'preset_network_graph_default',
  'preset_typography_hero',
  'preset_tiktok_ar_headgear',
  'preset_tiktok_world_object',
] as const;

export const TARGET_PLATFORM_IDS = [
  'raw_video_mp4',
  'transparent_overlay_webm',
  'game_engine_glb',
  'tiktok_effect_house',
] as const;

export const RENDER_MODE_IDS = [
  'preview_viewport_scrub',
  'preview_draft_proxy',
  'debug_wireframe_bounds',
  'production_capture_bake',
] as const;

export const MOOD_PRESET_IDS = [
  'clean_studio_white',
  'neon_cyber_studio',
  'golden_hour_warm',
  'dark_luxury_emerald',
  'pastel_ar_soft',
  'transparent_void',
] as const;

export const LIGHTING_RIG_IDS = [
  'three_point_dramatic',
  'rim_light_hero',
  'flat_ar_face_friendly',
  'top_down_spotlight',
] as const;

export const HDRI_REFLECTION_IDS = [
  'none',
  'studio_softbox_01',
  'cyber_neon_grid',
  'outdoor_daylight',
] as const;

export const AR_ANCHOR_IDS = [
  'none',
  'head_center',
  'face_mesh',
  'hand_palm',
  'world_floor',
] as const;

export const TRIGGER_EVENT_IDS = [
  'on_timeline_start',
  'on_tap',
  'on_blink',
  'on_mouth_open',
  'on_head_nod',
] as const;

export const VIDEO_FORMAT_IDS = [
  'mp4_h264',
  'webm_vp9_alpha',
  'mov_prores4444_alpha',
] as const;

export const LAYER_IDS = [
  'environment',
  'object_3d',
  'animation',
  'movement',
] as const;

export type Object3DId = (typeof OBJECT_3D_IDS)[number];
export type AnimationEntranceId = (typeof ANIMATION_ENTRANCE_IDS)[number];
export type AnimationIdleId = (typeof ANIMATION_IDLE_IDS)[number];
export type AnimationEmphasisId = (typeof ANIMATION_EMPHASIS_IDS)[number];
export type AnimationExitId = (typeof ANIMATION_EXIT_IDS)[number];
export type CameraRigId = (typeof CAMERA_RIG_IDS)[number];
export type ObjectPathId = (typeof OBJECT_PATH_IDS)[number];
export type PaletteId = (typeof PALETTE_IDS)[number];
export type PresetId = (typeof PRESET_IDS)[number];
export type TargetPlatformId = (typeof TARGET_PLATFORM_IDS)[number];
export type RenderModeId = (typeof RENDER_MODE_IDS)[number];
export type MoodPresetId = (typeof MOOD_PRESET_IDS)[number];
export type LightingRigId = (typeof LIGHTING_RIG_IDS)[number];
export type HdriReflectionId = (typeof HDRI_REFLECTION_IDS)[number];
export type ArAnchorId = (typeof AR_ANCHOR_IDS)[number];
export type TriggerEventId = (typeof TRIGGER_EVENT_IDS)[number];
export type VideoFormatId = (typeof VIDEO_FORMAT_IDS)[number];
export type LayerId = (typeof LAYER_IDS)[number];
