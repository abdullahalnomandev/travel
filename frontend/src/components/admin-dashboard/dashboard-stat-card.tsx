'use client';

import {
  IconArrowUpRight,
  IconArrowDownRight,
  IconMinus,
} from '@tabler/icons-react';

const DEFAULT_ACCENT = {
  cardBg: 'bg-gradient-to-br from-zinc-100 via-white to-white',
  border: 'border-zinc-200/80',
  borderAccent: 'border-l-zinc-800',
  iconBg: 'bg-zinc-900 text-white',
  iconColor: 'text-white',
  ring: 'ring-zinc-200',
  labelColor: 'text-zinc-600',
  glow: 'bg-zinc-400/30',
};

export const DASHBOARD_STAT_ACCENTS = {
  'Total Revenue': {
    cardBg: 'bg-gradient-to-br from-slate-100/80 via-white to-white',
    border: 'border-slate-200/70',
    borderAccent: 'border-l-slate-800',
    iconBg: 'bg-slate-800',
    iconColor: 'text-white',
    ring: 'ring-slate-200',
    labelColor: 'text-slate-600',
    glow: 'bg-slate-400/35',
  },
  'Total Bookings': {
    cardBg: 'bg-gradient-to-br from-teal-50 via-white to-white',
    border: 'border-teal-200/60',
    borderAccent: 'border-l-teal-800',
    iconBg: 'bg-teal-800',
    iconColor: 'text-white',
    ring: 'ring-teal-200',
    labelColor: 'text-teal-800/75',
    glow: 'bg-teal-500/30',
  },
  'New Customers': {
    cardBg: 'bg-gradient-to-br from-indigo-50 via-white to-white',
    border: 'border-indigo-200/60',
    borderAccent: 'border-l-indigo-800',
    iconBg: 'bg-indigo-800',
    iconColor: 'text-white',
    ring: 'ring-indigo-200',
    labelColor: 'text-indigo-800/75',
    glow: 'bg-indigo-400/30',
  },
  'Active Tours': {
    cardBg: 'bg-gradient-to-br from-amber-50/90 via-white to-white',
    border: 'border-amber-200/50',
    borderAccent: 'border-l-amber-800',
    iconBg: 'bg-amber-800',
    iconColor: 'text-white',
    ring: 'ring-amber-200',
    labelColor: 'text-amber-900/70',
    glow: 'bg-amber-500/25',
  },
  'Pending Bookings': {
    cardBg: 'bg-gradient-to-br from-amber-100/90 via-white to-white',
    border: 'border-amber-200/60',
    borderAccent: 'border-l-amber-600',
    iconBg: 'bg-amber-600',
    iconColor: 'text-white',
    ring: 'ring-amber-200',
    labelColor: 'text-amber-900/80',
    glow: 'bg-amber-400/50',
  },
  'Revenue This Month': {
    cardBg: 'bg-gradient-to-br from-teal-100/90 via-white to-white',
    border: 'border-teal-200/60',
    borderAccent: 'border-l-teal-600',
    iconBg: 'bg-teal-600',
    iconColor: 'text-white',
    ring: 'ring-teal-200',
    labelColor: 'text-teal-800/80',
    glow: 'bg-teal-400/50',
  },
  'Open Messages': {
    cardBg: 'bg-gradient-to-br from-rose-100/90 via-white to-white',
    border: 'border-rose-200/60',
    borderAccent: 'border-l-rose-600',
    iconBg: 'bg-rose-600',
    iconColor: 'text-white',
    ring: 'ring-rose-200',
    labelColor: 'text-rose-800/80',
    glow: 'bg-rose-400/50',
  },
  'Total Orders': {
    cardBg: 'bg-gradient-to-br from-sky-50 via-sky-50/30 to-white',
    border: 'border-sky-100',
    iconBg: 'bg-white',
    iconColor: 'text-sky-600',
    ring: 'ring-sky-100',
    labelColor: 'text-sky-700/70',
    glow: 'bg-sky-200/40',
  },
  'Active Users': {
    cardBg: 'bg-gradient-to-br from-fuchsia-50 via-fuchsia-50/30 to-white',
    border: 'border-fuchsia-100',
    iconBg: 'bg-white',
    iconColor: 'text-fuchsia-600',
    ring: 'ring-fuchsia-100',
    labelColor: 'text-fuchsia-700/70',
    glow: 'bg-fuchsia-200/40',
  },
  Customers: {
    cardBg: 'bg-gradient-to-br from-violet-50 via-violet-50/30 to-white',
    border: 'border-violet-100',
    iconBg: 'bg-white',
    iconColor: 'text-violet-600',
    ring: 'ring-violet-100',
    labelColor: 'text-violet-700/70',
    glow: 'bg-violet-200/40',
  },
  'Avg. Rating': {
    cardBg: 'bg-gradient-to-br from-orange-50 via-orange-50/30 to-white',
    border: 'border-orange-100',
    iconBg: 'bg-white',
    iconColor: 'text-orange-600',
    ring: 'ring-orange-100',
    labelColor: 'text-orange-700/70',
    glow: 'bg-orange-200/40',
  },
  'Pending Reviews': {
    cardBg: 'bg-gradient-to-br from-rose-50 via-rose-50/30 to-white',
    border: 'border-rose-100',
    iconBg: 'bg-white',
    iconColor: 'text-rose-600',
    ring: 'ring-rose-100',
    labelColor: 'text-rose-700/70',
    glow: 'bg-rose-200/40',
  },
  Favorites: {
    cardBg: 'bg-gradient-to-br from-rose-50 via-rose-50/30 to-white',
    border: 'border-rose-100',
    iconBg: 'bg-white',
    iconColor: 'text-rose-600',
    ring: 'ring-rose-100',
    labelColor: 'text-rose-700/70',
    glow: 'bg-rose-200/40',
  },
  'Total Spent': {
    cardBg: 'bg-gradient-to-br from-emerald-50 via-emerald-50/30 to-white',
    border: 'border-emerald-100',
    iconBg: 'bg-white',
    iconColor: 'text-emerald-600',
    ring: 'ring-emerald-100',
    labelColor: 'text-emerald-700/70',
    glow: 'bg-emerald-200/40',
  },
  'Upcoming Trips': {
    cardBg: 'bg-gradient-to-br from-teal-50 via-teal-50/30 to-white',
    border: 'border-teal-100',
    iconBg: 'bg-white',
    iconColor: 'text-teal-600',
    ring: 'ring-teal-100',
    labelColor: 'text-teal-700/70',
    glow: 'bg-teal-200/40',
  },
};

