import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import type {
  ActivityItem,
  InterventionRecommendation,
  InvestigationRecord,
  NavPage,
  NotificationItem,
  UserPreferences,
} from './types/domain';
import {
  DEMO_ACTIVITY,
  DEMO_INTERVENTIONS,
  DEMO_INVESTIGATIONS,
  INITIAL_NOTIFICATIONS,
} from './data/demoData';
import {
  clearInvestigationsOnServer,
  deleteInvestigationOnServer,
  fetchInvestigations,
  saveInvestigationToServer,
} from './services/api';
import {
  hasSeenWelcome,
  loadPreferences,
  loadUserActivities,
  loadUserInterventions,
  loadUserInvestigations,
  markWelcomeSeen,
  savePreferences,
  saveUserActivities,
  saveUserInterventions,
  saveUserInvestigations,
} from './utils/storage';
import { AppShell } from './layouts/AppShell';
import { WelcomeModal } from './components/WelcomeModal';
import { GuidedTour } from './components/GuidedTour';
import { RoadSenseAssistant } from './components/RoadSenseAssistant';
import { InvestigationDetailModal } from './components/InvestigationDetailModal';
import { CommandCentre } from './pages/CommandCentre';
import { VideoInvestigator } from './pages/VideoInvestigator';
import { RiskIntelligence } from './pages/RiskIntelligence';
import { RiskMap } from './pages/RiskMap';
import { AiInvestigator } from './pages/AiInvestigator';
import { InterventionPlanner } from './pages/InterventionPlanner';
import { InvestigationHistory } from './pages/InvestigationHistory';
import { DocsHelp } from './pages/DocsHelp';
import { Settings } from './pages/Settings';

