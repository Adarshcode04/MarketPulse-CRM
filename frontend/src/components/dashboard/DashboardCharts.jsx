import React from 'react';
import { BarChart3 } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Card from '../common/Card';
import { useTheme } from '../../hooks/useTheme';

function useChartTheme() {
  const { isDark } = useTheme();
  return {
    isDark,
    primary: isDark ? '#818CF8' : '#5B5CE2',
    secondary: isDark ? '#38BDF8' : '#0EA5E9',
    success: isDark ? '#34D399' : '#10B981',
    warning: isDark ? '#FBBF24' : '#F59E0B',
    inkBar: isDark ? '#CBD5E1' : '#0F172A',
    grid: isDark ? '#1E293B' : '#E2E8F0',
    axis: isDark ? '#94A3B8' : '#64748B',
    legend: isDark ? '#CBD5E1' : '#475569',
    cursor: isDark ? '#1B2940' : '#F1F5F9',
    series: isDark
      ? ['#818CF8', '#38BDF8', '#34D399', '#FBBF24', '#CBD5E1', '#F472B6', '#94A3B8']
      : ['#5B5CE2', '#0EA5E9', '#10B981', '#F59E0B', '#0F172A', '#EC4899', '#64748B'],
  };
}

function ChartEmptyState({ title, reason }) {
  return (
    <div className="h-64 w-full rounded-lg border border-dashed border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC] dark:bg-[#0B1120]/40 flex flex-col items-center justify-center text-center px-6">
      <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1B2940] border border-[#E2E8F0] dark:border-[#263449] text-[#64748B] dark:text-[#94A3B8] flex items-center justify-center mb-3">
        <BarChart3 className="w-5 h-5" />
      </div>
      <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">{title}</p>
      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-xs leading-relaxed">
        {reason}
      </p>
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-[#0F172A] dark:bg-[#1B2940] text-white text-xs rounded-lg px-3 py-2 shadow-lg border border-slate-800 dark:border-[#334155]">
      {label && <p className="font-semibold mb-1 text-slate-200">{label}</p>}
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color || '#5B5CE2' }}
            />
            {entry.name}:
          </span>
          <span className="font-mono font-semibold tabular-nums">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

export function LeadsByStatusChart({ data = [] }) {
  const ct = useChartTheme();
  const hasData = Array.isArray(data) && data.some((d) => (d.count || 0) > 0);
  return (
    <Card title="Leads by Status" subtitle="Distribution across sales pipeline stages">
      {!hasData ? (
        <ChartEmptyState
          title="No lead stage data yet"
          reason="Pipeline distribution will appear automatically once leads are created in the CRM."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="count"
                nameKey="status"
                cx="50%"
                cy="46%"
                innerRadius={54}
                outerRadius={82}
                paddingAngle={2.5}
                stroke="none"
              >
                {data.map((entry, idx) => (
                  <Cell key={entry.status} fill={ct.series[idx % ct.series.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', color: ct.legend }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export function CompaniesByIndustryChart({ data = [] }) {
  const ct = useChartTheme();
  const hasData = Array.isArray(data) && data.length > 0;
  return (
    <Card title="Companies by Industry" subtitle="Account coverage across vertical markets">
      {!hasData ? (
        <ChartEmptyState
          title="No industry breakdown available"
          reason="Add target company accounts to visualize vertical distribution."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={ct.grid} vertical={false} />
              <XAxis
                dataKey="industry"
                tick={{ fontSize: 11, fill: ct.axis }}
                axisLine={false}
                tickLine={false}
                interval={0}
                angle={-12}
                textAnchor="end"
                height={46}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: ct.axis }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: ct.cursor }} />
              <Bar
                dataKey="count"
                name="Companies"
                fill={ct.primary}
                radius={[5, 5, 0, 0]}
                maxBarSize={34}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export function MonthlyLeadGenerationChart({ data = [] }) {
  const ct = useChartTheme();
  const hasData = Array.isArray(data) && data.length > 0;
  return (
    <Card title="Lead Generation Trend" subtitle="Monthly leads captured vs qualified and converted">
      {!hasData ? (
        <ChartEmptyState
          title="No monthly lead trend yet"
          reason="Monthly trend curves are aggregated from real Lead timestamps once deals exist."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 14, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="leadTrendGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={ct.primary} stopOpacity={0.24} />
                  <stop offset="95%" stopColor={ct.primary} stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={ct.grid} vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: ct.axis }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: ct.axis }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', color: ct.legend }} />
              <Area
                type="monotone"
                dataKey="leads"
                name="Total Leads"
                stroke={ct.primary}
                strokeWidth={2.25}
                fillOpacity={1}
                fill="url(#leadTrendGradient)"
                dot={{ r: 3, fill: ct.primary }}
                activeDot={{ r: 5 }}
              />
              <Area
                type="monotone"
                dataKey="qualified"
                name="Qualified"
                stroke={ct.secondary}
                strokeWidth={2}
                fillOpacity={0}
                dot={{ r: 2.5, fill: ct.secondary }}
              />
              <Area
                type="monotone"
                dataKey="converted"
                name="Converted"
                stroke={ct.success}
                strokeWidth={2}
                fillOpacity={0}
                dot={{ r: 2.5, fill: ct.success }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export function CampaignPerformanceChart({ data = [] }) {
  const ct = useChartTheme();
  const hasData = Array.isArray(data) && data.length > 0;
  return (
    <Card title="Campaign Performance" subtitle="Enquiries generated vs converted leads">
      {!hasData ? (
        <ChartEmptyState
          title="No campaign analytics yet"
          reason="Launch or record a marketing campaign to track enquiries and conversion volume."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={ct.grid} vertical={false} />
              <XAxis
                dataKey="shortName"
                tick={{ fontSize: 11, fill: ct.axis }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: ct.axis }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: ct.cursor }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', color: ct.legend }} />
              <Bar
                dataKey="enquiries"
                name="Enquiries"
                fill={ct.primary}
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
              />
              <Bar
                dataKey="convertedLeads"
                name="Converted"
                fill={ct.success}
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export function HighIntentCompaniesChart({ data = [] }) {
  const ct = useChartTheme();
  const hasData = Array.isArray(data) && data.length > 0;
  return (
    <Card title="High-Intent Companies" subtitle="Top accounts ranked by buying intent score">
      {!hasData ? (
        <ChartEmptyState
          title="No high-intent companies yet"
          reason="Companies with buying intent scores of 80+ will be ranked here automatically."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 18, left: 10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={ct.grid} horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 100]}
                tick={{ fontSize: 11, fill: ct.axis }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={130}
                tick={{ fontSize: 11, fill: ct.inkBar }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: ct.cursor }} />
              <Bar
                dataKey="intentScore"
                name="Intent Score"
                fill={ct.success}
                radius={[0, 5, 5, 0]}
                barSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export function SalesRepPerformanceChart({ data = [] }) {
  const ct = useChartTheme();
  const hasData = Array.isArray(data) && data.length > 0;
  return (
    <Card title="Sales Representative Performance" subtitle="Active opportunities vs closed conversions">
      {!hasData ? (
        <ChartEmptyState
          title="No representative metrics yet"
          reason="Sales performance comparisons appear once leads are assigned to team members."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={ct.grid} vertical={false} />
              <XAxis
                dataKey="rep"
                tick={{ fontSize: 11, fill: ct.axis }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: ct.axis }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: ct.cursor }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', color: ct.legend }} />
              <Bar
                dataKey="activeDeals"
                name="Active Deals"
                fill={ct.inkBar}
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
              />
              <Bar
                dataKey="converted"
                name="Converted"
                fill={ct.primary}
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
