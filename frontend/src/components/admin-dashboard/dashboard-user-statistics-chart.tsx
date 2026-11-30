'use client';

import { useMemo, useState } from 'react';
import { useGetAdminDashboardUserStatisticsQuery } from '@/redux/fetures/admin/dashboardApi';
import DashboardStatisticsAreaChart from './dashboard-statistics-area-chart';

const CHART_STROKE = '#1a1710';

export default function DashboardUserStatisticsChart() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);

  const yearOptions = useMemo(
    () => Array.from({ length: 5 }, (_, i) => currentYear - i),
    [currentYear]
  );

  const { data = [], isLoading, isFetching } = useGetAdminDashboardUserStatisticsQuery(year);

  return (
    <DashboardStatisticsAreaChart
      title="User Statistics"
      data={data}
      dataKey="users"
      valueLabel="New users"
      stroke={CHART_STROKE}
      gradientId="dashboardUserStatsFill"
      year={year}
      yearOptions={yearOptions}
      onYearChange={setYear}
      isLoading={isLoading}
      isFetching={isFetching}
    />
  );
}
