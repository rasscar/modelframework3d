import * as THREE from 'three';
import { CameraRigState } from '../registry/movements/types';

export interface BoundingMetrics {
  center: [number, number, number];
  size: [number, number, number];
  radius: number;
}

/**
 * Computes world-space bounding box metrics for an assembled Three.js group.
 */
export function computeGroupBounds(root: THREE.Object3D | null): BoundingMetrics | null {
  if (!root) return null;
  const box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) return null;

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  // Ignore degenerate zero-sized bounds during early entrance frames
  const maxDim = Math.max(size.x, size.y, size.z);
  if (!Number.isFinite(maxDim) || maxDim < 0.2) return null;

  return {
    center: [center.x, center.y, center.z],
    size: [size.x, size.y, size.z],
    radius: Math.max(1.0, size.length() / 2),
  };
}

/**
 * Adjusts camera distance proportionally along the rig's view ray so the entire
 * bounding box fits comfortably within the vertical and horizontal FOV without
 * cancelling dolly push-in / pull-out trajectories.
 */
export function computeAutoFramedRig(
  rig: CameraRigState,
  bounds: BoundingMetrics | null,
  aspect = 16 / 9,
  margin = 1.32
): CameraRigState {
  if (!bounds) return rig;

  const vFovRad = (rig.fovDeg * Math.PI) / 180;
  const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * Math.max(0.5, aspect));

  const halfH = Math.max(1.0, bounds.size[1] / 2);
  const halfW = Math.max(1.0, Math.max(bounds.size[0], bounds.size[2]) / 2);

  const distV = halfH / Math.tan(vFovRad / 2);
  const distH = halfW / Math.tan(hFovRad / 2);
  const requiredDist = Math.max(distV, distH) * margin;

  // Scale relative to standard hero framing distance (7.2) so dolly moves remain smooth
  const referenceHeroDist = 7.2;
  const scaleFactor = Math.max(1.0, requiredDist / referenceHeroDist);

  const camPos = new THREE.Vector3(...rig.position);
  const lookAt = new THREE.Vector3(...rig.lookAt);
  const targetCenter = new THREE.Vector3(
    bounds.center[0],
    Math.max(0.6, bounds.center[1]),
    bounds.center[2]
  );

  const dir = camPos.clone().sub(lookAt);
  const currentDist = Math.max(0.5, dir.length());
  dir.normalize();

  const finalDist = currentDist * scaleFactor;
  const adjustedPos = targetCenter.clone().add(dir.multiplyScalar(finalDist));

  return {
    position: [adjustedPos.x, adjustedPos.y, adjustedPos.z],
    lookAt: [targetCenter.x, targetCenter.y, targetCenter.z],
    fovDeg: rig.fovDeg,
  };
}
