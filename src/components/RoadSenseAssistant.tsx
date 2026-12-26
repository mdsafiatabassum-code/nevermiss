import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Command,
  CornerDownLeft,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import type { NavPage } from '../types/domain';

interface SlashCommandItem {
  command: string;
  label: string;
  description: string;
  action: () => void;
}

interface RoadSenseMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface RoadSenseAssistantProps {
  open: boolean;
  onToggle: (open: boolean) => void;
  currentPage: NavPage;
  onNavigate: (page: NavPage) => void;
  onRestartTour: () => void;
  onOpenAiInvestigatorWithPrompt: (prompt: string) => void;
}

const PAGE_GUIDANCE: Record<NavPage, string> = {
  'command-centre':
    'You are in the Command Centre. Use the overview metrics to scan high-risk events and open any recent investigation directly. Note that sample rows are clearly marked DEMO DATA.',
  'video-investigator':
    'You are in Video Investigator. Select an MP4, MOV, or WebM clip, enter optional site location and date, then click Start Video Analysis to run validation, frame extraction, and transparent pipeline reporting.',
  'risk-intelligence':
    'You are in Risk Intelligence. Combine the date, road-user, severity, and location filters to inspect recurring patterns and separate observed evidence from model interpretations.',
  'risk-map':
    'You are on the Risk Map. Click any site marker for its investigation summary. Records missing GPS coordinates are listed below as unspecified rather than placed on guessed coordinates.',
  'ai-investigator':
    'You are in the AI Investigator. Ask questions grounded directly in your recorded investigations—for example, why a specific crossing was flagged or what additional evidence is needed.',
  'intervention-planner':
    'You are in the Intervention Planner. Review preventive engineering suggestions linked to supporting evidence, or ask Gemini to draft proposals from an active investigation.',
  'investigation-history':
    'You are in Investigation History. Search by ID, filename, or site name and reopen full evidence reports anytime.',
  'docs-help':
    'You are in Documentation and Help. Reference TTC interpretation guidelines, pipeline capability disclosures, and command shortcuts here.',
  settings:
    'You are in Settings. Update analyst profile details, toggle DEMO DATA visibility, adjust the TTC reference threshold, or review Firebase setup status.',
};

function answerLocalQuestion(input: string, currentPage: NavPage): string {
  const q = input.toLowerCase();
  if (q.includes('upload') || q.includes('video')) {
    return 'To upload footage, open Video Investigator (/analyze), drag or select an MP4, MOV, or WebM file (up to 120 MB), enter optional location and date metadata, and click Start Video Analysis. Real frames are extracted in your browser and validated through the server pipeline.';
  }
  if (q.includes('time-to-collision') || q.includes('ttc')) {
    return 'Time-to-Collision (TTC) estimates the seconds remaining before two road users would intersect if both maintained their current speed and path. Lower TTC values indicate tighter reaction margins. In NEVERMISS, TTC is only displayed when continuous motion tracking or verified demo telemetry supports it—never invented from single still frames.';
  }
  if (q.includes('high risk') || q.includes('risk score') || q.includes('severity')) {
    return 'Severity reflects interaction geometry and urgency: High Risk marks tight clearance or abrupt evasive cues involving vulnerable road users (such as pedestrians or two-wheelers). Medium Risk marks delayed yields or moderate friction. Low Risk indicates routine spacing monitored for completeness. Every classification requires human review.';
  }
  if (q.includes('previous') || q.includes('history') || q.includes('past')) {
    return 'Use Investigation History (/history) to search previous analyses by Investigation ID, filename, or location and reopen any full report.';
  }
  if (q.includes('firebase') || q.includes('login') || q.includes('sign in') || q.includes('google')) {
    return 'Google Sign-In and Firestore cloud sync require your approval before Firebase is provisioned. Until then, NEVERMISS stores your session records locally in this browser with zero fake authentication.';
  }
  if (q.includes('yolo') || q.includes('opencv') || q.includes('model')) {
    return 'The pipeline detects whether native Python OpenCV and YOLO model weights exist on the host server. When unavailable, it transparently runs validation plus browser frame extraction and server-side Gemini multimodal inspection—never fabricating YOLO tracking IDs.';
  }
  return `${PAGE_GUIDANCE[currentPage]} You can type /help for commands or send your question to the AI Investigator for record-specific analysis.`;
}

