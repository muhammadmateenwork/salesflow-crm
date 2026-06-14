/**
 * Lead pipeline status configuration.
 * Single source of truth for status labels, colors, icons, and ordering.
 * Used by: DashboardPage, LeadsPage, dashboard API route, Lead model
 */

import {
  PlusCircle,
  Phone,
  CheckCircle2,
  FileText,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type LeadStatusKey = 'new' | 'contacted' | 'qualified' | 'proposal_sent' | 'won' | 'lost';

export interface LeadStatusConfig {
  key: LeadStatusKey;
  label: string;
  barColor: string;
  badgeClass: string;
  dotClass: string;
  columnBg: string;
  columnBorder: string;
  icon: LucideIcon;
}

export const LEAD_STATUSES: Record<LeadStatusKey, LeadStatusConfig> = {
  new: {
    key: 'new',
    label: 'New',
    barColor: '#64748b',
    badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    dotClass: 'bg-slate-400',
    columnBg: 'bg-slate-50/50 dark:bg-slate-900/20',
    columnBorder: 'border-slate-200 dark:border-slate-800',
    icon: PlusCircle,
  },
  contacted: {
    key: 'contacted',
    label: 'Contacted',
    barColor: '#0ea5e9',
    badgeClass: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300',
    dotClass: 'bg-sky-400',
    columnBg: 'bg-sky-50/50 dark:bg-sky-900/20',
    columnBorder: 'border-sky-200 dark:border-sky-800',
    icon: Phone,
  },
  qualified: {
    key: 'qualified',
    label: 'Qualified',
    barColor: '#f59e0b',
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    dotClass: 'bg-amber-400',
    columnBg: 'bg-amber-50/50 dark:bg-amber-900/20',
    columnBorder: 'border-amber-200 dark:border-amber-800',
    icon: CheckCircle2,
  },
  proposal_sent: {
    key: 'proposal_sent',
    label: 'Proposal Sent',
    barColor: '#8b5cf6',
    badgeClass: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300',
    dotClass: 'bg-violet-400',
    columnBg: 'bg-violet-50/50 dark:bg-violet-900/20',
    columnBorder: 'border-violet-200 dark:border-violet-800',
    icon: FileText,
  },
  won: {
    key: 'won',
    label: 'Won',
    barColor: '#10b981',
    badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    dotClass: 'bg-emerald-400',
    columnBg: 'bg-emerald-50/50 dark:bg-emerald-900/20',
    columnBorder: 'border-emerald-200 dark:border-emerald-800',
    icon: Trophy,
  },
  lost: {
    key: 'lost',
    label: 'Lost',
    barColor: '#ef4444',
    badgeClass: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    dotClass: 'bg-red-400',
    columnBg: 'bg-red-50/50 dark:bg-red-900/20',
    columnBorder: 'border-red-200 dark:border-red-800',
    icon: XCircle,
  },
};

export const LEAD_STATUS_KEYS = Object.keys(LEAD_STATUSES) as LeadStatusKey[];

export const LEAD_SOURCES = ['Website', 'Referral', 'LinkedIn', 'Cold Call', 'Trade Show', 'Inbound', 'Other'] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];
