import type {
  ConflictEvent,
  DetectedRoadUserCount,
  InterventionRecommendation,
  InvestigationRecord,
  PipelineCapabilities,
  RiskSeverity,
} from '../types/domain';

async function parseJsonResponse<T>(res: Response, endpointLabel: string): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  const rawText = await res.text();

  const looksLikeHtml =
    rawText.trimStart().toLowerCase().startsWith('<!doctype') ||
    rawText.trimStart().toLowerCase().startsWith('<html');

  let parsed: unknown = null;
  if (rawText && !looksLikeHtml && contentType.includes('application/json')) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new Error(
        `${endpointLabel} returned malformed JSON (HTTP ${res.status}). Please retry.`
      );
    }
  } else if (rawText && !looksLikeHtml) {
    // Fallback attempt if a proxy stripped content-type header
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    if (parsed && typeof parsed === 'object' && 'error' in parsed && typeof (parsed as { error?: unknown }).error === 'string') {
      throw new Error((parsed as { error: string }).error);
    }
    if (res.status === 413) {
      throw new Error(
        `${endpointLabel} failed: request payload was too large (HTTP 413). Try a smaller clip or fewer sampled frames.`
      );
    }
    if (res.status === 502 || res.status === 503 || res.status === 504) {
      throw new Error(
        `${endpointLabel} timed out or backend was temporarily unavailable (HTTP ${res.status}). Please retry.`
      );
    }
    if (looksLikeHtml) {
      throw new Error(
        `${endpointLabel} received an HTML error page instead of JSON (HTTP ${res.status}). Verify the backend API server is running and handling /api routes.`
      );
    }
    throw new Error(`${endpointLabel} failed with HTTP ${res.status}.`);
  }

  if (looksLikeHtml || parsed === null) {
    throw new Error(
      `${endpointLabel} returned an unexpected non-JSON response (HTTP ${res.status}, content-type: ${contentType || 'unknown'}). Ensure the backend API route is active.`
    );
  }

  return parsed as T;
}

export async function fetchCapabilities(): Promise<PipelineCapabilities> {
  const res = await fetch('/api/system/capabilities', {
    headers: { Accept: 'application/json' },
  });
  return parseJsonResponse<PipelineCapabilities>(res, 'Pipeline capabilities check');
}

export async function fetchInvestigations(): Promise<InvestigationRecord[]> {
  const res = await fetch('/api/investigations', {
    headers: { Accept: 'application/json' },
  });
  const data = await parseJsonResponse<{ ok: boolean; investigations: InvestigationRecord[] }>(
    res,
    'Load investigations'
  );
  return Array.isArray(data.investigations) ? data.investigations : [];
}

export async function saveInvestigationToServer(
  record: InvestigationRecord
): Promise<InvestigationRecord> {
  const res = await fetch('/api/investigations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(record),
  });
  const data = await parseJsonResponse<{ ok: boolean; investigation: InvestigationRecord }>(
    res,
    'Save investigation'
  );
  return data.investigation;
}

export async function deleteInvestigationOnServer(id: string): Promise<void> {
  const res = await fetch(`/api/investigations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Accept: 'application/json' },
  });
  await parseJsonResponse<{ ok: boolean }>(res, 'Delete investigation');
}

export async function clearInvestigationsOnServer(): Promise<void> {
  const res = await fetch('/api/investigations', {
    method: 'DELETE',
    headers: { Accept: 'application/json' },
  });
  await parseJsonResponse<{ ok: boolean }>(res, 'Clear investigations');
}

export interface VideoUploadValidationResult {
  ok: boolean;
  file: {
    uploadId: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    validatedAt: string;
  };
  capabilities: PipelineCapabilities;
}

export async function uploadAndValidateVideo(file: File): Promise<VideoUploadValidationResult> {
  const formData = new FormData();
  formData.append('video', file);
  const res = await fetch('/api/video/upload', {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: formData,
  });
  return parseJsonResponse<VideoUploadValidationResult>(res, 'Video upload validation');
}

export async function validateVideoMetadata(file: File): Promise<VideoUploadValidationResult> {
  const res = await fetch('/api/video/validate-metadata', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type || 'video/mp4',
      sizeBytes: file.size,
    }),
  });
  return parseJsonResponse<VideoUploadValidationResult>(res, 'Video metadata validation');
}

export interface FrameAnalysisResponse {
  ok: boolean;
  mode: 'gemini_frame_assist';
  report: {
    detectedRoadUsers: DetectedRoadUserCount[];
    conflictEvents: Array<
      Omit<ConflictEvent, 'id' | 'estimatedTtcSec' | 'repeatedPattern'> & {
        frameIndex: number;
      }
    >;
    overallSeverity: RiskSeverity;
    riskSummary: string;
    evidenceSummary: string;
    uncertaintySummary: string;
    additionalInfoNeeded: string[];
  };
}

export async function analyzeExtractedFrames(payload: {
  filename: string;
  locationLabel: string;
  investigationDate: string;
  durationSec: number | null;
  resolution: string | null;
  frames: Array<{ timestampSec: number; dataUrl: string }>;
}): Promise<FrameAnalysisResponse> {
  const res = await fetch('/api/video/analyze-frames', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<FrameAnalysisResponse>(res, 'Frame analysis');
}

export async function sendInvestigatorChat(payload: {
  question: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  contextSummary: string;
  currentPage: string;
}): Promise<string> {
  const res = await fetch('/api/investigator/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ ok: boolean; answer: string }>(
    res,
    'AI Investigator'
  );
  return data.answer;
}

export async function generateInterventionsFromEvidence(payload: {
  investigationContext: string;
  locationLabel: string;
}): Promise<
  Array<
    Pick<
      InterventionRecommendation,
      | 'identifiedProblem'
      | 'supportingEvidence'
      | 'proposedIntervention'
      | 'category'
      | 'expectedBenefit'
      | 'priority'
    >
  >
> {
  const res = await fetch('/api/interventions/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{
    ok: boolean;
    items: Array<
      Pick<
        InterventionRecommendation,
        | 'identifiedProblem'
        | 'supportingEvidence'
        | 'proposedIntervention'
        | 'category'
        | 'expectedBenefit'
        | 'priority'
      >
    >;
  }>(res, 'Intervention planner');
  return data.items;
}
