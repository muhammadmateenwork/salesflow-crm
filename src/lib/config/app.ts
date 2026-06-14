/**
 * Application-wide configuration constants.
 * Single source of truth for brand, locale, infrastructure, and UI settings.
 */

// ─── Branding ────────────────────────────────────────────────────────────────

export const APP_NAME = 'SalesFlow';
export const APP_FULL_NAME = 'SalesFlow CRM';
export const APP_SUBTITLE = 'CRM';
export const APP_META_DESCRIPTION =
  'Modern CRM system for managing leads, clients, tasks, and sales activities';

// ─── Locale & Currency ───────────────────────────────────────────────────────

export const APP_LOCALE = process.env.NEXT_PUBLIC_LOCALE || 'en-US';
export const APP_CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || 'USD';
export const APP_LANG = process.env.NEXT_PUBLIC_LANG || 'en';

// ─── API ─────────────────────────────────────────────────────────────────────

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '/api';

// ─── Layout ──────────────────────────────────────────────────────────────────

export const SIDEBAR_WIDTH_EXPANDED = 260;
export const SIDEBAR_WIDTH_COLLAPSED = 72;

// ─── Auth ────────────────────────────────────────────────────────────────────

export const TOKEN_EXPIRY = process.env.JWT_EXPIRY || '7d';
export const BCRYPT_SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10);
export const STORAGE_KEY_TOKEN = 'crm_token';
export const STORAGE_KEY_USER = 'crm_user';

// ─── Feature Flags ───────────────────────────────────────────────────────────

export const SHOW_DEMO_CREDENTIALS = true;

// ─── Notifications ───────────────────────────────────────────────────────────

export const NOTIFICATION_REFRESH_INTERVAL_MS = 60_000;
export const NOTIFICATION_MAX_COUNT = 10;
export const NOTIFICATION_LIMIT_PER_CATEGORY = 5;
export const NOTIFICATION_LEAD_WINDOW_MS = 3 * 24 * 60 * 60 * 1000; // 3 days
export const NOTIFICATION_LEAD_LIMIT = 3;

/** UI sizing for the notification panel dropdown */
export const NOTIFICATION_PANEL = {
  /** Maximum height on mobile (vh-based) */
  maxHeightMobile: '80vh',
  /** Maximum height on desktop (px-based) */
  maxHeightDesktop: '420px',
  /** Panel width on desktop */
  widthDesktop: '360px',
  /** Badge count overflow threshold — shows "N+" above this */
  badgeOverflowThreshold: 9,
} as const;

// ─── Pagination ──────────────────────────────────────────────────────────────

export const ACTIVITY_PAGE_SIZE = 50;
export const DASHBOARD_RECENT_ACTIVITY_COUNT = 6;

// ─── Database ────────────────────────────────────────────────────────────────

export const DB_POOL_CONFIG = {
  maxPoolSize: parseInt(process.env.DB_MAX_POOL_SIZE || '10', 10),
  minPoolSize: parseInt(process.env.DB_MIN_POOL_SIZE || '2', 10),
  serverSelectionTimeoutMS: parseInt(process.env.DB_TIMEOUT || '10000', 10),
  socketTimeoutMS: parseInt(process.env.DB_SOCKET_TIMEOUT || '45000', 10),
};

// ─── UI Constants ──────────────────────────────────────────────────────────────

/** Mobile breakpoint (px) — shared between Sidebar and Header */
export const MOBILE_BREAKPOINT = 1024;

/** Badge polling interval for sidebar counts (ms) */
export const SIDEBAR_BADGE_POLL_INTERVAL_MS = 30_000;

/** Milliseconds per day — used for date calculations */
export const MS_PER_DAY = 86_400_000;

/** Greeting hour thresholds */
export const GREETING_MORNING_END = 12;
export const GREETING_AFTERNOON_END = 17;

/** Primary button class — emerald brand accent */
export const PRIMARY_BUTTON_CLASS = 'bg-emerald-600/90 hover:bg-emerald-700 text-white';

/** Kanban drag activation distance (px) */
export const KANBAN_DRAG_DISTANCE = 8;

/** Chart layout constants */
export const PIPELINE_BAR_SIZE = 24;
export const PIE_CHART_INNER_RADIUS = 56;
export const PIE_CHART_OUTER_RADIUS = 80;
export const PIE_CHART_PADDING_ANGLE = 3;
export const CHART_MARGIN = { top: 0, right: 20, left: 0, bottom: 0 } as const;

// ─── Downloads ───────────────────────────────────────────────────────────────

export const DOWNLOAD_URL = '/salesflow-crm.zip'; // Available via direct URL, no UI button
