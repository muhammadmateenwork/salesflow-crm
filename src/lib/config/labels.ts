/**
 * UI labels and text configuration.
 * Single source of truth for all user-facing text strings.
 * Centralized here for easy localization (i18n) in the future.
 */

// ─── Common Actions ──────────────────────────────────────────────────────────

export const ACTIONS = {
  add: 'Add',
  save: 'Save',
  saving: 'Saving...',
  cancel: 'Cancel',
  delete: 'Delete',
  deleting: 'Deleting...',
  edit: 'Edit',
  create: 'Create',
  update: 'Update',
  close: 'Close',
  search: 'Search',
  filter: 'Filter',
  refresh: 'Refresh',
  retry: 'Retry',
  submit: 'Submit',
  signIn: 'Sign In',
  signOut: 'Sign Out',
  createAccount: 'Create Account',
  clearFilters: 'Clear filters',
  use: 'Use',
  viewDetails: 'View details',
  actions: 'Actions',
  log: 'Log',
  table: 'Table',
  board: 'Board',
} as const;

// ─── Common Terms ────────────────────────────────────────────────────────────

export const TERMS = {
  unassigned: 'Unassigned',
  noDueDate: 'No due date',
  noCompany: 'No company',
  or: 'or',
  by: 'by',
  system: 'System',
  you: 'You',
  allRightsReserved: 'All rights reserved.',
  searchHint: 'Search...',
  total: 'total',
  won: 'won',
  lost: 'lost',
  leads: 'leads',
  name: 'Name',
  email: 'Email',
  role: 'Role',
  created: 'Created',
  unknown: 'Unknown',
  company: 'Company',
  phone: 'Phone',
  status: 'Status',
  source: 'Source',
  assignedTo: 'Assigned To',
  client: 'Client',
  notes: 'Notes',
  address: 'Address',
  accountManager: 'Account Manager',
  manager: 'Manager',
  description: 'Description',
  priority: 'Priority',
  dueDate: 'Due Date',
  title: 'Title',
  nameCompany: 'Name / Company',
  notAvailable: 'N/A',
  defaultUser: 'User',
  navigationMenu: 'Navigation Menu',
  browsePages: 'Browse application pages',
  noData: '—',
  justNow: 'just now',
  minutesAgo: (n: number) => `${n}m ago`,
  hoursAgo: (n: number) => `${n}h ago`,
  daysAgo: (n: number) => `${n}d ago`,
  weeksAgo: (n: number) => `${n}w ago`,
  monthsAgo: (n: number) => `${n}mo ago`,
  yearsAgo: (n: number) => `${n}y ago`,
} as const;

// ─── Toast Messages ──────────────────────────────────────────────────────────

export const MESSAGES = {
  // Generic
  nameRequired: 'Name is required',
  emailRequired: 'Email is required',
  passwordRequired: 'Password is required',
  titleRequired: 'Title is required',

  // Leads
  leadsLoadFailed: 'Failed to load leads',
  leadSaveFailed: 'Failed to save lead',
  leadUpdated: 'Lead updated',
  leadCreated: 'Lead created',
  leadDeleted: 'Lead deleted',
  leadDeleteFailed: 'Failed to delete lead',
  noteAdded: 'Note added',
  noteAddFailed: 'Failed to add note',
  statusUpdateFailed: 'Failed to update status',
  movedTo: (label: string) => `Moved to ${label}`,

  // Clients
  clientsLoadFailed: 'Failed to load clients',
  clientSaveFailed: 'Failed to save client',
  clientUpdated: 'Client updated',
  clientCreated: 'Client created',
  clientDeleted: 'Client deleted',
  clientDeleteFailed: 'Failed to delete client',
  interactionAdded: 'Interaction added',
  interactionAddFailed: 'Failed to add interaction',

  // Tasks
  tasksLoadFailed: 'Failed to fetch tasks',
  taskCreateFailed: 'Failed to create task',
  taskUpdateFailed: 'Failed to update task',
  taskDeleted: 'Task deleted',
  taskDeleteFailed: 'Failed to delete task',
  taskCreated: 'Task created successfully',
  taskUpdated: 'Task updated successfully',
  taskMoveFailed: 'Failed to move task',
  taskMovedTo: (label: string) => `Task moved to ${label}`,

  // Users
  usersLoadFailed: 'Failed to fetch users',
  userCreated: 'User created successfully',
  userCreateFailed: 'Failed to create user',
  userUpdated: 'User updated successfully',
  userUpdateFailed: 'Failed to update user',
  userDeleted: 'User deleted successfully',
  userDeleteFailed: 'Failed to delete user',

  // Auth
  welcomeBack: 'Welcome back!',
  accountCreated: 'Account created successfully!',
  termsRequired: 'Please agree to the terms and conditions',
  loginFailed: 'Login failed',
  registrationFailed: 'Registration failed',
  invalidToken: 'Invalid token',
  apiCallFailed: 'API call failed',

  // Dashboard
  dashboardLoadFailed: 'Failed to load dashboard',
  unableToConnect: 'Unable to connect to the server...',

  // Notifications
  notificationsLoadFailed: 'Failed to load notifications',

  // Delete confirmations
  deleteConfirm: (entity: string) => `Are you sure you want to delete this ${entity}?`,
  deleteWarning: 'This action cannot be undone.',
  deleteDataWarning: 'All associated data will be permanently removed.',
} as const;

