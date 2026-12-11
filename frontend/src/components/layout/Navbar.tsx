'use client';

import { ArrowRight, Calendar, LayoutDashboard, LogOut, Menu, Shield, Sparkles, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

export function Navbar() {
  const { user, organization, clearAuth } = useAuthStore();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    }
    clearAuth();
    router.push('/login');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-600/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            Event<span className="text-indigo-600">Flow</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/#events" className="text-sm font-medium text-slate-600 hover:text-indigo-600">
            Explore Events
          </Link>
          <Link href="/#features" className="text-sm font-medium text-slate-600 hover:text-indigo-600">
            Platform Features
          </Link>
          <Link href="/admin/login" className="text-sm font-medium text-slate-500 hover:text-slate-900">
            Admin Portal
          </Link>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              {user.role === 'super_admin' ? (
                <Button asChild variant="outline" size="sm">
                  <Link href="/admin/dashboard" className="gap-1.5">
                    <Shield className="h-4 w-4 text-indigo-600" /> Admin Console
                  </Link>
                </Button>
              ) : (
                <Button asChild size="sm">
                  <Link href="/dashboard" className="gap-1.5">
                    <LayoutDashboard className="h-4 w-4" />
                    {organization?.name || 'Dashboard'}
                  </Link>
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Sign In</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register" className="gap-1.5">
                  Create Organization <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              href="/#events"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Calendar className="h-4 w-4 text-indigo-600" /> Explore Events
            </Link>
            <Link
              href="/admin/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Shield className="h-4 w-4 text-slate-500" /> Admin Portal
            </Link>
            <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
              {user ? (
                <>
                  <Button asChild>
                    <Link
                      href={user.role === 'super_admin' ? '/admin/dashboard' : '/dashboard'}
                      onClick={() => setMobileOpen(false)}
                    >
                      Open Dashboard
                    </Link>
                  </Button>
                  <Button variant="outline" onClick={handleLogout}>
                    Logout
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild variant="outline">
                    <Link href="/login" onClick={() => setMobileOpen(false)}>
                      Sign In
                    </Link>
                  </Button>
                  <Button asChild>
                    <Link href="/register" onClick={() => setMobileOpen(false)}>
                      Create Organization
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
