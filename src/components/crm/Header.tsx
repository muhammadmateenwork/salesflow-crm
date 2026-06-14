'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useTheme } from 'next-themes';
import {
  Menu,
  LogOut,
  User,
  Bell,
  Search,
  Sun,
  Moon,
  Clock,
  UserPlus,
  AlertCircle,
  CheckCheck,
  Mail,
  Shield,
  Calendar,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getPageLabel } from '@/lib/config/navigation';
import { APP_NAME, NOTIFICATION_PANEL, NOTIFICATION_REFRESH_INTERVAL_MS, MOBILE_BREAKPOINT, API_BASE } from '@/lib/config/app';
import { NOTIFICATIONS, USER_MENU, ACTIONS, TERMS, PAGE_TITLES } from '@/lib/config/labels';
import { getInitials, getRelativeTime, formatDate } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
// Note: Popover & ScrollArea removed — notifications use custom panel now
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuShortcut,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from '@/components/ui/tooltip';
import { useAuth } from '@/context/AuthContext';

// ─── Types ───────────────────────────────────────────────────────────────────

interface HeaderProps {
  user: { name: string; email: string; role: string; _id?: string; createdAt?: string };
  onLogout: () => void;
  onToggleSidebar: () => void;
  currentPage?: string;
  onNavigate?: (page: string) => void;
  onSearch?: (query: string) => void;
}

interface Notification {
  id: string;
  type: 'task_due' | 'lead_assigned' | 'activity';
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
}

// ─── Notification Icon Map ───────────────────────────────────────────────────

const NOTIFICATION_ICONS: Record<string, React.ElementType> = {
  task_due: Clock,
  lead_assigned: UserPlus,
  activity: AlertCircle,
};

const NOTIFICATION_COLORS: Record<string, { icon: string; dot: string; bg: string }> = {
  task_due: {
    icon: 'text-amber-600 dark:text-amber-400',
    dot: 'bg-amber-500',
    bg: 'bg-amber-50 dark:bg-amber-900/20',
  },
  lead_assigned: {
    icon: 'text-emerald-600 dark:text-emerald-400',
    dot: 'bg-emerald-500',
    bg: 'bg-emerald-50 dark:bg-emerald-900/20',
  },
  activity: {
    icon: 'text-sky-600 dark:text-sky-400',
    dot: 'bg-sky-500',
    bg: 'bg-sky-50 dark:bg-sky-900/20',
  },
};

// ─── Notification Panel Component ────────────────────────────────────────────
// A self-contained panel rendered inside a Dialog on mobile and an absolute
// positioned dropdown on desktop.  Uses plain overflow-y-auto (no ScrollArea)
// for maximum reliability.

