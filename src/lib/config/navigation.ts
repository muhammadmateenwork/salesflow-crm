/**
 * Navigation configuration.
 * Single source of truth for sidebar items, page labels, and routing.
 * Used by: Sidebar, Header, page.tsx
 */

import {
  LayoutDashboard,
  Crosshair,
  Building2,
  CheckSquare,
  Users,
  Activity,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type PageKey = 'dashboard' | 'leads' | 'clients' | 'tasks' | 'users' | 'activities';

export interface NavItem {
  key: PageKey;
  label: string;
  icon: LucideIcon;
  adminOnly: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, adminOnly: false },
  { key: 'leads', label: 'Leads', icon: Crosshair, adminOnly: false },
  { key: 'clients', label: 'Clients', icon: Building2, adminOnly: false },
  { key: 'tasks', label: 'Tasks', icon: CheckSquare, adminOnly: false },
  { key: 'users', label: 'Users', icon: Users, adminOnly: true },
  { key: 'activities', label: 'Activities', icon: Activity, adminOnly: false },
];

/** Get a page label by key — fallback to capitalized key */
export function getPageLabel(key: string): string {
  const item = NAV_ITEMS.find((n) => n.key === key);
  return item ? item.label : key.charAt(0).toUpperCase() + key.slice(1);
}
