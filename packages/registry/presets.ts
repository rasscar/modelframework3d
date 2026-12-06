import { PresetId } from '../schema/enums';
import { SceneConfig } from '../schema/types';

export const BASE_PRESETS: Record<PresetId, Omit<SceneConfig, 'scene_id'>> = {
  preset_bar_chart_default: {
    duration_sec: 5,
    fps: 30,
    composition: {
      object_3d: {
        type: 'bar_chart_3d',
        palette: 'emerald-gold',
        data: {
          title: 'Growth Metrics',
          items: [
            { label: 'Q1', value: 40 },
            { label: 'Q2', value: 75 },
            { label: 'Q3', value: 100 },
          ],
        },
      },
      animation: {
        entrance: 'grow_extrude',
        idle: 'none',
        exit: 'none',
        stagger_delay_sec: 0.15,
      },
      movement: {
        camera_rig: 'orbit_360_smooth',
        object_path: 'none',
        intensity: 0.5,
      },
    },
  },
  preset_layered_stack_default: {
    duration_sec: 6,
    fps: 30,
    composition: {
      object_3d: {
        type: 'layered_stack',
        palette: 'cyber-slate',
        data: {
          layers: ['Presentation', 'Application', 'Data'],
        },
      },
      animation: {
        entrance: 'stagger_cascade',
        idle: 'gentle_float',
        exit: 'none',
        stagger_delay_sec: 0.2,
      },
      movement: {
        camera_rig: 'crane_top_to_eye',
        object_path: 'explode_view',
        intensity: 1.0,
      },
    },
  },
  preset_network_graph_default: {
    duration_sec: 6,
    fps: 30,
    composition: {
      object_3d: {
        type: 'node_edge_graph',
        palette: 'arctic-minimal',
        data: {
          nodes: ['Core', 'Service A', 'Service B'],
          edges: [['Core', 'Service A'], ['Core', 'Service B']],
        },
      },
      animation: {
        entrance: 'scale_pop_elastic',
        idle: 'pulse_glow',
        exit: 'none',
        stagger_delay_sec: 0.1,
      },
      movement: {
        camera_rig: 'dolly_push_in',
        object_path: 'none',
        intensity: 0.8,
      },
    },
  },
  preset_typography_hero: {
    duration_sec: 4,
    fps: 30,
    composition: {
      object_3d: {
        type: 'extruded_3d_text',
        palette: 'sunset-coral',
        data: {
          text: 'MOTION 3D',
          subtitle: 'Schema-Driven Engine',
        },
      },
      animation: {
        entrance: 'fade_slide_up',
        idle: 'gentle_float',
        exit: 'none',
        stagger_delay_sec: 0.1,
      },
      movement: {
        camera_rig: 'static_hero',
        object_path: 'none',
        intensity: 0.4,
      },
    },
  },
  preset_tiktok_ar_headgear: {
    target_platform: 'tiktok_effect_house',
    duration_sec: 4,
    fps: 30,
    composition: {
      environment: {
        mood_preset: 'pastel_ar_soft',
        lighting_rig: 'flat_ar_face_friendly',
        hdri_reflection: 'studio_softbox_01',
      },
      object_3d: {
        type: 'geometric_cluster',
        palette: 'sunset-coral',
        ar_anchor: 'head_center',
        data: { count: 5 },
      },
      animation: {
        entrance: 'scale_pop_elastic',
        idle: 'gentle_float',
        exit: 'none',
        trigger_event: 'on_head_nod',
        stagger_delay_sec: 0.08,
      },
      movement: {
        camera_rig: 'static_hero',
        object_path: 'orbital_ring',
        intensity: 0.6,
      },
    },
  },
  preset_tiktok_world_object: {
    target_platform: 'tiktok_effect_house',
    duration_sec: 5,
    fps: 30,
    composition: {
      environment: {
        mood_preset: 'neon_cyber_studio',
        lighting_rig: 'rim_light_hero',
        hdri_reflection: 'cyber_neon_grid',
      },
      object_3d: {
        type: 'floating_glass_cards',
        palette: 'cyber-slate',
        ar_anchor: 'world_floor',
        data: {
          cards: [
            { title: 'AR Ready', subtitle: 'World Anchor' },
            { title: '60 FPS', subtitle: 'Low Poly' },
          ],
        },
      },
      animation: {
        entrance: 'slice_unfold',
        idle: 'gentle_float',
        exit: 'none',
        trigger_event: 'on_tap',
        stagger_delay_sec: 0.12,
      },
      movement: {
        camera_rig: 'orbit_360_smooth',
        object_path: 'none',
        intensity: 0.4,
      },
    },
  },
};
