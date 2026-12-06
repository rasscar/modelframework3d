import React, { useMemo } from 'react';
import * as THREE from 'three';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { LabelPlane } from './labelPlane';
import { Object3DComponentProps } from './types';

const DEFAULT_VALUES = [25, 48, 42, 74, 95, 110];

export const LineRibbon3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const values = useMemo<number[]>(() => {
    const raw = composition.object_3d.data?.values;
    if (Array.isArray(raw) && raw.length >= 2) {
      return raw.map((v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 50));
    }
    return DEFAULT_VALUES;
  }, [composition.object_3d.data]);

  const maxVal = useMemo(() => Math.max(1, ...values), [values]);
  const pathEvaluator = OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;

  const { points, tubeGeometry } = useMemo(() => {
    const span = Math.max(3.4, (values.length - 1) * 0.9);
    const pts = values.map((val, idx) => {
      const x = (idx / Math.max(1, values.length - 1) - 0.5) * span;
      const y = 0.35 + (val / maxVal) * 2.2;
      return new THREE.Vector3(x, y, 0);
    });
    const curve = new THREE.CatmullRomCurve3(pts);
    return {
      points: pts,
      tubeGeometry: new THREE.TubeGeometry(curve, 64, 0.11, 14, false),
    };
  }, [values, maxVal]);

  const ribbonAnim = evaluateItemAnimation(timeline, 0, values.length, composition.animation);

  return (
    <group name="line_ribbon_3d">
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[Math.max(4.4, values.length * 0.95), 0.14, 1.8]} />
        <meshStandardMaterial color={palette.surface} metalness={0.4} roughness={0.45} wireframe={wireframeDebug} />
      </mesh>

      <mesh
        geometry={tubeGeometry}
        scale={[Math.max(0.01, ribbonAnim.scale[0]), ribbonAnim.scale[1], ribbonAnim.scale[2]]}
        castShadow
      >
        <meshStandardMaterial
          color={palette.primary}
          metalness={materialPbr.metalness}
          roughness={materialPbr.roughness}
          emissive={palette.primary}
          emissiveIntensity={0.25 + materialPbr.emissive_intensity + ribbonAnim.emissiveBoost}
          transparent={ribbonAnim.opacity < 1}
          opacity={ribbonAnim.opacity}
          wireframe={wireframeDebug || ribbonAnim.wireframeMix > 0.5}
        />
      </mesh>

      {points.map((pt, idx) => {
        const anim = evaluateItemAnimation(timeline, idx, points.length, composition.animation);
        const pathOffset = pathEvaluator(
          timeline,
          idx,
          points.length,
          composition.movement.intensity
        );
        return (
          <group
            key={idx}
            position={[
              pt.x + anim.positionOffset[0] + pathOffset[0],
              pt.y + anim.positionOffset[1] + pathOffset[1],
              pt.z + anim.positionOffset[2] + pathOffset[2],
            ]}
            scale={anim.scale}
          >
            <mesh castShadow>
              <sphereGeometry args={[0.16, 20, 20]} />
              <meshStandardMaterial
                color={palette.accent}
                metalness={0.6}
                roughness={0.2}
                emissive={palette.accent}
                emissiveIntensity={0.35 + anim.emissiveBoost}
                wireframe={wireframeDebug}
              />
            </mesh>
            <LabelPlane
              text={String(values[idx])}
              position={[0, 0.34, 0]}
              width={0.65}
              height={0.22}
              bgColor={palette.surface}
              textColor={palette.text}
              borderColor={palette.accent}
              opacity={anim.opacity}
            />
          </group>
        );
      })}
    </group>
  );
};
