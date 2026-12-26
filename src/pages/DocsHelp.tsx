import { Compass, Command, FileVideo, ShieldAlert } from 'lucide-react';
import type { NavPage } from '../types/domain';

interface DocsHelpProps {
  onRestartTour: () => void;
  onOpenAssistant: () => void;
  onNavigate: (page: NavPage) => void;
}

const SLASH_DOCS = [
  ['/help', 'Display available RoadSense commands and guidance.'],
  ['/start', 'Jump straight to Video Investigator to load footage.'],
  ['/analyze', 'Open the video upload and 7-stage analysis workflow.'],
  ['/riskmap', 'Open the Leaflet & OpenStreetMap spatial risk map.'],
  ['/dashboard', 'Return to the Command Centre overview.'],
  ['/history', 'Browse and reopen previous investigation records.'],
  ['/explain', 'Ask AI Investigator why the highest-risk event was flagged.'],
  ['/recommend', 'Open the Intervention Planner workspace.'],
  ['/tour', 'Restart the 6-step interactive guided tour.'],
];

export function DocsHelp({ onRestartTour, onOpenAssistant, onNavigate }: DocsHelpProps) {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs text-[#929A94]">Methodology & Reference</p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-[#F4F3ED]">
              Documentation and Help
            </h1>
            <p className="mt-1 text-sm text-[#B4BCB7]">
              How NEVERMISS evaluates near-miss interactions, communicates uncertainty, and handles runtime fallbacks.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onRestartTour}
              className="inline-flex items-center gap-2 rounded-lg bg-[#FFB547] px-4 py-2 text-xs font-semibold text-[#171B1A] hover:bg-[#FFC469] cursor-pointer whitespace-nowrap"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restart Guided Tour</span>
            </button>
            <button
              type="button"
              onClick={onOpenAssistant}
              className="inline-flex items-center gap-2 rounded-lg border border-[#3A433E] bg-[#252B28] px-4 py-2 text-xs font-medium text-[#F4F3ED] hover:bg-[#2F3733] cursor-pointer whitespace-nowrap"
            >
              <Command className="h-3.5 w-3.5 text-[#FFB547]" aria-hidden="true" />
              <span>Open RoadSense</span>
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[#313935] bg-[#202522] p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#FFB547]">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
              Interpreting Time-to-Collision & Risk Severity
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-[#B4BCB7]">
            Time-to-Collision (TTC) measures the estimated seconds before two road users would occupy the same space if they continued at current speed and heading. TTC requires continuous calibrated tracking; NEVERMISS displays TTC as <span className="font-mono text-[#F4F3ED]">Unavailable</span> when analyzing sampled still frames so metric accuracy is never fabricated.
          </p>
          <div className="space-y-2 border-t border-[#2E3632] pt-3 text-xs">
            <p>
              <span className="font-medium text-[#F06464]">High Risk:</span> Tight lateral clearance, non-yielding crossing entry, or abrupt evasive cues involving vulnerable road users.
            </p>
            <p>
              <span className="font-medium text-[#FFB547]">Medium Risk:</span> Delayed yielding, occlusion friction, or low-visibility approach conflicts needing site review.
            </p>
            <p>
              <span className="font-medium text-[#C6F36B]">Low Risk:</span> Routine spacing and lane monitoring without sudden conflict indicators.
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-[#313935] bg-[#202522] p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#C6F36B]">
            <FileVideo className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
              Video Processing Pipeline Architecture
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-[#B4BCB7]">
            The intended full computer-vision architecture uses OpenCV frame extraction, YOLO-compatible object detection (pedestrians, bicycles, motorcycles, cars, buses, trucks), and persistent multi-frame ID tracking.
          </p>
          <p className="text-xs leading-relaxed text-[#B4BCB7]">
            When native Python OpenCV or YOLO model weights are absent on the host runtime, Video Investigator transparently activates fallback mode: real Express file validation, browser canvas frame extraction, and server-side Gemini multimodal inspection—explicitly labeling observations and avoiding fake tracking telemetry.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('video-investigator')}
            className="text-xs font-medium text-[#FFB547] hover:underline cursor-pointer"
          >
            Check live runtime capabilities in Video Investigator
          </button>
        </section>
      </div>

      <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
        <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
          RoadSense Slash Commands (Press Ctrl+K / Cmd+K)
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          {SLASH_DOCS.map(([cmd, desc]) => (
            <div key={cmd} className="border-b border-[#2B332F] pb-2">
              <span className="font-mono text-[#FFB547]">{cmd}</span>
              <p className="mt-0.5 text-[#929A94]">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
