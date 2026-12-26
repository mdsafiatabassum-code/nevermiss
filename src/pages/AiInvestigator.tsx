import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Loader2, MessageSquareText, RotateCcw, Send } from 'lucide-react';
import type { ChatMessage, InvestigationRecord } from '../types/domain';
import { sendInvestigatorChat } from '../services/api';
import { buildInvestigationContextString } from '../utils/analytics';

interface AiInvestigatorProps {
  investigations: InvestigationRecord[];
  initialPrompt?: string | null;
  focusedInvestigationId?: string | null;
  onConsumeInitialPrompt?: () => void;
}

const SUGGESTED_QUESTIONS = [
  'Why was the highest-risk interaction flagged?',
  'Which road users appear most frequently in conflicts?',
  'What additional evidence is required before taking action?',
  'Summarize recurring patterns across all recorded sites.',
  'What preventive measures might be appropriate for the crosswalk record?',
];

export function AiInvestigator({
  investigations,
  initialPrompt,
  focusedInvestigationId,
  onConsumeInitialPrompt,
}: AiInvestigatorProps) {
  const [selectedScopeId, setSelectedScopeId] = useState<string>(
    focusedInvestigationId || 'all'
  );
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-ai',
      role: 'assistant',
      content:
        'I am the NEVERMISS Investigator. Ask questions grounded directly in your active investigation records—I will cite Investigation IDs, separate observed evidence from interpretation, distinguish DEMO DATA from uploaded analyses, and state clearly when evidence is insufficient.',
      timestamp: new Date().toISOString(),
    },
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focusedInvestigationId) {
      setSelectedScopeId(focusedInvestigationId);
    }
  }, [focusedInvestigationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const scopedRecords = useMemo(() => {
    if (selectedScopeId === 'all') return investigations;
    return investigations.filter((r) => r.id === selectedScopeId);
  }, [investigations, selectedScopeId]);

  const submitQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: question,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const historyPayload = messages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .filter((m) => !m.error && m.id !== 'welcome-ai')
        .slice(-8)
        .map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        }));

      const answer = await sendInvestigatorChat({
        question,
        history: historyPayload,
        contextSummary: buildInvestigationContextString(scopedRecords),
        currentPage: 'ai-investigator',
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: answer,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to reach the AI Investigator server route.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: msg,
          timestamp: new Date().toISOString(),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPrompt) {
      submitQuestion(initialPrompt);
      onConsumeInitialPrompt?.();
    }
  }, [initialPrompt]);

  const resetChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        content:
          'Conversation cleared. Ask a new question about your active investigation records.',
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Context Panel */}
      <aside className="space-y-5 lg:col-span-4">
        <div className="rounded-xl border border-[#313935] bg-[#202522] p-6">
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-[#FFB547]" aria-hidden="true" />
            <h1 className="font-display text-xl font-semibold text-[#F4F3ED]">
              AI Investigator
            </h1>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#B4BCB7]">
            Conversational investigation grounded strictly in recorded session data through server-side Gemini integration.
          </p>

          <div className="mt-5">
            <label htmlFor="ai-scope" className="block text-[11px] font-medium text-[#929A94]">
              Active investigation context
            </label>
            <select
              id="ai-scope"
              value={selectedScopeId}
              onChange={(e) => setSelectedScopeId(e.target.value)}
              className="mt-1.5 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
            >
              <option value="all">
                All active records ({investigations.length})
              </option>
              {investigations.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} · {r.isDemoData ? 'DEMO' : 'Uploaded'} ({r.location.label.slice(0, 26)})
                </option>
              ))}
            </select>
          </div>

          <div className="mt-5 border-t border-[#2E3632] pt-4 text-xs text-[#929A94] space-y-1.5">
            <p>
              <span className="font-medium text-[#F4F3ED]">Records in context:</span>{' '}
              <span className="font-mono tabular-nums">{scopedRecords.length}</span>
            </p>
            <p>
              <span className="font-medium text-[#F4F3ED]">Guardrails:</span> Never invents detections, TTC values, or GPS coordinates.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#313935] bg-[#202522] p-6">
          <h2 className="font-display text-sm font-semibold text-[#F4F3ED]">
            Suggested Questions
          </h2>
          <div className="mt-3 space-y-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => submitQuestion(q)}
                className="w-full rounded-lg border border-[#2E3632] bg-[#171B1A] px-3.5 py-2.5 text-left text-xs text-[#C8D0CB] transition-colors hover:border-[#FFB547]/50 hover:text-[#F4F3ED] disabled:opacity-50 cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Chat Stream */}
      <section className="flex h-[calc(100vh-11rem)] min-h-[520px] flex-col overflow-hidden rounded-xl border border-[#313935] bg-[#202522] lg:col-span-8">
        <div className="flex items-center justify-between border-b border-[#2B332F] px-6 py-4">
          <div>
            <p className="text-xs font-semibold text-[#F4F3ED]">
              Investigation Thread
            </p>
            <p className="text-[11px] text-[#929A94]">
              {selectedScopeId === 'all'
                ? 'Analyzing across all workspace records'
                : `Focused on ${selectedScopeId}`}
            </p>
          </div>
          <button
            type="button"
            onClick={resetChat}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#313935] px-3 py-1.5 text-xs text-[#B4BCB7] hover:bg-[#252B28] hover:text-[#F4F3ED] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#2C3530] text-[#F4F3ED]'
                    : msg.error
                      ? 'border border-[#F06464]/45 bg-[#F06464]/10 text-[#F8B4B4]'
                      : 'border border-[#2E3632] bg-[#171B1A] text-[#D7DFDA]'
                }`}
              >
                {msg.error && (
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#F06464]">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Service notice</span>
                  </div>
                )}
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#2E3632] bg-[#171B1A] px-4 py-3 text-xs text-[#FFB547]">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Reviewing recorded investigation evidence...</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(input);
          }}
          className="flex items-center gap-3 border-t border-[#2B332F] bg-[#1C211F] p-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask why an interaction was flagged, what evidence supports it, or next steps..."
            aria-label="Ask AI Investigator"
            className="h-11 flex-1 rounded-lg border border-[#313935] bg-[#171B1A] px-4 text-sm text-[#F4F3ED] placeholder-[#7F8882] focus:border-[#FFB547] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#FFB547] px-5 text-sm font-semibold text-[#171B1A] transition-colors hover:bg-[#FFC469] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>
      </section>
    </div>
  );
}
