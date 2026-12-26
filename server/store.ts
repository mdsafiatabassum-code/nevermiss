import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'investigations.json');

export interface StoredInvestigation {
  id: string;
  filename: string;
  fileSizeBytes: number | null;
  durationSec: number | null;
  resolution: string | null;
  location: {
    label: string;
    latitude: number | null;
    longitude: number | null;
    isUnspecified: boolean;
    roadContext?: string;
  };
  investigationDate: string;
  createdAt: string;
  processingStatus: 'Completed' | 'Completed (Frame-Assist Fallback)' | 'Pending' | 'Failed';
  analysisMode: 'demo' | 'gemini_frame_assist' | 'metadata_only';
  isDemoData: boolean;
  detectedRoadUsersTotal: number;
  detectedByType: Array<{ type: string; count: number; notes?: string }>;
  conflictEvents: Array<Record<string, unknown>>;
  overallSeverity: 'High' | 'Medium' | 'Low';
  riskSummary: string;
  evidenceSummary: string;
  uncertaintySummary: string;
  additionalInfoNeeded: string[];
  pipelineStages: Array<{
    id: string;
    label: string;
    status: string;
    detail: string;
    engine?: string;
  }>;
  thumbnailUrl?: string;
  sampleFrameUrls?: string[];
  analysisEngineNote: string;
}

function ensureStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, '[]', 'utf8');
  }
}

export function listInvestigations(): StoredInvestigation[] {
  ensureStore();
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredInvestigation[]) : [];
  } catch {
    return [];
  }
}

function writeAll(records: StoredInvestigation[]): void {
  ensureStore();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(records, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function saveInvestigation(record: StoredInvestigation): StoredInvestigation {
  const existing = listInvestigations();
  // Trim oversized embedded images to keep JSON store fast and compact
  const compact: StoredInvestigation = {
    ...record,
    isDemoData: false,
    sampleFrameUrls: Array.isArray(record.sampleFrameUrls)
      ? record.sampleFrameUrls.slice(0, 2)
      : undefined,
  };
  const idx = existing.findIndex((r) => r.id === compact.id);
  if (idx >= 0) {
    existing[idx] = compact;
  } else {
    existing.unshift(compact);
  }
  writeAll(existing.slice(0, 200));
  return compact;
}

export function deleteInvestigationById(id: string): boolean {
  const existing = listInvestigations();
  const next = existing.filter((r) => r.id !== id);
  if (next.length === existing.length) {
    return false;
  }
  writeAll(next);
  return true;
}

export function clearAllInvestigations(): void {
  writeAll([]);
}