export function RoadSenseAssistant({
  open,
  onToggle,
  currentPage,
  onNavigate,
  onRestartTour,
  onOpenAiInvestigatorWithPrompt,
}: RoadSenseAssistantProps) {
  const [input, setInput] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [messages, setMessages] = useState<RoadSenseMessage[]>([
    {
      id: 'init-1',
      role: 'assistant',
      text: `RoadSense Assistant ready. ${PAGE_GUIDANCE[currentPage]} Type "/" to view quick commands or ask a question.`,
    },
  ]);

  const inputRef = useRef<HTMLInputElement>(null);
  const listEndRef = useRef<HTMLDivElement>(null);

  const commands: SlashCommandItem[] = useMemo(
    () => [
      {
        command: '/help',
        label: 'Show all commands',
        description: 'Display available RoadSense slash commands and tips.',
        action: () => {
          setMessages((prev) => [
            ...prev,
            {
              id: `cmd-${Date.now()}`,
              role: 'assistant',
              text: 'Available commands: /help (this list), /start (Video Investigator), /analyze (start video analysis), /riskmap (open Risk Map), /dashboard (Command Centre), /history (Investigation History), /explain (open AI Investigator), /recommend (Intervention Planner), /tour (restart Guided Tour).',
            },
          ]);
        },
      },
      {
        command: '/start',
        label: 'Start Investigation',
        description: 'Jump to Video Investigator to load traffic footage.',
        action: () => {
          onNavigate('video-investigator');
          onToggle(false);
        },
      },
      {
        command: '/analyze',
        label: 'Analyze Video',
        description: 'Open Video Investigator upload & analysis workspace.',
        action: () => {
          onNavigate('video-investigator');
          onToggle(false);
        },
      },
      {
        command: '/riskmap',
        label: 'Open Risk Map',
        description: 'View Leaflet & OpenStreetMap corridor risk markers.',
        action: () => {
          onNavigate('risk-map');
          onToggle(false);
        },
      },
      {
        command: '/dashboard',
        label: 'Command Centre',
        description: 'Return to the primary road safety overview.',
        action: () => {
          onNavigate('command-centre');
          onToggle(false);
        },
      },
      {
        command: '/history',
        label: 'Investigation History',
        description: 'Browse and reopen previous investigation reports.',
        action: () => {
          onNavigate('investigation-history');
          onToggle(false);
        },
      },
      {
        command: '/explain',
        label: 'Explain Findings',
        description: 'Open AI Investigator for evidence-grounded Q&A.',
        action: () => {
          onOpenAiInvestigatorWithPrompt('Explain why the highest-risk interaction in the current records was flagged, separating observed evidence from interpretation.');
          onToggle(false);
        },
      },
      {
        command: '/recommend',
        label: 'Preventive Interventions',
        description: 'Open Intervention Planner for safety proposals.',
        action: () => {
          onNavigate('intervention-planner');
          onToggle(false);
        },
      },
      {
        command: '/tour',
        label: 'Restart Guided Tour',
        description: 'Launch the 6-step interactive NEVERMISS walkthrough.',
        action: () => {
          onToggle(false);
          onRestartTour();
        },
      },
    ],
    [onNavigate, onOpenAiInvestigatorWithPrompt, onRestartTour, onToggle]
  );

  // Keyboard shortcut Ctrl/Cmd + K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onToggle(!open);
      } else if (e.key === 'Escape' && open) {
        onToggle(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onToggle]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const isSlashMode = input.startsWith('/');
  const filteredCommands = useMemo(() => {
    if (!isSlashMode) return [];
    const q = input.trim().toLowerCase();
    return commands.filter(
      (c) =>
        c.command.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q)
    );
  }, [input, isSlashMode, commands]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [input]);

  const executeCommand = (item: SlashCommandItem) => {
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: item.command },
    ]);
    setInput('');
    item.action();
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    if (trimmed.startsWith('/')) {
      const exact =
        filteredCommands[selectedIndex] ||
        commands.find((c) => c.command === trimmed.toLowerCase());
      if (exact) {
        executeCommand(exact);
      } else {
        setMessages((prev) => [
          ...prev,
          { id: `u-${Date.now()}`, role: 'user', text: trimmed },
          {
            id: `a-${Date.now() + 1}`,
            role: 'assistant',
            text: `Unknown command "${trimmed}". Type /help to see all 9 supported slash commands.`,
          },
        ]);
        setInput('');
      }
      return;
    }

    const answer = answerLocalQuestion(trimmed, currentPage);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: trimmed },
      { id: `a-${Date.now() + 1}`, role: 'assistant', text: answer },
    ]);
    setInput('');
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isSlashMode && filteredCommands.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeCommand(filteredCommands[selectedIndex]);
      }
    }
  };

  const quickPrompts = [
    'How do I upload a video?',
    'Explain the risk score.',
    'How do I interpret time-to-collision?',
    'Show me previous investigations.',
  ];

  return (
    <>
      {/* Floating launcher */}
      <button
        type="button"
        onClick={() => onToggle(!open)}
        aria-label={open ? 'Close RoadSense Assistant' : 'Open RoadSense Assistant'}
        className="fixed bottom-5 right-5 z-40 flex h-12 items-center gap-2.5 rounded-xl border border-[#FFB547]/45 bg-[#202522] px-4 text-sm font-medium text-[#F4F3ED] shadow-2xl transition-colors hover:border-[#FFB547] hover:bg-[#252B28] cursor-pointer whitespace-nowrap"
      >
        <Command className="h-4 w-4 text-[#FFB547]" aria-hidden="true" />
        <span className="hidden sm:inline">RoadSense</span>
      </button>

      {/* Command Palette & Assistant Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-20 right-4 z-50 flex max-h-[75vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-xl border border-[#313935] bg-[#1D2220] shadow-2xl sm:right-5"
            role="dialog"
            aria-label="RoadSense Assistant command palette"
          >
            <div className="flex items-center justify-between border-b border-[#2B332F] bg-[#202522] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <MessageSquare className="h-4 w-4 text-[#FFB547]" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#F4F3ED]">
                    RoadSense Assistant
                  </h3>
                  <p className="text-[11px] text-[#929A94]">
                    Type / for commands or ask a question
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggle(false)}
                aria-label="Close RoadSense Assistant"
                className="rounded-md p-1.5 text-[#929A94] hover:bg-[#252B28] hover:text-[#F4F3ED] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages area */}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'ml-8 bg-[#2A322E] text-[#F4F3ED]'
                      : 'mr-4 border border-[#2E3632] bg-[#171B1A] text-[#C8D0CB]'
                  }`}
                >
                  {msg.text}
                </div>
              ))}
              <div ref={listEndRef} />

              {/* Quick suggestions */}
              <div className="pt-2">
                <p className="mb-2 text-[11px] font-medium text-[#7F8882]">
                  Common questions
                </p>
                <div className="space-y-1.5">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => {
                        const answer = answerLocalQuestion(prompt, currentPage);
                        setMessages((prev) => [
                          ...prev,
                          { id: `u-${Date.now()}`, role: 'user', text: prompt },
                          { id: `a-${Date.now() + 1}`, role: 'assistant', text: answer },
                        ]);
                      }}
                      className="flex w-full items-center justify-between rounded-md border border-[#2E3632] bg-[#202522] px-3 py-2 text-left text-xs text-[#C8D0CB] transition-colors hover:border-[#FFB547]/40 hover:text-[#F4F3ED] cursor-pointer"
                    >
                      <span>{prompt}</span>
                      <ArrowRight className="h-3 w-3 shrink-0 text-[#929A94]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Slash command suggestions */}
            {isSlashMode && filteredCommands.length > 0 && (
              <div className="max-h-52 overflow-y-auto border-t border-[#2B332F] bg-[#171B1A] p-2">
                {filteredCommands.map((cmd, idx) => (
                  <button
                    key={cmd.command}
                    type="button"
                    onClick={() => executeCommand(cmd)}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left transition-colors cursor-pointer ${
                      idx === selectedIndex
                        ? 'bg-[#252B28] text-[#F4F3ED]'
                        : 'text-[#B4BCB7] hover:bg-[#202522]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[#FFB547]">{cmd.command}</span>
                        <span className="text-xs font-medium">{cmd.label}</span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#929A94]">
                        {cmd.description}
                      </p>
                    </div>
                    <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-[#7F8882]" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}

            {/* Input bar */}
            <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-[#2B332F] bg-[#202522] p-3">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Ask a question or type /tour..."
                aria-label="RoadSense command input"
                className="h-9 flex-1 rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED] placeholder-[#7F8882] focus:border-[#FFB547] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFB547] text-[#171B1A] transition-colors hover:bg-[#FFC469] cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