// ─── Placeholder Text ────────────────────────────────────────────────────────

export const PLACEHOLDERS = {
  // Lead form
  contactName: 'Contact name',
  companyName: 'Company name',
  email: 'email@company.com',
  phone: '+1 (555) 000-0000',
  leadValue: '0',
  selectSource: 'Select source',
  noClient: 'No client',
  leadNotes: 'Add any notes about this lead...',
  enterNote: 'Enter your note...',

  // Client form
  clientName: 'Client name',
  clientSearch: 'Search clients...',

  // Task form
  taskTitle: 'Task title',
  taskDescription: 'Task description (optional)',
  selectUser: 'Select user',
  taskSearch: 'Search tasks...',
  allStatuses: 'All Statuses',
  allPriorities: 'All Priorities',

  // User form
  userName: 'John Doe',
  userEmail: 'john@company.com',
  userSearch: 'Search users...',
  allRoles: 'All Roles',
  keepCurrentPassword: 'Leave blank to keep current',
  keepCurrentPasswordHint: 'leave blank to keep unchanged',
  minPassword: 'Minimum 6 characters',
  selectRole: 'Select your role',

  // Activity
  allActivityTypes: 'All Activity Types',
} as const;

// ─── Dialog Labels ───────────────────────────────────────────────────────────

export const DIALOGS = {
  // Lead
  updateLead: 'Update Lead',
  createLead: 'Create Lead',
  updateLeadDesc: 'Update lead information',
  addLeadDesc: 'Add a new lead to your pipeline',
  deleteLead: 'Delete Lead',

  // Client
  updateClient: 'Update Client',
  createClient: 'Add Client',
  updateClientDesc: 'Update client information',
  addClientDesc: 'Add a new client to your roster',
  deleteClient: 'Delete Client',

  // Task
  updateTask: 'Update Task',
  createTask: 'Create Task',
  updateTaskDesc: 'Update the task details below.',
  createTaskDesc: 'Fill in the details to create a new task.',
  deleteTask: 'Delete Task',

  // User
  updateUser: 'Update User',
  addUser: 'Add User',
  updateUserDesc: 'Update user details below.',
  addUserDesc: 'Fill in the details to add a new user.',
  deleteUser: 'Delete User',

  // Form fields
  fullName: 'Full Name *',
  emailLabel: 'Email *',
  passwordLabel: 'Password',
  roleLabel: 'Role',
  titleLabel: 'Title *',
} as const;

// ─── Empty State Messages ────────────────────────────────────────────────────

