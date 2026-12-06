import {
  LightingRigId,
  MoodPresetId,
  PaletteId,
} from '../schema/enums';

export interface PaletteSpec {
  id: PaletteId;
  primary: string;
  secondary: string;
  accent: string;
  surface: string;
  text: string;
  series: string[];
}

export const PALETTES: Record<PaletteId, PaletteSpec> = {
  'emerald-gold': {
    id: 'emerald-gold',
    primary: '#10b981',
    secondary: '#065f46',
    accent: '#f59e0b',
    surface: '#0b192c',
    text: '#ecfdf5',
    series: ['#10b981', '#34d399', '#f59e0b', '#059669', '#fbbf24'],
  },
  'cyber-slate': {
    id: 'cyber-slate',
    primary: '#38bdf8',
    secondary: '#6366f1',
    accent: '#f43f5e',
    surface: '#0f172a',
    text: '#f8fafc',
    series: ['#38bdf8', '#818cf8', '#22d3ee', '#f472b6', '#6366f1'],
  },
  'arctic-minimal': {
    id: 'arctic-minimal',
    primary: '#0ea5e9',
    secondary: '#94a3b8',
    accent: '#1e293b',
    surface: '#f1f5f9',
    text: '#0f172a',
    series: ['#0284c7', '#38bdf8', '#64748b', '#0f172a', '#7dd3fc'],
  },
  'sunset-coral': {
    id: 'sunset-coral',
    primary: '#fb7185',
    secondary: '#f97316',
    accent: '#fde047',
    surface: '#1f1024',
    text: '#fff1f2',
    series: ['#fb7185', '#f97316', '#facc15', '#ec4899', '#fb923c'],
  },
};

export interface MoodSpec {
  id: MoodPresetId;
  background: string | null;
  ambientColor: string;
  ambientIntensity: number;
  fogColor: string;
  floorColor: string;
}

export const MOOD_PRESETS: Record<MoodPresetId, MoodSpec> = {
  clean_studio_white: {
    id: 'clean_studio_white',
    background: '#f8fafc',
    ambientColor: '#ffffff',
    ambientIntensity: 0.75,
    fogColor: '#e2e8f0',
    floorColor: '#e2e8f0',
  },
  neon_cyber_studio: {
    id: 'neon_cyber_studio',
    background: '#050816',
    ambientColor: '#38bdf8',
    ambientIntensity: 0.45,
    fogColor: '#050816',
    floorColor: '#0f172a',
  },
  golden_hour_warm: {
    id: 'golden_hour_warm',
    background: '#1e1410',
    ambientColor: '#fdba74',
    ambientIntensity: 0.55,
    fogColor: '#291a12',
    floorColor: '#261710',
  },
  dark_luxury_emerald: {
    id: 'dark_luxury_emerald',
    background: '#061018',
    ambientColor: '#a7f3d0',
    ambientIntensity: 0.45,
    fogColor: '#061018',
    floorColor: '#091822',
  },
  pastel_ar_soft: {
    id: 'pastel_ar_soft',
    background: '#f3e8ff',
    ambientColor: '#ffffff',
    ambientIntensity: 0.85,
    fogColor: '#f3e8ff',
    floorColor: '#e9d5ff',
  },
  transparent_void: {
    id: 'transparent_void',
    background: null,
    ambientColor: '#ffffff',
    ambientIntensity: 0.65,
    fogColor: '#000000',
    floorColor: '#0f172a',
  },
};

export interface LightNodeSpec {
  kind: 'directional' | 'point' | 'spot';
  position: [number, number, number];
  intensity: number;
  color: string;
  castShadow?: boolean;
}

export const LIGHTING_RIGS: Record<LightingRigId, LightNodeSpec[]> = {
  three_point_dramatic: [
    { kind: 'directional', position: [6, 9, 6], intensity: 2.2, color: '#fff7ed', castShadow: true },
    { kind: 'directional', position: [-6, 4, 3], intensity: 0.85, color: '#93c5fd' },
    { kind: 'point', position: [0, 5, -7], intensity: 1.6, color: '#fbbf24' },
  ],
  rim_light_hero: [
    { kind: 'directional', position: [3, 6, 5], intensity: 1.2, color: '#ffffff', castShadow: true },
    { kind: 'spot', position: [-4, 6, -6], intensity: 3.0, color: '#38bdf8' },
    { kind: 'spot', position: [4, 5, -6], intensity: 2.6, color: '#f59e0b' },
  ],
  flat_ar_face_friendly: [
    { kind: 'directional', position: [0, 6, 8], intensity: 1.6, color: '#ffffff' },
    { kind: 'directional', position: [-4, 2, 4], intensity: 0.9, color: '#f8fafc' },
    { kind: 'directional', position: [4, 2, 4], intensity: 0.9, color: '#f8fafc' },
  ],
  top_down_spotlight: [
    { kind: 'spot', position: [0, 11, 1], intensity: 3.5, color: '#ffffff', castShadow: true },
    { kind: 'point', position: [4, 3, 4], intensity: 0.8, color: '#cbd5e1' },
  ],
};

export function getPalette(id: PaletteId): PaletteSpec {
  return PALETTES[id] ?? PALETTES['emerald-gold'];
}
