import { VideoFormatId } from '../../schema/enums';

export interface VideoCaptureResult {
  blob: Blob;
  mimeType: string;
  frameCount: number;
  durationSec: number;
}

/**
 * Browser-side deterministic frame-by-frame WebM recorder using MediaRecorder + captureStream.
 */
export async function recordCanvasSequenceWebM(
  canvas: HTMLCanvasElement,
  totalFrames: number,
  fps: number,
  onStepFrame: (frame: number) => void,
  onProgress?: (ratio: number) => void
): Promise<VideoCaptureResult> {
  const stream = canvas.captureStream(fps);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 6_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start();
  const frameIntervalMs = Math.max(16, Math.round(1000 / fps));

  for (let f = 0; f <= totalFrames; f++) {
    onStepFrame(f);
    onProgress?.(f / Math.max(1, totalFrames));
    await new Promise((r) => setTimeout(r, frameIntervalMs));
  }

  recorder.stop();
  await stopped;
  stream.getTracks().forEach((t) => t.stop());

  return {
    blob: new Blob(chunks, { type: mimeType }),
    mimeType,
    frameCount: totalFrames + 1,
    durationSec: totalFrames / fps,
  };
}

export function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates an FFmpeg CLI command to transcode a recorded WebM or PNG sequence
 * into production MP4 (H.264), transparent WebM (VP9 alpha), or ProRes 4444.
 */
export function buildFfmpegTranscodeCommand(
  inputPath: string,
  outputPath: string,
  format: VideoFormatId,
  fps = 30
): string {
  switch (format) {
    case 'webm_vp9_alpha':
      return `ffmpeg -y -i "${inputPath}" -r ${fps} -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 4M "${outputPath}"`;
    case 'mov_prores4444_alpha':
      return `ffmpeg -y -i "${inputPath}" -r ${fps} -c:v prores_ks -profile:v 4 -pix_fmt yuva444p10le "${outputPath}"`;
    case 'mp4_h264':
    default:
      return `ffmpeg -y -i "${inputPath}" -r ${fps} -c:v libx264 -pix_fmt yuv420p -crf 18 "${outputPath}"`;
  }
}
