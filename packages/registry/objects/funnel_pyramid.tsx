import React, { useMemo } from 'react';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { LabelPlane } from './labelPlane';
import { Object3DComponentProps } from './types';

const DEFAULT_STAGES = ['Awareness', 'Interest', 'Evaluation', 'Conversion'];

export const FunnelPyramid3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const stages = useMemo<string[]>(() => {
    const raw = composition.object_3d.data?.stages ?? composition.object_3d.data?.layers;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((s: unknown, i: number) => (typeof s === 'string' ? s : `Stage ${i + 1}`));
    }
    return DEFAULT_STAGES;
  }, [composition.object_3d.data]);

  const pathEvaluator = OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;
  const tierHeight = 0.52;
  const gap = 0.14;

  return (
    <group name="funnel_pyramid" position={[0, 0.45, 0]}>
      {stages.map((stage, idx) => {
        const anim = evaluateItemAnimation(timeline, idx, stages.length, composition.animation);
        const pathOffset = pathEvaluator(
          timeline,
          idx,
          stages.length,
          composition.movement.intensity
        );
        const ratioTop = 1 - (idx / stages.length) * 0.7;
        const ratioBot = 1 - ((idx + 1) / stages.length) * 0.7;
        const rTop = 1.65 * ratioTop;
        const rBot = 1.65 * ratioBot;
        const y = (stages.length - 1 - idx) * (tierHeight + gap);
        const color = palette.series[idx % palette.series.length];

        return (
          <group
            key={`${stage}-${idx}`}
            position={[
              anim.positionOffset[0] + pathOffset[0],
              y + anim.positionOffset[1] + pathOffset[1],
              anim.positionOffset[2] + pathOffset[2],
            ]}
            rotation={anim.rotationOffset}
            scale={anim.scale}
          >
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[rTop, rBot, tierHeight, 6]} />
              <meshStandardMaterial
                color={color}
                metalness={materialPbr.metalness}
                roughness={materialPbr.roughness}
                emissive={color}
                emissiveIntensity={materialPbr.emissive_intensity + anim.emissiveBoost}
                transparent={anim.opacity < 1}
                opacity={anim.opacity}
                wireframe={wireframeDebug || anim.wireframeMix > 0.5}
              />
            </mesh>
            <LabelPlane
              text={stage}
              position={[0, 0, Math.max(rTop, rBot) + 0.15]}
              width={1.35}
              height={0.3}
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
