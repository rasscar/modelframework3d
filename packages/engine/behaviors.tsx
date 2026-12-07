import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BehaviorConfig } from '../schema/types';
import { TimelineState } from './TimelineContext';
import {
  evaluateBounceY,
  followThroughOscillation,
  quadraticBezierVec3,
  squashStretchScale,
} from './easing';

export interface BehaviorTransform {
  position: [number, number, number];
  scale: [number, number, number];
  rotation: [number, number, number];
}

/**
 * Pure deterministic evaluator for ECS-style object behaviors (squash/stretch,
 * bounce physics, quadratic arc path, follow-through lag oscillation).
 */
export function evaluateDeterministicBehaviors(
  timeline: TimelineState,
  behaviors?: BehaviorConfig
): BehaviorTransform {
  let pos: [number, number, number] = [0, 0, 0];
  let scale: [number, number, number] = [1, 1, 1];
  let rot: [number, number, number] = [0, 0, 0];

  if (!behaviors) {
    return { position: pos, scale, rotation: rot };
  }

  if (behaviors.gravity_bounce?.enabled) {
    const height = behaviors.gravity_bounce.drop_height ?? 2.0;
    const restitution = behaviors.gravity_bounce.restitution ?? 0.65;
    const yBounce = evaluateBounceY(timeline.timeSec, height, restitution);
    pos = [pos[0], pos[1] + yBounce, pos[2]];
  }

  if (behaviors.squash_stretch?.enabled) {
    const amp = behaviors.squash_stretch.intensity ?? 0.22;
    const factor = 1 + Math.sin(timeline.progress * Math.PI * 4) * amp;
    scale = squashStretchScale(factor);
  }

  if (behaviors.arc_path) {
    const arcPos = quadraticBezierVec3(
      behaviors.arc_path.from,
      behaviors.arc_path.control,
      behaviors.arc_path.to,
      timeline.progress
    );
    pos = [pos[0] + arcPos[0], pos[1] + arcPos[1], pos[2] + arcPos[2]];
  }

  if (behaviors.follow_through?.enabled) {
    const osc = followThroughOscillation(
      timeline.timeSec,
      behaviors.follow_through.amplitude ?? 0.08,
      behaviors.follow_through.damping ?? 3.2,
      10
    );
    rot = [rot[0] + osc, rot[1], rot[2] - osc * 0.5];
  }

  return { position: pos, scale, rotation: rot };
}

export interface BehaviorWrapperProps {
  timeline: TimelineState;
  behaviors?: BehaviorConfig;
  children: React.ReactNode;
}

/**
 * Decoupled ECS-style behavior component that wraps any ObjectLayer,
 * handling deterministic physics/animation modifiers plus runtime Billboard orientation.
 */
export const BehaviorWrapper: React.FC<BehaviorWrapperProps> = ({
  timeline,
  behaviors,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const transform = evaluateDeterministicBehaviors(timeline, behaviors);

  useFrame(() => {
    if (behaviors?.billboard && groupRef.current) {
      groupRef.current.quaternion.copy(camera.quaternion);
    }
  });

  return (
    <group
      ref={groupRef}
      position={transform.position}
      scale={transform.scale}
      rotation={transform.rotation}
    >
      {children}
    </group>
  );
};
