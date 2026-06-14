/**
 * Task status and priority configuration.
 * Single source of truth for task-related labels, colors, and ordering.
 * Used by: TasksPage, DashboardPage, Task model
 */

import {
  Circle,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type TaskStatusKey = 'pending' | 'in_progress' | 'completed';

export interface TaskStatusConfig {
  key: TaskStatusKey;
  label: string;
  icon: LucideIcon;
  dotClass: string;
  badgeClass: string;
  bgClass: string;
}

export const TASK_STATUSES: Record<TaskStatusKey, TaskStatusConfig> = {
  pending: {
    key: 'pending',
    label: 'Pending',
    icon: Circle,
    dotClass: 'bg-amber-400',
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    bgClass: 'bg-amber-50 dark:bg-amber-900/20',
  },
  in_progress: {
    key: 'in_progress',
    label: 'In Progress',
    icon: Clock,
    dotClass: 'bg-sky-400',
    badgeClass: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300',
    bgClass: 'bg-sky-50 dark:bg-sky-900/20',
  },
  completed: {
    key: 'completed',
    label: 'Completed',
    icon: CheckCircle2,
    dotClass: 'bg-emerald-400',
    badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    bgClass: 'bg-emerald-50 dark:bg-emerald-900/20',
  },
};

export const TASK_STATUS_KEYS = Object.keys(TASK_STATUSES) as TaskStatusKey[];

// ─── Priority ────────────────────────────────────────────────────────────────

export type TaskPriorityKey = 'low' | 'medium' | 'high';

export interface TaskPriorityConfig {
  key: TaskPriorityKey;
  label: string;
  icon: LucideIcon;
  dotClass: string;
  badgeClass: string;
  order: number;
}

export const TASK_PRIORITIES: Record<TaskPriorityKey, TaskPriorityConfig> = {
  low: {
    key: 'low',
    label: 'Low',
    icon: AlertCircle,
    dotClass: 'bg-slate-400',
    badgeClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    order: 0,
  },
  medium: {
    key: 'medium',
    label: 'Medium',
    icon: AlertCircle,
    dotClass: 'bg-amber-400',
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    order: 1,
  },
  high: {
    key: 'high',
    label: 'High',
    icon: AlertCircle,
    dotClass: 'bg-red-400',
    badgeClass: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    order: 2,
  },
};

export const TASK_PRIORITY_KEYS = Object.keys(TASK_PRIORITIES) as TaskPriorityKey[];
