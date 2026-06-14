/**
 * User role configuration.
 * Single source of truth for user role labels, colors, and permissions.
 * Used by: UsersPage, Sidebar, auth checks
 */

import {
  Shield,
  Briefcase,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type UserRoleKey = 'admin' | 'sales';

export interface UserRoleConfig {
  key: UserRoleKey;
  label: string;
  icon: LucideIcon;
  badgeClass: string;
  iconClass: string;
  description: string;
}

export const USER_ROLES: Record<UserRoleKey, UserRoleConfig> = {
  admin: {
    key: 'admin',
    label: 'Administrator',
    icon: Shield,
    badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
    description: 'Full access to all features and settings',
  },
  sales: {
    key: 'sales',
    label: 'Sales Representative',
    icon: Briefcase,
    badgeClass: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300',
    iconClass: 'text-sky-600 dark:text-sky-400',
    description: 'Access to assigned leads, clients, and tasks',
  },
};

export const USER_ROLE_KEYS = Object.keys(USER_ROLES) as UserRoleKey[];
