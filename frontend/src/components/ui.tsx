import { useEffect, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, ImageOff, Loader2, RefreshCw, X } from 'lucide-react';
import { api } from '../lib/api';
import { DISTRICT_DETAILS, type DistrictInfo, formatStatusLabel, priorityBadgeClasses, statusBadgeClasses } from '../lib/domain';

export function BrandLogo({ dark = false, subtitle }: { dark?: boolean; subtitle?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200/80">
        <img src="/logo.webp" alt="NeatCity logo" className="h-full w-full object-cover" />
      </span>
      <span className="flex flex-col leading-none">
        <span className={`font-display text-lg font-extrabold tracking-tight ${dark ? 'text-white' : 'text-navy-900'}`}>
          Neat<span className="text-emerald-500">City</span>
        </span>
        {subtitle && (
          <span className={`mt-0.5 text-[9px] font-bold uppercase tracking-[0.16em] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}

export function StatusBadge({ value }: { value: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap ${statusBadgeClasses(value)}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {formatStatusLabel(value)}
    </span>
  );
}

export function PriorityBadge({ value }: { value: string }) {
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide whitespace-nowrap ${priorityBadgeClasses(value)}`}>
      {value}
    </span>
  );
}

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = (name || 'NC')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const sizes = {
    sm: 'h-7 w-7 text-[10px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-sm',
  };
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-emerald-100 font-display font-bold text-emerald-800 ring-2 ring-white ${sizes[size]}`}>
      {initials}
    </span>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  icon,
  tone = 'emerald',
}: {
  label: string;
  value: string | number;
  hint: string;
  icon: ReactNode;
  tone?: 'emerald' | 'civic' | 'amber' | 'rose' | 'navy';
}) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-700',
    civic: 'bg-sky-50 text-civic-700',
    amber: 'bg-amber-50 text-amber-700',
    rose: 'bg-rose-50 text-rose-700',
    navy: 'bg-slate-100 text-navy-900',
  };
  return (
    <div className="nc-card p-5 transition hover:border-slate-300 hover:shadow-elevated">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>{icon}</span>
      </div>
      <div className="mt-3 font-display text-3xl font-extrabold tracking-tight text-navy-900">{value}</div>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">{eyebrow}</div>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">{description}</p>
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{action}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200/80">
        {icon}
      </div>
      <h3 className="mt-4 font-display text-base font-bold text-navy-900">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading data…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-14 text-sm font-medium text-slate-500">
      <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
      <span>{message}</span>
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
      <span>{message}</span>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  eyebrow,
  title,
  children,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  children: ReactNode;
  size?: 'md' | 'lg';
}) {
  if (!open) return null;
  const widths = { md: 'max-w-lg', lg: 'max-w-2xl' };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className={`w-full ${widths[size]} max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-fade-up`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            {eyebrow && <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">{eyebrow}</div>}
            <h2 className="mt-0.5 font-display text-xl font-bold text-navy-900">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EvidenceImage({
  fileId,
  label,
  emptyLabel = 'No photograph attached',
}: {
  fileId?: string | null;
  label: string;
  emptyLabel?: string;
}) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const missing = !fileId;

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    setUrl('');
    setFailed(false);
    if (!fileId) {
      return;
    }
    api
      .get(`/files/images/${fileId}`, { responseType: 'blob' })
      .then((res) => {
        objectUrl = URL.createObjectURL(res.data);
        if (active) setUrl(objectUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileId]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      <div className="border-b border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="flex h-44 items-center justify-center">
        {url ? (
          <img src={url} alt={label} className="h-full w-full object-cover" />
        ) : missing || failed ? (
          <div className="flex flex-col items-center gap-1.5 text-xs text-slate-400">
            <ImageOff className="h-5 w-5" />
            <span>{missing ? emptyLabel : 'Image unavailable'}</span>
          </div>
        ) : (
          <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        )}
      </div>
    </div>
  );
}

export function RefreshButton({
  onClick,
  refreshing = false,
  label = 'Refresh',
}: {
  onClick: () => void;
  refreshing?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={refreshing}
      className="nc-btn-outline py-2 text-xs sm:text-sm"
      title="Fetch latest data from server"
    >
      <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-emerald-600' : 'text-slate-500'}`} />
      <span>{refreshing ? 'Refreshing…' : label}</span>
    </button>
  );
}

export function Toast({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-navy-900 px-4 py-3 text-sm font-medium text-white shadow-elevated animate-fade-up">
      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
      <span>{message}</span>
    </div>
  );
}

export function KarachiDistrictMapSVG({
  selected,
  onSelect,
}: {
  selected?: string;
  onSelect?: (district: DistrictInfo) => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-sky-50/80 via-white to-emerald-50/60 p-4">
      <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
        <span>Karachi · 7 Administrative Districts</span>
        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
          Schematic View
        </span>
      </div>
      <svg
        viewBox="0 0 580 365"
        className="h-auto w-full"
        role="img"
        aria-label="Schematic interactive map of Karachi's seven administrative districts"
      >
        {/* Subtle Arabian Sea wave band */}
        <path
          d="M 0,295 Q 110,335 230,330 T 480,320 L 580,340 L 580,365 L 0,365 Z"
          fill="#dbeafe"
          opacity="0.55"
        />
        <text x="165" y="352" fill="#0369a1" fontSize="11" fontWeight="600" letterSpacing="2" opacity="0.7">
          ARABIAN SEA
        </text>
        {DISTRICT_DETAILS.map((d) => {
          const active = selected === d.name;
          return (
            <g
              key={d.name}
              onClick={() => onSelect?.(d)}
              className="cursor-pointer transition-all duration-200"
            >
              <path
                d={d.svgPath}
                fill={active ? '#059669' : '#e2f2eb'}
                stroke={active ? '#0b192c' : '#0f766e'}
                strokeWidth={active ? 2.5 : 1.4}
                strokeLinejoin="round"
                className="transition-colors duration-200 hover:fill-emerald-200"
              />
              <circle
                cx={d.labelPos.x}
                cy={d.labelPos.y - 12}
                r={active ? 5 : 3.5}
                fill={active ? '#ffffff' : '#0b192c'}
              />
              <text
                x={d.labelPos.x}
                y={d.labelPos.y + 4}
                textAnchor="middle"
                fill={active ? '#ffffff' : '#0b192c'}
                fontSize="12"
                fontWeight="700"
                className="pointer-events-none select-none"
              >
                {d.shortName}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="mt-2 text-center text-[11px] text-slate-500">
        Conceptual district layout for planning &amp; routing illustration — not a live municipal boundary survey or coverage claim.
      </p>
    </div>
  );
}
