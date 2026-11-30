'use client';

import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  IconCurrencyDollar,
  IconShoppingCart,
  IconTicket,
  IconUsers,
  IconLoader2,
} from '@tabler/icons-react';
import { useGetAdminAnalyticsQuery } from '@/redux/fetures/admin/analyticsApi';
import {
  DashboardStatCard,
  DashboardStatCardSkeleton,
} from '@/components/admin-dashboard/dashboard-stat-card';

const PIE_COLORS = ['#4d40ca', '#7f77dd', '#f0997b', '#639922', '#eda100'];

const STAT_ICONS = {
  'Total Revenue': IconCurrencyDollar,
  'Total Orders': IconShoppingCart,
  'Total Bookings': IconTicket,
  'Active Users': IconUsers,
};

function formatCurrency(value) {
  return `$${Number(value).toLocaleString()}`;
}

function ChartCard({ title, subtitle, children, className = '', isLoading }) {
  return (
    <div className={`rounded-xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6 ${className}`}>
      <div className="mb-5">
        <h2 className="text-base font-bold text-gray-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
      </div>
      {isLoading ? (
        <div className="flex h-[260px] items-center justify-center text-gray-400">
          <IconLoader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        children
      )}
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label, formatter }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-gray-100 bg-white px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold text-gray-900">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="mt-0.5 text-xs text-gray-500">
          {entry.name}:{' '}
          <span className="font-semibold text-gray-900">
            {formatter ? formatter(entry.value) : String(entry.value ?? "")}
          </span>
        </p>
      ))}
    </div>
  );
}

export default function Page() {
  const { data, isLoading, isError } = useGetAdminAnalyticsQuery();

  const stats = data?.stats ?? [];
  const revenueByMonth = data?.revenueByMonth ?? [];
  const bookingsByStatus = data?.bookingsByStatus ?? [];
  const userGrowth = data?.userGrowth ?? [];
  const topDestinations = data?.topDestinations ?? [];

  if (isError) {
    return (
      <div>
        <div className="rounded-xl border border-gray-100 bg-white p-10 text-center text-sm text-red-500 shadow-sm">
          Failed to load analytics data. Please try again.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="rounded-2xl border border-gray-100/80 bg-gray-50/50 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => (
              <DashboardStatCardSkeleton key={i} />
            ))
            : stats.map((stat) => (
              <DashboardStatCard
                key={stat.label}
                stat={stat}
                icon={STAT_ICONS[stat.label] ?? IconTicket}
              />
            ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <ChartCard
          title="Revenue & Orders"
          subtitle="Last 6 months"
          className="xl:col-span-2"
          isLoading={isLoading}
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueByMonth} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb5b32" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#fb5b02" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#f0f0f0" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v / 1000}k`}
                />
                <Tooltip
                  content={
                    <CustomTooltip
                      formatter={(v) => (Number(v) > 1000 ? formatCurrency(Number(v)) : v)}
                    />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#fb5b32"
                  strokeWidth={2}
                  fill="url(#revenueFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Top Destinations" subtitle="By bookings" isLoading={isLoading}>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={topDestinations}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={2}
                >
                  {topDestinations.map((entry, index) => (
                    <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-col gap-2">
            {topDestinations.map((d, i) => (
              <div key={d.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-gray-600">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                  />
                  {d.name}
                </span>
                <span className="font-semibold text-gray-900">{d.value}</span>
              </div>
            ))}
            {topDestinations.length === 0 && (
              <p className="py-4 text-center text-xs text-gray-400">No destination data yet.</p>
            )}
          </div>
        </ChartCard>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Bookings by Status" subtitle="Current period" isLoading={isLoading}>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bookingsByStatus} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#f0f0f0" />
                <XAxis
                  dataKey="status"
                  tick={{ fontSize: 12, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f9fafb' }} />
                <Bar dataKey="count" name="Bookings" fill="#fb5b32" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="User Growth" subtitle="Registered users over time" isLoading={isLoading}>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={userGrowth} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#f0f0f0" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="users"
                  name="Users"
                  stroke="#fb5b32"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#fb5b32' }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
