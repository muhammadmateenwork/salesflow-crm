/**
 * Activity type configuration.
 * Single source of truth for activity type labels, icons, and colors.
 * Used by: ActivitiesPage, DashboardPage, seed data, API routes
 */

import {
  UserPlus,
  UserCog,
  TrendingUp,
  StickyNote,
  CheckSquare,
  MessageSquare,
  Zap,
  XCircle,
  Pencil,
  Trash2,
  ArrowRightLeft,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type ActivityTypeKey =
  | 'lead_created'
  | 'lead_updated'
  | 'lead_status_changed'
  | 'lead_deleted'
  | 'client_created'
  | 'client_updated'
  | 'client_deleted'
  | 'task_created'
  | 'task_updated'
  | 'task_status_changed'
  | 'task_completed'
  | 'task_deleted'
  | 'note_added'
  | 'interaction_added'
  | 'deal_won'
  | 'deal_lost';

export interface ActivityTypeConfig {
  key: ActivityTypeKey;
  label: string;
  icon: LucideIcon;
  color: string;
  bgClass: string;
  iconClass: string;
}

export const ACTIVITY_TYPES: Record<ActivityTypeKey, ActivityTypeConfig> = {
  lead_created: {
    key: 'lead_created',
    label: 'Lead Created',
    icon: UserPlus,
    color: '#0ea5e9',
    bgClass: 'bg-sky-50 dark:bg-sky-900/20',
    iconClass: 'text-sky-600 dark:text-sky-400',
  },
  lead_updated: {
    key: 'lead_updated',
    label: 'Lead Updated',
    icon: Pencil,
    color: '#8b5cf6',
    bgClass: 'bg-violet-50 dark:bg-violet-900/20',
    iconClass: 'text-violet-600 dark:text-violet-400',
  },
  lead_status_changed: {
    key: 'lead_status_changed',
    label: 'Lead Status Changed',
    icon: ArrowRightLeft,
    color: '#f59e0b',
    bgClass: 'bg-amber-50 dark:bg-amber-900/20',
    iconClass: 'text-amber-600 dark:text-amber-400',
  },
  lead_deleted: {
    key: 'lead_deleted',
    label: 'Lead Deleted',
    icon: Trash2,
    color: '#ef4444',
    bgClass: 'bg-red-50 dark:bg-red-900/20',
    iconClass: 'text-red-600 dark:text-red-400',
  },
  client_created: {
    key: 'client_created',
    label: 'Client Created',
    icon: UserCog,
    color: '#10b981',
    bgClass: 'bg-emerald-50 dark:bg-emerald-900/20',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  client_updated: {
    key: 'client_updated',
    label: 'Client Updated',
    icon: Pencil,
    color: '#10b981',
    bgClass: 'bg-emerald-50 dark:bg-emerald-900/20',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  client_deleted: {
    key: 'client_deleted',
    label: 'Client Deleted',
    icon: Trash2,
    color: '#ef4444',
    bgClass: 'bg-red-50 dark:bg-red-900/20',
    iconClass: 'text-red-600 dark:text-red-400',
  },
  task_created: {
    key: 'task_created',
    label: 'Task Created',
    icon: CheckSquare,
    color: '#8b5cf6',
    bgClass: 'bg-violet-50 dark:bg-violet-900/20',
    iconClass: 'text-violet-600 dark:text-violet-400',
  },
  task_updated: {
    key: 'task_updated',
    label: 'Task Updated',
    icon: Pencil,
    color: '#f59e0b',
    bgClass: 'bg-amber-50 dark:bg-amber-900/20',
    iconClass: 'text-amber-600 dark:text-amber-400',
  },
  task_status_changed: {
    key: 'task_status_changed',
    label: 'Task Status Changed',
    icon: ArrowRightLeft,
    color: '#0ea5e9',
    bgClass: 'bg-sky-50 dark:bg-sky-900/20',
    iconClass: 'text-sky-600 dark:text-sky-400',
  },
  task_completed: {
    key: 'task_completed',
    label: 'Task Completed',
    icon: CheckSquare,
    color: '#10b981',
    bgClass: 'bg-emerald-50 dark:bg-emerald-900/20',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  task_deleted: {
    key: 'task_deleted',
    label: 'Task Deleted',
    icon: Trash2,
    color: '#ef4444',
    bgClass: 'bg-red-50 dark:bg-red-900/20',
    iconClass: 'text-red-600 dark:text-red-400',
  },
  note_added: {
    key: 'note_added',
    label: 'Note Added',
    icon: StickyNote,
    color: '#f59e0b',
    bgClass: 'bg-amber-50 dark:bg-amber-900/20',
    iconClass: 'text-amber-600 dark:text-amber-400',
  },
  interaction_added: {
    key: 'interaction_added',
    label: 'Interaction Logged',
    icon: MessageSquare,
    color: '#0ea5e9',
    bgClass: 'bg-sky-50 dark:bg-sky-900/20',
    iconClass: 'text-sky-600 dark:text-sky-400',
  },
  deal_won: {
    key: 'deal_won',
    label: 'Deal Won',
    icon: Zap,
    color: '#10b981',
    bgClass: 'bg-emerald-50 dark:bg-emerald-900/20',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  deal_lost: {
    key: 'deal_lost',
    label: 'Deal Lost',
    icon: XCircle,
    color: '#ef4444',
    bgClass: 'bg-red-50 dark:bg-red-900/20',
    iconClass: 'text-red-600 dark:text-red-400',
  },
};
