import React, { useMemo } from 'react';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { Object3DComponentProps } from './types';

export const GeometricCluster3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const count = Math.min(12, Math.max(3, Number(composition.object_3d.data?.count ?? 7)));
  const pathEvaluator = OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;

  const nodes = useMemo(() => {
    return Array.from({ length: count }, (_, idx) => {
      if (idx === 0) return { pos: [0, 1.35, 0] as [number, number, number], size: 0.55 };
      const angle = ((idx - 1) / (count - 1)) * Math.PI * 2;
      const r = 1.65;
      return {
        pos: [Math.cos(angle) * r, 1.2 + Math.sin(angle * 2) * 0.45, Math.sin(angle) * r] as [
          number,
          number,
          number,
        ],
        size: 0.28 + (idx % 3) * 0.06,
      };
    });
  }, [count]);

  return (
    <group name="geometric_cluster">
      {nodes.map((node, idx) => {
        const anim = evaluateItemAnimation(timeline, idx, nodes.length, composition.animation);
        const pathOffset = pathEvaluator(
          timeline,
          idx,
          nodes.length,
          composition.movement.intensity
        );
        const color = palette.series[idx % palette.series.length];
        const spin = timeline.progress * Math.PI * 2 * (idx % 2 === 0 ? 1 : -1);

        return (
          <mesh
            key={idx}
            position={[
              node.pos[0] + anim.positionOffset[0] + pathOffset[0],
              node.pos[1] + anim.positionOffset[1] + pathOffset[1],
              node.pos[2] + anim.positionOffset[2] + pathOffset[2],
            ]}
            rotation={[
              anim.rotationOffset[0] + spin * 0.25,
              anim.rotationOffset[1] + spin,
              anim.rotationOffset[2],
            ]}
            scale={anim.scale}
            castShadow
            receiveShadow
          >
            {idx === 0 ? (
              <torusKnotGeometry args={[0.42, 0.14, 72, 14]} />
            ) : idx % 2 === 0 ? (
              <dodecahedronGeometry args={[node.size, 0]} />
            ) : (
              <boxGeometry args={[node.size * 1.4, node.size * 1.4, node.size * 1.4]} />
            )}
            <meshStandardMaterial
              color={color}
              metalness={materialPbr.metalness}
              roughness={materialPbr.roughness}
              emissive={color}
              emissiveIntensity={0.2 + materialPbr.emissive_intensity + anim.emissiveBoost}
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
