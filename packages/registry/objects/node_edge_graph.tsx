import React, { useMemo } from 'react';
import * as THREE from 'three';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { LabelPlane } from './labelPlane';
import { Object3DComponentProps } from './types';

const DEFAULT_NODES = ['Core', 'Service A', 'Service B', 'Cache'];
const DEFAULT_EDGES: Array<[string, string]> = [
  ['Core', 'Service A'],
  ['Core', 'Service B'],
  ['Core', 'Cache'],
];

export const NodeEdgeGraph3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const nodes = useMemo<string[]>(() => {
    const raw = composition.object_3d.data?.nodes;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((n: unknown, i: number) => (typeof n === 'string' ? n : `Node ${i + 1}`));
    }
    return DEFAULT_NODES;
  }, [composition.object_3d.data]);

  const edges = useMemo<Array<[string, string]>>(() => {
    const raw = composition.object_3d.data?.edges;
    if (Array.isArray(raw)) {
      return raw.filter((e): e is [string, string] => Array.isArray(e) && e.length >= 2);
    }
    return DEFAULT_EDGES;
  }, [composition.object_3d.data]);

  const pathEvaluator = OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;

  // Deterministic radial layout (index 0 at center if >= 3 nodes)
  const positions = useMemo<[number, number, number][]>(() => {
    if (nodes.length === 1) return [[0, 1.1, 0]];
    const ringCount = nodes.length - 1;
    const radius = Math.max(1.8, ringCount * 0.45);
    return nodes.map((_, idx) => {
      if (idx === 0) return [0, 1.25, 0];
      const angle = ((idx - 1) / ringCount) * Math.PI * 2;
      return [Math.cos(angle) * radius, 0.9 + Math.sin(angle * 2) * 0.3, Math.sin(angle) * radius];
    });
  }, [nodes]);

  const nodeIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    nodes.forEach((name, idx) => map.set(name, idx));
    return map;
  }, [nodes]);

  return (
    <group name="node_edge_graph">
      {nodes.map((nodeLabel, idx) => {
        const anim = evaluateItemAnimation(timeline, idx, nodes.length, composition.animation);
        const pathOffset = pathEvaluator(timeline, idx, nodes.length, composition.movement.intensity);
        const basePos = positions[idx];
        const color = idx === 0 ? palette.accent : palette.series[idx % palette.series.length];
        const isWireframe = wireframeDebug || anim.wireframeMix > 0.5;

        return (
          <group
            key={`${nodeLabel}-${idx}`}
            position={[
              basePos[0] + anim.positionOffset[0] + pathOffset[0],
              basePos[1] + anim.positionOffset[1] + pathOffset[1],
              basePos[2] + anim.positionOffset[2] + pathOffset[2],
            ]}
            rotation={anim.rotationOffset}
            scale={anim.scale}
          >
            <mesh castShadow receiveShadow>
              <icosahedronGeometry args={[idx === 0 ? 0.42 : 0.3, 1]} />
              <meshStandardMaterial
                color={color}
                metalness={materialPbr.metalness}
                roughness={materialPbr.roughness}
                emissive={color}
                emissiveIntensity={0.25 + materialPbr.emissive_intensity + anim.emissiveBoost}
                transparent={anim.opacity < 1}
                opacity={anim.opacity}
                wireframe={isWireframe}
              />
            </mesh>
            <LabelPlane
              text={nodeLabel}
              position={[0, idx === 0 ? 0.66 : 0.52, 0]}
              width={1.0}
              height={0.26}
              bgColor={palette.surface}
              textColor={palette.text}
              borderColor={color}
              opacity={anim.opacity}
            />
          </group>
        );
      })}

      {edges.map(([fromName, toName], edgeIdx) => {
        const iA = nodeIndexMap.get(fromName);
        const iB = nodeIndexMap.get(toName);
        if (iA === undefined || iB === undefined) return null;

        const pA = new THREE.Vector3(...positions[iA]);
        const pB = new THREE.Vector3(...positions[iB]);
        const mid = pA.clone().add(pB).multiplyScalar(0.5);
        const dir = pB.clone().sub(pA);
        const len = Math.max(0.01, dir.length());
        const quat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dir.normalize()
        );

        const anim = evaluateItemAnimation(timeline, edgeIdx, edges.length, composition.animation);

        return (
          <mesh
            key={`${fromName}-${toName}-${edgeIdx}`}
            position={[mid.x, mid.y, mid.z]}
            quaternion={quat}
            scale={[1, Math.max(0.01, anim.scale[1]), 1]}
          >
            <cylinderGeometry args={[0.035, 0.035, len, 12]} />
            <meshStandardMaterial
              color={palette.secondary}
              metalness={0.5}
              roughness={0.3}
              emissive={palette.primary}
              emissiveIntensity={0.2}
              transparent={anim.opacity < 1}
              opacity={anim.opacity * 0.85}
              wireframe={wireframeDebug}
            />
          </mesh>
        );
      })}
    </group>
  );
};
