import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Compass, Video } from 'lucide-react';
import { WELCOME_HERO_IMAGE } from '../data/demoData';
import { BrandMark } from './SeverityText';

interface WelcomeModalProps {
  open: boolean;
  onExplore: () => void;
  onStartTour: () => void;
  onSkip: () => void;
}

export function WelcomeModal({ open, onExplore, onStartTour, onSkip }: WelcomeModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1211]/88 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-headline"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="grid w-full max-w-5xl overflow-hidden rounded-xl border border-[#313935] bg-[#1D2220] shadow-2xl lg:grid-cols-12"
          >
            {/* Visual editorial side */}
            <div className="relative min-h-[240px] lg:col-span-6 lg:min-h-[460px]">
              <div className="absolute inset-0 bg-[#171B1A] flex items-center justify-center">
                <Video className="h-10 w-10 text-[#929A94]/40" aria-hidden="true" />
              </div>
              <img
                src={WELCOME_HERO_IMAGE}
                alt="Night urban intersection with amber streetlights, zebra crosswalk, pedestrians, motorcycle, and vehicle"
                referrerPolicy="no-referrer"
                className="relative h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#171B1A] via-[#171B1A]/35 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-[#171B1A]/20 lg:to-[#1D2220]" />
              <div className="absolute bottom-5 left-6 right-6">
                <p className="font-mono text-xs tracking-wide text-[#FFB547]">
                  The Accident That Never Happened.
                </p>
                <p className="mt-1.5 text-xs text-[#F4F3ED]/85 leading-relaxed">
                  Proactive conflict identification for pedestrians, two-wheelers, and urban traffic corridors.
                </p>
              </div>
            </div>

            {/* Content & actions side */}
            <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-6">
              <div>
                <div className="flex items-center gap-3">
                  <BrandMark className="h-8 w-8 shrink-0" />
                  <span className="font-display text-sm font-semibold tracking-wider text-[#F4F3ED]">
                    NEVERMISS
                  </span>
                </div>

                <div className="mt-8 h-px w-full road-marking-pattern" aria-hidden="true" />

                <h1
                  id="welcome-headline"
                  className="mt-7 font-display text-3xl font-semibold tracking-tight text-[#F4F3ED] text-balance sm:text-[2.2rem] sm:leading-[1.15]"
                >
                  Welcome to NEVERMISS
                </h1>

                <p className="mt-4 text-[15px] leading-relaxed text-[#B9C1BC]">
                  Every near-miss is a warning. Every warning is an opportunity to prevent an accident.
                </p>

                <div className="mt-7 space-y-3 border-t border-[#2E3632] pt-5 text-xs leading-relaxed text-[#929A94]">
                  <p>
                    <span className="font-medium text-[#F4F3ED]">Evidence-first pipeline:</span>{' '}
                    Upload traffic footage to validate metadata, extract real video frames, and evaluate potential conflict interactions with transparent uncertainty notes.
                  </p>
                  <p>
                    <span className="font-medium text-[#F4F3ED]">Preview notice:</span>{' '}
                    Sample scenarios currently displayed in the Command Centre are labeled DEMO DATA. Google Sign-In and Firestore cloud sync can be enabled after you review Firebase setup.
                  </p>
                </div>
              </div>

              <div className="mt-8 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={onStartTour}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#FFB547] px-5 py-3 text-sm font-semibold text-[#171B1A] transition-colors hover:bg-[#FFC469] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFB547] cursor-pointer whitespace-nowrap"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  <span>Take a Guided Tour</span>
                </button>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={onExplore}
                    className="flex items-center justify-center gap-2 rounded-lg border border-[#3A433E] bg-[#252B28] px-4 py-2.5 text-sm font-medium text-[#F4F3ED] transition-colors hover:border-[#4D5852] hover:bg-[#2C332F] cursor-pointer whitespace-nowrap"
                  >
                    <span>Explore NEVERMISS</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={onSkip}
                    className="flex items-center justify-center rounded-lg border border-transparent px-4 py-2.5 text-sm font-medium text-[#929A94] transition-colors hover:bg-[#252B28] hover:text-[#F4F3ED] cursor-pointer whitespace-nowrap"
                  >
                    Skip for Now
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
