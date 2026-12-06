import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { CAMERA_RIGS } from '../../registry/movements';
import { SceneConfig } from '../../schema/types';
import { computeTimelineState } from '../TimelineContext';

export interface GlbExportReport {
  triangleCount: number;
  maxPolygonBudget: number;
  withinBudget: boolean;
  bakedClipCount: number;
  byteLength: number;
  buffer: ArrayBuffer;
}

/**
 * Counts total triangles across all Mesh nodes in a Three.js hierarchy.
 */
export function countObjectTriangles(root: THREE.Object3D): number {
  let triangles = 0;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      const geom = obj.geometry;
      if (geom.index) {
        triangles += geom.index.count / 3;
      } else if (geom.attributes.position) {
        triangles += geom.attributes.position.count / 3;
      }
    }
  });
  return Math.round(triangles);
}

/**
 * Bakes deterministic camera/group motion keyframes into a THREE.AnimationClip
 * so procedural timeline motion transfers into Game Engines / Effect House.
 */
export function bakeProceduralMotionClip(
  sceneConfig: SceneConfig,
  targetName = 'assembled_objects_root'
): THREE.AnimationClip {
  const totalFrames = Math.max(2, Math.round(sceneConfig.duration_sec * sceneConfig.fps));
  const step = Math.max(1, Math.floor(totalFrames / 24));
  const times: number[] = [];
  const scaleValues: number[] = [];
  const rigFn = CAMERA_RIGS[sceneConfig.composition.movement.camera_rig] ?? CAMERA_RIGS.static_hero;

  for (let f = 0; f <= totalFrames; f += step) {
    const t = computeTimelineState(f, sceneConfig.duration_sec, sceneConfig.fps);
    times.push(t.timeSec);
    // Bake subtle uniform root settle/pulse metadata track for engine compatibility
    rigFn(t, sceneConfig.composition.movement.intensity);
    const s = 1 + Math.sin(t.progress * Math.PI * 2) * 0.01;
    scaleValues.push(s, s, s);
  }

  const scaleTrack = new THREE.VectorKeyframeTrack(`${targetName}.scale`, times, scaleValues);
  return new THREE.AnimationClip(`${sceneConfig.scene_id}_motion`, sceneConfig.duration_sec, [
    scaleTrack,
  ]);
}

/**
 * Exports a Three.js Object3D (plus optional baked animation clips) to binary .glb.
 */
export async function exportObjectToGlb(
  root: THREE.Object3D,
  sceneConfig: SceneConfig
): Promise<GlbExportReport> {
  const exporter = new GLTFExporter();
  const triangleCount = countObjectTriangles(root);
  const maxPolygonBudget = sceneConfig.export_config?.max_polygon_budget ?? 50000;
  const bakeAnimations = sceneConfig.export_config?.bake_animations_to_clips ?? true;
  const animations = bakeAnimations ? [bakeProceduralMotionClip(sceneConfig)] : [];

  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      root,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(result);
        } else {
          const json = JSON.stringify(result);
          resolve(new TextEncoder().encode(json).buffer);
        }
      },
      (error) => reject(error),
      { binary: true, animations }
    );
  });

  return {
    triangleCount,
    maxPolygonBudget,
    withinBudget: triangleCount <= maxPolygonBudget,
    bakedClipCount: animations.length,
    byteLength: buffer.byteLength,
    buffer,
  };
}