export default function App() {
  const [currentPage, setCurrentPage] = useState<NavPage>('command-centre');
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [userInvestigations, setUserInvestigations] = useState<InvestigationRecord[]>(() =>
    loadUserInvestigations()
  );
  const [userInterventions, setUserInterventions] = useState<InterventionRecommendation[]>(() =>
    loadUserInterventions()
  );
  const [userActivities, setUserActivities] = useState<ActivityItem[]>(() =>
    loadUserActivities()
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(() => !hasSeenWelcome());
  const [tourActive, setTourActive] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [activeRecordModal, setActiveRecordModal] = useState<InvestigationRecord | null>(null);
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string | null>(null);
  const [aiFocusedId, setAiFocusedId] = useState<string | null>(null);
  const [plannerFocusedId, setPlannerFocusedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [investigationsLoading, setInvestigationsLoading] = useState<boolean>(false);
  const [investigationsApiError, setInvestigationsApiError] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
  };

  const loadBackendInvestigations = async () => {
    setInvestigationsLoading(true);
    setInvestigationsApiError(null);
    try {
      const serverRecords = await fetchInvestigations();
      setUserInvestigations((prevLocal) => {
        // Merge server-persisted records with any unsynced local records (prefer server copy on ID match)
        const byId = new Map<string, InvestigationRecord>();
        prevLocal.forEach((r) => byId.set(r.id, r));
        serverRecords.forEach((r) => byId.set(r.id, r));
        const merged = Array.from(byId.values()).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        );
        saveUserInvestigations(merged);
        return merged;
      });
    } catch (err) {
      setInvestigationsApiError(
        err instanceof Error ? err.message : 'Unable to reach /api/investigations.'
      );
    } finally {
      setInvestigationsLoading(false);
    }
  };

  useEffect(() => {
    loadBackendInvestigations();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const allInvestigations = useMemo(() => {
    if (preferences.showDemoData) {
      return [...userInvestigations, ...DEMO_INVESTIGATIONS];
    }
    return userInvestigations;
  }, [userInvestigations, preferences.showDemoData]);

  const allInterventions = useMemo(() => {
    if (preferences.showDemoData) {
      return [...userInterventions, ...DEMO_INTERVENTIONS];
    }
    return userInterventions;
  }, [userInterventions, preferences.showDemoData]);

  const allActivities = useMemo(() => {
    if (preferences.showDemoData) {
      return [...userActivities, ...DEMO_ACTIVITY];
    }
    return userActivities;
  }, [userActivities, preferences.showDemoData]);

  const handleSavePreferences = (next: UserPreferences) => {
    setPreferences(next);
    savePreferences(next);
    showToast('Workspace settings updated.');
  };

  const handleInvestigationCreated = (record: InvestigationRecord) => {
    const next = [record, ...userInvestigations.filter((r) => r.id !== record.id)];
    setUserInvestigations(next);
    saveUserInvestigations(next);

    // Persist to backend store so Risk Map and History stay in sync across reloads
    saveInvestigationToServer(record)
      .then(() => {
        setInvestigationsApiError(null);
      })
      .catch((err) => {
        setInvestigationsApiError(
          err instanceof Error
            ? `Saved locally, backend sync pending: ${err.message}`
            : 'Saved locally, backend sync pending.'
        );
      });

    const newAct: ActivityItem = {
      id: `ACT-${Date.now()}`,
      action: `Analyzed ${record.filename}`,
      target: `${record.id} · ${record.location.label}`,
      timestamp: new Date().toISOString(),
      severity: record.overallSeverity,
      isDemoData: false,
    };
    const nextActs = [newAct, ...userActivities];
    setUserActivities(nextActs);
    saveUserActivities(nextActs);

    setNotifications((prev) => [
      {
        id: `NOTIF-${Date.now()}`,
        title: `Investigation ${record.id} completed`,
        detail: `${record.conflictEvents.length} potential conflict(s) documented for ${record.location.label}.`,
        timestamp: 'Just now',
        read: false,
        page: 'investigation-history',
      },
      ...prev,
    ]);

    showToast(`Report ${record.id} saved to Investigation History.`);
  };

  const handleDeleteRecord = (id: string) => {
    const next = userInvestigations.filter((r) => r.id !== id);
    setUserInvestigations(next);
    saveUserInvestigations(next);
    deleteInvestigationOnServer(id).catch(() => {
      // Local removal already applied
    });
    showToast(`Removed record ${id}.`);
  };

  const handleClearUserRecords = () => {
    setUserInvestigations([]);
    saveUserInvestigations([]);
    clearInvestigationsOnServer().catch(() => {
      // Local clear already applied
    });
    showToast('Cleared all uploaded session records.');
  };

  const handleAddInterventions = (items: InterventionRecommendation[]) => {
    const next = [...items, ...userInterventions];
    setUserInterventions(next);
    saveUserInterventions(next);
    showToast(`Added ${items.length} intervention proposal${items.length !== 1 ? 's' : ''}.`);
  };

  const handleUpdateInterventionStatus = (
    id: string,
    status: InterventionRecommendation['status']
  ) => {
    const existsInUser = userInterventions.some((i) => i.id === id);
    if (existsInUser) {
      const next = userInterventions.map((i) => (i.id === id ? { ...i, status } : i));
      setUserInterventions(next);
      saveUserInterventions(next);
    } else {
      const demoItem = DEMO_INTERVENTIONS.find((i) => i.id === id);
      if (demoItem) {
        const updatedDemo = { ...demoItem, status };
        const next = [updatedDemo, ...userInterventions];
        setUserInterventions(next);
        saveUserInterventions(next);
      }
    }
    showToast(`Updated ${id} status to ${status}.`);
  };

  const finishOnboarding = () => {
    markWelcomeSeen();
    const next = { ...preferences, onboardingCompleted: true };
    setPreferences(next);
    savePreferences(next);
    setWelcomeOpen(false);
    setTourActive(false);
  };

  const startTour = () => {
    markWelcomeSeen();
    setWelcomeOpen(false);
    setAssistantOpen(false);
    setTourActive(true);
  };

  return (
    <div className="min-h-screen bg-[#171B1A] text-[#F4F3ED]">
      <AppShell
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        investigations={allInvestigations}
        onOpenInvestigation={(rec) => setActiveRecordModal(rec)}
        notifications={notifications}
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onOpenAssistant={() => setAssistantOpen(true)}
        onRestartTour={startTour}
        onShowWelcome={() => setWelcomeOpen(true)}
        preferences={preferences}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {currentPage === 'command-centre' && (
              <CommandCentre
                investigations={allInvestigations}
                activities={allActivities}
                showDemoData={preferences.showDemoData}
                onNavigate={setCurrentPage}
                onOpenInvestigation={(rec) => setActiveRecordModal(rec)}
              />
            )}

            {currentPage === 'video-investigator' && (
              <VideoInvestigator
                defaultFrameSampleCount={preferences.defaultFrameSampleCount}
                onInvestigationCreated={handleInvestigationCreated}
                onOpenInvestigation={(rec) => setActiveRecordModal(rec)}
              />
            )}

            {currentPage === 'risk-intelligence' && (
              <RiskIntelligence
                investigations={allInvestigations}
                onOpenInvestigation={(rec) => setActiveRecordModal(rec)}
              />
            )}

            {currentPage === 'risk-map' && (
              <RiskMap
                investigations={allInvestigations}
                loading={investigationsLoading}
                apiError={investigationsApiError}
                onRetryLoad={loadBackendInvestigations}
                onOpenInvestigation={(rec) => setActiveRecordModal(rec)}
                onNavigate={setCurrentPage}
              />
            )}

            {currentPage === 'ai-investigator' && (
              <AiInvestigator
                investigations={allInvestigations}
                initialPrompt={aiInitialPrompt}
                focusedInvestigationId={aiFocusedId}
                onConsumeInitialPrompt={() => setAiInitialPrompt(null)}
              />
            )}

            {currentPage === 'intervention-planner' && (
              <InterventionPlanner
                investigations={allInvestigations}
                interventions={allInterventions}
                initialInvestigationId={plannerFocusedId}
                onAddInterventions={handleAddInterventions}
                onUpdateStatus={handleUpdateInterventionStatus}
              />
            )}

            {currentPage === 'investigation-history' && (
              <InvestigationHistory
                investigations={allInvestigations}
                onOpenInvestigation={(rec) => setActiveRecordModal(rec)}
                onNavigate={setCurrentPage}
              />
            )}

            {currentPage === 'docs-help' && (
              <DocsHelp
                onRestartTour={startTour}
                onOpenAssistant={() => setAssistantOpen(true)}
                onNavigate={setCurrentPage}
              />
            )}

            {currentPage === 'settings' && (
              <Settings
                preferences={preferences}
                userRecordCount={userInvestigations.length}
                onSavePreferences={handleSavePreferences}
                onClearUserRecords={handleClearUserRecords}
                onRestartTour={startTour}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </AppShell>

      <WelcomeModal
        open={welcomeOpen}
        onExplore={() => {
          markWelcomeSeen();
          setWelcomeOpen(false);
        }}
        onStartTour={startTour}
        onSkip={() => {
          markWelcomeSeen();
          setWelcomeOpen(false);
        }}
      />

      <GuidedTour
        active={tourActive}
        onNavigate={setCurrentPage}
        onComplete={() => {
          finishOnboarding();
          showToast('Guided tour completed.');
        }}
        onSkip={() => {
          markWelcomeSeen();
          setTourActive(false);
        }}
      />

      <InvestigationDetailModal
        record={activeRecordModal}
        onClose={() => setActiveRecordModal(null)}
        onDelete={handleDeleteRecord}
        onAskAi={(rec) => {
          setAiFocusedId(rec.id);
          setAiInitialPrompt(
            `Explain why investigation ${rec.id} (${rec.location.label}) was assessed as ${rec.overallSeverity} risk, separating observed evidence from interpretation and noting any missing data.`
          );
          setCurrentPage('ai-investigator');
        }}
        onOpenPlanner={(rec) => {
          setPlannerFocusedId(rec.id);
          setCurrentPage('intervention-planner');
        }}
      />

      <RoadSenseAssistant
        open={assistantOpen}
        onToggle={setAssistantOpen}
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        onRestartTour={startTour}
        onOpenAiInvestigatorWithPrompt={(prompt) => {
          setAiInitialPrompt(prompt);
          setCurrentPage('ai-investigator');
        }}
      />

      {/* Toast confirmation */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-[#C6F36B]/40 bg-[#202522] px-4 py-2.5 text-xs font-medium text-[#F4F3ED] shadow-xl"
            role="status"
          >
            <CheckCircle2 className="h-4 w-4 text-[#C6F36B] shrink-0" aria-hidden="true" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
