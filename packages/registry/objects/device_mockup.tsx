import React from 'react';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { LabelPlane } from './labelPlane';
import { Object3DComponentProps } from './types';

export const DeviceMockup3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const title = String(composition.object_3d.data?.title ?? 'MOTION 3D');
  const subtitle = String(composition.object_3d.data?.subtitle ?? 'Interactive Engine');
  const anim = evaluateItemAnimation(timeline, 0, 1, composition.animation);
  const pathEvaluator = OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;
  const pathOffset = pathEvaluator(timeline, 0, 1, composition.movement.intensity);

  return (
    <group
      name="device_mockup"
      position={[
        anim.positionOffset[0] + pathOffset[0],
        1.45 + anim.positionOffset[1] + pathOffset[1],
        anim.positionOffset[2] + pathOffset[2],
      ]}
      rotation={[anim.rotationOffset[0] - 0.06, anim.rotationOffset[1] + 0.15, anim.rotationOffset[2]]}
      scale={anim.scale}
    >
      {/* Aluminum chassis */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.45, 2.75, 0.14]} />
        <meshStandardMaterial
          color={palette.secondary}
          metalness={Math.max(0.6, materialPbr.metalness)}
          roughness={Math.min(0.3, materialPbr.roughness)}
          transparent={anim.opacity < 1}
          opacity={anim.opacity}
          wireframe={wireframeDebug || anim.wireframeMix > 0.5}
        />
      </mesh>
      {/* Screen bezel */}
      <mesh position={[0, 0, 0.06]}>
        <boxGeometry args={[1.32, 2.58, 0.03]} />
        <meshStandardMaterial color={palette.surface} roughness={0.2} metalness={0.2} />
      </mesh>
      {/* Screen UI display */}
      <LabelPlane
        text={title}
        subtitle={subtitle}
        position={[0, 0.15, 0.082]}
        width={1.2}
        height={1.4}
        bgColor={palette.surface}
        textColor={palette.text}
        borderColor={palette.primary}
        opacity={anim.opacity}
      />
      {/* Camera pill notch */}
      <mesh position={[0, 1.15, 0.08]}>
        <boxGeometry args={[0.36, 0.08, 0.02]} />
        <meshStandardMaterial color="#020617" />
      </mesh>
    </group>
  );
};