/** Stats where an increase is not necessarily positive */
const INVERSE_TREND_LABELS = new Set(['Pending Bookings', 'Open Messages', 'Pending Reviews']);

export function formatDashboardStatValue(stat) {
  if (stat.isCurrency) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(Number(stat.value));
  }
  return Number(stat.value).toLocaleString();
}

export function DashboardStatCard({
  stat,
  icon: Icon,
  className = '',
  animationIndex = 0,
  compact = false,
}) {
  const accent = DASHBOARD_STAT_ACCENTS[stat.label] ?? DEFAULT_ACCENT;
  const borderAccent = accent.borderAccent ?? DEFAULT_ACCENT.borderAccent;
  const hasTrend = stat.change != null && stat.change !== '';
  const isNeutral = !hasTrend || stat.change === '0%';
  const isUp = stat.trend === 'up';
  const inverse = INVERSE_TREND_LABELS.has(stat.label);
  const isPositive = inverse ? !isUp : isUp;

  const trendStyles = isNeutral
    ? 'bg-white/80 text-gray-600 ring-gray-200/80'
    : isPositive
      ? 'bg-white/80 text-emerald-700 ring-emerald-200/80'
      : 'bg-white/80 text-red-600 ring-red-200/80';

  const TrendIcon = isNeutral ? IconMinus : isUp ? IconArrowUpRight : IconArrowDownRight;

  return (
    <div
      className={`admin-stat-card-animate group relative flex h-full flex-col overflow-hidden rounded-2xl border border-l-4 p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${borderAccent} ${accent.cardBg} ${accent.border} ${compact ? 'min-h-[120px] p-4' : 'min-h-[148px]'} ${className}`}
      style={{ animationDelay: `${animationIndex * 70}ms` }}
    >
      <div
        className={`admin-stat-glow-animate pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full blur-2xl ${accent.glow}`}
        style={{ animationDelay: `${animationIndex * 120}ms` }}
        aria-hidden
      />

      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${accent.labelColor}`}>
            {stat.label}
          </p>
          <p
            className={`mt-2 truncate font-bold tracking-tight text-gray-900 ${compact ? 'text-xl' : 'text-2xl sm:text-[1.75rem]'}`}
          >
            {formatDashboardStatValue(stat)}
          </p>
        </div>

        <div
          className={`flex shrink-0 items-center justify-center rounded-xl shadow-md ring-1 ring-inset transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 ${compact ? 'h-10 w-10' : 'h-11 w-11'} ${accent.iconBg} ${accent.iconColor} ${accent.ring}`}
        >
          {Icon && <Icon size={compact ? 18 : 20} stroke={1.75} />}
        </div>
      </div>

      {hasTrend && (
        <div className={`relative mt-auto flex items-center gap-2 ${compact ? 'pt-3' : 'pt-4'}`}>
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold shadow-sm ring-1 ring-inset backdrop-blur-sm ${trendStyles}`}
          >
            <TrendIcon size={12} stroke={2.5} />
            {stat.change}
          </span>
          <span className="text-xs text-gray-500/80">vs last month</span>
        </div>
      )}
    </div>
  );
}

export function DashboardStatCardSkeleton() {
  return (
    <div className="flex min-h-[148px] flex-col rounded-xl border border-gray-100 bg-gradient-to-br from-gray-50 to-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-3">
          <div className="h-3 w-24 animate-pulse rounded bg-gray-200/60" />
          <div className="h-8 w-28 animate-pulse rounded-lg bg-gray-200/60" />
        </div>
        <div className="h-11 w-11 animate-pulse rounded-xl bg-white shadow-sm" />
      </div>
      <div className="mt-auto flex items-center gap-2 pt-4">
        <div className="h-6 w-16 animate-pulse rounded-md bg-white/80" />
        <div className="h-3 w-20 animate-pulse rounded bg-gray-200/50" />
      </div>
    </div>
  );
}
