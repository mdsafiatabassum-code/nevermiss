import { useMemo, useState } from 'react';
import { Search, Upload } from 'lucide-react';
import type { InvestigationRecord, NavPage, RiskSeverity } from '../types/domain';
import { formatShortDate } from '../utils/analytics';
import { SeverityText } from '../components/SeverityText';

interface InvestigationHistoryProps {
  investigations: InvestigationRecord[];
  onOpenInvestigation: (record: InvestigationRecord) => void;
  onNavigate: (page: NavPage) => void;
}

export function InvestigationHistory({
  investigations,
  onOpenInvestigation,
  onNavigate,
}: InvestigationHistoryProps) {
  const [query, setQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | RiskSeverity>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return investigations.filter((r) => {
      if (severityFilter !== 'all' && r.overallSeverity !== severityFilter) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.filename.toLowerCase().includes(q) ||
        r.location.label.toLowerCase().includes(q) ||
        r.riskSummary.toLowerCase().includes(q)
      );
    });
  }, [investigations, query, severityFilter]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs text-[#929A94]">Searchable Case Registry</p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-[#F4F3ED]">
              Investigation History
            </h1>
            <p className="mt-1 text-sm text-[#B4BCB7]">
              Reopen previous reports, inspect extracted frames, or compare processing statuses across records.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('video-investigator')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FFB547] px-4 py-2.5 text-xs font-semibold text-[#171B1A] hover:bg-[#FFC469] cursor-pointer whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Investigation</span>
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-[#2E3632] pt-5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F8882]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Investigation ID, filename, or location..."
              aria-label="Search investigation history"
              className="h-10 w-full rounded-lg border border-[#313935] bg-[#171B1A] pl-9 pr-3 text-xs text-[#F4F3ED] placeholder-[#7F8882] focus:border-[#FFB547] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-[#2E3632] bg-[#171B1A] p-1">
            {(['all', 'High', 'Medium', 'Low'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  severityFilter === sev
                    ? 'bg-[#252B28] text-[#FFB547]'
                    : 'text-[#929A94] hover:text-[#F4F3ED]'
                }`}
              >
                {sev === 'all' ? 'All' : sev}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-[#313935] bg-[#202522]">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display text-base font-semibold text-[#F4F3ED]">
              No investigations found
            </p>
            <p className="mt-1.5 text-xs text-[#929A94]">
              {investigations.length === 0
                ? 'Upload your first traffic video in Video Investigator to build your case registry.'
                : 'Adjust your search query or severity filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#2E3632] bg-[#1C211F] text-[#929A94]">
                  <th className="px-5 py-3.5 font-medium">Investigation ID</th>
                  <th className="px-4 py-3.5 font-medium">Filename</th>
                  <th className="px-4 py-3.5 font-medium">Location</th>
                  <th className="px-4 py-3.5 font-medium">Date</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                  <th className="px-4 py-3.5 font-medium text-right">Users</th>
                  <th className="px-4 py-3.5 font-medium text-right">Conflicts</th>
                  <th className="px-5 py-3.5 font-medium">Risk Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B332F]">
                {filtered.map((rec) => (
                  <tr
                    key={rec.id}
                    onClick={() => onOpenInvestigation(rec)}
                    className="cursor-pointer transition-colors hover:bg-[#252B28]"
                  >
                    <td className="px-5 py-4 font-mono text-[#FFB547] tabular-nums whitespace-nowrap">
                      {rec.id}
                      <div className="mt-0.5 font-sans text-[10px] text-[#7F8882]">
                        {rec.isDemoData ? 'DEMO DATA' : 'Uploaded'}
                      </div>
                    </td>
                    <td className="px-4 py-4 font-mono text-[#C8D0CB] max-w-[200px] truncate">
                      {rec.filename}
                    </td>
                    <td className="px-4 py-4 text-[#F4F3ED] max-w-[220px]">
                      <div className="truncate">{rec.location.label}</div>
                      {rec.location.isUnspecified && (
                        <div className="mt-0.5 text-[10px] text-[#FFB547]">GPS unspecified</div>
                      )}
                    </td>
                    <td className="px-4 py-4 text-[#B4BCB7] tabular-nums whitespace-nowrap">
                      {formatShortDate(rec.investigationDate)}
                    </td>
                    <td className="px-4 py-4 text-[#B4BCB7] whitespace-nowrap">
                      {rec.processingStatus}
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-[#F4F3ED] tabular-nums">
                      {rec.detectedRoadUsersTotal}
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-[#FFB547] tabular-nums">
                      {rec.conflictEvents.length}
                    </td>
                    <td className="px-5 py-4 max-w-[280px]">
                      <SeverityText severity={rec.overallSeverity} />
                      <p className="mt-1 truncate text-[11px] text-[#929A94]">{rec.riskSummary}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
