import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, X } from 'lucide-react';
import type { NavPage } from '../types/domain';

interface TourStep {
  id: string;
  page: NavPage;
  targetSelector: string;
  title: string;
  description: string;
  highlightTip: string;
}

export const GUIDED_TOUR_STEPS: TourStep[] = [
  {
    id: 'step-1',
    page: 'command-centre',
    targetSelector: '[data-tour-id="nav-command-centre"]',
    title: 'Command Centre',
    description:
      'Review active investigations, potential near-miss counts, severity distributions, weekly conflict trends, and recent system activity in one road-safety overview.',
    highlightTip: 'Sample walkthrough records are clearly marked DEMO DATA.',
  },
  {
    id: 'step-2',
    page: 'video-investigator',
    targetSelector: '[data-tour-id="nav-video-investigator"]',
    title: 'Video Investigator',
    description:
      'Upload MP4, MOV, or WebM traffic footage, preview it locally, attach location and date details, and run the 7-stage validation and frame analysis pipeline.',
    highlightTip: 'Native CV weights vs. frame-assisted inspection status is always shown transparently.',
  },
  {
    id: 'step-3',
    page: 'risk-intelligence',
    targetSelector: '[data-tour-id="nav-risk-intelligence"]',
    title: 'Risk Intelligence',
    description:
      'Investigate recurring conflict combinations, filter by road-user type, severity, date, or site, and inspect the "Why is this location being flagged?" evidence panel.',
    highlightTip: 'Observed evidence is separated from model-generated interpretations.',
  },
  {
    id: 'step-4',
    page: 'risk-map',
    targetSelector: '[data-tour-id="nav-risk-map"]',
    title: 'Risk Map',
    description:
      'Explore investigated sites on an interactive OpenStreetMap view powered by Leaflet. Filter by risk severity, pedestrian conflicts, or two-wheeler interactions.',
    highlightTip: 'Records without GPS coordinates are never invented — they are listed as unspecified.',
  },
  {
    id: 'step-5',
    page: 'ai-investigator',
    targetSelector: '[data-tour-id="nav-ai-investigator"]',
    title: 'AI Investigator',
    description:
      'Ask evidence-grounded questions about flagged interactions, involved road users, missing evidence, and recurring hazards using server-side Gemini integration.',
    highlightTip: 'The assistant strictly references active investigation records and notes uncertainty.',
  },
  {
    id: 'step-6',
    page: 'intervention-planner',
    targetSelector: '[data-tour-id="nav-intervention-planner"]',
    title: 'Intervention Planner',
    description:
      'Review and generate practical preventive measures—street lighting, crossing visibility, speed management, signage, and intersection redesign—linked directly to evidence.',
    highlightTip: 'All recommendations are marked as AI-assisted and require qualified human review.',
  },
];

interface GuidedTourProps {
  active: boolean;
  onNavigate: (page: NavPage) => void;
  onComplete: () => void;
  onSkip: () => void;
}

