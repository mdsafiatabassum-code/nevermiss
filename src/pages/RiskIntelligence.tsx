import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RotateCcw } from 'lucide-react';
import type { InvestigationRecord, RiskSeverity, RoadUserType } from '../types/domain';
import { computeDashboardMetrics, formatShortDate } from '../utils/analytics';
import { SeverityText } from '../components/SeverityText';

interface RiskIntelligenceProps {
  investigations: InvestigationRecord[];
  onOpenInvestigation: (record: InvestigationRecord) => void;
}

const TOOLTIP_STYLE = {
  backgroundColor: '#171B1A',
  border: '1px solid #313935',
  borderRadius: '8px',
  color: '#F4F3ED',
  fontSize: '12px',
};

export function RiskIntelligence({
  investigations,
  onOpenInvestigation,
}: RiskIntelligenceProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | RiskSeverity>('all');
  const [userTypeFilter, setUserTypeFilter] = useState<'all' | RoadUserType>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [selectedLocationKey, setSelectedLocationKey] = useState<string | null>(null);

  const locationOptions = useMemo(() => {
    const set = new Set<string>();
    investigations.forEach((r) => set.add(r.location.label));
    return Array.from(set).sort();
  }, [investigations]);

  const filteredRecords = useMemo(() => {
    return investigations.filter((r) => {
      if (locationFilter !== 'all' && r.location.label !== locationFilter) return false;
      if (dateFrom && r.investigationDate < dateFrom) return false;
      if (severityFilter !== 'all') {
        const hasMatch = r.conflictEvents.some((e) => e.severity === severityFilter);
        if (!hasMatch && r.overallSeverity !== severityFilter) return false;
      }
      if (userTypeFilter !== 'all') {
        const hasUser =
          r.detectedByType.some((u) => u.type === userTypeFilter) ||
          r.conflictEvents.some((e) => e.involvedUsers.includes(userTypeFilter));
        if (!hasUser) return false;
      }
      return true;
    });
  }, [investigations, severityFilter, userTypeFilter, locationFilter, dateFrom]);

  const metrics = useMemo(() => computeDashboardMetrics(filteredRecords), [filteredRecords]);

  const filteredConflicts = useMemo(() => {
    return metrics.allConflicts.filter((c) => {
      if (severityFilter !== 'all' && c.severity !== severityFilter) return false;
      if (userTypeFilter !== 'all' && !c.involvedUsers.includes(userTypeFilter)) return false;
      return true;
    });
  }, [metrics.allConflicts, severityFilter, userTypeFilter]);

  const activeLocationLabel =
    selectedLocationKey && metrics.topLocations.some((l) => l.label === selectedLocationKey)
      ? selectedLocationKey
      : metrics.topLocations[0]?.label || null;

  const flaggedEvidenceRecords = useMemo(() => {
    if (!activeLocationLabel) return [];
    return filteredRecords.filter((r) => r.location.label === activeLocationLabel);
  }, [filteredRecords, activeLocationLabel]);

  const resetFilters = () => {
    setSeverityFilter('all');
    setUserTypeFilter('all');
    setLocationFilter('all');
    setDateFrom('');
    setSelectedLocationKey(null);
  };

  const hasFilters =
    severityFilter !== 'all' ||
    userTypeFilter !== 'all' ||
    locationFilter !== 'all' ||
    Boolean(dateFrom);

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs text-[#929A94]">Recurring Pattern Analysis</p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-[#F4F3ED]">
              Risk Intelligence
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#B4BCB7]">
              Inspect recurring road-user conflict combinations, temporal distributions, and site evidence. Observed visual facts are always separated from model-generated interpretations.
            </p>
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A433E] bg-[#252B28] px-3.5 py-2 text-xs font-medium text-[#F4F3ED] hover:bg-[#2E3632] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Filter toolbar */}
        <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[#2E3632] pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="ri-date" className="block text-[11px] font-medium text-[#929A94]">
              From date
            </label>
            <input
              id="ri-date"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="ri-user" className="block text-[11px] font-medium text-[#929A94]">
              Road-user type
            </label>
            <select
              id="ri-user"
              value={userTypeFilter}
              onChange={(e) => setUserTypeFilter(e.target.value as 'all' | RoadUserType)}
              className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
            >
              <option value="all">All road users</option>
              <option value="pedestrian">Pedestrians</option>
              <option value="motorcycle">Motorcycles / Two-wheelers</option>
              <option value="bicycle">Bicycles</option>
              <option value="car">Cars</option>
              <option value="bus">Buses</option>
              <option value="truck">Trucks</option>
            </select>
          </div>

          <div>
            <label htmlFor="ri-severity" className="block text-[11px] font-medium text-[#929A94]">
              Severity
            </label>
            <select
              id="ri-severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'all' | RiskSeverity)}
              className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
            >
              <option value="all">All severities</option>
              <option value="High">High Risk</option>
              <option value="Medium">Medium Risk</option>
              <option value="Low">Low Risk</option>
            </select>
          </div>

          <div>
            <label htmlFor="ri-location" className="block text-[11px] font-medium text-[#929A94]">
              Location
            </label>
            <select
              id="ri-location"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[#313935] bg-[#171B1A] px-3 text-xs text-[#F4F3ED] focus:border-[#FFB547] focus:outline-none"
            >
              <option value="all">All locations</option>
              {locationOptions.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {filteredRecords.length === 0 ? (
        <section className="rounded-xl border border-dashed border-[#3A433E] bg-[#202522] p-12 text-center">
          <p className="font-display text-base font-semibold text-[#F4F3ED]">
            No records match your current filters
          </p>
          <p className="mt-1.5 text-xs text-[#929A94]">
            Try broadening the severity, road-user type, or date range.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-lg bg-[#FFB547] px-4 py-2 text-xs font-semibold text-[#171B1A] cursor-pointer"
          >
            Clear Filters
          </button>
        </section>
      ) : (
        <>
          {/* Summary counts */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#313935] bg-[#202522] p-5">
              <p className="text-xs text-[#929A94]">Matching investigations</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-[#F4F3ED] tabular-nums">
                {filteredRecords.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#313935] bg-[#202522] p-5">
              <p className="text-xs text-[#929A94]">Matching conflict events</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-[#FFB547] tabular-nums">
                {filteredConflicts.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#313935] bg-[#202522] p-5">
              <p className="text-xs text-[#929A94]">Repeated patterns noted</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-[#F06464] tabular-nums">
                {filteredConflicts.filter((c) => c.repeatedPattern).length}
              </p>
            </div>
          </div>

          {/* Analytics Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
              <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
                Road-User Observation Volume
              </h2>
              <p className="mt-0.5 text-xs text-[#929A94]">
                Aggregated counts across filtered investigations
              </p>
              <div className="mt-5 h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.roadUserBreakdown} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2E3632" vertical={false} />
                    <XAxis dataKey="type" tick={{ fill: '#C8D0CB', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: '#929A94', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Observed count" fill="#C6F36B" radius={[4, 4, 0, 0]} barSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
              <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
                Interaction Frequency by Pairing
              </h2>
              <p className="mt-0.5 text-xs text-[#929A94]">
                Conflict categories ranked by recorded occurrence
              </p>
              <div className="mt-5 h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.interactionCategories} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2E3632" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fill: '#929A94', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="category" width={150} tick={{ fill: '#C8D0CB', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Events" fill="#FFB547" radius={[0, 4, 4, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Evidence Panel: Why is this location being flagged? */}
          <section className="rounded-xl border border-[#313935] bg-[#202522] p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F4F3ED]">
                  Why is this location being flagged?
                </h2>
                <p className="mt-1 text-xs text-[#929A94]">
                  Select an investigated site below to audit supporting evidence separately from model-generated interpretations.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {metrics.topLocations.map((loc) => {
                  const active = loc.label === activeLocationLabel;
                  return (
                    <button
                      key={loc.label}
                      type="button"
                      onClick={() => setSelectedLocationKey(loc.label)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#FFB547] bg-[#FFB547]/15 text-[#FFB547]'
                          : 'border-[#313935] bg-[#171B1A] text-[#B4BCB7] hover:text-[#F4F3ED]'
                      }`}
                    >
                      {loc.label.length > 34 ? `${loc.label.slice(0, 34)}…` : loc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeLocationLabel && (
              <div className="mt-6 space-y-4">
                {flaggedEvidenceRecords.map((rec) => (
                  <div key={rec.id} className="rounded-lg border border-[#2E3632] bg-[#171B1A] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#252B28] pb-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono text-[#FFB547] tabular-nums">{rec.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#F4F3ED]">{formatShortDate(rec.investigationDate)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#929A94]">
                          {rec.isDemoData ? 'DEMO DATA' : 'Uploaded footage'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenInvestigation(rec)}
                        className="text-xs font-medium text-[#FFB547] hover:underline cursor-pointer"
                      >
                        Open Report
                      </button>
                    </div>

                    {rec.conflictEvents.length === 0 ? (
                      <p className="mt-3 text-xs text-[#929A94]">
                        No elevated conflict events were recorded for this file.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-4">
                        {rec.conflictEvents.map((ev) => (
                          <div key={ev.id} className="grid grid-cols-1 gap-4 border-b border-[#252B28] pb-4 last:border-0 last:pb-0 md:grid-cols-12">
                            <div className="md:col-span-3 space-y-1">
                              <SeverityText severity={ev.severity} />
                              <p className="text-xs font-medium text-[#F4F3ED]">
                                {ev.interactionCategory}
                              </p>
                              <p className="font-mono text-[11px] text-[#929A94] tabular-nums">
                                {ev.id} · t={ev.timestampSec.toFixed(1)}s
                              </p>
                            </div>
                            <div className="md:col-span-4">
                              <p className="text-[11px] font-medium text-[#C6F36B]">
                                Observed Evidence
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-[#C8D0CB]">
                                {ev.observedEvidence}
                              </p>
                            </div>
                            <div className="md:col-span-5">
                              <p className="text-[11px] font-medium text-[#FFB547]">
                                Model-Generated Interpretation
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-[#B4BCB7]">
                                {ev.modelInterpretation}
                              </p>
                              <p className="mt-1.5 text-[11px] text-[#7F8882]">
                                Uncertainty: {ev.uncertaintyNote}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
