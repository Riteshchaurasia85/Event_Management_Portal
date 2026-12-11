'use client';

import { AlertTriangle, Building2, CalendarDays, Users } from 'lucide-react';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AnimatedCounter } from '@/components/shared/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { EventItem, Organization } from '@/types';

interface AdminStats {
  summary: {
    totalOrganizations: number;
    activeOrganizations: number;
    suspendedOrganizations: number;
    totalEvents: number;
    publishedEvents: number;
    totalRegistrations: number;
    pendingReports: number;
  };
  recentOrganizations: Organization[];
  recentEvents: EventItem[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/admin/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />;
  }

  const s = data.summary;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Platform Governance Overview</h1>
        <p className="text-sm text-slate-500">
          Real-time statistics across all organizations, events, and participant registrations.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Organizations</p>
              <p className="mt-1 text-3xl font-extrabold">
                <AnimatedCounter value={s.totalOrganizations} />
              </p>
              <p className="text-xs text-slate-400">{s.activeOrganizations} active</p>
            </div>
            <Building2 className="h-8 w-8 text-indigo-600" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Total Events</p>
              <p className="mt-1 text-3xl font-extrabold">
                <AnimatedCounter value={s.totalEvents} />
              </p>
              <p className="text-xs text-slate-400">{s.publishedEvents} published</p>
            </div>
            <CalendarDays className="h-8 w-8 text-cyan-600" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Platform Registrations</p>
              <p className="mt-1 text-3xl font-extrabold">
                <AnimatedCounter value={s.totalRegistrations} />
              </p>
            </div>
            <Users className="h-8 w-8 text-emerald-600" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Pending Reports</p>
              <p className="mt-1 text-3xl font-extrabold text-rose-600">
                <AnimatedCounter value={s.pendingReports} />
              </p>
            </div>
            <AlertTriangle className="h-8 w-8 text-rose-600" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Organizations</CardTitle>
            <Link href="/admin/organizations" className="text-xs font-semibold text-indigo-600 hover:underline">
              Manage All
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.recentOrganizations.map((org) => (
              <div key={org._id || org.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3">
                <div>
                  <p className="font-semibold text-slate-900">{org.name}</p>
                  <p className="text-xs text-slate-500">{org.email}</p>
                </div>
                <Badge variant={org.status === 'active' ? 'success' : 'danger'}>{org.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Platform Events</CardTitle>
            <Link href="/admin/events" className="text-xs font-semibold text-indigo-600 hover:underline">
              Moderate All
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.recentEvents.map((ev) => (
              <div key={ev._id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3">
                <div>
                  <p className="font-semibold text-slate-900">{ev.title}</p>
                  <p className="text-xs text-slate-500">
                    {typeof ev.organizationId === 'object' ? ev.organizationId.name : 'Organization'} ·{' '}
                    {ev.totalRegistrations} registrations
                  </p>
                </div>
                <Badge>{ev.publicationStatus}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
