import React, { useMemo } from 'react';
import {
  SceneConfig,
  SequenceConfig,
  SequenceConfigSchema,
  SequenceShotConfig,
} from '../schema/types';
import { SceneAssembler } from './SceneAssembler';
import { resolveSceneConfig } from './resolveScene';

export interface ResolvedShotWindow {
  shot: SequenceShotConfig;
  resolvedScene: SceneConfig;
  startFrame: number;
  endFrame: number;
  durationFrames: number;
}

export interface SequenceTimelineEvaluation {
  totalFrames: number;
  totalDurationSec: number;
  activeIndex: number;
  activeShot: ResolvedShotWindow;
  localFrame: number;
  transitionOpacity: number;
  previousShot: ResolvedShotWindow | null;
  previousLocalFrame: number;
}

/**
 * Computes deterministic shot windows and transition opacity for a Multi-Scene Sequence.
 */
export function evaluateSequenceAtFrame(
  rawSequence: SequenceConfig | Record<string, unknown>,
  frame: number
): SequenceTimelineEvaluation {
  const sequence = SequenceConfigSchema.parse(rawSequence);
  const fps = sequence.fps;

  let cursorFrame = 0;
  const windows: ResolvedShotWindow[] = sequence.shots.map((shot) => {
    const resolvedScene = resolveSceneConfig({
      ...shot.scene,
      fps,
    });
    const durationFrames = Math.max(1, Math.round(resolvedScene.duration_sec * fps));
    const win: ResolvedShotWindow = {
      shot,
      resolvedScene,
      startFrame: cursorFrame,
      endFrame: cursorFrame + durationFrames,
      durationFrames,
    };
    cursorFrame += durationFrames;
    return win;
  });

  const totalFrames = Math.max(1, cursorFrame);
  const clampedFrame = Math.max(0, Math.min(frame, totalFrames));

  let activeIndex = windows.length - 1;
  for (let i = 0; i < windows.length; i++) {
    if (clampedFrame < windows[i].endFrame) {
      activeIndex = i;
      break;
    }
  }

  const activeShot = windows[activeIndex];
  const localFrame = Math.max(0, clampedFrame - activeShot.startFrame);

  let transitionOpacity = 1;
  let previousShot: ResolvedShotWindow | null = null;
  let previousLocalFrame = 0;

  if (
    activeIndex > 0 &&
    activeShot.shot.transition === 'crossfade' &&
    activeShot.shot.transition_duration_sec > 0
  ) {
    const transFrames = Math.round(activeShot.shot.transition_duration_sec * fps);
    if (transFrames > 0 && localFrame < transFrames) {
      transitionOpacity = localFrame / transFrames;
      previousShot = windows[activeIndex - 1];
      previousLocalFrame = previousShot.durationFrames;
    }
  }

  return {
    totalFrames,
    totalDurationSec: totalFrames / fps,
    activeIndex,
    activeShot,
    localFrame,
    transitionOpacity,
    previousShot,
    previousLocalFrame,
  };
}

export interface SequencerProps {
  sequence: SequenceConfig | Record<string, unknown>;
  frame?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const Sequencer: React.FC<SequencerProps> = ({
  sequence,
  frame = 0,
  className,
  style,
}) => {
  const evalState = useMemo(
    () => evaluateSequenceAtFrame(sequence, frame),
    [sequence, frame]
  );

  const { activeShot, localFrame, transitionOpacity, previousShot, previousLocalFrame } =
    evalState;

  return (
    <div
      className={className}
      style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', ...style }}
    >
      {previousShot && transitionOpacity < 1 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 1 - transitionOpacity,
          }}
        >
          <SceneAssembler
            scene={previousShot.resolvedScene}
            frame={previousLocalFrame}
          />
        </div>
      ) : null}

      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: transitionOpacity,
        }}
      >
        <SceneAssembler scene={activeShot.resolvedScene} frame={localFrame} />
      </div>

      {activeShot.shot.subtitle ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 24,
            transform: 'translateX(-50%)',
            background: 'rgba(2, 6, 23, 0.78)',
            color: '#f8fafc',
            padding: '8px 18px',
            borderRadius: 999,
            border: '1px solid rgba(148, 163, 184, 0.35)',
            fontSize: 15,
            fontWeight: 500,
            letterSpacing: '0.01em',
            pointerEvents: 'none',
          }}
        >
          {activeShot.shot.subtitle}
        </div>
      ) : null}
    </div>
  );
};
