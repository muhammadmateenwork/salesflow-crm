import { APP_LOCALE, APP_CURRENCY } from './config/app';
import { TERMS } from './config/labels';

// ─── Mongoose Document Formatting ────────────────────────────────────────────

/**
 * Check whether a value is a populated Mongoose sub-document
 * (has own enumerable keys like `name`, `email`) vs a raw ObjectId.
 * A raw ObjectId is technically an object but has no own enumerable keys
 * beyond what Mongoose adds internally. A populated doc will have at
 * least one user-facing field.
 */
function isPopulated(val: unknown): boolean {
  if (!val || typeof val !== 'object') return false;
  // Mongoose ObjectId instances or Buffers are objects but have no
  // enumerable data keys. Populated docs always have at least one
  // field beyond internal Mongoose metadata.
  const keys = Object.keys(val);
  return keys.length > 0;
}

// Helper to format a Mongoose document for API responses
// Ensures both id and _id are available for frontend compatibility
export function formatRecord(record: any): any {
  if (!record) return record;

  const result = { ...record };

  // Ensure _id and id are both available
  if (record._id) {
    result._id = typeof record._id === 'object' ? record._id.toString() : record._id;
    result.id = result._id;
  } else if (record.id) {
    result._id = record.id;
  }

  // Format populated user relations (assignedTo, managedBy, user)
  // Only process if the field is a populated object (has enumerable keys),
  // not a raw Mongoose ObjectId.
  if (record.assignedTo && isPopulated(record.assignedTo)) {
    result.assignedTo = formatRecord(record.assignedTo);
    result.assignedToId = result.assignedTo._id || result.assignedTo.id;
  } else if (record.assignedTo && typeof record.assignedTo === 'object') {
    // Unpopulated ObjectId — convert to string
    result.assignedTo = record.assignedTo.toString();
    result.assignedToId = result.assignedTo;
  }

  if (record.managedBy && isPopulated(record.managedBy)) {
    result.managedBy = formatRecord(record.managedBy);
    result.managedById = result.managedBy._id || result.managedBy.id;
  } else if (record.managedBy && typeof record.managedBy === 'object') {
    result.managedBy = record.managedBy.toString();
    result.managedById = result.managedBy;
  }

  if (record.user && isPopulated(record.user)) {
    result.user = formatRecord(record.user);
    result.userId = result.user._id || result.user.id;
  } else if (record.user && typeof record.user === 'object') {
    result.user = record.user.toString();
    result.userId = result.user;
  }

  // Format client relation - the frontend expects clientId to be the populated object
  if (record.client && isPopulated(record.client)) {
    result.clientId = formatRecord(record.client);
    delete result.client;
  } else if (record.client && typeof record.client === 'object') {
    // Unpopulated ObjectId — just convert to string
    result.clientId = record.client.toString();
    delete result.client;
  }

  // Format lead relation
  if (record.lead && isPopulated(record.lead)) {
    result.leadId = formatRecord(record.lead);
    delete result.lead;
  } else if (record.lead && typeof record.lead === 'object') {
    result.leadId = record.lead.toString();
    delete result.lead;
  }

  // Format task relation
  if (record.task && isPopulated(record.task)) {
    result.taskId = formatRecord(record.task);
    delete result.task;
  } else if (record.task && typeof record.task === 'object') {
    result.taskId = record.task.toString();
    delete result.task;
  }

  // Format interactions array
  if (record.interactions && Array.isArray(record.interactions)) {
    result.interactions = record.interactions.map((i: any) => formatRecord(i));
  }

  return result;
}

// Convert a Mongoose lean document to a plain object with _id as string
export function leanDoc(doc: any): any {
  if (!doc) return doc;
  if (Array.isArray(doc)) return doc.map(leanDoc);

  const result = doc.toObject ? doc.toObject() : { ...doc };
  if (result._id) result._id = result._id.toString();
  delete result.__v;
  return result;
}

// ─── Shared Formatting Utilities ─────────────────────────────────────────────

/**
 * Format a number as currency using the app's configured locale and currency.
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat(APP_LOCALE, {
    style: 'currency',
    currency: APP_CURRENCY,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Format a date string using the app's configured locale.
 */
export function formatDate(dateStr: string | Date, options?: Intl.DateTimeFormatOptions): string {
  const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
  const defaultOptions: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  };
  return date.toLocaleDateString(APP_LOCALE, options || defaultOptions);
}

/**
 * Get a relative time string (e.g. "2 hours ago", "3 days ago").
 */
export function getRelativeTime(dateStr: string | Date): string {
  const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  const diffWeek = Math.floor(diffDay / 7);
  const diffMonth = Math.floor(diffDay / 30);
  const diffYear = Math.floor(diffDay / 365);

  if (diffSec < 60) return TERMS.justNow;
  if (diffMin < 60) return TERMS.minutesAgo(diffMin);
  if (diffHour < 24) return TERMS.hoursAgo(diffHour);
  if (diffDay < 7) return TERMS.daysAgo(diffDay);
  if (diffWeek < 5) return TERMS.weeksAgo(diffWeek);
  if (diffMonth < 12) return TERMS.monthsAgo(diffMonth);
  return TERMS.yearsAgo(diffYear);
}

/**
 * Get initials from a name string (e.g. "John Smith" → "JS").
 */
export function getInitials(name: string): string {
  if (!name) return '?';
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

/**
 * Format a percentage value.
 */
export function formatPercentage(value: number, decimals = 1): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}%`;
}

/**
 * Format a number with compact notation (e.g. 1500 → "1.5K").
 */
export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat(APP_LOCALE, {
    notation: 'compact',
    compactDisplay: 'short',
  }).format(value);
}