function NotificationPanel({
  notifications,
  unreadCount,
  markingAll,
  onMarkAsRead,
  onMarkAllAsRead,
  onRefresh,
  onClose,
}: {
  notifications: Notification[];
  unreadCount: number;
  markingAll: boolean;
  onMarkAsRead: (ids: string[]) => void;
  onMarkAllAsRead: () => void;
  onRefresh: () => void;
  onClose: () => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  return (
    <div
      className={cn(
        'flex flex-col bg-popover text-popover-foreground rounded-lg border shadow-lg overflow-hidden',
        // Mobile: nearly full width, Desktop: fixed width
        'w-[calc(100vw-2rem)]',
      )}
      style={{
        maxWidth: NOTIFICATION_PANEL.widthDesktop,
        maxHeight: `min(${NOTIFICATION_PANEL.maxHeightMobile}, ${NOTIFICATION_PANEL.maxHeightDesktop})`,
      }}
    >
      {/* ── Panel Header ── */}
      <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Bell className="h-4 w-4 shrink-0" />
          <h3 className="text-sm font-semibold truncate">{NOTIFICATIONS.title}</h3>
          {unreadCount > 0 && (
            <Badge className="bg-red-500 hover:bg-red-500 text-white text-[10px] h-5 px-1.5 shrink-0">
              {unreadCount}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[11px] text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
              onClick={onMarkAllAsRead}
              disabled={markingAll}
            >
              <CheckCheck className="h-3.5 w-3.5 mr-1" />
              {NOTIFICATIONS.markAllAsRead}
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* ── Notification List ── */}
      <div
        ref={listRef}
        className="flex-1 overflow-y-auto overflow-x-hidden"
        style={{ scrollbarGutter: 'stable' }}
      >
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4">
            <div className="h-12 w-12 rounded-full bg-muted/50 flex items-center justify-center mb-3">
              <Bell className="h-5 w-5 text-muted-foreground/40" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">{NOTIFICATIONS.noNotifications}</p>
            <p className="text-xs text-muted-foreground/60 mt-1">{NOTIFICATIONS.allCaughtUp}</p>
          </div>
        ) : (
          <div role="list" aria-label={NOTIFICATIONS.ariaLabel}>
            {notifications.map((notification, idx) => {
              const Icon = NOTIFICATION_ICONS[notification.type] || AlertCircle;
              const colors = NOTIFICATION_COLORS[notification.type] || NOTIFICATION_COLORS.activity;
              const isLast = idx === notifications.length - 1;

              return (
                <div
                  key={notification.id}
                  role="listitem"
                  className={cn(
                    'flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-muted/40',
                    !notification.read ? colors.bg : '',
                    !isLast ? 'border-b border-border/50' : ''
                  )}
                  onClick={() => {
                    if (!notification.read) onMarkAsRead([notification.id]);
                  }}
                >
                  {/* Icon circle */}
                  <div className="relative shrink-0 mt-0.5">
                    <div className={cn(
                      'h-8 w-8 rounded-full flex items-center justify-center',
                      !notification.read ? 'bg-background shadow-sm' : 'bg-muted/50'
                    )}>
                      <Icon className={cn('h-4 w-4', colors.icon)} />
                    </div>
                    {!notification.read && (
                      <span className={cn(
                        'absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-popover',
                        colors.dot
                      )} />
                    )}
                  </div>

                  {/* Text content */}
                  <div className="min-w-0 flex-1">
                    <p className={cn(
                      'text-[13px] leading-snug',
                      !notification.read ? 'font-semibold text-foreground' : 'font-normal text-muted-foreground'
                    )}>
                      <span className="line-clamp-1">{notification.title}</span>
                    </p>
                    <p className="text-xs text-muted-foreground/80 leading-relaxed mt-0.5 line-clamp-2">
                      {notification.description}
                    </p>
                    <p className="text-[11px] text-muted-foreground/50 mt-1">
                      {getRelativeTime(notification.timestamp)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Panel Footer ── */}
      {notifications.length > 0 && (
        <div className="shrink-0 border-t px-4 py-2">
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              'w-full text-xs h-8',
              unreadCount > 0
                ? 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20'
                : 'text-muted-foreground'
            )}
            onClick={unreadCount > 0 ? onMarkAllAsRead : onRefresh}
            disabled={markingAll}
          >
            {unreadCount > 0 ? (
              <>
                <CheckCheck className="h-3.5 w-3.5 mr-1.5" />
                {NOTIFICATIONS.markAllAsRead}
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5 mr-1.5" />
                {ACTIONS.refresh}
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Main Header Component ──────────────────────────────────────────────────

export default function Header({ user, onLogout, onToggleSidebar, currentPage, onNavigate, onSearch }: HeaderProps) {
  const { theme, setTheme } = useTheme();
  const { token } = useAuth();
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const notifPanelRef = useRef<HTMLDivElement>(null);

  // Theme is only available client-side
  const isClient = typeof window !== 'undefined' && theme !== undefined;

  // Detect mobile viewport
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Close notification panel on outside click
  useEffect(() => {
    if (!notificationsOpen) return;
    function handleClick(e: MouseEvent) {
      if (notifPanelRef.current && !notifPanelRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
    }
    // Delay so the opening click doesn't immediately close it
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleClick);
    }, 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleClick);
    };
  }, [notificationsOpen]);

  // Close notification panel on Escape
  useEffect(() => {
    if (!notificationsOpen) return;
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setNotificationsOpen(false);
    }
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [notificationsOpen]);

  // Fetch notifications from API (pauses when tab is hidden)
  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!token || document.hidden) return;
      try {
        const res = await fetch(`${API_BASE}/notifications`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok && !cancelled) {
          const data = await res.json();
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        }
      } catch {
        // Silently fail — notifications are non-critical
      }
    }

    load();
    const interval = setInterval(load, NOTIFICATION_REFRESH_INTERVAL_MS);
    // Reload when tab becomes visible again
    const handleVisibility = () => { if (!document.hidden) load(); };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [token]);

  // Manual refresh for notifications
  const refreshNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // Silently fail
    }
  }, [token]);

  // Mark specific notifications as read
  const markAsRead = useCallback(async (notificationIds: string[]) => {
    if (!token || notificationIds.length === 0) return;
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ notificationIds }),
      });
      if (res.ok) {
        setNotifications(prev =>
          prev.map(n =>
            notificationIds.includes(n.id) ? { ...n, read: true } : n
          )
        );
        setUnreadCount(prev => Math.max(0, prev - notificationIds.length));
      }
    } catch {
      // Silently fail
    }
  }, [token]);

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    if (!token || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ markAll: true }),
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        setUnreadCount(0);
      }
    } catch {
      // Silently fail
    } finally {
      setMarkingAll(false);
    }
  }, [token, unreadCount]);

  const initials = getInitials(user.name);
  const pageLabel = currentPage ? getPageLabel(currentPage) : PAGE_TITLES.dashboard.title;

  return (
    <header className="sticky top-0 z-30 h-13 border-b border-border/50 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center justify-between h-full px-4 md:px-6 gap-3">
        {/* ── Left: Toggle + Breadcrumb ── */}
        <div className="flex items-center gap-3 min-w-0 flex-shrink-0">
          {/* Mobile menu toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            className="lg:hidden h-8 w-8 text-muted-foreground hover:text-foreground"
          >
            <Menu className="h-4 w-4" />
            <span className="sr-only">Toggle navigation</span>
          </Button>

          {/* Breadcrumb */}
          <Breadcrumb>
            <BreadcrumbList className="text-sm">
              <BreadcrumbItem>
                <BreadcrumbLink
                  className="text-muted-foreground hover:text-foreground cursor-default text-sm"
                  onClick={(e) => e.preventDefault()}
                >
                  {APP_NAME}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="font-medium text-sm">
                  {pageLabel}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* ── Center: Global Search ── */}
        {!isMobile && (
          <div className="flex-1 max-w-sm mx-auto min-w-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (searchQuery.trim()) {
                  onSearch?.(searchQuery.trim());
                  setSearchQuery('');
                }
              }}
              className="relative"
            >
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={TERMS.searchHint}
                className={cn(
                  'pl-8 pr-12 h-8 bg-muted/40 border-0 text-sm focus-visible:ring-1 transition-colors duration-150',
                  searchFocused
                    ? 'focus-visible:ring-emerald-500/40 bg-muted/70'
                    : 'focus-visible:ring-ring'
                )}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2"
                tabIndex={-1}
              >
                <kbd className="inline-flex h-5 select-none items-center gap-0.5 rounded border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground pointer-events-none">
                  <span className="text-[9px]">⌘</span>K
                </kbd>
              </button>
            </form>
          </div>
        )}

        {/* ── Right: Actions ── */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {/* Mobile search toggle */}
          {isMobile && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground"
                onClick={() => {
                  setMobileSearchOpen((prev) => !prev);
                  setTimeout(() => mobileSearchInputRef.current?.focus(), 100);
                }}
              >
                <Search className="h-4 w-4" />
                <span className="sr-only">{ACTIONS.search}</span>
              </Button>
              {mobileSearchOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (searchQuery.trim()) {
                      onSearch?.(searchQuery.trim());
                      setSearchQuery('');
                      setMobileSearchOpen(false);
                    }
                  }}
                  className="flex items-center gap-1"
                >
                  <Input
                    ref={mobileSearchInputRef}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={TERMS.searchHint}
                    className="h-8 w-36 text-sm"
                    autoFocus
                  />
                  <Button
                    type="submit"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground"
                  >
                    <Search className="h-4 w-4" />
                  </Button>
                </form>
              )}
            </>
          )}

          {/* Notifications — Bell button + dropdown panel */}
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground relative"
              onClick={() => setNotificationsOpen(prev => !prev)}
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-red-500 text-[9px] font-bold text-white flex items-center justify-center">
                  {unreadCount > NOTIFICATION_PANEL.badgeOverflowThreshold
                    ? `${NOTIFICATION_PANEL.badgeOverflowThreshold}${NOTIFICATIONS.badgeOverflowSuffix}`
                    : unreadCount}
                </span>
              )}
              <span className="sr-only">{NOTIFICATIONS.title}</span>
            </Button>

            {/* Notification dropdown panel (shared for both mobile & desktop) */}
            {notificationsOpen && (
              <div
                ref={notifPanelRef}
                className="absolute right-0 top-full mt-2 z-50 animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-150"
              >
                <NotificationPanel
                  notifications={notifications}
                  unreadCount={unreadCount}
                  markingAll={markingAll}
                  onMarkAsRead={markAsRead}
                  onMarkAllAsRead={markAllAsRead}
                  onRefresh={refreshNotifications}
                  onClose={() => setNotificationsOpen(false)}
                />
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          {isClient && (
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {theme === 'dark' ? USER_MENU.lightMode : USER_MENU.darkMode}
              </TooltipContent>
            </Tooltip>
          )}

          {/* Divider */}
          <div className="h-5 w-px bg-border mx-1 hidden md:block" />

          {/* User Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="flex items-center gap-2 px-1.5 h-8 hover:bg-muted/50 min-w-0"
              >
                <Avatar className="h-7 w-7 flex-shrink-0">
                  <AvatarFallback className="bg-emerald-600/80 text-white text-[10px] font-medium">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:flex flex-col items-start min-w-0">
                  <span className="text-[13px] font-medium leading-none truncate max-w-[100px]">
                    {user.name}
                  </span>
                  <span className="text-[10px] text-muted-foreground capitalize leading-none mt-0.5 truncate max-w-[100px]">
                    {user.role}
                  </span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{user.name}</p>
                    <Badge
                      variant="secondary"
                      className={cn(
                        'text-[10px] h-4 px-1.5 capitalize',
                        user.role === 'admin'
                          ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                          : ''
                      )}
                    >
                      {user.role}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => setProfileOpen(true)}
                >
                  <User className="mr-2 h-4 w-4" />
                  {USER_MENU.profile}
                  <DropdownMenuShortcut>⇧⌘P</DropdownMenuShortcut>
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-500/10"
                onClick={onLogout}
              >
                <LogOut className="mr-2 h-4 w-4" />
                {USER_MENU.signOut}
                <DropdownMenuShortcut>⇧⌘Q</DropdownMenuShortcut>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Profile Dialog */}
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{USER_MENU.profile}</DialogTitle>
            <DialogDescription>
              {USER_MENU.profile} — {user.name}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="bg-emerald-600/80 text-white text-lg font-medium">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="text-center">
              <p className="text-base font-semibold">{user.name}</p>
            </div>
          </div>
          <Separator />
          <div className="space-y-3 py-2">
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{TERMS.email}</p>
                <p className="text-sm truncate">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Shield className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{TERMS.role}</p>
                <Badge
                  variant="secondary"
                  className={cn(
                    'text-[11px] h-5 px-2 capitalize mt-0.5',
                    user.role === 'admin'
                      ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                      : ''
                  )}
                >
                  {user.role}
                </Badge>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{USER_MENU.memberSince}</p>
                <p className="text-sm">{user.createdAt ? formatDate(user.createdAt) : TERMS.notAvailable}</p>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}
