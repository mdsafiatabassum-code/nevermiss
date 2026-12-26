import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { isGeminiConfigured } from './gemini.ts';

export interface ServerPipelineCapabilities {
  geminiConfigured: boolean;
  openCvAvailable: boolean;
  yoloWeightsAvailable: boolean;
  pythonAvailable: boolean;
  trackerAvailable: boolean;
  firebaseConfigured: boolean;
  recommendedMode: 'native_cv_yolo' | 'gemini_frame_assist' | 'metadata_validation_only';
  notes: string[];
}

function checkCommand(bin: string, args: string[]): boolean {
  try {
    execFileSync(bin, args, { stdio: 'ignore', timeout: 2500 });
    return true;
  } catch {
    return false;
  }
}

export function detectPipelineCapabilities(): ServerPipelineCapabilities {
  const pythonAvailable = checkCommand('python3', ['--version']);
  const openCvAvailable =
    pythonAvailable && checkCommand('python3', ['-c', 'import cv2']);
  const ultralyticsAvailable =
    pythonAvailable && checkCommand('python3', ['-c', 'import ultralytics']);

  const weightsDir = path.resolve(process.cwd(), 'models');
  let yoloWeightsAvailable = false;
  if (ultralyticsAvailable && fs.existsSync(weightsDir)) {
    const entries = fs.readdirSync(weightsDir);
    yoloWeightsAvailable = entries.some((name) => name.endsWith('.pt') || name.endsWith('.onnx'));
  }

  const trackerAvailable = openCvAvailable && yoloWeightsAvailable;
  const geminiConfigured = isGeminiConfigured();
  const firebaseConfigured = fs.existsSync(
    path.resolve(process.cwd(), 'firebase-applet-config.json')
  );

  const notes: string[] = [];
  if (trackerAvailable) {
    notes.push('Native Python OpenCV + YOLO detection and tracking weights detected.');
  } else {
    notes.push(
      'Native OpenCV/YOLO model weights are not installed on this runtime host; persistent multi-frame ID tracking and metric TTC kinematics are unavailable.'
    );
  }

  if (geminiConfigured) {
    notes.push(
      'Server-side Gemini multimodal visual inspection is active for sampled video frames (clearly labeled as model-assisted observations, not YOLO detections).'
    );
  } else {
    notes.push(
      'Gemini server key is not configured; video upload and local validation remain active, while AI frame analysis requires GEMINI_API_KEY in Settings > Secrets.'
    );
  }

  if (!firebaseConfigured) {
    notes.push(
      'Firebase Authentication & Firestore are awaiting setup approval; records are stored locally in this browser session.'
    );
  }

  const recommendedMode = trackerAvailable
    ? 'native_cv_yolo'
    : geminiConfigured
      ? 'gemini_frame_assist'
      : 'metadata_validation_only';

  return {
    geminiConfigured,
    openCvAvailable,
    yoloWeightsAvailable,
    pythonAvailable,
    trackerAvailable,
    firebaseConfigured,
    recommendedMode,
    notes,
  };
}
