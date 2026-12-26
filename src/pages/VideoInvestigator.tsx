import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  FileVideo,
  Info,
  Loader2,
  Play,
  Upload,
} from 'lucide-react';
import type {
  InvestigationRecord,
  PipelineCapabilities,
  PipelineStageState,
} from '../types/domain';
import {
  analyzeExtractedFrames,
  fetchCapabilities,
  uploadAndValidateVideo,
  validateVideoMetadata,
} from '../services/api';
import { extractVideoFrames, type ExtractedFrame } from '../services/videoFrameExtractor';
import { formatBytes, formatDuration } from '../utils/analytics';
import { SeverityText } from '../components/SeverityText';

interface VideoInvestigatorProps {
  defaultFrameSampleCount: number;
  onInvestigationCreated: (record: InvestigationRecord) => void;
  onOpenInvestigation: (record: InvestigationRecord) => void;
}

const INITIAL_STAGES: PipelineStageState[] = [
  { id: 'uploaded', label: 'Video uploaded', status: 'pending', detail: 'Waiting for traffic video file.' },
  { id: 'validated', label: 'Video validated', status: 'pending', detail: 'Server format, MIME, and size verification.' },
  { id: 'frames_extracted', label: 'Frames extracted', status: 'pending', detail: 'Browser canvas sampling of key frames.' },
  { id: 'users_detected', label: 'Road users detected', status: 'pending', detail: 'YOLO weights or Gemini frame-assist inspection.' },
  { id: 'objects_tracked', label: 'Objects tracked', status: 'pending', detail: 'Persistent multi-frame ID tracking (requires OpenCV + YOLO).' },
  { id: 'interactions_evaluated', label: 'Potential dangerous interactions evaluated', status: 'pending', detail: 'Conflict indicators & explicit uncertainty reporting.' },
  { id: 'report_generated', label: 'Risk report generated', status: 'pending', detail: 'Saved to Investigation History.' },
];

