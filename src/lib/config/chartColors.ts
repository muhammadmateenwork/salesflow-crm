/**
 * Chart color configuration.
 * Single source of truth for all chart-related colors.
 * Used by: DashboardPage, LeadsPage
 */

import { LEAD_STATUSES, LEAD_STATUS_KEYS } from './leadStatuses';

// Pipeline bar chart colors — derived from lead status config
export const PIPELINE_CHART_COLORS = LEAD_STATUS_KEYS.map(
  (key) => LEAD_STATUSES[key].barColor
);

// Won/Lost pie chart colors
export const PIE_CHART_COLORS = {
  won: LEAD_STATUSES.won.barColor,
  lost: LEAD_STATUSES.lost.barColor,
};

// General palette for miscellaneous charts
export const CHART_PALETTE = [
  '#10b981', // emerald
  '#0ea5e9', // sky
  '#f59e0b', // amber
  '#8b5cf6', // violet
  '#ef4444', // red
  '#06b6d4', // cyan
  '#f97316', // orange
  '#6366f1', // indigo
];
