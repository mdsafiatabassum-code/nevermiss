import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Info, MapPin, Upload } from 'lucide-react';
import type { ActivityItem, InvestigationRecord, NavPage } from '../types/domain';
import { computeDashboardMetrics, formatShortDate } from '../utils/analytics';
import { SeverityText } from '../components/SeverityText';

interface CommandCentreProps {
  investigations: InvestigationRecord[];
  activities: ActivityItem[];
  showDemoData: boolean;
  onNavigate: (page: NavPage) => void;
  onOpenInvestigation: (record: InvestigationRecord) => void;
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#171B1A',
  border: '1px solid #313935',
  borderRadius: '8px',
  color: '#F4F3ED',
  fontSize: '12px',
};

export function CommandCentre({
  investigations,
  activities,
  showDemoData,
  onNavigate,
  onOpenInvestigation,
}: CommandCentreProps) {
  const metrics = useMemo(() => computeDashboardMetrics(investigations), [investigations]);
  const hasDemoRecords = investigations.some((r) => r.isDemoData);

  return (
    <div className="space-y-8">
      {/* Road Safety Intelligence Overview */}
      <section className="overflow-hidden rounded-xl border border-[#313935] bg-[#202522]">
        <div className="p-6 sm:p-7">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#929A94]">
                <span>Command Centre</span>
                <span aria-hidden="true">·</span>
                <span>Proactive Conflict Screening</span>
                {hasDemoRecords && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#FFB547]">Includes DEMO DATA</span>
                  </>
                )}
              </div>
              <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F4F3ED] sm:text-3xl text-balance">
                Road Safety Intelligence Overview
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#B4BCB7]">
                NEVERMISS surfaces potentially dangerous interactions involving pedestrians, two-wheelers, and other road users before collisions occur. Every indicator below is calculated strictly from active investigation records in your workspace—no invented real-world statistics or unverified crash claims.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('video-investigator')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#FFB547] px-4 py-2.5 text-sm font-semibold text-[#171B1A] transition-colors hover:bg-[#FFC469] cursor-pointer whitespace-nowrap"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Analyze Footage</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('risk-map')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#3A433E] bg-[#252B28] px-4 py-2.5 text-sm font-medium text-[#F4F3ED] transition-colors hover:bg-[#2D3531] cursor-pointer whitespace-nowrap"
              >
                <MapPin className="h-4 w-4 text-[#C6F36B]" aria-hidden="true" />
                <span>Risk Map</span>
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-4 border-t border-[#2E3632] pt-5 text-xs leading-relaxed text-[#929A94] sm:grid-cols-3">
            <div>
              <span className="font-medium text-[#F4F3ED]">Potential near-miss events</span>
              <p className="mt-1">
                Interactions where trajectory alignment, crossing entry, or lateral clearance suggested elevated conflict risk—not confirmed collisions.
              </p>
            </div>
            <div>
              <span className="font-medium text-[#F4F3ED]">High-risk interactions</span>
              <p className="mt-1">
                Events involving vulnerable road users (pedestrians, bicycles, two-wheelers) paired with tight clearance or abrupt evasive cues.
              </p>
            </div>
            <div>
              <span className="font-medium text-[#F4F3ED]">Data transparency</span>
              <p className="mt-1">
                {showDemoData && hasDemoRecords
                  ? 'Walkthrough records are explicitly marked DEMO DATA. Toggle them off in Settings for a clean workspace.'
                  : 'Displaying only uploaded investigation records from your current browser session.'}
              </p>
            </div>
          </div>
        </div>
        <div className="h-[3px] w-full road-marking-pattern opacity-70" aria-hidden="true" />
      </section>

      {/* Primary KPI Row */}
      <section aria-label="Key safety indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-xl border border-[#313935] bg-[#202522] p-5">
          <p className="text-xs text-[#929A94]">Videos analysed</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#F4F3ED] tabular-nums">
            {metrics.totalVideos}
          </p>
          <p className="mt-1.5 text-[11px] text-[#7F8882]">
            {hasDemoRecords ? 'Includes DEMO DATA' : 'Uploaded in session'}
          </p>
        </div>

        <div className="rounded-xl border border-[#313935] bg-[#202522] p-5">
          <p className="text-xs text-[#929A94]">Potential near-misses</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#FFB547] tabular-nums">
            {metrics.totalConflicts}
          </p>
          <p className="mt-1.5 text-[11px] text-[#7F8882]">Flagged conflict events</p>
        </div>

        <div className="rounded-xl border border-[#313935] bg-[#202522] p-5">
          <p className="text-xs text-[#929A94]">High-risk interactions</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#F06464] tabular-nums">
            {metrics.highRiskCount}
          </p>
          <p className="mt-1.5 text-[11px] text-[#7F8882]">Priority human review</p>
        </div>

        <div className="rounded-xl border border-[#313935] bg-[#202522] p-5">
          <p className="text-xs text-[#929A94]">Locations investigated</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#C6F36B] tabular-nums">
            {metrics.locationsUnderInvestigation}
          </p>
          <p className="mt-1.5 text-[11px] text-[#7F8882]">Named sites (excl. unspecified)</p>
        </div>

        <div className="rounded-xl border border-[#313935] bg-[#202522] p-5 sm:col-span-2 xl:col-span-1">
          <p className="text-xs text-[#929A94]">Most common interaction</p>
          <p className="mt-2 font-display text-lg font-semibold leading-snug text-[#F4F3ED]">
            {metrics.topCategory}
          </p>
          <p className="mt-1.5 text-[11px] text-[#7F8882]">
            {metrics.interactionCategories[0]?.count || 0} recorded events
          </p>
        </div>
      </section>

      {investigations.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#3A433E] bg-[#202522] px-6 py-16 text-center">
          <Info className="h-8 w-8 text-[#929A94]" aria-hidden="true" />
          <h2 className="mt-4 font-display text-lg font-semibold text-[#F4F3ED]">
            No investigations recorded yet
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#929A94]">
            Upload traffic footage in Video Investigator to run validation, extract real frames, and populate your road-safety command centre—or re-enable DEMO DATA in Settings.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('video-investigator')}
              className="rounded-lg bg-[#FFB547] px-4 py-2 text-sm font-semibold text-[#171B1A] hover:bg-[#FFC469] cursor-pointer"
            >
              Open Video Investigator
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="rounded-lg border border-[#3A433E] px-4 py-2 text-sm font-medium text-[#F4F3ED] hover:bg-[#252B28] cursor-pointer"
            >
              Open Settings
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Charts Row */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Risk Trend Chart */}
            <div className="rounded-xl border border-[#313935] bg-[#202522] p-6 lg:col-span-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
                    Weekly Risk Trend
                  </h2>
                  <p className="mt-0.5 text-xs text-[#929A94]">
                    Potential conflict events grouped by investigation date {hasDemoRecords ? '· DEMO DATA' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-[#929A94]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-[#F06464]" /> High
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-[#FFB547]" /> Medium
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-[#C6F36B]" /> Low
                  </span>
                </div>
              </div>
              <div className="mt-5 h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={metrics.trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="nmHighGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F06464" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#F06464" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="nmMedGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FFB547" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#FFB547" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2E3632" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#929A94', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: '#929A94', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Area type="monotone" dataKey="high" name="High Risk" stroke="#F06464" strokeWidth={2} fill="url(#nmHighGrad)" />
                    <Area type="monotone" dataKey="medium" name="Medium Risk" stroke="#FFB547" strokeWidth={2} fill="url(#nmMedGrad)" />
                    <Area type="monotone" dataKey="low" name="Low Risk" stroke="#C6F36B" strokeWidth={2} fillOpacity={0.08} fill="#C6F36B" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Severity Distribution */}
            <div className="flex flex-col rounded-xl border border-[#313935] bg-[#202522] p-6 lg:col-span-5">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
                  Risk Severity Distribution
                </h2>
                <p className="mt-0.5 text-xs text-[#929A94]">
                  Breakdown of all recorded conflict events
                </p>
              </div>
              <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-4 sm:flex-row">
                <div className="h-[200px] w-[200px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={metrics.severityData.filter((d) => d.value > 0)}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={56}
                        outerRadius={82}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {metrics.severityData
                          .filter((d) => d.value > 0)
                          .map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                      </Pie>
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full space-y-3 sm:w-auto">
                  {metrics.severityData.map((s) => {
                    const pct = metrics.totalConflicts > 0 ? Math.round((s.value / metrics.totalConflicts) * 100) : 0;
                    return (
                      <div key={s.name} className="flex items-center justify-between gap-6 border-b border-[#2E3632] pb-2 last:border-0">
                        <div className="flex items-center gap-2">
                          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
                          <span className="text-xs text-[#F4F3ED]">{s.name}</span>
                        </div>
                        <span className="font-mono text-xs text-[#B4BCB7] tabular-nums">
                          {s.value} ({pct}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Interaction Categories & Top Risk Locations */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-[#313935] bg-[#202522] p-6 lg:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
                    Interaction Category Breakdown
                  </h2>
                  <p className="mt-0.5 text-xs text-[#929A94]">
                    Road-user pairings observed in conflict records
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('risk-intelligence')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#FFB547] hover:underline cursor-pointer whitespace-nowrap"
                >
                  <span>Deep Dive</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-5 h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={metrics.interactionCategories}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#2E3632" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fill: '#929A94', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="category"
                      width={150}
                      tick={{ fill: '#C8D0CB', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Events" fill="#FFB547" radius={[0, 4, 4, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-[#313935] bg-[#202522] p-6 lg:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
                    Top Risk Locations
                  </h2>
                  <p className="mt-0.5 text-xs text-[#929A94]">
                    Ranked by high-risk conflict frequency
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('risk-map')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#FFB547] hover:underline cursor-pointer whitespace-nowrap"
                >
                  <span>Open Map</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-4 divide-y divide-[#2E3632]">
                {metrics.topLocations.slice(0, 5).map((loc) => (
                  <div key={loc.label} className="flex items-center justify-between gap-4 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#F4F3ED]">{loc.label}</p>
                      <p className="mt-0.5 text-xs text-[#929A94] tabular-nums">
                        {loc.investigations} video{loc.investigations !== 1 ? 's' : ''}
                        <span aria-hidden="true"> · </span>
                        {loc.conflicts} conflict{loc.conflicts !== 1 ? 's' : ''}
                        {loc.isUnspecified && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="text-[#FFB547]">GPS missing</span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`font-mono text-sm font-semibold tabular-nums ${loc.highRisk > 0 ? 'text-[#F06464]' : 'text-[#C6F36B]'}`}>
                        {loc.highRisk} high
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Recent Investigations & Recent Activity */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-[#313935] bg-[#202522] p-6 lg:col-span-8">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
                  Recent Investigations
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('investigation-history')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#FFB547] hover:underline cursor-pointer whitespace-nowrap"
                >
                  <span>View All</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#2E3632] text-[#929A94]">
                      <th className="pb-2.5 pr-4 font-medium">ID</th>
                      <th className="pb-2.5 pr-4 font-medium">Location</th>
                      <th className="pb-2.5 pr-4 font-medium">Date</th>
                      <th className="pb-2.5 pr-4 font-medium text-right">Events</th>
                      <th className="pb-2.5 font-medium">Assessment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B332F]">
                    {investigations.slice(0, 5).map((rec) => (
                      <tr
                        key={rec.id}
                        onClick={() => onOpenInvestigation(rec)}
                        className="cursor-pointer transition-colors hover:bg-[#252B28]"
                      >
                        <td className="py-3 pr-4 font-mono text-[#FFB547] tabular-nums whitespace-nowrap">
                          {rec.id}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-medium text-[#F4F3ED] truncate max-w-[260px]">
                            {rec.location.label}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#7F8882]">
                            {rec.isDemoData ? 'DEMO DATA' : 'Uploaded footage'}
                            <span aria-hidden="true"> · </span>
                            {rec.detectedRoadUsersTotal} users observed
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-[#B4BCB7] tabular-nums whitespace-nowrap">
                          {formatShortDate(rec.investigationDate)}
                        </td>
                        <td className="py-3 pr-4 text-right font-mono text-[#F4F3ED] tabular-nums">
                          {rec.conflictEvents.length}
                        </td>
                        <td className="py-3">
                          <SeverityText severity={rec.overallSeverity} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-[#313935] bg-[#202522] p-6 lg:col-span-4">
              <h2 className="font-display text-base font-semibold text-[#F4F3ED]">
                Recent System Activity
              </h2>
              <div className="mt-4 divide-y divide-[#2E3632]">
                {activities.slice(0, 6).map((act) => (
                  <div key={act.id} className="py-3">
                    <p className="text-xs font-medium text-[#F4F3ED]">{act.action}</p>
                    <p className="mt-0.5 text-[11px] text-[#929A94]">{act.target}</p>
                    <p className="mt-1 font-mono text-[10px] text-[#707873] tabular-nums">
                      {formatShortDate(act.timestamp)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
