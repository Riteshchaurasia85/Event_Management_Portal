'use client';

import {
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/events', label: 'My Events', icon: CalendarDays },
  { href: '/participants', label: 'Participants', icon: Users },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/settings', label: 'Organization', icon: Settings },
];

export function OrgShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { organization, user, clearAuth } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore network issues
    }
    clearAuth();
    router.push('/login');
  }

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-slate-950 p-4 text-white">
      <div>
        <Link href="/" className="mb-6 flex items-center gap-2.5 px-2 py-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight">EventFlow</p>
            <p className="text-[11px] text-slate-400">Organizer Workspace</p>
          </div>
        </Link>

        <div className="mb-5 rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="truncate text-xs font-semibold text-indigo-300">Organization</p>
          <p className="truncate text-sm font-bold text-white">{organization?.name || user?.name}</p>
        </div>

        <Button asChild className="mb-5 w-full justify-start gap-2 bg-indigo-600 hover:bg-indigo-500">
          <Link href="/events/new" onClick={() => setSidebarOpen(false)}>
            <PlusCircle className="h-4 w-4" /> Create Event
          </Link>
        </Button>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                  active
                    ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 pt-4">
        <p className="mb-2 truncate px-2 text-xs text-slate-400">{user?.email}</p>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-300 transition-colors hover:bg-rose-500/10 cursor-pointer"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarBody}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0">{sidebarBody}</div>
          <div
            className="flex-1 bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Open navigation"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <span className="text-sm font-bold text-slate-900">
            {organization?.name || 'EventFlow'}
          </span>
          <Link href="/events/new" className="text-xs font-semibold text-indigo-600">
            + New Event
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
