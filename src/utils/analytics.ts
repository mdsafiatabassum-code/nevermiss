import type { InvestigationRecord, RiskSeverity, RoadUserType } from '../types/domain';

export function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return 'Unknown';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds === undefined || Number.isNaN(seconds)) return '—';
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${rem.toString().padStart(2, '0')}s` : `${rem}s`;
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function computeDashboardMetrics(records: InvestigationRecord[]) {
  const totalVideos = records.length;
  const allConflicts = records.flatMap((r) =>
    r.conflictEvents.map((ev) => ({
      ...ev,
      investigationId: r.id,
      locationLabel: r.location.label,
      date: r.investigationDate,
      isDemoData: r.isDemoData,
    }))
  );
  const totalConflicts = allConflicts.length;
  const highRiskCount = allConflicts.filter((c) => c.severity === 'High').length;

  const uniqueLocations = new Set(
    records
      .filter((r) => !r.location.isUnspecified && r.location.label.trim().length > 0)
      .map((r) => r.location.label)
  );

  // Category counts
  const categoryMap = new Map<string, number>();
  allConflicts.forEach((c) => {
    categoryMap.set(c.interactionCategory, (categoryMap.get(c.interactionCategory) || 0) + 1);
  });
  const interactionCategories = Array.from(categoryMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  // Severity distribution
  const severityCounts: Record<RiskSeverity, number> = { High: 0, Medium: 0, Low: 0 };
  allConflicts.forEach((c) => {
    severityCounts[c.severity] = (severityCounts[c.severity] || 0) + 1;
  });
  const severityData = [
    { name: 'High', value: severityCounts.High, color: '#F06464' },
    { name: 'Medium', value: severityCounts.Medium, color: '#FFB547' },
    { name: 'Low', value: severityCounts.Low, color: '#C6F36B' },
  ];

  // Road user type totals
  const roadUserMap = new Map<RoadUserType, number>();
  records.forEach((r) => {
    r.detectedByType.forEach((d) => {
      roadUserMap.set(d.type, (roadUserMap.get(d.type) || 0) + d.count);
    });
  });
  const roadUserBreakdown = Array.from(roadUserMap.entries())
    .map(([type, count]) => ({
      type: type.charAt(0).toUpperCase() + type.slice(1),
      count,
    }))
    .sort((a, b) => b.count - a.count);

  // Daily trend derived strictly from investigation dates in active dataset
  const dateMap = new Map<string, { date: string; high: number; medium: number; low: number; total: number }>();
  records.forEach((r) => {
    const key = r.investigationDate;
    const existing = dateMap.get(key) || { date: key, high: 0, medium: 0, low: 0, total: 0 };
    r.conflictEvents.forEach((c) => {
      existing.total += 1;
      if (c.severity === 'High') existing.high += 1;
      else if (c.severity === 'Medium') existing.medium += 1;
      else existing.low += 1;
    });
    dateMap.set(key, existing);
  });
  const trendData = Array.from(dateMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((item) => ({
      ...item,
      label: formatShortDate(item.date).replace(/, \d{4}$/, ''),
    }));

  // Location summary
  const locMap = new Map<
    string,
    {
      label: string;
      investigations: number;
      conflicts: number;
      highRisk: number;
      isUnspecified: boolean;
      isDemoData: boolean;
    }
  >();
  records.forEach((r) => {
    const key = r.location.isUnspecified ? 'Unspecified location' : r.location.label;
    const curr = locMap.get(key) || {
      label: key,
      investigations: 0,
      conflicts: 0,
      highRisk: 0,
      isUnspecified: r.location.isUnspecified,
      isDemoData: r.isDemoData,
    };
    curr.investigations += 1;
    curr.conflicts += r.conflictEvents.length;
    curr.highRisk += r.conflictEvents.filter((c) => c.severity === 'High').length;
    locMap.set(key, curr);
  });
  const topLocations = Array.from(locMap.values()).sort(
    (a, b) => b.highRisk - a.highRisk || b.conflicts - a.conflicts
  );

  return {
    totalVideos,
    totalConflicts,
    highRiskCount,
    locationsUnderInvestigation: uniqueLocations.size,
    topCategory: interactionCategories[0]?.category || 'None recorded',
    interactionCategories,
    severityData,
    roadUserBreakdown,
    trendData,
    topLocations,
    allConflicts,
  };
}

export function buildInvestigationContextString(records: InvestigationRecord[]): string {
  if (records.length === 0) {
    return 'No investigation records are currently present in this workspace.';
  }
  return records
    .slice(0, 12)
    .map((r) => {
      const tag = r.isDemoData ? '[DEMO DATA]' : '[USER UPLOAD]';
      const users = r.detectedByType.map((u) => `${u.type}:${u.count}`).join(', ') || 'none';
      const conflicts =
        r.conflictEvents.length > 0
          ? r.conflictEvents
              .map(
                (c) =>
                  `  - ${c.id} (${c.severity}, ${c.interactionCategory}, t=${c.timestampSec}s, TTC=${c.estimatedTtcSec !== null ? `${c.estimatedTtcSec}s` : 'unavailable'}): Observed="${c.observedEvidence}" | Interpretation="${c.modelInterpretation}" | Uncertainty="${c.uncertaintyNote}"`
              )
              .join('\n')
          : '  - No conflict interactions flagged.';
      return `${tag} ID: ${r.id} | File: ${r.filename} | Date: ${r.investigationDate} | Location: ${r.location.label} | GPS: ${r.location.latitude !== null ? `${r.location.latitude},${r.location.longitude}` : 'Unspecified'} | Overall Severity: ${r.overallSeverity} | Users: ${users} | Summary: ${r.riskSummary}\nConflicts:\n${conflicts}`;
    })
    .join('\n\n');
}
