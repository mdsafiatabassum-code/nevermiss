import { AlertTriangle, ShieldAlert, CheckCircle2 } from 'lucide-react';
import type { RiskSeverity } from '../types/domain';

interface SeverityTextProps {
  severity: RiskSeverity;
  className?: string;
}

export function SeverityText({ severity, className = '' }: SeverityTextProps) {
  if (severity === 'High') {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-medium text-[#F06464] whitespace-nowrap shrink-0 ${className}`}>
        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
        <span>High Risk</span>
      </span>
    );
  }
  if (severity === 'Medium') {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-medium text-[#FFB547] whitespace-nowrap shrink-0 ${className}`}>
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Medium Risk</span>
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium text-[#C6F36B] whitespace-nowrap shrink-0 ${className}`}>
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Low Risk</span>
    </span>
  );
}

export function BrandMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="6" fill="#252B28" stroke="#3B4540" />
      <path d="M9 26L13.5 6" stroke="#F4F3ED" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M23 26L18.5 6" stroke="#F4F3ED" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M16 9V12.5" stroke="#FFB547" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 16.5V20" stroke="#FFB547" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 24V26" stroke="#C6F36B" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
