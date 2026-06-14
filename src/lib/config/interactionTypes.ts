/**
 * Interaction type configuration.
 * Single source of truth for client interaction labels, icons, and colors.
 * Used by: ClientsPage, seed data
 */

import {
  Phone,
  Mail,
  Calendar,
  FileText,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type InteractionTypeKey = 'call' | 'email' | 'meeting' | 'note';

export interface InteractionTypeConfig {
  key: InteractionTypeKey;
  label: string;
  icon: LucideIcon;
  iconClass: string;
  badgeClass: string;
}

export const INTERACTION_TYPES: Record<InteractionTypeKey, InteractionTypeConfig> = {
  call: {
    key: 'call',
    label: 'Call',
    icon: Phone,
    iconClass: 'text-sky-600 dark:text-sky-400',
    badgeClass: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300',
  },
  email: {
    key: 'email',
    label: 'Email',
    icon: Mail,
    iconClass: 'text-violet-600 dark:text-violet-400',
    badgeClass: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300',
  },
  meeting: {
    key: 'meeting',
    label: 'Meeting',
    icon: Calendar,
    iconClass: 'text-emerald-600 dark:text-emerald-400',
    badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  },
  note: {
    key: 'note',
    label: 'Note',
    icon: FileText,
    iconClass: 'text-amber-600 dark:text-amber-400',
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  },
};
