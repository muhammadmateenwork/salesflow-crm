'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { dashboardAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DollarSign,
  Target,
  Building2,
  CheckSquare,
  TrendingUp,
  ArrowUpRight,
  Activity,
  Plus,
  Zap,
  Clock,
  BarChart3,
  RefreshCw,
  Trophy,
  AlertCircle,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts';

// ─── Shared Config Imports ──────────────────────────────────────────────────
import { LEAD_STATUSES, LEAD_STATUS_KEYS } from '@/lib/config/leadStatuses';
import type { LeadStatusKey } from '@/lib/config/leadStatuses';
import { ACTIVITY_TYPES } from '@/lib/config/activityTypes';
import type { ActivityTypeKey } from '@/lib/config/activityTypes';
import { PIPELINE_CHART_COLORS, PIE_CHART_COLORS } from '@/lib/config/chartColors';
import { DASHBOARD_RECENT_ACTIVITY_COUNT, GREETING_MORNING_END, GREETING_AFTERNOON_END, PIPELINE_BAR_SIZE, PIE_CHART_INNER_RADIUS, PIE_CHART_OUTER_RADIUS, PIE_CHART_PADDING_ANGLE, CHART_MARGIN } from '@/lib/config/app';
import { DASHBOARD, TERMS, ACTIONS } from '@/lib/config/labels';
import type { PageKey } from '@/lib/config/navigation';
import { formatCurrency, getRelativeTime, formatDate } from '@/lib/format';

// ─── Types ───────────────────────────────────────────────────────────────────

interface DashboardData {
  totalLeads: number;
  leadsByStatus: Record<string, number>;
  totalClients: number;
  activeDeals: number;
  pendingTasks: number;
  totalWonValue: number;
  recentActivities: Array<{
    _id: string;
    type: string;
    description: string;
    createdAt: string;
    user: { _id: string; name: string };
  }>;
}

// ─── Activity Config Adapter ────────────────────────────────────────────────
// Adapts the shared ACTIVITY_TYPES to the shape used by ActivityFeedItem.
// Falls back to a default for activity types not present in the shared config.

const DEFAULT_ACTIVITY_CONFIG = {
  icon: Activity,
  iconClass: 'text-slate-600 dark:text-slate-400',
  bgClass: 'bg-slate-100 dark:bg-slate-800/50',
};

function getActivityConfig(type: string) {
  const shared = ACTIVITY_TYPES[type as ActivityTypeKey];
  if (shared) {
    return { icon: shared.icon, iconClass: shared.iconClass, bgClass: shared.bgClass };
  }
  return DEFAULT_ACTIVITY_CONFIG;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < GREETING_MORNING_END) return DASHBOARD.goodMorning;
  if (hour < GREETING_AFTERNOON_END) return DASHBOARD.goodAfternoon;
  return DASHBOARD.goodEvening;
}

// ─── Custom Chart Tooltip ────────────────────────────────────────────────────

function PipelineTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; payload: { count: number; fill: string; name: string } }>; label?: string }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-lg border border-border/50 bg-background px-3 py-2 shadow-sm">
      <p className="text-xs font-medium text-muted-foreground">{item.payload.name}</p>
      <p className="text-sm font-semibold text-foreground">{item.value} {TERMS.leads}</p>
    </div>
  );
}

function WonLostTooltip({ active, payload }: { active?: boolean; payload?: Array<{ name: string; value: number; payload: { name: string; value: number; fill: string } }> }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-lg border border-border/50 bg-background px-3 py-2 shadow-sm">
      <p className="text-xs font-medium text-muted-foreground">{item.name}</p>
      <p className="text-sm font-semibold text-foreground">{item.value} {TERMS.leads}</p>
    </div>
  );
}

// ─── Skeleton Loading ────────────────────────────────────────────────────────

function KPISkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i} className="overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <Skeleton className="h-10 w-10 rounded-lg" />
            </div>
            <Skeleton className="h-8 w-24 mb-2" />
            <Skeleton className="h-4 w-20" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ChartSkeleton() {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <Skeleton className="h-5 w-32 mb-1" />
        <Skeleton className="h-3 w-48" />
      </CardHeader>
      <CardContent className="pt-0">
        <Skeleton className="h-56 w-full rounded-md" />
      </CardContent>
    </Card>
  );
}

