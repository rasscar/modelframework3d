export interface TimelineState {
  frame: number;
  fps: number;
  durationSec: number;
  totalFrames: number;
  timeSec: number;
  progress: number; // 0.0 -> 1.0
}

export function computeTimelineState(
  frame: number,
  durationSec: number,
  fps: number
): TimelineState {
  const totalFrames = Math.max(1, Math.round(durationSec * fps));
  const clampedFrame = Math.max(0, Math.min(frame, totalFrames));
  const progress = clampedFrame / totalFrames;
  const timeSec = clampedFrame / fps;

  return {
    frame: clampedFrame,
    fps,
    durationSec,
    totalFrames,
    timeSec,
    progress,
  };
}

/**
 * Menghitung sub-progress lokal (0.0 - 1.0) untuk rentang waktu tertentu (misal entrance 0s - 1.2s)
 */
export function getWindowProgress(
  timeSec: number,
  startSec: number,
  durationSec: number
): number {
  if (durationSec <= 0) return timeSec >= startSec ? 1 : 0;
  const raw = (timeSec - startSec) / durationSec;
  return Math.max(0, Math.min(1, raw));
}
