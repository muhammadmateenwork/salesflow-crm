'use client';

import React, { useEffect, useState } from 'react';
import {
  Zap,
  ChevronsLeft,
  ChevronsRight,
  LogOut,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, getPageLabel, PageKey } from '@/lib/config/navigation';
import type { NavItem as ConfigNavItem } from '@/lib/config/navigation';
import { APP_NAME, APP_SUBTITLE, SIDEBAR_WIDTH_EXPANDED, SIDEBAR_WIDTH_COLLAPSED, STORAGE_KEY_TOKEN, MOBILE_BREAKPOINT, SIDEBAR_BADGE_POLL_INTERVAL_MS, API_BASE } from '@/lib/config/app';
import { USER_MENU, TERMS } from '@/lib/config/labels';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';

export type Page = PageKey;

interface SidebarProps {
  currentPage: Page;
  onPageChange: (page: Page) => void;
  isOpen: boolean;
  onToggle: () => void;
  userRole: string;
  userName?: string;
  onLogout?: () => void;
}

interface BadgeNavItem extends ConfigNavItem {
  badge?: string;
  badgeVariant?: 'default' | 'secondary' | 'destructive' | 'outline';
}

/* ------------------------------------------------------------------ */
/*  SidebarContent – shared between mobile sheet & desktop aside       */
/* ------------------------------------------------------------------ */

