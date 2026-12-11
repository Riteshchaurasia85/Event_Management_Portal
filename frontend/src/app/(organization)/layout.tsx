'use client';

import React from 'react';
import { OrgShell } from '@/components/layout/OrgShell';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';

export default function OrganizationLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requiredRole="organization">
      <OrgShell>{children}</OrgShell>
    </ProtectedRoute>
  );
}
