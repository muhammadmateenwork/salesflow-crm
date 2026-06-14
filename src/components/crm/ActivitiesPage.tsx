'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { activitiesAPI } from '@/services/api';
import { ACTIVITY_TYPES } from '@/lib/config/activityTypes';
import { ACTIVITIES, TERMS, ACTIONS, PAGE_TITLES, PLACEHOLDERS, EMPTY_STATES } from '@/lib/config/labels';
import { ACTIVITY_PAGE_SIZE, MS_PER_DAY } from '@/lib/config/app';
import { getRelativeTime } from '@/lib/format';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Activity,
  ArrowUpRight,
  Edit3,
  Trash2,
  ArrowRight,
  Filter,
  Clock,
  RefreshCw,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface ActivityItem {
  _id: string;
  type: string;
  description: string;
  user: { _id: string; name: string };
  leadId?: { _id: string; name: string } | null;
  clientId?: { _id: string; name: string } | null;
  taskId?: { _id: string; title: string } | null;
  createdAt: string;
}

// ─── Type Configuration (derived from shared ACTIVITY_TYPES) ─────────────────

interface ActivityDisplayConfig {
  label: string;
  icon: React.ElementType;
  color: string;
  bg: string;
}

const defaultConfig: ActivityDisplayConfig = {
  label: 'Activity',
  icon: Activity,
  color: 'text-slate-600 dark:text-slate-400',
  bg: 'bg-slate-100 dark:bg-slate-800/50',
};

