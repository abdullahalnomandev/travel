'use client';

import { useMemo, useState } from 'react';
import { useGetAdminDashboardRevenueStatisticsQuery } from '@/redux/fetures/admin/dashboardApi';
import DashboardStatisticsAreaChart from './dashboard-statistics-area-chart';

const CHART_STROKE = '#0f4c5c';

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export default function DashboardRevenueStatisticsChart() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);

  const yearOptions = useMemo(
    () => Array.from({ length: 5 }, (_, i) => currentYear - i),
    [currentYear]
  );

  const { data = [], isLoading, isFetching } = useGetAdminDashboardRevenueStatisticsQuery(year);

  return (
    <DashboardStatisticsAreaChart
      title="Revenue Statistics"
      data={data}
      dataKey="revenue"
      valueLabel="Revenue"
      stroke={CHART_STROKE}
      gradientId="dashboardRevenueStatsFill"
      year={year}
      yearOptions={yearOptions}
      onYearChange={setYear}
      isLoading={isLoading}
      isFetching={isFetching}
      formatValue={formatCurrency}
      yAxisFormatter={(v) => (v >= 1000 ? `$${v / 1000}k` : `$${v}`)}
    />
  );
}
