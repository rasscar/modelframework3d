import React, { useMemo } from 'react';
import { evaluateItemAnimation } from '../animations';
import { Object3DComponentProps } from './types';

export const ParticleField3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  wireframeDebug = false,
}) => {
  const count = Math.min(80, Math.max(12, Number(composition.object_3d.data?.count ?? 36)));

  const seeds = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const angle = i * 2.39996; // Golden angle
      const radius = 1.6 + ((i * 0.41) % 3.4);
      const y = 0.2 + ((i * 0.53) % 3.2);
      const size = 0.04 + (i % 4) * 0.018;
      return { angle, radius, y, size };
    });
  }, [count]);

  const groupAnim = evaluateItemAnimation(timeline, 0, 1, composition.animation);

  return (
    <group name="particle_field" scale={groupAnim.scale}>
      {seeds.map((s, idx) => {
        const phase = timeline.progress * Math.PI * 2 + idx * 0.35;
        const x = Math.cos(s.angle + timeline.progress * Math.PI * 0.5) * s.radius;
        const z = Math.sin(s.angle + timeline.progress * Math.PI * 0.5) * s.radius;
        const y = s.y + Math.sin(phase) * 0.22;
        const color = palette.series[idx % palette.series.length];

        return (
          <mesh key={idx} position={[x, y, z]}>
            <octahedronGeometry args={[s.size, 0]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={0.85}
              transparent
              opacity={0.85 * groupAnim.opacity}
              wireframe={wireframeDebug}
            />
          </mesh>
        );
      })}
    </group>
  );
};
