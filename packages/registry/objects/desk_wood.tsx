import React from 'react';
import { evaluateItemAnimation } from '../animations';
import { Object3DComponentProps } from './types';

export const DeskWood3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const data = composition.object_3d.data ?? {};
  const width = Number(data.width ?? 5.4);
  const depth = Number(data.depth ?? 2.8);
  const topThickness = 0.18;
  const legHeight = 0.85;
  const woodColor = String(data.color ?? '#7c4a2d');
  const anim = evaluateItemAnimation(timeline, 0, 1, composition.animation);

  const legX = width / 2 - 0.3;
  const legZ = depth / 2 - 0.3;
  const legPositions: Array<[number, number, number]> = [
    [-legX, -legHeight / 2 - topThickness / 2, -legZ],
    [legX, -legHeight / 2 - topThickness / 2, -legZ],
    [-legX, -legHeight / 2 - topThickness / 2, legZ],
    [legX, -legHeight / 2 - topThickness / 2, legZ],
  ];

  return (
    <group
      name="desk_wood"
      position={[0, 0, 0]}
      scale={anim.scale}
    >
      {/* Table top */}
      <mesh position={[0, -topThickness / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, topThickness, depth]} />
        <meshStandardMaterial
          color={woodColor}
          metalness={Math.min(0.25, materialPbr.metalness)}
          roughness={Math.max(0.55, materialPbr.roughness)}
          wireframe={wireframeDebug}
        />
      </mesh>

      {/* Four legs */}
      {legPositions.map((pos, idx) => (
        <mesh key={idx} position={pos} castShadow receiveShadow>
          <boxGeometry args={[0.18, legHeight, 0.18]} />
          <meshStandardMaterial
            color={palette.surface}
            metalness={0.5}
            roughness={0.4}
            wireframe={wireframeDebug}
          />
        </mesh>
      ))}
    </group>
  );
};
