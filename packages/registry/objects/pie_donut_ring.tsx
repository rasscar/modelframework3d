import React, { useMemo } from 'react';
import * as THREE from 'three';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { LabelPlane } from './labelPlane';
import { Object3DComponentProps } from './types';

interface DonutSlice {
  label: string;
  value: number;
}

const DEFAULT_SLICES: DonutSlice[] = [
  { label: 'Core', value: 45 },
  { label: 'Growth', value: 35 },
  { label: 'Reserve', value: 20 },
];

function createArcExtrude(startAngle: number, endAngle: number, innerR: number, outerR: number) {
  const shape = new THREE.Shape();
  const gap = 0.04;
  const a0 = startAngle + gap / 2;
  const a1 = Math.max(a0 + 0.05, endAngle - gap / 2);

  shape.absarc(0, 0, outerR, a0, a1, false);
  shape.absarc(0, 0, innerR, a1, a0, true);
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 28,
  });
}

export const PieDonutRing3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const slices = useMemo<DonutSlice[]>(() => {
    const raw = composition.object_3d.data?.items;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((item: any, i: number) => ({
        label: String(item?.label ?? `Slice ${i + 1}`),
        value: typeof item?.value === 'number' && item.value > 0 ? item.value : 25,
      }));
    }
    return DEFAULT_SLICES;
  }, [composition.object_3d.data]);

  const total = useMemo(() => Math.max(1, slices.reduce((sum, s) => sum + s.value, 0)), [slices]);
  const pathEvaluator = OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;

  const sliceData = useMemo(() => {
    let cursor = 0;
    return slices.map((slice) => {
      const span = (slice.value / total) * Math.PI * 2;
      const start = cursor;
      const end = cursor + span;
      cursor = end;
      return {
        ...slice,
        start,
        end,
        mid: (start + end) / 2,
        geometry: createArcExtrude(start, end, 0.85, 1.75),
      };
    });
  }, [slices, total]);

  return (
    <group name="pie_donut_ring" position={[0, 1.35, 0]} rotation={[-0.35, 0, 0]}>
      {sliceData.map((slice, idx) => {
        const anim = evaluateItemAnimation(timeline, idx, sliceData.length, composition.animation);
        const pathOffset = pathEvaluator(
          timeline,
          idx,
          sliceData.length,
          composition.movement.intensity
        );
        const color = palette.series[idx % palette.series.length];
        const isWireframe = wireframeDebug || anim.wireframeMix > 0.5;
        const labelR = 2.25;

        return (
          <group
            key={`${slice.label}-${idx}`}
            position={[
              anim.positionOffset[0] + pathOffset[0],
              anim.positionOffset[1] + pathOffset[1],
              anim.positionOffset[2] + pathOffset[2],
            ]}
            rotation={anim.rotationOffset}
            scale={anim.scale}
          >
            <mesh geometry={slice.geometry} castShadow receiveShadow>
              <meshStandardMaterial
                color={color}
                metalness={materialPbr.metalness}
                roughness={materialPbr.roughness}
                emissive={color}
                emissiveIntensity={materialPbr.emissive_intensity + anim.emissiveBoost}
                transparent={anim.opacity < 1}
                opacity={anim.opacity}
                wireframe={isWireframe}
              />
            </mesh>
            <LabelPlane
              text={`${slice.label} (${Math.round((slice.value / total) * 100)}%)`}
              position={[Math.cos(slice.mid) * labelR, Math.sin(slice.mid) * labelR, 0.35]}
              rotation={[0.35, 0, 0]}
              width={1.15}
              height={0.28}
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
