import React, { useMemo } from 'react';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { LabelPlane } from './labelPlane';
import { Object3DComponentProps } from './types';

interface Milestone {
  label: string;
  subtitle?: string;
}

const DEFAULT_MILESTONES: Milestone[] = [
  { label: '2024', subtitle: 'Foundation' },
  { label: '2025', subtitle: 'Scale Up' },
  { label: '2026', subtitle: 'AI Engine' },
  { label: '2027', subtitle: 'Global' },
];

export const TimelineTrack3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const milestones = useMemo<Milestone[]>(() => {
    const raw = composition.object_3d.data?.milestones ?? composition.object_3d.data?.items;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((m: any, i: number) =>
        typeof m === 'string'
          ? { label: m }
          : { label: String(m?.label ?? `Phase ${i + 1}`), subtitle: m?.subtitle ? String(m.subtitle) : undefined }
      );
    }
    return DEFAULT_MILESTONES;
  }, [composition.object_3d.data]);

  const pathEvaluator = OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;
  const spacing = 1.45;
  const railLength = Math.max(3.6, (milestones.length - 1) * spacing + 1.2);

  return (
    <group name="timeline_track" position={[0, 1.0, 0]}>
      {/* Central track rail */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.06, 0.06, railLength, 16]} />
        <meshStandardMaterial
          color={palette.secondary}
          metalness={0.6}
          roughness={0.3}
          wireframe={wireframeDebug}
        />
      </mesh>

      {milestones.map((ms, idx) => {
        const anim = evaluateItemAnimation(timeline, idx, milestones.length, composition.animation);
        const pathOffset = pathEvaluator(
          timeline,
          idx,
          milestones.length,
          composition.movement.intensity
        );
        const x = (idx - (milestones.length - 1) / 2) * spacing;
        const yDir = idx % 2 === 0 ? 1 : -1;
        const color = palette.series[idx % palette.series.length];

        return (
          <group
            key={`${ms.label}-${idx}`}
            position={[
              x + anim.positionOffset[0] + pathOffset[0],
              anim.positionOffset[1] + pathOffset[1],
              anim.positionOffset[2] + pathOffset[2],
            ]}
            rotation={anim.rotationOffset}
            scale={anim.scale}
          >
            <mesh castShadow>
              <octahedronGeometry args={[0.2, 0]} />
              <meshStandardMaterial
                color={color}
                metalness={materialPbr.metalness}
                roughness={materialPbr.roughness}
                emissive={color}
                emissiveIntensity={0.3 + materialPbr.emissive_intensity + anim.emissiveBoost}
                wireframe={wireframeDebug || anim.wireframeMix > 0.5}
              />
            </mesh>
            <mesh position={[0, yDir * 0.35, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.55, 8]} />
              <meshStandardMaterial color={palette.accent} />
            </mesh>
            <LabelPlane
              text={ms.label}
              subtitle={ms.subtitle}
              position={[0, yDir * 0.82, 0]}
              width={1.25}
              height={0.44}
              bgColor={palette.surface}
              textColor={palette.text}
              borderColor={color}
              opacity={anim.opacity}
            />
          </group>
        );
      })}
    </group>
  );
};