function ActivitySkeleton() {
  return (
    <Card className="overflow-hidden flex flex-col">
      <CardHeader className="pb-3">
        <Skeleton className="h-5 w-28 mb-1" />
        <Skeleton className="h-3 w-40" />
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3">
              <Skeleton className="h-8 w-8 rounded-md shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── KPI Card Component ──────────────────────────────────────────────────────

interface KPICardProps {
  title: string;
  value: string;
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
  linkLabel?: string;
  onClick?: () => void;
}

function KPICard({ title, value, icon: Icon, iconColor, iconBg, linkLabel, onClick }: KPICardProps) {
  return (
    <Card className="overflow-hidden min-w-0 group hover:shadow-md transition-all duration-200 border-border/40">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className={`p-2 rounded-lg ${iconBg}`}>
            <Icon className={`h-[18px] w-[18px] ${iconColor}`} />
          </div>
        </div>
        <div className="space-y-0.5">
          <p className="text-2xl font-semibold tracking-tight">{value}</p>
          <p className="text-[13px] text-muted-foreground">{title}</p>
        </div>
        {linkLabel && (
          <div className="mt-3 pt-3 border-t border-border/30">
            <button
              onClick={onClick}
              className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium flex items-center gap-1 group-hover:gap-1.5 transition-all"
            >
              {linkLabel}
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Activity Item Component ─────────────────────────────────────────────────

function ActivityFeedItem({ activity }: { activity: DashboardData['recentActivities'][0] }) {
  const config = getActivityConfig(activity.type);
  const Icon = config.icon;

  // Resolve display name: use actual name if it exists and isn't a short hash/ID,
  // otherwise fall back to "User"
  const rawName = activity.user?.name?.trim() || '';
  const isLikelyId = rawName.length > 0 && rawName.length <= 24 && /^[a-f0-9]+$/i.test(rawName);
  const displayName = rawName && !isLikelyId ? rawName : TERMS.unknown;

  return (
    <div className="flex items-start gap-3 py-2.5 group">
      <div className={`p-1.5 rounded-md shrink-0 ${config.bgClass}`}>
        <Icon className={`h-3.5 w-3.5 ${config.iconClass}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm leading-snug line-clamp-2 break-words text-foreground">
          {activity.description}
        </p>
        <div className="flex items-center gap-1.5 mt-1">
          <span className="text-xs text-muted-foreground">
            {displayName}
          </span>
          <span className="text-muted-foreground">·</span>
          <span className="text-xs text-muted-foreground">
            {getRelativeTime(activity.createdAt)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Pipeline Stage Row ──────────────────────────────────────────────────────

function PipelineStageRow({ label, count, total, barColor }: { label: string; count: number; total: number; barColor: string }) {
  const pct = total > 0 ? (count / total) * 100 : 0;

  return (
    <div className="flex items-center gap-3 py-1.5">
      <span className="text-xs font-medium text-muted-foreground w-20 shrink-0 text-right">{label}</span>
      <div className="flex-1 min-w-0">
        <div className="h-6 rounded-md bg-muted/60 overflow-hidden">
          <div
            className="h-full rounded-md flex items-center px-2.5 transition-all duration-700 ease-out"
            style={{
              width: `${Math.max(pct, count > 0 ? 8 : 0)}%`,
              backgroundColor: barColor,
            }}
          >
            {count > 0 && (
              <span className="text-[11px] font-semibold text-white whitespace-nowrap">{count}</span>
            )}
          </div>
        </div>
      </div>
      <span className="text-xs font-medium w-8 text-right shrink-0">{count}</span>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function DashboardPage({ onNavigate }: { onNavigate?: (page: PageKey, filter?: string) => void }) {
  const { token, user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Central fetch function — used by retry button only
  const fetchDashboard = useCallback(() => {
    if (!token) return;
    setLoading(true);
    setError(null);
    dashboardAPI
      .get(token)
      .then((res: unknown) => {
        const d = res as DashboardData;
        if (d && typeof d.totalLeads === 'number') {
          setData(d);
          setError(null);
        } else {
          setError(DASHBOARD.failedToLoad);
        }
      })
      .catch((err: Error) => {
        setError(err.message || DASHBOARD.failedToLoad);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [token]);

  // Fetch dashboard data on mount and when token changes.
  // setState calls are inside async callbacks (not synchronous in effect body).
  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    dashboardAPI
      .get(token)
      .then((res: unknown) => {
        if (!cancelled) {
          const d = res as DashboardData;
          if (d && typeof d.totalLeads === 'number') {
            setData(d);
            setError(null);
          } else {
            setError(DASHBOARD.failedToLoad);
          }
        }
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || DASHBOARD.failedToLoad);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [token]);

  // ─── Loading State ───────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Header skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24 rounded-md" />
            <Skeleton className="h-9 w-24 rounded-md" />
            <Skeleton className="h-9 w-28 rounded-md" />
          </div>
        </div>
        <KPISkeleton />
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3"><ChartSkeleton /></div>
          <div className="lg:col-span-2"><ChartSkeleton /></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ActivitySkeleton />
          <ChartSkeleton />
        </div>
      </div>
    );
  }

  // ─── Error State ─────────────────────────────────────────────────────────

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <div className="h-12 w-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
          <AlertCircle className="h-6 w-6 text-red-500" />
        </div>
        <div className="text-center">
          <h3 className="text-base font-semibold">{DASHBOARD.failedToLoad}</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-md">
            {error || DASHBOARD.unableToConnectShort}
          </p>
        </div>
        <Button onClick={fetchDashboard} variant="outline" size="sm" className="gap-2">
          <RefreshCw className="h-3.5 w-3.5" />
          {ACTIONS.retry}
        </Button>
      </div>
    );
  }

  // ─── Derived Data ────────────────────────────────────────────────────────

  const wonCount = data.leadsByStatus['won'] || 0;
  const lostCount = data.leadsByStatus['lost'] || 0;

  // Pipeline bar chart data (exclude lost)
  const pipelineChartKeys = LEAD_STATUS_KEYS.filter((k) => k !== 'lost');
  const pipelineChartData = pipelineChartKeys.map((key) => ({
    name: LEAD_STATUSES[key].label,
    count: data.leadsByStatus[key] || 0,
    fill: LEAD_STATUSES[key].barColor,
  }));

  // Won vs Lost pie data
  const wonLostData = [
    { name: 'Won', value: wonCount, fill: PIE_CHART_COLORS.won },
    { name: 'Lost', value: lostCount, fill: PIE_CHART_COLORS.lost },
  ].filter((d) => d.value > 0);

  const closedDeals = wonCount + lostCount;
  const winRate = closedDeals > 0 ? (wonCount / closedDeals) * 100 : 0;
  const avgDealValue = wonCount > 0 ? data.totalWonValue / wonCount : 0;

  // ─── KPI Cards Config ────────────────────────────────────────────────────

  const kpiCards: KPICardProps[] = [
    {
      title: DASHBOARD.totalRevenue,
      value: formatCurrency(data.totalWonValue),
      icon: DollarSign,
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/40',
      linkLabel: DASHBOARD.viewRevenue,
      onClick: () => onNavigate?.('leads', 'won'),
    },
    {
      title: DASHBOARD.activeDeals,
      value: String(data.activeDeals),
      icon: Target,
      iconColor: 'text-sky-600 dark:text-sky-400',
      iconBg: 'bg-sky-50 dark:bg-sky-950/40',
      linkLabel: DASHBOARD.viewDeals,
      onClick: () => onNavigate?.('leads'),
    },
    {
      title: DASHBOARD.totalClients,
      value: String(data.totalClients),
      icon: Building2,
      iconColor: 'text-violet-600 dark:text-violet-400',
      iconBg: 'bg-violet-50 dark:bg-violet-950/40',
      linkLabel: DASHBOARD.viewClients,
      onClick: () => onNavigate?.('clients'),
    },
    {
      title: DASHBOARD.pendingTasks,
      value: String(data.pendingTasks),
      icon: CheckSquare,
      iconColor: 'text-amber-600 dark:text-amber-400',
      iconBg: 'bg-amber-50 dark:bg-amber-950/40',
      linkLabel: DASHBOARD.viewTasks,
      onClick: () => onNavigate?.('tasks'),
    },
  ];

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* ── Header Section ──────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {getGreeting()}, {user?.name?.split(' ')[0] || TERMS.system}
          </h1>
          <div className="flex items-center gap-2 mt-1.5 text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span className="text-sm">
              {formatDate(new Date(), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            className="bg-emerald-600/90 hover:bg-emerald-700 text-white h-8 gap-1.5"
            onClick={() => onNavigate?.('leads')}
          >
            <Plus className="h-3.5 w-3.5" />
            {DASHBOARD.addLead}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5"
            onClick={() => onNavigate?.('clients')}
          >
            <Building2 className="h-3.5 w-3.5" />
            {DASHBOARD.addClient}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5"
            onClick={() => onNavigate?.('tasks')}
          >
            <CheckSquare className="h-3.5 w-3.5" />
            {DASHBOARD.createTask}
          </Button>
        </div>
      </div>

      {/* ── KPI Cards ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <KPICard key={card.title} {...card} />
        ))}
      </div>

      {/* ── Charts Row ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Pipeline Stages Chart (3 cols) */}
        <Card className="lg:col-span-3 overflow-hidden border-border/40 hover:shadow-sm transition-shadow duration-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Zap className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  {DASHBOARD.pipelineStages}
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">{DASHBOARD.pipelineDesc}</CardDescription>
              </div>
              <Badge variant="secondary" className="text-xs font-medium">
                {data.totalLeads} {TERMS.total}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="h-64 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={pipelineChartData}
                  layout="vertical"
                  margin={CHART_MARGIN}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} horizontal={false} />
                  <XAxis
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: 'var(--foreground)', fontWeight: 500 }}
                    width={72}
                  />
                  <RechartsTooltip content={<PipelineTooltip />} cursor={{ fill: 'var(--muted)', opacity: 0.3 }} />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={PIPELINE_BAR_SIZE} animationDuration={700}>
                    {pipelineChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Won vs Lost (2 cols) */}
        <Card className="lg:col-span-2 overflow-hidden border-border/40 hover:shadow-sm transition-shadow duration-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Trophy className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              {DASHBOARD.wonVsLost}
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">{DASHBOARD.wonVsLostDesc}</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            {wonLostData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
                {DASHBOARD.noDealOutcomes}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <div className="relative h-52 w-52 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={wonLostData}
                        cx="50%"
                        cy="50%"
                        innerRadius={PIE_CHART_INNER_RADIUS}
                        outerRadius={PIE_CHART_OUTER_RADIUS}
                        paddingAngle={PIE_CHART_PADDING_ANGLE}
                        dataKey="value"
                        animationDuration={700}
                        animationEasing="ease-out"
                      >
                        {wonLostData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} stroke="none" />
                        ))}
                      </Pie>
                      <RechartsTooltip content={<WonLostTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center Text */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="text-center">
                      <p className="text-xl font-bold tracking-tight">
                        {wonCount + lostCount > 0 ? `${winRate.toFixed(0)}%` : TERMS.noData}
                      </p>
                      <p className="text-[10px] text-muted-foreground font-medium">{DASHBOARD.winRate}</p>
                    </div>
                  </div>
                </div>
                {/* Legend */}
                <div className="flex items-center justify-center gap-6">
                  {wonLostData.map((item) => (
                    <div key={item.name} className="flex items-center gap-2">
                      <div
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.fill }}
                      />
                      <span className="text-xs text-muted-foreground">{item.name}</span>
                      <span className="text-xs font-semibold">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Activity + Pipeline Summary Row ─────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity Feed */}
        <Card className="overflow-hidden flex flex-col border-border/40 hover:shadow-sm transition-shadow duration-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Activity className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  {DASHBOARD.recentActivity}
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">{DASHBOARD.recentActivityDesc}</CardDescription>
              </div>
              <Badge variant="secondary" className="text-[10px] h-5 px-1.5">
                {data.recentActivities.length}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-0 flex-1 min-h-0">
            {data.recentActivities.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Activity className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm">{DASHBOARD.noRecentActivity}</p>
              </div>
            ) : (
              <>
                <ScrollArea className="h-[320px]">
                  <div className="space-y-0">
                    {data.recentActivities.slice(0, DASHBOARD_RECENT_ACTIVITY_COUNT).map((activity, idx) => (
                      <React.Fragment key={activity._id}>
                        <ActivityFeedItem activity={activity} />
                        {idx < Math.min(data.recentActivities.length, DASHBOARD_RECENT_ACTIVITY_COUNT) - 1 && (
                          <Separator className="my-0.5" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </ScrollArea>
                <div className="mt-3 pt-3 border-t">
                  <button
                    onClick={() => onNavigate?.('activities')}
                    className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium flex items-center gap-1"
                  >
                    {DASHBOARD.viewAllActivities}
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Sales Pipeline Summary */}
        <Card className="overflow-hidden flex flex-col border-border/40 hover:shadow-sm transition-shadow duration-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <BarChart3 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  {DASHBOARD.salesPipeline}
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">{DASHBOARD.salesPipelineDesc}</CardDescription>
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-muted-foreground">
                  {formatCurrency(data.totalWonValue)} {TERMS.won}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0 flex-1">
            <div className="space-y-1">
              {pipelineChartKeys.map((key) => {
                const statusConfig = LEAD_STATUSES[key];
                const count = data.leadsByStatus[key] || 0;
                return (
                  <PipelineStageRow
                    key={key}
                    label={statusConfig.label}
                    count={count}
                    total={data.totalLeads}
                    barColor={statusConfig.barColor}
                  />
                );
              })}
            </div>

            {/* Lost row separated */}
            <Separator className="my-3" />
            <PipelineStageRow
              label={LEAD_STATUSES.lost.label}
              count={lostCount}
              total={data.totalLeads}
              barColor={LEAD_STATUSES.lost.barColor}
            />

            {/* Summary Stats */}
            <div className="mt-5 pt-4 border-t grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">{DASHBOARD.winRate}</p>
                <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  {winRate.toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">{DASHBOARD.avgDeal}</p>
                <p className="text-sm font-semibold">
                  {formatCurrency(avgDealValue)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">{DASHBOARD.inProgress}</p>
                <p className="text-sm font-semibold">
                  {(data.leadsByStatus['contacted'] || 0) + (data.leadsByStatus['qualified'] || 0) + (data.leadsByStatus['proposal_sent'] || 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