// Build display config from shared ACTIVITY_TYPES, mapping shared property names
// to the display properties used by this component.
const typeConfig: Record<string, ActivityDisplayConfig> = {};
for (const [key, cfg] of Object.entries(ACTIVITY_TYPES)) {
  typeConfig[key] = {
    label: cfg.label,
    icon: cfg.icon,
    color: cfg.iconClass,
    bg: cfg.bgClass,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getDateGroup(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / MS_PER_DAY);

  if (diffDays === 0) return ACTIVITIES.today;
  if (diffDays === 1) return ACTIVITIES.yesterday;
  if (diffDays < 7) return ACTIVITIES.thisWeek;
  if (diffDays < 30) return ACTIVITIES.thisMonth;
  return ACTIVITIES.older;
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function ActivitiesPage() {
  const { token } = useAuth();
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');
  const [total, setTotal] = useState(0);

  // ─── Fetch Activities ───────────────────────────────────────────────────

  const fetchActivities = useCallback(async (isRefresh = false) => {
    if (!token) return;
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const params = new URLSearchParams();
      if (typeFilter) params.set('type', typeFilter);
      params.set('limit', String(ACTIVITY_PAGE_SIZE));
      const res = await activitiesAPI.list(token, params.toString());
      setActivities(res.activities || []);
      setTotal(res.total || 0);
    } catch {
      // silent
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, typeFilter]);

  useEffect(() => { fetchActivities(); }, [fetchActivities]);

  // ─── Group Activities ───────────────────────────────────────────────────

  const groupedActivities = useMemo(() => {
    return activities.reduce<Record<string, ActivityItem[]>>((acc, activity) => {
      const group = getDateGroup(activity.createdAt);
      if (!acc[group]) acc[group] = [];
      acc[group].push(activity);
      return acc;
    }, {});
  }, [activities]);

  const groupOrder = [ACTIVITIES.today, ACTIVITIES.yesterday, ACTIVITIES.thisWeek, ACTIVITIES.thisMonth, ACTIVITIES.older];

  // ─── Stats ──────────────────────────────────────────────────────────────

  const typeCounts = useMemo(() => {
    return activities.reduce<Record<string, number>>((acc, a) => {
      acc[a.type] = (acc[a.type] || 0) + 1;
      return acc;
    }, {});
  }, [activities]);

  const createdCount = (typeCounts.lead_created || 0) + (typeCounts.client_created || 0) + (typeCounts.task_created || 0);
  const updatedCount = (typeCounts.lead_updated || 0) + (typeCounts.client_updated || 0) + (typeCounts.task_updated || 0);
  const statusChangedCount = (typeCounts.lead_status_changed || 0) + (typeCounts.task_status_changed || 0);
  const deletedCount = (typeCounts.lead_deleted || 0) + (typeCounts.client_deleted || 0) + (typeCounts.task_deleted || 0);

  // ─── Render ─────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight flex items-center gap-2">
            <Activity className="h-5 w-5 text-emerald-600 shrink-0" />
            {PAGE_TITLES.activities.title}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {PAGE_TITLES.activities.description}
          </p>
        </div>
        <Button
          onClick={() => fetchActivities(true)}
          variant="outline"
          className="gap-2 shrink-0"
          disabled={refreshing}
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          {ACTIONS.refresh}
        </Button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="overflow-hidden border-border/40">
          <CardContent className="p-3 sm:p-4 flex items-center gap-3">
            <div className="h-9 w-9 sm:h-9 sm:w-9 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
              <ArrowUpRight className="h-4 w-4 sm:h-4 sm:w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="min-w-0">
              <p className="text-xl sm:text-xl font-semibold">{createdCount}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">{ACTIVITIES.created}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="overflow-hidden border-border/40">
          <CardContent className="p-3 sm:p-4 flex items-center gap-3">
            <div className="h-9 w-9 sm:h-9 sm:w-9 rounded-lg bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
              <Edit3 className="h-4 w-4 sm:h-4 sm:w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="min-w-0">
              <p className="text-xl sm:text-xl font-semibold">{updatedCount}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">{ACTIVITIES.updated}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="overflow-hidden border-border/40">
          <CardContent className="p-3 sm:p-4 flex items-center gap-3">
            <div className="h-9 w-9 sm:h-9 sm:w-9 rounded-lg bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center shrink-0">
              <ArrowRight className="h-4 w-4 sm:h-4 sm:w-4 text-teal-600 dark:text-teal-400" />
            </div>
            <div className="min-w-0">
              <p className="text-xl sm:text-xl font-semibold">{statusChangedCount}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">{ACTIVITIES.statusChanges}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="overflow-hidden border-border/40">
          <CardContent className="p-3 sm:p-4 flex items-center gap-3">
            <div className="h-9 w-9 sm:h-9 sm:w-9 rounded-lg bg-red-50 dark:bg-red-900/30 flex items-center justify-center shrink-0">
              <Trash2 className="h-4 w-4 sm:h-4 sm:w-4 text-red-600 dark:text-red-400" />
            </div>
            <div className="min-w-0">
              <p className="text-xl sm:text-xl font-semibold">{deletedCount}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">{ACTIVITIES.deleted}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="overflow-hidden border-border/40">
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <div className="flex items-center gap-2 shrink-0">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">{ACTIVITIES.filterLabel}</span>
            </div>
            <Select value={typeFilter || 'all'} onValueChange={v => setTypeFilter(v === 'all' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-56 h-9">
                <SelectValue placeholder={PLACEHOLDERS.allActivityTypes} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{ACTIVITIES.allTypes}</SelectItem>
                {Object.entries(typeConfig).map(([key, config]) => (
                  <SelectItem key={key} value={key}>
                    {config.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="text-xs text-muted-foreground shrink-0">
              {ACTIVITIES.activityCount(total)}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Activity Timeline */}
      <Card className="overflow-hidden flex flex-col border-border/40">
        <CardHeader className="pb-3 shrink-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            {ACTIVITIES.timeline}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 flex-1 min-h-0 overflow-hidden">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="flex items-start gap-3">
                  <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-2 min-w-0">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-12">
              <Activity className="h-10 w-10 text-muted-foreground/50 mx-auto mb-3" />
              <p className="text-muted-foreground font-medium text-sm">{EMPTY_STATES.noActivities}</p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                {typeFilter ? EMPTY_STATES.noActivitiesHint : EMPTY_STATES.noActivitiesFuture}
              </p>
            </div>
          ) : (
            <ScrollArea className="max-h-[min(500px,calc(100vh-20rem))]">
              {groupOrder.map((group) => {
                const groupItems = groupedActivities[group];
                if (!groupItems || groupItems.length === 0) return null;

                return (
                  <div key={group} className="mb-5 last:mb-0">
                    <div className="flex items-center gap-2 mb-2 sticky top-0 bg-card py-1.5 z-10">
                      <div className="h-2 w-2 rounded-full bg-emerald-500/60 shrink-0" />
                      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {group}
                      </h3>
                      <Badge variant="secondary" className="text-[10px] h-4 px-1.5 font-normal ml-auto shrink-0">
                        {groupItems.length}
                      </Badge>
                    </div>
                    <div className="space-y-0.5">
                      {groupItems.map((activity) => {
                        const config = typeConfig[activity.type] || defaultConfig;
                        const Icon = config.icon;
                        return (
                          <div
                            key={activity._id}
                            className="flex items-start gap-2.5 p-2.5 rounded-lg hover:bg-muted/50 transition-colors"
                          >
                            {/* Icon */}
                            <div className={`shrink-0 ${config.bg} p-1.5 rounded-md`}>
                              <Icon className={`h-3.5 w-3.5 ${config.color}`} />
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0 overflow-hidden">
                              <p className="text-sm leading-snug break-words line-clamp-2">
                                {activity.description}
                              </p>
                              <div className="flex items-center gap-1.5 mt-1 flex-wrap min-w-0">
                                <Badge variant="outline" className="text-[10px] h-4 px-1.5 font-medium shrink-0">
                                  {config.label}
                                </Badge>
                                <span className="text-[11px] text-muted-foreground truncate max-w-[120px]">
                                  {TERMS.by} {activity.user?.name || TERMS.system}
                                </span>
                                <span className="text-[11px] text-muted-foreground/60 shrink-0">
                                  · {getRelativeTime(activity.createdAt)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