export const EMPTY_STATES = {
  noActivities: 'No activities found',
  noActivitiesHint: 'Try changing the filter...',
  noActivitiesFuture: 'Activities will appear here...',
  noUsers: 'No users found',
  noUsersHint: 'Try adjusting your search or filters',
  noUsersStart: 'Add a new user to get started',
  noClients: 'No clients yet',
  noMatchingClients: 'No matching clients',
  noLeads: 'No leads yet',
  noMatchingLeads: 'No matching leads',
  noTasks: 'No tasks found',
  noResults: 'No results found',
  tryAdjustingSearch: 'Try adjusting your search or filter criteria',
  addFirstLead: 'Get started by adding your first lead to the pipeline',
  tryAdjustingSearchCriteria: 'Try adjusting your search criteria',
  addFirstClient: 'Get started by adding your first client',
  createTaskToStart: 'Create a new task to get started',
  logFirstInteraction: 'Log your first interaction above',
} as const;

// ─── Page Titles & Descriptions ──────────────────────────────────────────────

export const PAGE_TITLES = {
  dashboard: { title: 'Dashboard', description: '' },
  leads: { title: 'Leads', description: 'Track and manage your sales pipeline' },
  clients: { title: 'Clients', description: 'Manage your client relationships' },
  tasks: { title: 'Tasks', description: '' },
  users: { title: 'User Management', description: 'Manage team members and their access roles' },
  activities: { title: 'Activity Log', description: 'Track all actions and changes across your CRM' },
} as const;

// ─── Dashboard Labels ────────────────────────────────────────────────────────

export const DASHBOARD = {
  totalRevenue: 'Total Revenue',
  activeDeals: 'Active Deals',
  totalClients: 'Total Clients',
  pendingTasks: 'Pending Tasks',
  pipelineStages: 'Pipeline Stages',
  pipelineDesc: 'Leads by current stage',
  wonVsLost: 'Won vs Lost',
  wonVsLostDesc: 'Deal outcome breakdown',
  noDealOutcomes: 'No deal outcomes yet',
  winRate: 'Win Rate',
  recentActivity: 'Recent Activity',
  recentActivityDesc: 'Latest actions across the CRM',
  noRecentActivity: 'No recent activities',
  salesPipeline: 'Sales Pipeline',
  salesPipelineDesc: 'Lead progression through stages',
  avgDeal: 'Avg Deal',
  inProgress: 'In Progress',
  addLead: 'Add Lead',
  addClient: 'Add Client',
  createTask: 'Create Task',
  viewRevenue: 'View revenue',
  viewDeals: 'View deals',
  viewClients: 'View clients',
  viewTasks: 'View tasks',
  viewAllActivities: 'View all activities',
  goodMorning: 'Good morning',
  goodAfternoon: 'Good afternoon',
  goodEvening: 'Good evening',
  vsLastMonth: 'vs last month',
  overdue: 'overdue',
  failedToLoad: 'Failed to load dashboard',
  unableToConnectShort: 'Unable to connect to the server...',
} as const;

// ─── Lead Labels ─────────────────────────────────────────────────────────────

export const LEADS = {
  addLead: 'Add Lead',
  editLead: 'Edit Lead',
  newLead: 'New Lead',
  searchLeads: 'Search leads...',
  allStatuses: 'All statuses',
  updateInfo: 'Update lead information',
  addNewInfo: 'Add a new lead to your pipeline',
  deleteLead: 'Delete Lead',
  dropHere: 'Drop here',
  noMatching: 'No matching leads',
  noneYet: 'No leads yet',
  valueLabel: 'Value',
  addNote: 'Add Note',
  addNoteDesc: 'Add a note to this lead',
} as const;

// ─── Client Labels ───────────────────────────────────────────────────────────

export const CLIENTS = {
  addClient: 'Add Client',
  contactInfo: 'Contact Information',
  overview: 'Overview',
  clientSince: 'Client Since',
  logInteraction: 'Log Interaction',
  interactionHistory: 'Interaction History',
  noInteractions: 'No interactions yet',
  phonePlaceholder: 'Phone number',
  addressPlaceholder: 'Street, City, State, ZIP',
  searchClients: 'Search clients...',
  updateClientInfo: 'Update client information',
  addNewClient: 'Add a new client to your roster',
  deleteClient: 'Delete Client',
  logFirstInteraction: 'Log your first interaction above',
} as const;

// ─── Task Labels ─────────────────────────────────────────────────────────────