function SidebarContent({
  currentPage,
  onPageChange,
  isOpen,
  onToggle,
  userRole,
  userName,
  onLogout,
  isMobile = false,
  items,
}: SidebarProps & { isMobile?: boolean; items: BadgeNavItem[] }) {
  const initials = userName
    ? userName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : '?';

  const filteredItems = items.filter((item) => !item.adminOnly || userRole === 'admin');

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-400 select-none">
      {/* ── Logo ── */}
      <div className="flex-shrink-0 h-14 flex items-center gap-3 px-4 border-b border-white/[0.06]">
        <div className="flex-shrink-0 h-7 w-7 rounded-md bg-emerald-600/90 flex items-center justify-center">
          <Zap className="h-4 w-4 text-white" />
        </div>
        {isOpen && (
          <div className="flex flex-col overflow-hidden">
            <span className="font-medium text-[13px] text-slate-200 tracking-tight whitespace-nowrap">
              {APP_NAME}
            </span>
            <span className="text-[10px] text-slate-600 uppercase tracking-widest font-medium leading-none mt-0.5">
              {APP_SUBTITLE}
            </span>
          </div>
        )}
      </div>

      {/* ── Navigation ── */}
      <ScrollArea className="flex-1 py-2 px-2">
        <nav className="space-y-px" role="navigation" aria-label="Main navigation">
          {filteredItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.key;

            const navButton = (
              <button
                key={item.key}
                onClick={() => onPageChange(item.key)}
                className={cn(
                  'relative w-full flex items-center gap-3 rounded-md text-[13px] font-medium transition-all duration-150 group min-w-0',
                  isOpen ? 'px-3 py-[7px]' : 'px-0 py-2 justify-center',
                  isActive
                    ? 'bg-emerald-500/[0.08] text-emerald-400'
                    : 'text-slate-500 hover:bg-white/[0.04] hover:text-slate-300'
                )}
              >
                {/* Left‑border active indicator */}
                {isActive && (
                  <span
                    className={cn(
                      'absolute top-1/2 -translate-y-1/2 rounded-r-full bg-emerald-500',
                      isOpen ? 'left-0 h-4 w-[2px]' : 'left-0 h-3.5 w-[2px]'
                    )}
                  />
                )}

                <Icon
                  className={cn(
                    'flex-shrink-0 transition-colors',
                    isOpen ? 'h-[17px] w-[17px]' : 'h-5 w-5',
                    isActive ? 'text-emerald-400' : 'text-slate-600 group-hover:text-slate-300'
                  )}
                />

                {isOpen && (
                  <span className="whitespace-nowrap overflow-hidden flex-1 text-left">
                    {item.label}
                  </span>
                )}

                {/* Badge (expanded) */}
                {item.badge && isOpen && (
                  <Badge
                    variant={item.badgeVariant || 'default'}
                    className={cn(
                      'ml-auto flex-shrink-0 h-4.5 min-w-[18px] px-1.5 text-[10px] font-medium tabular-nums',
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-300/90 border-emerald-500/20'
                        : 'bg-white/[0.06] text-slate-500 border-white/[0.08]'
                    )}
                  >
                    {item.badge}
                  </Badge>
                )}

                {/* Badge dot (collapsed) */}
                {item.badge && !isOpen && Number(item.badge) > 0 && (
                  <span className="absolute top-1 right-1 h-[5px] w-[5px] rounded-full bg-emerald-500" />
                )}
              </button>
            );

            // Tooltip when collapsed & not mobile
            if (!isOpen && !isMobile) {
              return (
                <Tooltip key={item.key} delayDuration={0}>
                  <TooltipTrigger asChild>{navButton}</TooltipTrigger>
                  <TooltipContent
                    side="right"
                    sideOffset={10}
                    className="bg-slate-800 text-white border-slate-700 text-xs"
                  >
                    {item.label}
                    {item.badge && Number(item.badge) > 0 && (
                      <span className="ml-1.5 text-emerald-400">({item.badge})</span>
                    )}
                  </TooltipContent>
                </Tooltip>
              );
            }

            return navButton;
          })}
        </nav>
      </ScrollArea>

      {/* ── User Profile ── */}
      <div className="flex-shrink-0 border-t border-white/[0.06] px-3 py-3">
        <div className="flex items-center gap-3">
          {/* Avatar + online dot */}
          <div className="relative flex-shrink-0">
            <Avatar className={cn('border border-white/10', isOpen ? 'h-7 w-7' : 'h-7 w-7')}>
              <AvatarFallback className="bg-emerald-600/80 text-white text-[10px] font-medium">
                {initials}
              </AvatarFallback>
            </Avatar>
            <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 border-2 border-slate-950" />
          </div>

          {/* Name + role (expanded) */}
          {isOpen && (
            <div className="flex-1 min-w-0 overflow-hidden">
              <p className="text-[13px] font-medium text-slate-200 truncate whitespace-nowrap leading-tight">
                {userName || TERMS.defaultUser}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Shield className="h-3 w-3 text-emerald-500/70 flex-shrink-0" />
                <span className="text-[11px] text-slate-600 capitalize truncate whitespace-nowrap">
                  {userRole}
                </span>
              </div>
            </div>
          )}

          {/* Logout button (expanded) */}
          {isOpen && onLogout && (
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onLogout}
                  className="h-7 w-7 text-slate-600 hover:text-red-400 hover:bg-red-500/10 flex-shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="bg-slate-800 text-white border-slate-700/50 text-xs">
                {USER_MENU.signOut}
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>

      {/* ── Collapse Toggle (desktop only) ── */}
      {!isMobile && (
        <div className="flex-shrink-0 border-t border-white/[0.06] px-2 py-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggle}
            className={cn(
              'w-full justify-center text-slate-600 hover:text-slate-300 hover:bg-white/[0.04] h-8',
              isOpen && 'gap-2'
            )}
          >
            {isOpen ? (
              <>
                <ChevronsLeft className="h-4 w-4" />
                <span className="text-xs">{USER_MENU.collapse}</span>
              </>
            ) : (
              <ChevronsRight className="h-4 w-4" />
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sidebar – top-level component                                     */
/* ------------------------------------------------------------------ */

export default function Sidebar({
  currentPage,
  onPageChange,
  isOpen,
  onToggle,
  userRole,
  userName,
  onLogout,
}: SidebarProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [badgeItems, setBadgeItems] = useState<BadgeNavItem[]>(NAV_ITEMS as BadgeNavItem[]);

  // Detect mobile viewport
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch counts for sidebar badges – single lightweight call with 30s polling
  // Only refetches on auth change (token read from localStorage each time)
  useEffect(() => {
    let cancelled = false;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    async function fetchBadgeCounts() {
      try {
        const token = localStorage.getItem(STORAGE_KEY_TOKEN);
        if (!token) return;

        const res = await fetch(`${API_BASE}/counts`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok && !cancelled) {
          const data = await res.json();
          setBadgeItems(
            (NAV_ITEMS as BadgeNavItem[]).map((item) => {
              if (item.key === 'leads') return { ...item, badge: String(data.leads || 0), badgeVariant: 'default' as const };
              if (item.key === 'clients') return { ...item, badge: String(data.clients || 0), badgeVariant: 'secondary' as const };
              if (item.key === 'tasks') return { ...item, badge: String(data.pendingTasks || 0), badgeVariant: 'outline' as const };
              return item;
            })
          );
        }
      } catch {
        // Silently fail – badges will show 0
      }
    }

    fetchBadgeCounts();
    intervalId = setInterval(fetchBadgeCounts, SIDEBAR_BADGE_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  // ── Mobile: Sheet overlay ──
  if (isMobile) {
    return (
      <Sheet open={isOpen} onOpenChange={(open) => !open && onToggle()}>
        <SheetContent side="left" className="p-0 w-72 border-0 bg-slate-950 max-h-screen overflow-hidden">
          <SheetHeader className="sr-only">
            <SheetTitle>{TERMS.navigationMenu}</SheetTitle>
            <SheetDescription>{TERMS.browsePages}</SheetDescription>
          </SheetHeader>
          <SidebarContent
            currentPage={currentPage}
            onPageChange={(page) => {
              onPageChange(page);
              onToggle(); // Close sidebar on mobile after navigation
            }}
            isOpen={true}
            onToggle={onToggle}
            userRole={userRole}
            userName={userName}
            onLogout={onLogout}
            isMobile={true}
            items={badgeItems}
          />
        </SheetContent>
      </Sheet>
    );
  }

  // ── Desktop: Fixed sidebar with collapse ──
  return (
    <aside
      className="fixed left-0 top-0 z-40 h-screen flex-shrink-0 overflow-hidden transition-[width] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)]"
      style={{ width: isOpen ? SIDEBAR_WIDTH_EXPANDED : SIDEBAR_WIDTH_COLLAPSED }}
    >
      <SidebarContent
        currentPage={currentPage}
        onPageChange={onPageChange}
        isOpen={isOpen}
        onToggle={onToggle}
        userRole={userRole}
        userName={userName}
        onLogout={onLogout}
        isMobile={false}
        items={badgeItems}
      />
    </aside>
  );
}
