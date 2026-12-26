import { useMemo, useState } from 'react';
import { AlertCircle, Loader2, Plus, ShieldCheck, Wand2 } from 'lucide-react';
import type { InterventionRecommendation, InvestigationRecord } from '../types/domain';
import { generateInterventionsFromEvidence } from '../services/api';
import { buildInvestigationContextString } from '../utils/analytics';

interface InterventionPlannerProps {
  investigations: InvestigationRecord[];
  interventions: InterventionRecommendation[];
  initialInvestigationId?: string | null;
  onAddInterventions: (items: InterventionRecommendation[]) => void;
  onUpdateStatus: (id: string, status: InterventionRecommendation['status']) => void;
}

const CATEGORIES: InterventionRecommendation['category'][] = [
  'Street Lighting',
  'Pedestrian Crossing Visibility',
  'Speed Management',
  'Road Signage',
  'Intersection Redesign',
  'Visibility Improvements',
  'Traffic-Calming Measures',
];

const PRIORITY_COLORS: Record<InterventionRecommendation['priority'], string> = {
  Immediate: 'text-[#F06464]',
  High: 'text-[#FFB547]',
  Medium: 'text-[#C6F36B]',
  'Long-term': 'text-[#929A94]',
};

export function InterventionPlanner({
  investigations,
  interventions,
  initialInvestigationId,
  onAddInterventions,
  onUpdateStatus,
}: InterventionPlannerProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sourceInvId, setSourceInvId] = useState<string>(
    initialInvestigationId || investigations[0]?.id || ''
  );
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [newProblem, setNewProblem] = useState('');
  const [newEvidence, setNewEvidence] = useState('');
  const [newProposal, setNewProposal] = useState('');
  const [newBenefit, setNewBenefit] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newCategory, setNewCategory] =
    useState<InterventionRecommendation['category']>('Pedestrian Crossing Visibility');
  const [newPriority, setNewPriority] =
    useState<InterventionRecommendation['priority']>('High');

  const filtered = useMemo(() => {
    if (categoryFilter === 'all') return interventions;
    return interventions.filter((i) => i.category === categoryFilter);
  }, [interventions, categoryFilter]);

  const handleGenerate = async () => {
    const rec = investigations.find((r) => r.id === sourceInvId) || investigations[0];
    if (!rec) {
      setGenError('Upload or enable an investigation record first to draft interventions.');
      return;
    }

    setGenerating(true);
    setGenError(null);

    try {
      const generated = await generateInterventionsFromEvidence({
        investigationContext: buildInvestigationContextString([rec]),
        locationLabel: rec.location.label,
      });

      const created: InterventionRecommendation[] = generated.map((item, idx) => ({
        id: `INT-${Date.now().toString().slice(-5)}-${idx + 1}`,
        investigationId: rec.id,
        locationLabel: rec.location.label,
        identifiedProblem: item.identifiedProblem,
        supportingEvidence: item.supportingEvidence,
        proposedIntervention: item.proposedIntervention,
        category: item.category,
        expectedBenefit: item.expectedBenefit,
        priority: item.priority,
        status: 'Proposed',
        isDemoData: rec.isDemoData,
        aiAssisted: true,
      }));

      onAddInterventions(created);
    } catch (err) {
      setGenError(
        err instanceof Error
          ? err.message
          : 'Could not draft recommendations from server.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProblem.trim() || !newProposal.trim()) return;

    const item: InterventionRecommendation = {
      id: `INT-${Date.now().toString().slice(-5)}`,
      locationLabel: newLocation.trim() || 'Unspecified location',
      identifiedProblem: newProblem.trim(),
      supportingEvidence:
        newEvidence.trim() || 'Manual field observation logged by analyst.',
      proposedIntervention: newProposal.trim(),
      category: newCategory,
      expectedBenefit:
        newBenefit.trim() || 'Reduces observed road-user conflict exposure (subject to site audit).',
      priority: newPriority,
      status: 'Proposed',
      isDemoData: false,
      aiAssisted: true,
    };
    onAddInterventions([item]);
    setNewProblem('');
    setNewEvidence('');
    setNewProposal('');
    setNewBenefit('');
    setNewLocation('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#FFB547]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>AI-assisted suggestions requiring qualified human review</span>
            </div>
            <h1 className="mt-1.5 font-display text-2xl font-semibold text-[#F4F3ED]">
              Intervention Planner
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#B4BCB7]">
              Translate recorded road-safety evidence into actionable engineering countermeasures—lighting, crossings, speed management, signage, and intersection geometry.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A433E] bg-[#252B28] px-4 py-2 text-xs font-medium text-[#F4F3ED] hover:bg-[#2F3733] cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showAddForm ? 'Close Form' : 'Add Proposal'}</span>
          </button>
        </div>

        {/* AI Draft Generator Strip */}
        <div className="mt-6 flex flex-col gap-3 border-t border-[#2E3632] pt-5 sm:flex-row sm:items-center">
          <select
            value={sourceInvId}
            onChange={(e) => setSourceInvId(e.target.value)}
            aria-label="Select investigation for recommendation draft"
            className="h-10 flex-1 rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
          >
            {investigations.length === 0 ? (
              <option value="">No investigation records available</option>
            ) : (
              investigations.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} · {r.location.label} {r.isDemoData ? '(DEMO DATA)' : ''}
                </option>
              ))
            )}
          </select>
          <button
            type="button"
            disabled={generating || investigations.length === 0}
            onClick={handleGenerate}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#FFB547] px-5 text-xs font-semibold text-[#171B1A] hover:bg-[#FFC469] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Drafting...</span>
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                <span>Draft from Evidence</span>
              </>
            )}
          </button>
        </div>
        {genError && (
          <div className="mt-3 flex items-center gap-2 text-xs text-[#F06464]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{genError}</span>
          </div>
        )}
      </section>

      {/* Manual proposal form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateManual}
          className="rounded-xl border border-[#313935] bg-[#202522] p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
            Add Manual Safety Intervention
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-[#929A94]">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as InterventionRecommendation['category'])}
                className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#929A94]">Implementation priority</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as InterventionRecommendation['priority'])}
                className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED]"
              >
                <option value="Immediate">Immediate</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Long-term">Long-term</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#929A94]">Location</label>
              <input
                type="text"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                placeholder="Intersection or corridor name"
                className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#929A94]">Identified problem *</label>
              <input
                required
                type="text"
                value={newProblem}
                onChange={(e) => setNewProblem(e.target.value)}
                placeholder="Describe the observed road-safety issue"
                className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#929A94]">Supporting evidence</label>
              <input
                type="text"
                value={newEvidence}
                onChange={(e) => setNewEvidence(e.target.value)}
                placeholder="Cite Investigation ID or field observation"
                className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#929A94]">Proposed intervention *</label>
              <textarea
                required
                rows={2}
                value={newProposal}
                onChange={(e) => setNewProposal(e.target.value)}
                placeholder="Concrete physical or operational countermeasure"
                className="mt-1 w-full rounded-lg border border-[#313935] bg-[#171B1A] p-3 text-xs text-[#F4F3ED]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#929A94]">Expected benefit</label>
              <input
                type="text"
                value={newBenefit}
                onChange={(e) => setNewBenefit(e.target.value)}
                placeholder="Expected safety or sightline improvement"
                className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-[#3A433E] px-4 py-2 text-xs text-[#F4F3ED] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#FFB547] px-4 py-2 text-xs font-semibold text-[#171B1A] cursor-pointer"
            >
              Save Intervention
            </button>
          </div>
        </form>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
            categoryFilter === 'all'
              ? 'border-[#FFB547] bg-[#FFB547]/15 text-[#FFB547]'
              : 'border-[#313935] bg-[#202522] text-[#B4BCB7] hover:text-[#F4F3ED]'
          }`}
        >
          All Categories ({interventions.length})
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
              categoryFilter === cat
                ? 'border-[#FFB547] bg-[#FFB547]/15 text-[#FFB547]'
                : 'border-[#313935] bg-[#202522] text-[#B4BCB7] hover:text-[#F4F3ED]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Recommendations Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#3A433E] bg-[#202522] p-12 text-center text-xs text-[#929A94]">
          No interventions listed for this category. Draft from an investigation record or add a manual proposal.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-[#313935] bg-[#202522] p-6"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#929A94]">
                    <span className="font-mono text-[#FFB547]">{item.id}</span>
                    <span aria-hidden="true"> · </span>
                    {item.category}
                    {item.isDemoData && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>DEMO DATA</span>
                      </>
                    )}
                  </span>
                  <span className={`font-medium ${PRIORITY_COLORS[item.priority]}`}>
                    {item.priority} Priority
                  </span>
                </div>

                <h3 className="font-display text-base font-semibold leading-snug text-[#F4F3ED]">
                  {item.identifiedProblem}
                </h3>
                <p className="text-xs text-[#929A94]">{item.locationLabel}</p>

                <div className="space-y-2.5 border-t border-[#2E3632] pt-3 text-xs leading-relaxed">
                  <div>
                    <span className="font-medium text-[#C6F36B]">Supporting evidence:</span>{' '}
                    <span className="text-[#B4BCB7]">{item.supportingEvidence}</span>
                  </div>
                  <div>
                    <span className="font-medium text-[#F4F3ED]">Proposed intervention:</span>{' '}
                    <span className="text-[#C8D0CB]">{item.proposedIntervention}</span>
                  </div>
                  <div>
                    <span className="font-medium text-[#FFB547]">Expected benefit:</span>{' '}
                    <span className="text-[#B4BCB7]">{item.expectedBenefit}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#2E3632] pt-4 text-xs">
                <span className="text-[11px] text-[#929A94]">
                  AI-assisted · Requires human review
                </span>
                <select
                  aria-label={`Status for ${item.id}`}
                  value={item.status}
                  onChange={(e) =>
                    onUpdateStatus(
                      item.id,
                      e.target.value as InterventionRecommendation['status']
                    )
                  }
                  className="h-8 rounded-md border border-[#313935] bg-[#171B1A] px-2.5 text-xs text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
                >
                  <option value="Proposed">Proposed</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Scheduled">Scheduled</option>
                </select>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
