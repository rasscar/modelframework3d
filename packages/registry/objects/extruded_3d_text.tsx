import React, { useMemo } from 'react';
import * as THREE from 'three';
import { evaluateItemAnimation } from '../animations';
import { OBJECT_PATHS } from '../movements';
import { Object3DComponentProps } from './types';

/**
 * Compact 5x7 bitmap glyph definitions for offline deterministic extruded 3D text.
 * Each glyph is built from crisp beveled ExtrudeGeometry blocks with zero external font files.
 */
const GLYPH_BITMAPS: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function createExtrudedVoxelCell(): THREE.ExtrudeGeometry {
  const s = 0.088;
  const shape = new THREE.Shape();
  shape.moveTo(-s / 2, -s / 2);
  shape.lineTo(s / 2, -s / 2);
  shape.lineTo(s / 2, s / 2);
  shape.lineTo(-s / 2, s / 2);
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
}

export const Extruded3DText: React.FC<Object3DComponentProps> = ({
  timeline,
  composition,
  palette,
  materialPbr,
  wireframeDebug = false,
}) => {
  const rawText = String(composition.object_3d.data?.text ?? 'MOTION 3D')
    .toUpperCase()
    .slice(0, 14);
  const chars = useMemo(() => rawText.split(''), [rawText]);
  const cellGeometry = useMemo(() => createExtrudedVoxelCell(), []);
  const pathEvaluator =
    OBJECT_PATHS[composition.movement.object_path] ?? OBJECT_PATHS.none;

  const charSpacing = 0.64;
  const cellStep = 0.1;

  return (
    <group name="extruded_3d_text" position={[0, 1.1, 0]}>
      {/* Hero backing monolith bar */}
      <mesh position={[0, -0.65, -0.05]} receiveShadow>
        <boxGeometry args={[Math.max(2.6, chars.length * charSpacing + 0.8), 0.14, 0.55]} />
        <meshStandardMaterial
          color={palette.surface}
          metalness={0.5}
          roughness={0.3}
          wireframe={wireframeDebug}
        />
      </mesh>

      {chars.map((ch, idx) => {
        const bitmap = GLYPH_BITMAPS[ch] ?? GLYPH_BITMAPS[' '];
        const anim = evaluateItemAnimation(
          timeline,
          idx,
          chars.length,
          composition.animation
        );
        const pathOffset = pathEvaluator(
          timeline,
          idx,
          chars.length,
          composition.movement.intensity
        );
        const xOffset = (idx - (chars.length - 1) / 2) * charSpacing;
        const charColor = idx % 2 === 0 ? palette.primary : palette.accent;
        const isWireframe = wireframeDebug || anim.wireframeMix > 0.5;

        return (
          <group
            key={`${ch}-${idx}`}
            position={[
              xOffset + anim.positionOffset[0] + pathOffset[0],
              anim.positionOffset[1] + pathOffset[1],
              anim.positionOffset[2] + pathOffset[2],
            ]}
            rotation={anim.rotationOffset}
            scale={anim.scale}
          >
            {bitmap.map((row, rowIdx) =>
              row.split('').map((bit, colIdx) => {
                if (bit !== '1') return null;
                const px = (colIdx - 2) * cellStep;
                const py = (3 - rowIdx) * cellStep;
                return (
                  <mesh
                    key={`${rowIdx}-${colIdx}`}
                    geometry={cellGeometry}
                    position={[px, py, -0.12]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial
                      color={charColor}
                      metalness={materialPbr.metalness}
                      roughness={materialPbr.roughness}
                      emissive={charColor}
                      emissiveIntensity={materialPbr.emissive_intensity + anim.emissiveBoost}
                      transparent={anim.opacity < 1}
                      opacity={anim.opacity}
                      wireframe={isWireframe}
                    />
                  </mesh>
                );
              })
            )}
          </group>
        );
      })}
    </group>
  );
};
