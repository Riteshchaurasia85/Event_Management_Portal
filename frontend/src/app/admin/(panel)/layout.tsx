'use client';

import React from 'react';
import { AdminShell } from '@/components/layout/AdminShell';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requiredRole="super_admin">
      <AdminShell>{children}</AdminShell>
    </ProtectedRoute>
  );
}
