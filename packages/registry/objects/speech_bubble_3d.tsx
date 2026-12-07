import React from 'react';
import { evaluateItemAnimation } from '../animations';
import { LabelPlane } from './labelPlane';
import { Object3DComponentProps } from './types';

export const SpeechBubble3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  wireframeDebug = false,
}) => {
  const data = composition.object_3d.data ?? {};
  const text = String(data.text ?? 'Compound Interest!');
  const subtitle = data.subtitle ? String(data.subtitle) : undefined;
  const anim = evaluateItemAnimation(timeline, 0, 1, composition.animation);

  return (
    <group
      name="speech_bubble_3d"
      position={[
        anim.positionOffset[0],
        1.8 + anim.positionOffset[1],
        anim.positionOffset[2],
      ]}
      rotation={anim.rotationOffset}
      scale={anim.scale}
    >
      <LabelPlane
        text={text}
        subtitle={subtitle}
        position={[0, 0, 0]}
        width={2.6}
        height={subtitle ? 0.9 : 0.65}
        bgColor={palette.surface}
        textColor={palette.text}
        borderColor={palette.accent}
        opacity={anim.opacity}
      />
      {/* Pointer tail */}
      <mesh position={[-0.6, -0.48, -0.02]} rotation={[0, 0, Math.PI]} castShadow>
        <coneGeometry args={[0.14, 0.28, 3]} />
        <meshStandardMaterial
          color={palette.accent}
          emissive={palette.accent}
          emissiveIntensity={0.35}
          wireframe={wireframeDebug}
        />
      </mesh>
    </group>
  );
};