export function GuidedTour({ active, onNavigate, onComplete, onSkip }: GuidedTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [completedScreen, setCompletedScreen] = useState(false);

  useEffect(() => {
    if (active) {
      setStepIndex(0);
      setCompletedScreen(false);
      onNavigate(GUIDED_TOUR_STEPS[0].page);
    }
  }, [active]);

  // Apply subtle spotlight highlight ring on the active nav item
  useEffect(() => {
    if (!active || completedScreen) return;
    const step = GUIDED_TOUR_STEPS[stepIndex];
    const el = document.querySelector(step.targetSelector) as HTMLElement | null;
    if (el) {
      el.dataset.tourHighlighted = 'true';
      el.style.outline = '2px solid #FFB547';
      el.style.outlineOffset = '-2px';
      el.style.backgroundColor = 'rgba(255, 181, 71, 0.12)';
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    return () => {
      if (el) {
        delete el.dataset.tourHighlighted;
        el.style.outline = '';
        el.style.outlineOffset = '';
        el.style.backgroundColor = '';
      }
    };
  }, [active, stepIndex, completedScreen]);

  if (!active) return null;

  const currentStep = GUIDED_TOUR_STEPS[stepIndex];
  const progressPct = ((stepIndex + 1) / GUIDED_TOUR_STEPS.length) * 100;

  const handleNext = () => {
    if (stepIndex < GUIDED_TOUR_STEPS.length - 1) {
      const next = stepIndex + 1;
      setStepIndex(next);
      onNavigate(GUIDED_TOUR_STEPS[next].page);
    } else {
      setCompletedScreen(true);
    }
  };

  const handleBack = () => {
    if (completedScreen) {
      setCompletedScreen(false);
      return;
    }
    if (stepIndex > 0) {
      const prev = stepIndex - 1;
      setStepIndex(prev);
      onNavigate(GUIDED_TOUR_STEPS[prev].page);
    }
  };

  return (
    <AnimatePresence>
      <motion.aside
        key={completedScreen ? 'tour-done' : currentStep.id}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 12 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="fixed bottom-5 left-5 z-40 w-[calc(100vw-2.5rem)] max-w-md rounded-xl border border-[#FFB547]/50 bg-[#202522] p-5 shadow-2xl sm:left-auto sm:right-24"
        role="dialog"
        aria-label="NEVERMISS Guided Tour"
      >
        {completedScreen ? (
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-[#C6F36B] shrink-0" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-[#F4F3ED]">
                  Guided Tour Complete
                </h3>
              </div>
              <button
                type="button"
                onClick={onComplete}
                aria-label="Close tour"
                className="rounded-md p-1 text-[#929A94] hover:bg-[#252B28] hover:text-[#F4F3ED] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#B9C1BC]">
              You have toured all six core workspaces in NEVERMISS. You can restart this tour anytime from the RoadSense Assistant (<span className="font-mono text-xs text-[#FFB547]">/tour</span>) or the Help menu.
            </p>
            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  onComplete();
                  onNavigate('video-investigator');
                }}
                className="rounded-lg bg-[#FFB547] px-4 py-2 text-xs font-semibold text-[#171B1A] hover:bg-[#FFC469] cursor-pointer whitespace-nowrap"
              >
                Open Video Investigator
              </button>
              <button
                type="button"
                onClick={onComplete}
                className="rounded-lg border border-[#313935] px-4 py-2 text-xs font-medium text-[#F4F3ED] hover:bg-[#252B28] cursor-pointer whitespace-nowrap"
              >
                Finish Tour
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs text-[#FFB547] tabular-nums">
                Step {stepIndex + 1} of {GUIDED_TOUR_STEPS.length}
              </span>
              <button
                type="button"
                onClick={onSkip}
                className="text-xs font-medium text-[#929A94] hover:text-[#F4F3ED] cursor-pointer whitespace-nowrap"
              >
                Skip tour
              </button>
            </div>

            <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[#313935]">
              <motion.div
                className="h-full bg-[#FFB547]"
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.25 }}
              />
            </div>

            <h3 className="mt-4 font-display text-lg font-semibold text-[#F4F3ED]">
              {currentStep.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#B9C1BC]">
              {currentStep.description}
            </p>
            <p className="mt-3 text-xs text-[#C6F36B]/90">
              {currentStep.highlightTip}
            </p>

            <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#2E3632] pt-4">
              <button
                type="button"
                onClick={handleBack}
                disabled={stepIndex === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#313935] px-3 py-1.5 text-xs font-medium text-[#F4F3ED] transition-colors hover:bg-[#252B28] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>

              <div className="flex items-center gap-1.5" aria-hidden="true">
                {GUIDED_TOUR_STEPS.map((s, idx) => (
                  <span
                    key={s.id}
                    className={`h-1.5 w-1.5 rounded-full transition-colors ${
                      idx === stepIndex ? 'bg-[#FFB547]' : idx < stepIndex ? 'bg-[#C6F36B]' : 'bg-[#3C4641]'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFB547] px-3.5 py-1.5 text-xs font-semibold text-[#171B1A] transition-colors hover:bg-[#FFC469] cursor-pointer whitespace-nowrap"
              >
                <span>{stepIndex === GUIDED_TOUR_STEPS.length - 1 ? 'Complete' : 'Next'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </motion.aside>
    </AnimatePresence>
  );
}
