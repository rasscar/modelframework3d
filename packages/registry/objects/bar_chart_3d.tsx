import React, { useMemo } from 'react';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { LabelPlane } from './labelPlane';
import { Object3DComponentProps } from './types';

interface BarItem {
  label: string;
  value: number;
}

const DEFAULT_ITEMS: BarItem[] = [
  { label: 'Q1', value: 40 },
  { label: 'Q2', value: 75 },
  { label: 'Q3', value: 100 },
];

export const BarChart3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const items = useMemo<BarItem[]>(() => {
    const data = composition.object_3d.data;
    const rawItems = data?.items;
    if (Array.isArray(rawItems) && rawItems.length > 0) {
      return rawItems.map((item: any, idx: number) => ({
        label: String(item?.label ?? `Item ${idx + 1}`),
        value: typeof item?.value === 'number' && Number.isFinite(item.value) ? Math.max(1, item.value) : 50,
      }));
    }
    const rawValues = data?.values;
    if (Array.isArray(rawValues) && rawValues.length > 0) {
      const rawLabels = Array.isArray(data?.labels) ? data.labels : [];
      return rawValues.map((val: unknown, idx: number) => ({
        label: String(rawLabels[idx] ?? `Item ${idx + 1}`),
        value: typeof val === 'number' && Number.isFinite(val) ? Math.max(1, val) : 50,
      }));
    }
    return DEFAULT_ITEMS;
  }, [composition.object_3d.data]);

  const maxValue = useMemo(
    () => Math.max(1, ...items.map((item) => item.value)),
    [items]
  );

  const pathEvaluator =
    OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;
  const spacing = 1.25;
  const totalWidth = (items.length - 1) * spacing + 1.6;

  return (
    <group name="bar_chart_3d">
      {/* Studio plinth base */}
      <mesh position={[0, -0.15, 0]} receiveShadow>
        <boxGeometry args={[Math.max(3.2, totalWidth), 0.3, 2.2]} />
        <meshStandardMaterial
          color={palette.surface}
          metalness={Math.min(1, materialPbr.metalness + 0.15)}
          roughness={Math.max(0.1, materialPbr.roughness)}
          wireframe={wireframeDebug}
        />
      </mesh>

      {items.map((item, idx) => {
        const anim = evaluateItemAnimation(
          timeline,
          idx,
          items.length,
          composition.animation
        );
        const pathOffset = pathEvaluator(
          timeline,
          idx,
          items.length,
          composition.movement.intensity
        );
        const targetHeight = 0.4 + (item.value / maxValue) * 2.8;
        const scaledHeight = targetHeight * anim.scale[1];
        const xBase = (idx - (items.length - 1) / 2) * spacing;
        const barColor = palette.series[idx % palette.series.length];
        const isWireframe = wireframeDebug || anim.wireframeMix > 0.5;

        return (
          <group
            key={`${item.label}-${idx}`}
            position={[
              xBase + anim.positionOffset[0] + pathOffset[0],
              anim.positionOffset[1] + pathOffset[1],
              anim.positionOffset[2] + pathOffset[2],
            ]}
            rotation={anim.rotationOffset}
          >
            {/* Bar column anchored at y = 0 */}
            <mesh
              position={[0, scaledHeight / 2, 0]}
              scale={[anim.scale[0], 1, anim.scale[2]]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.72, scaledHeight, 0.72]} />
              <meshStandardMaterial
                color={barColor}
                metalness={materialPbr.metalness}
                roughness={materialPbr.roughness}
                emissive={barColor}
                emissiveIntensity={materialPbr.emissive_intensity + anim.emissiveBoost}
                transparent={anim.opacity < 1}
                opacity={anim.opacity}
                wireframe={isWireframe}
              />
            </mesh>

            {/* Accent top cap */}
            <mesh
              position={[0, scaledHeight + 0.04, 0]}
              scale={[anim.scale[0], 1, anim.scale[2]]}
              castShadow
            >
              <boxGeometry args={[0.76, 0.08, 0.76]} />
              <meshStandardMaterial
                color={palette.accent}
                metalness={0.6}
                roughness={0.25}
                emissive={palette.accent}
                emissiveIntensity={0.2 + anim.emissiveBoost}
                transparent={anim.opacity < 1}
                opacity={anim.opacity}
                wireframe={isWireframe}
              />
            </mesh>

            {/* Value badge above bar */}
            <LabelPlane
              text={String(item.value)}
              position={[0, scaledHeight + 0.34, 0]}
              width={0.78}
              height={0.26}
              bgColor={palette.surface}
              textColor={palette.text}
              borderColor={palette.accent}
              opacity={anim.opacity}
            />

            {/* Category label on front plinth */}
            <LabelPlane
              text={item.label}
              position={[0, -0.05, 0.88]}
              rotation={[-0.35, 0, 0]}
              width={0.95}
              height={0.28}
              bgColor={palette.surface}
              textColor={palette.text}
              borderColor={barColor}
              opacity={anim.opacity}
            />
          </group>
        );
      })}
    </group>
  );
};
