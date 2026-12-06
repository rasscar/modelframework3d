import React from 'react';
import { evaluateItemAnimation } from '../animations';
import { Object3DComponentProps } from './types';

export const GridFloorHorizon3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  wireframeDebug = false,
}) => {
  const anim = evaluateItemAnimation(timeline, 0, 1, composition.animation);
  const pulse = 0.35 + 0.25 * Math.sin(timeline.progress * Math.PI * 2);

  return (
    <group name="grid_floor_horizon" position={[0, -0.32, 0]} scale={anim.scale}>
      <gridHelper args={[28, 28, palette.primary, palette.secondary]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[2.4, 2.52, 64]} />
        <meshBasicMaterial
          color={palette.accent}
          transparent
          opacity={pulse * anim.opacity}
          wireframe={wireframeDebug}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[4.4, 4.48, 64]} />
        <meshBasicMaterial
          color={palette.primary}
          transparent
          opacity={pulse * 0.7 * anim.opacity}
          wireframe={wireframeDebug}
        />
      </mesh>
    </group>
  );
};
