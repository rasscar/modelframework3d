import React, { useMemo } from 'react';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { LabelPlane } from './labelPlane';
import { Object3DComponentProps } from './types';

interface CardSpec {
  title: string;
  subtitle?: string;
}

const DEFAULT_CARDS: CardSpec[] = [
  { title: '99.9% Uptime', subtitle: 'Edge Cluster' },
  { title: '12ms Latency', subtitle: 'Global Mesh' },
  { title: '4.2M Req/s', subtitle: 'Auto Scaled' },
];

export const FloatingGlassCards3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  wireframeDebug = false,
}) => {
  const cards = useMemo<CardSpec[]>(() => {
    const raw = composition.object_3d.data?.cards ?? composition.object_3d.data?.items;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((c: any, i: number) =>
        typeof c === 'string'
          ? { title: c }
          : { title: String(c?.title ?? c?.label ?? `Card ${i + 1}`), subtitle: c?.subtitle ? String(c.subtitle) : undefined }
      );
    }
    return DEFAULT_CARDS;
  }, [composition.object_3d.data]);

  const pathEvaluator = OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;
  const spacing = 1.85;

  return (
    <group name="floating_glass_cards" position={[0, 1.25, 0]}>
      {cards.map((card, idx) => {
        const anim = evaluateItemAnimation(timeline, idx, cards.length, composition.animation);
        const pathOffset = pathEvaluator(
          timeline,
          idx,
          cards.length,
          composition.movement.intensity
        );
        const x = (idx - (cards.length - 1) / 2) * spacing;
        const z = -Math.abs(idx - (cards.length - 1) / 2) * 0.35;
        const color = palette.series[idx % palette.series.length];

        return (
          <group
            key={`${card.title}-${idx}`}
            position={[
              x + anim.positionOffset[0] + pathOffset[0],
              anim.positionOffset[1] + pathOffset[1],
              z + anim.positionOffset[2] + pathOffset[2],
            ]}
            rotation={[anim.rotationOffset[0], anim.rotationOffset[1] - (x * 0.08), anim.rotationOffset[2]]}
            scale={anim.scale}
          >
            {/* Glass card panel */}
            <mesh castShadow>
              <boxGeometry args={[1.55, 1.0, 0.06]} />
              <meshPhysicalMaterial
                color={palette.surface}
                metalness={0.1}
                roughness={0.12}
                transmission={0.45}
                transparent
                opacity={0.78 * anim.opacity}
                wireframe={wireframeDebug}
              />
            </mesh>
            {/* Glowing top accent strip */}
            <mesh position={[0, 0.44, 0.035]}>
              <boxGeometry args={[1.38, 0.05, 0.02]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.7 + anim.emissiveBoost}
              />
            </mesh>
            <LabelPlane
              text={card.title}
              subtitle={card.subtitle}
              position={[0, -0.02, 0.04]}
              width={1.38}
              height={0.62}
              bgColor="rgba(15, 23, 42, 0.55)"
              textColor={palette.text}
              borderColor={color}
              opacity={anim.opacity}
              transparentGlass
            />
          </group>
        );
      })}
    </group>
  );
};
