'use client';

import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { IconChevronDown, IconLoader2 } from '@tabler/icons-react';

type ChartRow = Record<string, string | number>;

type DashboardStatisticsAreaChartProps = {
  title: string;
  data: ChartRow[];
  dataKey: string;
  valueLabel: string;
  stroke: string;
  gradientId: string;
  year: number;
  yearOptions: number[];
  onYearChange: (year: number) => void;
  isLoading?: boolean;
  isFetching?: boolean;
  formatValue?: (value: number) => string;
  yAxisFormatter?: (value: number) => string;
};

function ChartTooltip({
  active,
  payload,
  label,
  valueLabel,
  formatValue,
}) {
  if (!active || !payload?.length) return null;
  const raw = Number(payload[0].value ?? 0);
  const display = formatValue ? formatValue(raw) : String(raw);
  return (
    <div className="rounded-lg border border-[color:var(--admin-border)] bg-white px-3 py-2 shadow-md">
      <p className="text-xs font-semibold text-[color:var(--admin-ink)]">{label}</p>
      <p className="mt-0.5 text-xs text-[color:var(--admin-ink-muted)]">
        {valueLabel}:{' '}
        <span className="font-semibold text-[color:var(--admin-ink)]">{display}</span>
      </p>
    </div>
  );
}

export default function DashboardStatisticsAreaChart({
  title,
  data,
  dataKey,
  valueLabel,
  stroke,
  gradientId,
  year,
  yearOptions,
  onYearChange,
  isLoading = false,
  isFetching = false,
  formatValue,
  yAxisFormatter,
}: DashboardStatisticsAreaChartProps) {
  const yMax = useMemo(() => {
    const peak = data.reduce((max, row) => Math.max(max, Number(row[dataKey] ?? 0)), 0);
    if (peak <= 0) return 100;
    const padded = peak * 1.15;
    if (padded <= 100) return Math.ceil(padded / 10) * 10;
    if (padded <= 1000) return Math.ceil(padded / 100) * 100;
    return Math.ceil(padded / 500) * 500;
  }, [data, dataKey]);

  return (
    <div className="flex h-full min-h-[360px] flex-col rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-[color:var(--admin-ink)]">{title}</h2>
        <div className="relative">
          <select
            value={year}
            onChange={(e) => onYearChange(Number(e.target.value))}
            className="appearance-none rounded-lg border border-gray-200 bg-white py-2 pl-3 pr-9 text-sm font-medium text-[color:var(--admin-ink-secondary)] outline-none transition focus:border-[color:var(--admin-ink-muted)] focus:ring-2 focus:ring-[color:var(--admin-active-bg)]"
            aria-label="Filter by year"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <IconChevronDown
            size={16}
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[color:var(--admin-ink-muted)]"
            aria-hidden
          />
        </div>
      </div>

      <div className="relative min-h-[300px] flex-1 w-full">
        {(isLoading || isFetching) && data.length === 0 ? (
          <div className="flex h-full min-h-[300px] items-center justify-center text-[color:var(--admin-ink-muted)]">
            <IconLoader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={stroke} stopOpacity={0.24} />
                  <stop offset="100%" stopColor={stroke} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#e5e7eb" strokeDasharray="4 4" vertical horizontal />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 12, fill: '#9ca3af' }}
                axisLine={false}
                tickLine={false}
                dy={8}
              />
              <YAxis
                domain={[0, yMax]}
                tick={{ fontSize: 12, fill: '#9ca3af' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={yAxisFormatter}
                width={yAxisFormatter ? 48 : 32}
              />
              <Tooltip
                content={
                  <ChartTooltip
                    valueLabel={valueLabel}
                    formatValue={formatValue}
                  />
                }
                cursor={{ stroke, strokeWidth: 1 }}
              />
              <Area
                type="monotone"
                dataKey={dataKey}
                stroke={stroke}
                strokeWidth={2.5}
                fill={`url(#${gradientId})`}
                dot={false}
                activeDot={{ r: 4, fill: stroke, stroke: '#fff', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
