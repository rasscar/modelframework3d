import React, { useMemo } from 'react';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { Object3DComponentProps } from './types';

interface ScatterPoint {
  x: number;
  y: number;
  z: number;
  size?: number;
}

const DEFAULT_POINTS: ScatterPoint[] = Array.from({ length: 18 }, (_, i) => ({
  x: Math.sin(i * 1.7) * 1.8,
  y: 0.4 + ((i * 0.37) % 2.2),
  z: Math.cos(i * 2.1) * 1.4,
  size: 0.12 + (i % 3) * 0.05,
}));

export const ScatterCloud3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const points = useMemo<ScatterPoint[]>(() => {
    const raw = composition.object_3d.data?.points;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((p: any, i: number) => ({
        x: typeof p?.x === 'number' ? p.x : Math.sin(i) * 1.5,
        y: typeof p?.y === 'number' ? p.y : 0.8 + (i % 4) * 0.4,
        z: typeof p?.z === 'number' ? p.z : Math.cos(i) * 1.5,
        size: typeof p?.size === 'number' ? p.size : 0.14,
      }));
    }
    return DEFAULT_POINTS;
  }, [composition.object_3d.data]);

  const pathEvaluator = OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;

  return (
    <group name="scatter_cloud_3d">
      <gridHelper args={[4.4, 8, palette.accent, palette.secondary]} position={[0, 0, 0]} />

      {points.map((pt, idx) => {
        const anim = evaluateItemAnimation(timeline, idx, points.length, composition.animation);
        const pathOffset = pathEvaluator(
          timeline,
          idx,
          points.length,
          composition.movement.intensity
        );
        const color = palette.series[idx % palette.series.length];
        return (
          <mesh
            key={idx}
            position={[
              pt.x + anim.positionOffset[0] + pathOffset[0],
              pt.y + anim.positionOffset[1] + pathOffset[1],
              pt.z + anim.positionOffset[2] + pathOffset[2],
            ]}
            rotation={anim.rotationOffset}
            scale={anim.scale}
            castShadow
          >
            <sphereGeometry args={[pt.size ?? 0.14, 18, 18]} />
            <meshStandardMaterial
              color={color}
              metalness={materialPbr.metalness}
              roughness={materialPbr.roughness}
              emissive={color}
              emissiveIntensity={0.25 + materialPbr.emissive_intensity + anim.emissiveBoost}
              transparent={anim.opacity < 1}
              opacity={anim.opacity}
              wireframe={wireframeDebug || anim.wireframeMix > 0.5}
            />
          </mesh>
        );
      })}
    </group>
  );
};
