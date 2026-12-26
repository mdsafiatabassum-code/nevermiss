import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Calendar,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { InvestigationRecord } from '../types/domain';
import { formatBytes, formatDuration, formatShortDate } from '../utils/analytics';
import { SeverityText } from './SeverityText';

interface InvestigationDetailModalProps {
  record: InvestigationRecord | null;
  onClose: () => void;
  onDelete: (id: string) => void;
  onAskAi: (record: InvestigationRecord) => void;
  onOpenPlanner: (record: InvestigationRecord) => void;
}

export function InvestigationDetailModal({
  record,
  onClose,
  onDelete,
  onAskAi,
  onOpenPlanner,
}: InvestigationDetailModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <AnimatePresence>
      {record && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inv-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#313935] bg-[#1D2220] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#2B332F] bg-[#202522] px-6 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#929A94]">
                  <span className="font-mono text-[#FFB547] tabular-nums">{record.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{record.isDemoData ? 'DEMO DATA' : 'Uploaded Footage'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{record.processingStatus}</span>
                </div>
                <h2
                  id="inv-modal-title"
                  className="mt-1 truncate font-display text-lg font-semibold text-[#F4F3ED]"
                >
                  {record.location.label}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onClose();
                }}
                aria-label="Close investigation report"
                className="rounded-lg p-2 text-[#929A94] hover:bg-[#252B28] hover:text-[#F4F3ED] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
              {/* Metadata bar */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[#2B332F] pb-4 text-xs text-[#B4BCB7]">
                <SeverityText severity={record.overallSeverity} />
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#929A94]" />
                  {formatShortDate(record.investigationDate)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#929A94]" />
                  {record.location.latitude !== null && record.location.longitude !== null
                    ? `${record.location.latitude.toFixed(4)}, ${record.location.longitude.toFixed(4)}`
                    : 'GPS unspecified'}
                </span>
                <span className="font-mono tabular-nums text-[#929A94]">
                  {record.filename} · {formatDuration(record.durationSec)} · {formatBytes(record.fileSizeBytes)}
                </span>
              </div>

              {/* Frame gallery */}
              {record.sampleFrameUrls && record.sampleFrameUrls.length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {record.sampleFrameUrls.slice(0, 2).map((url, idx) => (
                    <div key={idx} className="overflow-hidden rounded-lg border border-[#2E3632] bg-[#171B1A]">
                      <img
                        src={url}
                        alt={`Evidence frame ${idx + 1} for ${record.id}`}
                        referrerPolicy="no-referrer"
                        className="aspect-video w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Summary & Uncertainty */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-[#2E3632] bg-[#171B1A] p-4">
                  <h3 className="text-xs font-semibold text-[#F4F3ED]">Risk Summary</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#B4BCB7]">{record.riskSummary}</p>
                  <p className="mt-2.5 text-[11px] text-[#929A94]">{record.analysisEngineNote}</p>
                </div>
                <div className="rounded-lg border border-[#FFB547]/30 bg-[#171B1A] p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FFB547]">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Uncertainty & Limitations</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#C8D0CB]">{record.uncertaintySummary}</p>
                </div>
              </div>

              {/* Observed road users */}
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F4F3ED]">
                  Observed Road Users ({record.detectedRoadUsersTotal})
                </h3>
                {record.detectedByType.length === 0 ? (
                  <p className="mt-2 text-xs text-[#929A94]">No road-user observations recorded for this file.</p>
                ) : (
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {record.detectedByType.map((u) => (
                      <div key={u.type} className="rounded-lg border border-[#2E3632] bg-[#171B1A] p-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs capitalize text-[#B4BCB7]">{u.type}</span>
                          <span className="font-mono text-base font-semibold text-[#F4F3ED] tabular-nums">{u.count}</span>
                        </div>
                        {u.notes && <p className="mt-1 text-[11px] text-[#7F8882]">{u.notes}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Conflict Events */}
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F4F3ED]">
                  Potential Conflict Interactions ({record.conflictEvents.length})
                </h3>
                {record.conflictEvents.length === 0 ? (
                  <p className="mt-2 text-xs text-[#929A94]">
                    No elevated conflict interactions were flagged in this record.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {record.conflictEvents.map((ev) => (
                      <div key={ev.id} className="rounded-lg border border-[#2E3632] bg-[#171B1A] p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono text-[#FFB547] tabular-nums">{ev.id}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#F4F3ED]">{ev.interactionCategory}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[#929A94] tabular-nums">t={ev.timestampSec.toFixed(1)}s</span>
                          </div>
                          <SeverityText severity={ev.severity} />
                        </div>

                        <div className="grid gap-3 pt-1 text-xs md:grid-cols-2">
                          <div>
                            <span className="font-medium text-[#C6F36B]">Observed evidence:</span>
                            <p className="mt-0.5 leading-relaxed text-[#B4BCB7]">{ev.observedEvidence}</p>
                          </div>
                          <div>
                            <span className="font-medium text-[#FFB547]">Model interpretation:</span>
                            <p className="mt-0.5 leading-relaxed text-[#B4BCB7]">{ev.modelInterpretation}</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-[#252B28] pt-2 text-[11px] text-[#929A94]">
                          <span>
                            Estimated TTC:{' '}
                            <span className="font-mono text-[#F4F3ED] tabular-nums">
                              {ev.estimatedTtcSec !== null ? `${ev.estimatedTtcSec.toFixed(1)}s` : 'Unavailable'}
                            </span>
                          </span>
                          <span>Abrupt movement: {ev.abruptChangeObserved ? 'Observed' : 'Not observed'}</span>
                          <span>Uncertainty: {ev.uncertaintyNote}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Additional evidence required */}
              {record.additionalInfoNeeded.length > 0 && (
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#F4F3ED]">
                    Additional Information Needed
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#B4BCB7]">
                    {record.additionalInfoNeeded.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Footer actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2B332F] bg-[#202522] px-6 py-4">
              <div className="flex items-center gap-2">
                {!record.isDemoData && !confirmDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A433E] px-3 py-2 text-xs font-medium text-[#F06464] hover:bg-[#F06464]/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete Record</span>
                  </button>
                )}
                {confirmDelete && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#F06464]">Confirm delete?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(record.id);
                        setConfirmDelete(false);
                        onClose();
                      }}
                      className="rounded-lg bg-[#F06464] px-3 py-1.5 text-xs font-semibold text-[#171B1A] cursor-pointer"
                    >
                      Yes, delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-lg border border-[#3A433E] px-3 py-1.5 text-xs text-[#F4F3ED] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPlanner(record);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A433E] bg-[#252B28] px-3.5 py-2 text-xs font-medium text-[#F4F3ED] hover:bg-[#2F3733] cursor-pointer whitespace-nowrap"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#C6F36B]" aria-hidden="true" />
                  <span>Plan Interventions</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAskAi(record);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFB547] px-3.5 py-2 text-xs font-semibold text-[#171B1A] hover:bg-[#FFC469] cursor-pointer whitespace-nowrap"
                >
                  <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ask AI Investigator</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
