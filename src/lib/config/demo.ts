/**
 * Demo credentials configuration.
 * Only used when SHOW_DEMO_CREDENTIALS is true (development mode).
 */

export const DEMO_CREDENTIALS = {
  admin: {
    email: 'admin@salesflow.com',
    password: 'admin123',
    roleLabel: 'Admin',
  },
  sales: {
    email: 'sarah@salesflow.com',
    password: 'sales123',
    roleLabel: 'Sales',
  },
} as const;

/** Demo user data used by seed.ts */
export const DEMO_USERS = {
  admin: {
    name: 'Marcus Chen',
    email: 'admin@salesflow.com',
    password: 'admin123',
    role: 'admin' as const,
  },
  sales1: {
    name: 'Sarah Johnson',
    email: 'sarah@salesflow.com',
    password: 'sales123',
    role: 'sales' as const,
  },
  sales2: {
    name: 'David Martinez',
    email: 'david@salesflow.com',
    password: 'sales123',
    role: 'sales' as const,
  },
  sales3: {
    name: 'Emily Davis',
    email: 'emily@salesflow.com',
    password: 'sales123',
    role: 'sales' as const,
  },
} as const;
