import React, { Suspense } from 'react';
import { useGLTF } from '@react-three/drei';
import { evaluateItemAnimation } from '../animations';
import { Object3DComponentProps } from './types';

const GltfAssetInner: React.FC<{ url: string }> = ({ url }) => {
  const gltf = useGLTF(url);
  return <primitive object={gltf.scene} />;
};

export const GltfModel3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  wireframeDebug = false,
}) => {
  const url = composition.object_3d.data?.url ? String(composition.object_3d.data.url) : '';
  const anim = evaluateItemAnimation(timeline, 0, 1, composition.animation);

  if (!url) {
    return (
      <mesh name="gltf_model_placeholder" position={[0, 0.6, 0]} scale={anim.scale}>
        <capsuleGeometry args={[0.3, 0.7, 8, 16]} />
        <meshStandardMaterial color={palette.primary} wireframe={wireframeDebug} />
      </mesh>
    );
  }

  return (
    <group
      name="gltf_model"
      position={anim.positionOffset}
      rotation={anim.rotationOffset}
      scale={anim.scale}
    >
      <Suspense
        fallback={
          <mesh position={[0, 0.6, 0]}>
            <boxGeometry args={[0.6, 1.2, 0.6]} />
            <meshStandardMaterial color={palette.secondary} wireframe />
          </mesh>
        }
      >
        <GltfAssetInner url={url} />
      </Suspense>
    </group>
  );
};
