export interface ExtractedFrame {
  timestampSec: number;
  dataUrl: string;
}

export interface VideoMetadataAndFrames {
  durationSec: number;
  width: number;
  height: number;
  frames: ExtractedFrame[];
}

export async function extractVideoFrames(
  file: File,
  maxFrames = 4
): Promise<VideoMetadataAndFrames> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = objectUrl;

    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(
        () => reject(new Error('Timed out reading video metadata in this browser.')),
        12000
      );
      video.onloadedmetadata = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('Browser could not decode this video codec (try H.264 MP4 or WebM).'));
      };
    });

    const durationSec = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    const width = video.videoWidth || 0;
    const height = video.videoHeight || 0;

    if (width === 0 || height === 0) {
      throw new Error('Video track has invalid dimensions.');
    }

    // Scale frame width down to max 768px to keep payload compact and reliable over HTTP
    const scale = Math.min(1, 768 / width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to initialize canvas frame extractor.');
    }

    const count = Math.max(1, Math.min(6, maxFrames));
    const timestamps: number[] = [];
    if (durationSec <= 0.4) {
      timestamps.push(0);
    } else {
      for (let i = 0; i < count; i++) {
        const ratio = count === 1 ? 0.5 : (i + 0.5) / count;
        timestamps.push(Number((durationSec * ratio).toFixed(2)));
      }
    }

    const frames: ExtractedFrame[] = [];
    for (const ts of timestamps) {
      await new Promise<void>((resolve, reject) => {
        const seekTimeout = window.setTimeout(() => {
          reject(new Error(`Timed out seeking frame at ${ts.toFixed(1)}s.`));
        }, 8000);
        video.onseeked = () => {
          window.clearTimeout(seekTimeout);
          resolve();
        };
        video.onerror = () => {
          window.clearTimeout(seekTimeout);
          reject(new Error(`Error seeking video at ${ts.toFixed(1)}s.`));
        };
        video.currentTime = Math.min(Math.max(0, ts), Math.max(0, durationSec - 0.05));
      });

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
      frames.push({ timestampSec: ts, dataUrl });
    }

    return { durationSec, width, height, frames };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