export function VideoInvestigator({
  defaultFrameSampleCount,
  onInvestigationCreated,
  onOpenInvestigation,
}: VideoInvestigatorProps) {
  const [capabilities, setCapabilities] = useState<PipelineCapabilities | null>(null);
  const [capError, setCapError] = useState<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [locationLabel, setLocationLabel] = useState('');
  const [latitudeInput, setLatitudeInput] = useState('');
  const [longitudeInput, setLongitudeInput] = useState('');
  const [roadContext, setRoadContext] = useState('');
  const [investigationDate, setInvestigationDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [frameCount, setFrameCount] = useState(defaultFrameSampleCount);

  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [stages, setStages] = useState<PipelineStageState[]>(INITIAL_STAGES);
  const [extractedFrames, setExtractedFrames] = useState<ExtractedFrame[]>([]);
  const [latestRecord, setLatestRecord] = useState<InvestigationRecord | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetchCapabilities()
      .then((cap) => {
        if (active) setCapabilities(cap);
      })
      .catch((err) => {
        if (active) setCapError(err instanceof Error ? err.message : 'Unable to fetch capabilities.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const updateStage = (
    id: PipelineStageState['id'],
    patch: Partial<PipelineStageState>
  ) => {
    setStages((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const handleFileChosen = (file: File | null) => {
    if (!file) return;
    setErrorMsg(null);
    setLatestRecord(null);
    setExtractedFrames([]);
    setStages(INITIAL_STAGES);

    const ext = file.name.toLowerCase().split('.').pop() || '';
    const allowed = ['mp4', 'mov', 'webm', 'avi', 'mkv'];
    if (!file.type.startsWith('video/') && !allowed.includes(ext)) {
      setErrorMsg('Unsupported file format. Please choose an MP4, MOV, WebM, AVI, or MKV video.');
      return;
    }
    if (file.size > 120 * 1024 * 1024) {
      setErrorMsg('File exceeds the 120 MB upload cap.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    updateStage('uploaded', {
      status: 'completed',
      detail: `Selected ${file.name} (${formatBytes(file.size)}). Ready to analyze.`,
    });
  };

  const parseOptionalCoord = (raw: string, min: number, max: number): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num < min || num > max) return null;
    return num;
  };

  const handleStartAnalysis = async () => {
    if (!selectedFile) {
      setErrorMsg('Please select a video file first.');
      return;
    }

    const latRaw = latitudeInput.trim();
    const lngRaw = longitudeInput.trim();
    const parsedLat = parseOptionalCoord(latRaw, -90, 90);
    const parsedLng = parseOptionalCoord(lngRaw, -180, 180);

    if ((latRaw && parsedLat === null) || (lngRaw && parsedLng === null)) {
      setErrorMsg('If provided, latitude must be between -90 and 90, and longitude between -180 and 180.');
      return;
    }
    if ((parsedLat !== null && parsedLng === null) || (parsedLat === null && parsedLng !== null)) {
      setErrorMsg('Please enter both latitude and longitude, or leave both blank so location coordinates remain unspecified.');
      return;
    }

    setProcessing(true);
    setErrorMsg(null);
    setLatestRecord(null);
    setExtractedFrames([]);
    setStages(
      INITIAL_STAGES.map((s) =>
        s.id === 'uploaded'
          ? { ...s, status: 'completed', detail: `Prepared ${selectedFile.name} (${formatBytes(selectedFile.size)}).` }
          : { ...s, status: 'pending' }
      )
    );

    let liveCaps = capabilities;

    try {
      // Stage 2: Server-side upload validation (metadata route avoids proxy 413 on clips > 25 MB)
      const isLargeClip = selectedFile.size > 25 * 1024 * 1024;
      updateStage('validated', {
        status: 'active',
        detail: isLargeClip
          ? 'Validating video metadata on server (large clip mode)...'
          : 'Validating container format and size on server...',
      });
      const validation = isLargeClip
        ? await validateVideoMetadata(selectedFile)
        : await uploadAndValidateVideo(selectedFile);
      liveCaps = validation.capabilities;
      setCapabilities(liveCaps);
      updateStage('validated', {
        status: 'completed',
        detail: `Validated ${isLargeClip ? 'metadata' : 'upload'} ${validation.file.uploadId} (${formatBytes(validation.file.sizeBytes)}, ${validation.file.mimeType || 'video'}).`,
      });

      // Stage 3: Real frame extraction in browser
      updateStage('frames_extracted', { status: 'active', detail: `Extracting ${frameCount} representative frames from video...` });
      const media = await extractVideoFrames(selectedFile, frameCount);
      setExtractedFrames(media.frames);
      const resolution = `${media.width}x${media.height}`;
      updateStage('frames_extracted', {
        status: 'completed',
        detail: `Extracted ${media.frames.length} JPEG frames · ${resolution} · ${formatDuration(media.durationSec)}.`,
      });

      const invId = `NM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`;
      const locationInfo = {
        label: locationLabel.trim() || 'Location unavailable',
        latitude: parsedLat,
        longitude: parsedLng,
        isUnspecified: parsedLat === null || parsedLng === null,
        roadContext: roadContext.trim() || undefined,
      };

      // Stage 4–6: Detection / tracking / conflict evaluation
      if (liveCaps.geminiConfigured) {
        updateStage('users_detected', {
          status: 'active',
          detail: 'Inspecting extracted frames via server-side Gemini multimodal analysis...',
        });

        const analysis = await analyzeExtractedFrames({
          filename: selectedFile.name,
          locationLabel: locationLabel.trim(),
          investigationDate,
          durationSec: media.durationSec,
          resolution,
          frames: media.frames,
        });

        const rep = analysis.report;
        const usersTotal = rep.detectedRoadUsers.reduce((acc, u) => acc + (u.count || 0), 0);

        updateStage('users_detected', {
          status: 'fallback',
          detail: `Gemini frame-assist identified ${usersTotal} road-user observations across ${media.frames.length} sampled frames (not YOLO bounding boxes).`,
        });
        updateStage('objects_tracked', {
          status: 'fallback',
          detail: liveCaps.trackerAvailable
            ? 'Native tracker active.'
            : 'Unavailable: native Python OpenCV + YOLO weights are not installed on this host. Persistent ID tracking and exact TTC skipped.',
        });
        updateStage('interactions_evaluated', {
          status: 'completed',
          detail: `Evaluated ${rep.conflictEvents.length} potential conflict interaction${rep.conflictEvents.length !== 1 ? 's' : ''} with separated evidence & uncertainty notes.`,
        });

        const finalStages: PipelineStageState[] = [
          { id: 'uploaded', label: 'Video uploaded', status: 'completed', detail: `${selectedFile.name} (${formatBytes(selectedFile.size)})` },
          { id: 'validated', label: 'Video validated', status: 'completed', detail: `Validated ${validation.file.uploadId} on server.` },
          { id: 'frames_extracted', label: 'Frames extracted', status: 'completed', detail: `${media.frames.length} real frames (${resolution}, ${formatDuration(media.durationSec)}).` },
          { id: 'users_detected', label: 'Road users detected', status: 'fallback', detail: `Model-assisted frame inspection (${usersTotal} observations; no YOLO weights).` },
          { id: 'objects_tracked', label: 'Objects tracked', status: 'fallback', detail: 'Persistent tracking IDs unavailable without native OpenCV + YOLO weights.' },
          { id: 'interactions_evaluated', label: 'Potential dangerous interactions evaluated', status: 'completed', detail: `${rep.conflictEvents.length} potential conflict(s) documented.` },
          { id: 'report_generated', label: 'Risk report generated', status: 'completed', detail: `Saved as ${invId}.` },
        ];

        const record: InvestigationRecord = {
          id: invId,
          filename: selectedFile.name,
          fileSizeBytes: selectedFile.size,
          durationSec: media.durationSec,
          resolution,
          location: locationInfo,
          investigationDate,
          createdAt: new Date().toISOString(),
          processingStatus: 'Completed (Frame-Assist Fallback)',
          analysisMode: 'gemini_frame_assist',
          isDemoData: false,
          detectedRoadUsersTotal: usersTotal,
          detectedByType: rep.detectedRoadUsers,
          conflictEvents: rep.conflictEvents.map((ev, i) => ({
            ...ev,
            id: `CF-${invId.slice(-4)}-${i + 1}`,
            estimatedTtcSec: null,
            repeatedPattern: false,
          })),
          overallSeverity: rep.overallSeverity,
          riskSummary: rep.riskSummary,
          evidenceSummary: rep.evidenceSummary,
          uncertaintySummary: rep.uncertaintySummary,
          additionalInfoNeeded: rep.additionalInfoNeeded,
          pipelineStages: finalStages,
          thumbnailUrl: media.frames[0]?.dataUrl,
          sampleFrameUrls: media.frames.slice(0, 3).map((f) => f.dataUrl),
          analysisEngineNote:
            'Transparent fallback mode: Real video validation + browser frame extraction + Gemini multimodal frame observation. Native OpenCV/YOLO tracking weights are not installed.',
        };

        updateStage('report_generated', { status: 'completed', detail: `Report ${invId} saved to Investigation History.` });
        setLatestRecord(record);
        onInvestigationCreated(record);
      } else {
        // Honest metadata-only fallback when neither YOLO nor Gemini is available
        updateStage('users_detected', {
          status: 'fallback',
          detail: 'Skipped: neither YOLO weights nor GEMINI_API_KEY is configured on this server.',
        });
        updateStage('objects_tracked', {
          status: 'fallback',
          detail: 'Skipped: native OpenCV + YOLO weights unavailable.',
        });
        updateStage('interactions_evaluated', {
          status: 'fallback',
          detail: 'No fabricated detections generated. Configure GEMINI_API_KEY or native CV weights for automated inspection.',
        });

        const finalStages: PipelineStageState[] = [
          { id: 'uploaded', label: 'Video uploaded', status: 'completed', detail: `${selectedFile.name}` },
          { id: 'validated', label: 'Video validated', status: 'completed', detail: `Validated ${validation.file.uploadId}` },
          { id: 'frames_extracted', label: 'Frames extracted', status: 'completed', detail: `${media.frames.length} real frames extracted.` },
          { id: 'users_detected', label: 'Road users detected', status: 'fallback', detail: 'Unavailable — no CV model weights or Gemini key.' },
          { id: 'objects_tracked', label: 'Objects tracked', status: 'fallback', detail: 'Unavailable — OpenCV/YOLO not installed.' },
          { id: 'interactions_evaluated', label: 'Potential dangerous interactions evaluated', status: 'fallback', detail: 'Manual review required (no fabricated outputs).' },
          { id: 'report_generated', label: 'Risk report generated', status: 'completed', detail: `Metadata record ${invId} saved.` },
        ];

        const record: InvestigationRecord = {
          id: invId,
          filename: selectedFile.name,
          fileSizeBytes: selectedFile.size,
          durationSec: media.durationSec,
          resolution,
          location: locationInfo,
          investigationDate,
          createdAt: new Date().toISOString(),
          processingStatus: 'Completed (Frame-Assist Fallback)',
          analysisMode: 'metadata_only',
          isDemoData: false,
          detectedRoadUsersTotal: 0,
          detectedByType: [],
          conflictEvents: [],
          overallSeverity: 'Low',
          riskSummary:
            'Video validated and key frames extracted. Automated detection was skipped because neither YOLO weights nor GEMINI_API_KEY is configured.',
          evidenceSummary: `Extracted ${media.frames.length} real frame thumbnails (${resolution}, ${formatDuration(media.durationSec)}) ready for manual inspection.`,
          uncertaintySummary:
            'Zero automated detections were fabricated. Add GEMINI_API_KEY in Settings > Secrets or deploy native OpenCV + YOLO weights to enable detection.',
          additionalInfoNeeded: ['GEMINI_API_KEY or native YOLO model weights for automated detection'],
          pipelineStages: finalStages,
          thumbnailUrl: media.frames[0]?.dataUrl,
          sampleFrameUrls: media.frames.slice(0, 3).map((f) => f.dataUrl),
          analysisEngineNote:
            'Metadata validation & real frame extraction only. No detection model active.',
        };

        updateStage('report_generated', { status: 'completed', detail: `Metadata record ${invId} saved.` });
        setLatestRecord(record);
        onInvestigationCreated(record);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected analysis error.';
      setErrorMsg(msg);
      setStages((prev) =>
        prev.map((s) => (s.status === 'active' ? { ...s, status: 'failed', detail: msg } : s))
      );
    } finally {
      setProcessing(false);
    }
  };

  const renderStageIcon = (status: PipelineStageState['status']) => {
    if (status === 'completed') return <CheckCircle2 className="h-4 w-4 text-[#C6F36B] shrink-0" />;
    if (status === 'active') return <Loader2 className="h-4 w-4 text-[#FFB547] animate-spin shrink-0" />;
    if (status === 'fallback') return <Info className="h-4 w-4 text-[#FFB547] shrink-0" />;
    if (status === 'failed') return <AlertCircle className="h-4 w-4 text-[#F06464] shrink-0" />;
    return <span className="h-2.5 w-2.5 rounded-full border border-[#5A655F] shrink-0" />;
  };

  return (
    <div className="space-y-8">
      {/* Header & Runtime Pipeline Capability Status */}
      <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs text-[#929A94]">Core Investigation Workflow</p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-[#F4F3ED]">
              Video Investigator
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#B4BCB7]">
              Upload traffic footage to run validation, real frame extraction, and transparent conflict screening. We never fabricate computer vision bounding boxes, tracking IDs, or TTC numbers when native model weights are unavailable.
            </p>
          </div>
        </div>

        <div className="mt-5 border-t border-[#2E3632] pt-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F4F3ED]">
            <Cpu className="h-4 w-4 text-[#FFB547]" aria-hidden="true" />
            <span>Detected Runtime Pipeline Capabilities</span>
          </div>
          {capError ? (
            <p className="mt-2 text-xs text-[#F06464]">{capError}</p>
          ) : !capabilities ? (
            <div className="mt-2 h-10 animate-pulse rounded-lg bg-[#252B28]" />
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-[#2E3632] bg-[#171B1A] p-3">
                <span className="text-[#929A94]">Upload Validation & Frame Extractor</span>
                <p className="mt-1 font-medium text-[#C6F36B]">Active (Server + Browser Canvas)</p>
              </div>
              <div className="rounded-lg border border-[#2E3632] bg-[#171B1A] p-3">
                <span className="text-[#929A94]">Native OpenCV + Python</span>
                <p className={`mt-1 font-medium ${capabilities.openCvAvailable ? 'text-[#C6F36B]' : 'text-[#FFB547]'}`}>
                  {capabilities.openCvAvailable ? 'Installed' : 'Not installed on host'}
                </p>
              </div>
              <div className="rounded-lg border border-[#2E3632] bg-[#171B1A] p-3">
                <span className="text-[#929A94]">YOLO Weights & ID Tracker</span>
                <p className={`mt-1 font-medium ${capabilities.yoloWeightsAvailable ? 'text-[#C6F36B]' : 'text-[#FFB547]'}`}>
                  {capabilities.yoloWeightsAvailable ? 'Weights available' : 'Unavailable (Fallback active)'}
                </p>
              </div>
              <div className="rounded-lg border border-[#2E3632] bg-[#171B1A] p-3">
                <span className="text-[#929A94]">Gemini Multimodal Frame Assist</span>
                <p className={`mt-1 font-medium ${capabilities.geminiConfigured ? 'text-[#C6F36B]' : 'text-[#F06464]'}`}>
                  {capabilities.geminiConfigured ? 'Active (Server-side)' : 'Key not configured'}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Upload, Preview & Metadata Form */}
        <section className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-[#313935] bg-[#202522] p-6">
            <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
              1. Upload Traffic Footage
            </h2>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0] || null;
                handleFileChosen(file);
              }}
              className={`mt-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
                isDragging
                  ? 'border-[#FFB547] bg-[#FFB547]/5'
                  : 'border-[#3A433E] bg-[#171B1A]'
              }`}
            >
              <FileVideo className="h-8 w-8 text-[#FFB547]" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-[#F4F3ED]">
                {selectedFile ? selectedFile.name : 'Drop MP4, MOV, or WebM traffic footage here'}
              </p>
              <p className="mt-1 text-xs text-[#929A94]">
                {selectedFile
                  ? `${formatBytes(selectedFile.size)} · Ready for validation and frame sampling`
                  : 'Maximum 120 MB · Supported formats: MP4, MOV, WebM, AVI, MKV'}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/quicktime,video/webm,video/x-msvideo,video/x-matroska,.mp4,.mov,.webm,.avi,.mkv"
                onChange={(e) => handleFileChosen(e.target.files?.[0] || null)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#3A433E] bg-[#252B28] px-4 py-2 text-xs font-medium text-[#F4F3ED] hover:bg-[#2F3733] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{selectedFile ? 'Replace Video' : 'Choose Video File'}</span>
              </button>
            </div>

            {previewUrl && (
              <div className="mt-5 overflow-hidden rounded-lg border border-[#313935] bg-black">
                <video
                  src={previewUrl}
                  controls
                  playsInline
                  className="max-h-[340px] w-full object-contain"
                />
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="inv-location" className="block text-xs font-medium text-[#C8D0CB]">
                  Location description (optional)
                </label>
                <input
                  id="inv-location"
                  type="text"
                  value={locationLabel}
                  onChange={(e) => setLocationLabel(e.target.value)}
                  placeholder="e.g., MG Road & Church Street Crosswalk (leave blank if unspecified)"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-sm text-[#F4F3ED] placeholder-[#6B746E] focus:border-[#FFB547] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inv-date" className="block text-xs font-medium text-[#C8D0CB]">
                  Investigation date
                </label>
                <input
                  id="inv-date"
                  type="date"
                  value={investigationDate}
                  onChange={(e) => setInvestigationDate(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-sm text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inv-frames" className="block text-xs font-medium text-[#C8D0CB]">
                  Frames to sample (1–6)
                </label>
                <select
                  id="inv-frames"
                  value={frameCount}
                  onChange={(e) => setFrameCount(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-sm text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
                >
                  {[2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} sampled frames
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="inv-lat" className="block text-xs font-medium text-[#C8D0CB]">
                  Latitude (optional GPS)
                </label>
                <input
                  id="inv-lat"
                  type="text"
                  inputMode="decimal"
                  value={latitudeInput}
                  onChange={(e) => setLatitudeInput(e.target.value)}
                  placeholder="Leave blank if unknown"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 font-mono text-xs text-[#F4F3ED] placeholder-[#6B746E] focus:border-[#FFB547] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inv-lng" className="block text-xs font-medium text-[#C8D0CB]">
                  Longitude (optional GPS)
                </label>
                <input
                  id="inv-lng"
                  type="text"
                  inputMode="decimal"
                  value={longitudeInput}
                  onChange={(e) => setLongitudeInput(e.target.value)}
                  placeholder="Leave blank if unknown"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 font-mono text-xs text-[#F4F3ED] placeholder-[#6B746E] focus:border-[#FFB547] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="inv-context" className="block text-xs font-medium text-[#C8D0CB]">
                  Road context / notes (optional)
                </label>
                <input
                  id="inv-context"
                  type="text"
                  value={roadContext}
                  onChange={(e) => setRoadContext(e.target.value)}
                  placeholder="e.g., Dusk lighting, rain, school zone, bus bay nearby"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-sm text-[#F4F3ED] placeholder-[#6B746E] focus:border-[#FFB547] focus:outline-none"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#F06464]/40 bg-[#F06464]/10 p-3 text-xs text-[#F8B4B4]">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#F06464]" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={!selectedFile || processing}
                onClick={handleStartAnalysis}
                className="inline-flex items-center gap-2 rounded-lg bg-[#FFB547] px-5 py-2.5 text-sm font-semibold text-[#171B1A] transition-colors hover:bg-[#FFC469] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Processing Video...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Start Video Analysis</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Extracted real frames preview */}
          {extractedFrames.length > 0 && (
            <div className="rounded-xl border border-[#313935] bg-[#202522] p-6">
              <h3 className="font-display text-sm font-semibold text-[#F4F3ED]">
                Extracted Video Frames ({extractedFrames.length})
              </h3>
              <p className="mt-1 text-xs text-[#929A94]">
                Actual JPEG frames sampled from your uploaded footage using HTML5 canvas.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {extractedFrames.map((frame, i) => (
                  <figure key={frame.timestampSec + '-' + i} className="overflow-hidden rounded-lg border border-[#2E3632] bg-[#171B1A]">
                    <img
                      src={frame.dataUrl}
                      alt={`Extracted video frame ${i + 1} at ${frame.timestampSec.toFixed(1)} seconds`}
                      className="aspect-video w-full object-cover"
                    />
                    <figcaption className="px-2.5 py-1.5 font-mono text-[11px] text-[#929A94] tabular-nums">
                      Frame {i + 1} · {frame.timestampSec.toFixed(1)}s
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: 7-Stage Pipeline Status & Output Report */}
        <section className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-[#313935] bg-[#202522] p-6">
            <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
              2. Processing Pipeline Status
            </h2>
            <p className="mt-1 text-xs text-[#929A94]">
              Reflects actual server validation, frame extraction, and model availability.
            </p>
            <ol className="mt-5 space-y-4">
              {stages.map((stage, idx) => (
                <li key={stage.id} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-5 w-5 items-center justify-center">
                    {renderStageIcon(stage.status)}
                  </div>
                  <div className="min-w-0 flex-1 border-b border-[#2B332F] pb-3 last:border-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#F4F3ED]">
                        {idx + 1}. {stage.label}
                      </span>
                      <span className="text-[10px] font-mono text-[#929A94]">
                        {stage.status === 'fallback'
                          ? 'Fallback'
                          : stage.status === 'completed'
                            ? 'Done'
                            : stage.status === 'active'
                              ? 'Running'
                              : stage.status === 'failed'
                                ? 'Failed'
                                : 'Pending'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#929A94]">
                      {stage.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {latestRecord && (
            <div className="rounded-xl border border-[#C6F36B]/40 bg-[#202522] p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-xs text-[#C6F36B] tabular-nums">
                    Report {latestRecord.id}
                  </span>
                  <h3 className="mt-1 font-display text-base font-semibold text-[#F4F3ED]">
                    Analysis Report Ready
                  </h3>
                </div>
                <SeverityText severity={latestRecord.overallSeverity} />
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#C8D0CB]">
                {latestRecord.riskSummary}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#2E3632] pt-4 text-xs">
                <div>
                  <span className="text-[#929A94]">Road users observed</span>
                  <p className="mt-0.5 font-mono text-base font-semibold text-[#F4F3ED] tabular-nums">
                    {latestRecord.detectedRoadUsersTotal}
                  </p>
                </div>
                <div>
                  <span className="text-[#929A94]">Potential conflicts</span>
                  <p className="mt-0.5 font-mono text-base font-semibold text-[#FFB547] tabular-nums">
                    {latestRecord.conflictEvents.length}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-[#FFB547]/90">
                {latestRecord.uncertaintySummary}
              </p>

              <button
                type="button"
                onClick={() => onOpenInvestigation(latestRecord)}
                className="mt-5 w-full rounded-lg bg-[#FFB547] px-4 py-2.5 text-xs font-semibold text-[#171B1A] hover:bg-[#FFC469] cursor-pointer"
              >
                Open Full Evidence Report
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