export const TASKS = {
  overdue: 'Overdue',
  dueToday: 'Due today',
  dueTomorrow: 'Due tomorrow',
  dueInDays: (days: number) => `Due in ${days} days`,
  overdueBy: (days: number) => `Overdue by ${days}d`,
  dropTasksHere: 'Drop tasks here',
  noTasksFound: 'No tasks found',
  searchTasks: 'Search tasks...',
  allStatuses: 'All Statuses',
  allPriorities: 'All Priorities',
  updateTaskInfo: 'Update the task details below.',
  createTaskInfo: 'Fill in the details to create a new task.',
  deleteTask: 'Delete Task',
  createTaskToStart: 'Create a new task to get started',
} as const;

// ─── Activity Labels ─────────────────────────────────────────────────────────

export const ACTIVITIES = {
  today: 'Today',
  yesterday: 'Yesterday',
  thisWeek: 'This Week',
  thisMonth: 'This Month',
  older: 'Older',
  created: 'Created',
  updated: 'Updated',
  statusChanges: 'Status Changes',
  deleted: 'Deleted',
  timeline: 'Timeline',
  filterLabel: 'Filter:',
  allTypes: 'All Activity Types',
  activityCount: (count: number) => `${count} ${count === 1 ? 'activity' : 'activities'} found`,
} as const;

// ─── User Labels ─────────────────────────────────────────────────────────────

export const USERS = {
  totalUsers: 'Total Users',
  admins: 'Admins',
  salesReps: 'Sales Reps',
  searchUsers: 'Search users...',
  allRoles: 'All Roles',
  addUsers: 'Add User',
  deleteUsers: 'Delete User',
} as const;

// ─── Auth Labels ─────────────────────────────────────────────────────────────

export const AUTH = {
  welcomeBack: 'Welcome back',
  signInContinue: 'Sign in to your account to continue',
  emailPlaceholder: 'you@company.com',
  forgotPassword: 'Forgot password?',
  enterPassword: 'Enter your password',
  rememberMe: (days: number) => `Remember me for ${days} days`,
  signingIn: 'Signing in...',
  noAccount: "Don't have an account?",
  createAccount: 'Create account',
  getStarted: 'Get started',
  createAccountDesc: 'Create your account to start closing deals',
  fullName: 'Full name',
  fullNamePlaceholder: 'John Doe',
  createPassword: 'Create a strong password',
  confirmPassword: 'Confirm password',
  confirmPasswordPlaceholder: 'Confirm your password',
  passwordsMatch: 'Passwords match',
  passwordsNoMatch: 'Passwords do not match',
  termsOfService: 'Terms of Service',
  privacyPolicy: 'Privacy Policy',
  creatingAccount: 'Creating account...',
  alreadyHaveAccount: 'Already have an account?',
  demoCredentials: 'Demo Credentials',
  rememberMeDays: 30,
  passwordStrength: {
    weak: 'Weak',
    fair: 'Fair',
    good: 'Good',
    strong: 'Strong',
    excellent: 'Excellent',
  },
  agreeToTerms: 'I agree to the',
  and: 'and',
} as const;

// ─── Notification Labels ─────────────────────────────────────────────────────

export const NOTIFICATIONS = {
  title: 'Notifications',
  noNotifications: 'No notifications',
  allCaughtUp: "You're all caught up!",
  overdueTask: 'Overdue task',
  taskDeadlineApproaching: 'Task deadline approaching',
  newLeadAssigned: 'New lead assigned',
  recentActivity: 'Recent activity',
  newBadge: 'new',
  markAllAsRead: 'Mark all as read',
  badgeOverflowSuffix: '+',
  ariaLabel: 'Notifications',
} as const;

// ─── User Menu Labels ────────────────────────────────────────────────────────

export const USER_MENU = {
  profile: 'Profile',
  settings: 'Settings',
  whatsNew: "What's New",
  signOut: 'Sign Out',
  lightMode: 'Light mode',
  darkMode: 'Dark mode',
  collapse: 'Collapse',
  memberSince: 'Member Since',
} as const;

// ─── Loading States ──────────────────────────────────────────────────────────

export const LOADING = {
  loadingPage: 'Loading page...',
  preparingWorkspace: 'Preparing your workspace...',
} as const;
