import * as THREE from 'three';

export interface SpatialRelation {
  subjectId: string;
  relation: 'RESTS_ON';
  targetId: string;
  clearance?: number;
}

/**
 * Computes the Y offset required so `subject` rests cleanly on top of `target`
 * using world-space THREE.Box3 bounds (prevents floating or interpenetration).
 */
export function computeRestsOnOffsetY(
  subject: THREE.Object3D,
  target: THREE.Object3D,
  clearance = 0.005
): number {
  const subjectBox = new THREE.Box3().setFromObject(subject);
  const targetBox = new THREE.Box3().setFromObject(target);
  if (subjectBox.isEmpty() || targetBox.isEmpty()) return 0;

  return targetBox.max.y - subjectBox.min.y + clearance;
}

/**
 * Applies `RESTS_ON` spatial grounding across named children inside a scene group.
 */
export function applySceneLogicGraph(
  root: THREE.Object3D,
  relations: SpatialRelation[]
): void {
  for (const rel of relations) {
    if (rel.relation !== 'RESTS_ON') continue;
    const subject = root.getObjectByName(rel.subjectId);
    const target = root.getObjectByName(rel.targetId);
    if (!subject || !target) continue;

    const deltaY = computeRestsOnOffsetY(subject, target, rel.clearance ?? 0.005);
    subject.position.y += deltaY;
    subject.updateMatrixWorld(true);
  }
}
