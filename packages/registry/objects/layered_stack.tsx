import React, { useMemo } from 'react';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { LabelPlane } from './labelPlane';
import { Object3DComponentProps } from './types';

const DEFAULT_LAYERS = ['Presentation', 'Application', 'Data'];

export const LayeredStack3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const layers = useMemo<string[]>(() => {
    const raw = composition.object_3d.data?.layers;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((layer: unknown, idx: number) =>
        typeof layer === 'string' ? layer : `Layer ${idx + 1}`
      );
    }
    return DEFAULT_LAYERS;
  }, [composition.object_3d.data]);

  const pathEvaluator =
    OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;
  const baseSpacing = 0.68;

  return (
    <group name="layered_stack" position={[0, 0.4, 0]}>
      {layers.map((layerName, idx) => {
        const anim = evaluateItemAnimation(
          timeline,
          idx,
          layers.length,
          composition.animation
        );
        const pathOffset = pathEvaluator(
          timeline,
          idx,
          layers.length,
          composition.movement.intensity
        );

        // Top layer at highest Y, bottom layer lowest Y
        const reverseIdx = layers.length - 1 - idx;
        const baseY = reverseIdx * baseSpacing;
        const plateColor = palette.series[idx % palette.series.length];
        const isWireframe = wireframeDebug || anim.wireframeMix > 0.5;
        const plateWidth = 3.2 - idx * 0.14;
        const plateDepth = 2.2 - idx * 0.08;

        return (
          <group
            key={`${layerName}-${idx}`}
            position={[
              anim.positionOffset[0] + pathOffset[0],
              baseY + anim.positionOffset[1] + pathOffset[1],
              anim.positionOffset[2] + pathOffset[2],
            ]}
            rotation={anim.rotationOffset}
            scale={anim.scale}
          >
            {/* Main architectural slab */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[plateWidth, 0.24, plateDepth]} />
              <meshStandardMaterial
                color={plateColor}
                metalness={materialPbr.metalness}
                roughness={materialPbr.roughness}
                emissive={plateColor}
                emissiveIntensity={materialPbr.emissive_intensity + anim.emissiveBoost}
                transparent={anim.opacity < 1}
                opacity={anim.opacity}
                wireframe={isWireframe}
              />
            </mesh>

            {/* Accent trim bezel */}
            <mesh position={[0, 0.13, 0]}>
              <boxGeometry args={[plateWidth * 0.94, 0.03, plateDepth * 0.94]} />
              <meshStandardMaterial
                color={palette.accent}
                metalness={0.65}
                roughness={0.2}
                emissive={palette.accent}
                emissiveIntensity={0.25 + anim.emissiveBoost}
                transparent={anim.opacity < 1}
                opacity={anim.opacity}
                wireframe={isWireframe}
              />
            </mesh>

            {/* Layer title plaque on front face */}
            <LabelPlane
              text={layerName}
              position={[0, 0.02, plateDepth / 2 + 0.03]}
              width={Math.min(2.2, plateWidth * 0.7)}
              height={0.26}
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
