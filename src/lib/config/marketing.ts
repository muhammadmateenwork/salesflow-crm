/**
 * Marketing / feature copy configuration.
 * Single source of truth for all marketing text on login/register pages.
 */

import { GitBranch, BarChart3, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface FeatureItem {
  icon: LucideIcon;
  title: string;
  description: string;
}

export const FEATURES: FeatureItem[] = [
  {
    icon: GitBranch,
    title: 'Pipeline Management',
    description: 'Visualize and manage your entire sales pipeline with drag-and-drop simplicity.',
  },
  {
    icon: BarChart3,
    title: 'Client Analytics',
    description: 'Deep insights into client behavior, deal velocity, and revenue forecasting.',
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    description: 'Coordinate seamlessly across teams with shared views, notes, and activities.',
  },
];

// ─── Login Page Marketing ────────────────────────────────────────────────────

export const LOGIN_HEADLINE = 'Your sales pipeline,';
export const LOGIN_HEADLINE_HIGHLIGHT = 'simplified.';
export const LOGIN_DESCRIPTION =
  'The modern CRM platform that helps teams close deals faster and build stronger client relationships.';
export const LOGIN_FOOTER_TEXT =
  'A modern CRM platform for managing your sales pipeline and client relationships.';

// ─── Register Page Marketing ─────────────────────────────────────────────────

export const REGISTER_HEADLINE_BEFORE = 'Start growing';
export const REGISTER_HEADLINE_HIGHLIGHT = 'your business';
export const REGISTER_DESCRIPTION =
  'Join thousands of sales teams who use SalesFlow to streamline their pipeline and close more deals.';
export const REGISTER_FOOTER_TEXT =
  'A modern CRM platform built for growing sales teams.';
