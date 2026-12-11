'use client';

import { useRouter } from 'next/navigation';
import React, { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { UserRole } from '@/types';

export function ProtectedRoute({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole: UserRole;
}) {
  const { user, accessToken, hydrated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!hydrated) return;
    if (!accessToken || !user) {
      router.replace(requiredRole === 'super_admin' ? '/admin/login' : '/login');
      return;
    }
    if (user.role !== requiredRole) {
      router.replace(user.role === 'super_admin' ? '/admin/dashboard' : '/dashboard');
    }
  }, [hydrated, accessToken, user, requiredRole, router]);

  if (!hydrated || !accessToken || !user || user.role !== requiredRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
          <p className="text-sm font-medium text-slate-500">Verifying secure session...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
