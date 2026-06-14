'use client';

import React, { useState, useEffect, lazy, Suspense } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { PageKey } from '@/lib/config/navigation';
import { APP_FULL_NAME, SIDEBAR_WIDTH_EXPANDED, SIDEBAR_WIDTH_COLLAPSED } from '@/lib/config/app';
import { LOADING } from '@/lib/config/labels';

// Eager imports for auth pages (small, needed immediately)
import LoginPage from '@/components/crm/LoginPage';
import Sidebar from '@/components/crm/Sidebar';
import Header from '@/components/crm/Header';

// Lazy imports for heavy page components to reduce initial bundle size
const DashboardPage = lazy(() => import('@/components/crm/DashboardPage'));
const LeadsPage = lazy(() => import('@/components/crm/LeadsPage'));
const ClientsPage = lazy(() => import('@/components/crm/ClientsPage'));
const TasksPage = lazy(() => import('@/components/crm/TasksPage'));
const UsersPage = lazy(() => import('@/components/crm/UsersPage'));
const ActivitiesPage = lazy(() => import('@/components/crm/ActivitiesPage'));

type Page = PageKey;

/**
 * Professional inline page loader shown while lazy-loaded components are fetching.
 * Matches the app's emerald accent and keeps a minimal footprint.
 */
function PageLoader() {
  return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          <div className="h-8 w-8 rounded-full border-2 border-muted border-t-emerald-500 animate-spin" />
        </div>
        <p className="text-sm text-muted-foreground">{LOADING.loadingPage}</p>
      </div>
    </div>
  );
}

/**
 * Full-screen loading state shown while auth is being resolved.
 * Displays a branded, centered spinner with the app logo.
 */
function AppLoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-5">
        {/* Logo mark */}
        <div className="relative">
          <div className="h-14 w-14 rounded-2xl bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-600/20">
            <svg
              className="h-7 w-7 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          </div>
        </div>

        {/* Brand text */}
        <div className="text-center">
          <h1 className="font-bold text-lg tracking-tight">{APP_FULL_NAME}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{LOADING.preparingWorkspace}</p>
        </div>

        {/* Animated bar */}
        <div className="h-1 w-20 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/2 rounded-full bg-emerald-500 animate-[indeterminate_1.5s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  );
}

/**
 * Main application shell rendered once the user is authenticated.
 * Layout structure:
 *   - Fixed sidebar on desktop (260px / 72px), Sheet overlay on mobile
 *   - Header with breadcrumbs, search, and user actions
 *   - Scrollable main content area
 *   - Footer that sticks to bottom when content is short
 */
function AuthenticatedApp({ user, token, logout }: { user: NonNullable<ReturnType<typeof useAuth>['user']>; token: string; logout: () => void }) {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 1024);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const handlePageChange = (page: Page) => {
    setCurrentPage(page);
  };

  const handleToggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const handleSearch = (query: string) => {
    const q = query.toLowerCase();
    if (q.includes('lead') || q.includes('deal') || q.includes('pipeline')) {
      handlePageChange('leads');
    } else if (q.includes('client') || q.includes('customer')) {
      handlePageChange('clients');
    } else if (q.includes('task') || q.includes('todo') || q.includes('overdue')) {
      handlePageChange('tasks');
    } else if (q.includes('user') || q.includes('team') || q.includes('member')) {
      handlePageChange('users');
    } else if (q.includes('activit') || q.includes('log') || q.includes('history')) {
      handlePageChange('activities');
    } else {
      // Default to leads for generic search terms
      handlePageChange('leads');
    }
  };

  const renderPage = () => {
    const pageComponent = (() => {
      switch (currentPage) {
        case 'dashboard':
          return <DashboardPage onNavigate={(page, filter) => setCurrentPage(page)} />;
        case 'leads':
          return <LeadsPage />;
        case 'clients':
          return <ClientsPage />;
        case 'tasks':
          return <TasksPage />;
        case 'users':
          return user.role === 'admin' ? <UsersPage /> : <DashboardPage />;
        case 'activities':
          return <ActivitiesPage />;
        default:
          return <DashboardPage />;
      }
    })();
    return <Suspense fallback={<PageLoader />}>{pageComponent}</Suspense>;
  };

  return (
    <div className="min-h-screen flex bg-muted/30">
      {/* Sidebar – fixed on desktop, Sheet overlay on mobile */}
      <Sidebar
        currentPage={currentPage}
        onPageChange={handlePageChange}
        isOpen={sidebarOpen}
        onToggle={handleToggleSidebar}
        userRole={user.role}
        userName={user.name}
        onLogout={logout}
      />

      {/* Main content area – offset by sidebar width on desktop */}
      <div
        className="flex-1 flex flex-col min-h-screen transition-[margin] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]"
        style={{ marginLeft: isDesktop ? (sidebarOpen ? SIDEBAR_WIDTH_EXPANDED : SIDEBAR_WIDTH_COLLAPSED) : 0 }}
      >
        {/* Sticky header */}
        <Header
          user={user}
          onLogout={logout}
          onToggleSidebar={handleToggleSidebar}
          currentPage={currentPage}
          onNavigate={handlePageChange}
          onSearch={handleSearch}
        />

        {/* Scrollable content area */}
        <main className="flex-1 p-4 md:p-6 overflow-y-auto">
          {renderPage()}
        </main>

        {/* Footer – sticks to bottom when content is short */}
        <footer className="mt-auto border-t bg-background px-6 py-3 text-xs text-muted-foreground">
          <span>&copy; {new Date().getFullYear()} {APP_FULL_NAME}. All rights reserved.</span>
        </footer>
      </div>
    </div>
  );
}

/**
 * Root component that manages auth state and renders the appropriate view.
 */
function AppContent() {
  const { user, token, loading, logout } = useAuth();

  // 1. Loading state – auth is being resolved
  if (loading) {
    return <AppLoadingScreen />;
  }

  // 2. Unauthenticated – show login
  if (!user || !token) {
    return <LoginPage />;
  }

  // 3. Authenticated – show the main app shell
  return <AuthenticatedApp user={user} token={token} logout={logout} />;
}

export default function Home() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
