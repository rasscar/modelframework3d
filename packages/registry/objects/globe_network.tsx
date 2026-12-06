import React, { useMemo } from 'react';
import * as THREE from 'three';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { Object3DComponentProps } from './types';

const DEFAULT_HUBS: Array<[number, number]> = [
  [37, -122],
  [51, 0],
  [35, 139],
  [-6, 106],
  [1, 103],
  [-33, 151],
];

function latLonToVec3(latDeg: number, lonDeg: number, radius: number): THREE.Vector3 {
  const phi = ((90 - latDeg) * Math.PI) / 180;
  const theta = ((lonDeg + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

export const GlobeNetwork3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const radius = 1.45;
  const hubs = useMemo(() => {
    const raw = composition.object_3d.data?.hubs;
    const coords: Array<[number, number]> =
      Array.isArray(raw) && raw.length >= 2
        ? raw.map((h: any) => [Number(h?.[0] ?? 0), Number(h?.[1] ?? 0)])
        : DEFAULT_HUBS;
    return coords.map(([lat, lon]) => latLonToVec3(lat, lon, radius));
  }, [composition.object_3d.data]);

  const arcs = useMemo(() => {
    const curves: THREE.TubeGeometry[] = [];
    for (let i = 0; i < hubs.length - 1; i++) {
      const a = hubs[i];
      const b = hubs[(i + 1) % hubs.length];
      const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(radius * 1.32);
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      curves.push(new THREE.TubeGeometry(curve, 24, 0.022, 8, false));
    }
    return curves;
  }, [hubs]);

  const globeAnim = evaluateItemAnimation(timeline, 0, hubs.length, composition.animation);
  const pathEvaluator = OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;
  const pathOffset = pathEvaluator(timeline, 0, 1, composition.movement.intensity);

  return (
    <group
      name="globe_network"
      position={[
        globeAnim.positionOffset[0] + pathOffset[0],
        1.35 + globeAnim.positionOffset[1] + pathOffset[1],
        globeAnim.positionOffset[2] + pathOffset[2],
      ]}
      rotation={[
        globeAnim.rotationOffset[0],
        globeAnim.rotationOffset[1] + timeline.progress * Math.PI * 0.6,
        globeAnim.rotationOffset[2],
      ]}
      scale={globeAnim.scale}
    >
      {/* Core solid sphere */}
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[radius * 0.97, 32, 32]} />
        <meshStandardMaterial
          color={palette.surface}
          metalness={materialPbr.metalness}
          roughness={materialPbr.roughness}
          wireframe={wireframeDebug}
        />
      </mesh>

      {/* Latitude/longitude wireframe shell */}
      <mesh>
        <icosahedronGeometry args={[radius, 2]} />
        <meshStandardMaterial
          color={palette.primary}
          emissive={palette.primary}
          emissiveIntensity={0.25}
          wireframe
          transparent
          opacity={0.45 * globeAnim.opacity}
        />
      </mesh>

      {hubs.map((pos, idx) => (
        <mesh key={idx} position={[pos.x, pos.y, pos.z]}>
          <sphereGeometry args={[0.075, 12, 12]} />
          <meshStandardMaterial
            color={palette.accent}
            emissive={palette.accent}
            emissiveIntensity={0.8}
          />
        </mesh>
      ))}

      {arcs.map((geom, idx) => (
        <mesh key={idx} geometry={geom}>
          <meshStandardMaterial
            color={palette.accent}
            emissive={palette.accent}
            emissiveIntensity={0.45}
            transparent
            opacity={0.85 * globeAnim.opacity}
          />
        </mesh>
      ))}
    </group>
  );
};
