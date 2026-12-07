import React from 'react';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { Object3DComponentProps } from './types';

export const CoinStack3D: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const data = composition.object_3d.data ?? {};
  const maxCoins = Math.min(24, Math.max(3, Number(data.count ?? 10)));
  const mode = String(data.mode ?? 'coin_flip_sequence');
  const coinColor = String(data.color ?? palette.accent);

  const pathEvaluator = OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;
  const coinThickness = 0.11;
  const coinRadius = 0.42;

  // Deterministic visible stack growth across progress [0.15 -> 0.9]
  const growRatio = Math.max(0, Math.min(1, (timeline.progress - 0.1) / 0.8));
  const visibleCount = Math.max(1, Math.round(growRatio * maxCoins));

  // Deterministic hero flipping coin arc
  const flipProgress = mode === 'coin_flip_sequence' ? (timeline.progress * 3) % 1 : 0;
  const flipArcY = Math.sin(flipProgress * Math.PI) * 1.45;
  const flipRotX = flipProgress * Math.PI * 4;

  return (
    <group name="coin_stack">
      {Array.from({ length: visibleCount }, (_, idx) => {
        const anim = evaluateItemAnimation(timeline, idx, maxCoins, composition.animation);
        const pathOffset = pathEvaluator(timeline, idx, maxCoins, composition.movement.intensity);
        const y = idx * (coinThickness + 0.015);
        const jitterX = Math.sin(idx * 2.1) * 0.025;
        const jitterZ = Math.cos(idx * 1.7) * 0.025;

        return (
          <mesh
            key={idx}
            position={[
              jitterX + anim.positionOffset[0] + pathOffset[0],
              y + anim.positionOffset[1] + pathOffset[1],
              jitterZ + anim.positionOffset[2] + pathOffset[2],
            ]}
            rotation={anim.rotationOffset}
            scale={anim.scale}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[coinRadius, coinRadius, coinThickness, 28]} />
            <meshStandardMaterial
              color={coinColor}
              metalness={Math.max(0.75, materialPbr.metalness)}
              roughness={Math.min(0.28, materialPbr.roughness)}
              emissive={coinColor}
              emissiveIntensity={0.12 + materialPbr.emissive_intensity + anim.emissiveBoost}
              transparent={anim.opacity < 1}
              opacity={anim.opacity}
              wireframe={wireframeDebug || anim.wireframeMix > 0.5}
            />
          </mesh>
        );
      })}

      {mode === 'coin_flip_sequence' ? (
        <mesh
          position={[0.95, 0.5 + flipArcY, 0]}
          rotation={[flipRotX, timeline.progress * Math.PI * 2, 0]}
          castShadow
        >
          <cylinderGeometry args={[coinRadius * 0.9, coinRadius * 0.9, coinThickness, 28]} />
          <meshStandardMaterial
            color={palette.primary}
            metalness={0.85}
            roughness={0.2}
            emissive={palette.primary}
            emissiveIntensity={0.25}
            wireframe={wireframeDebug}
          />
        </mesh>
      ) : null}
    </group>
  );
};
