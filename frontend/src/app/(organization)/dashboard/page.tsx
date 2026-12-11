'use client';

import {
  ArrowUpRight,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  PlusCircle,
  Sparkles,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatedCounter, FadeIn, StaggerGrid, StaggerItem } from '@/components/shared/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { formatEventDate } from '@/lib/utils';
import { EventItem, RegistrationRecord } from '@/types';

interface DashboardData {
  summary: {
    totalEvents: number;
    activeEvents: number;
    totalRegistrations: number;
    upcomingCount: number;
    pastCount: number;
  };
  upcomingEvents: EventItem[];
  pastEvents: EventItem[];
  recentRegistrations: RegistrationRecord[];
  registrationTrend: Array<{ date: string; count: number }>;
}

export default function OrganizationDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/organizations/dashboard');
      setData(res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard statistics'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white border border-slate-200" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-rose-200 bg-rose-50/40">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm font-semibold text-rose-700">{error}</p>
          <Button onClick={loadDashboard} variant="outline" className="mt-4">
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const summary = data?.summary || {
    totalEvents: 0,
    activeEvents: 0,
    totalRegistrations: 0,
    upcomingCount: 0,
    pastCount: 0,
  };

  const kpis = [
    {
      label: 'Total Events Created',
      value: summary.totalEvents,
      icon: CalendarDays,
      tone: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Active Published Events',
      value: summary.activeEvents,
      icon: Sparkles,
      tone: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Registrations',
      value: summary.totalRegistrations,
      icon: Users,
      tone: 'bg-cyan-50 text-cyan-600',
    },
    {
      label: 'Upcoming / Past',
      value: summary.upcomingCount,
      sub: `${summary.pastCount} past`,
      icon: CalendarClock,
      tone: 'bg-violet-50 text-violet-600',
    },
  ];

  return (
    <div className="space-y-8">
      <FadeIn className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Organization Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live overview of your events, registration momentum, and attendee activity.
          </p>
        </div>
        <Button asChild size="lg" className="gap-2">
          <Link href="/events/new">
            <PlusCircle className="h-4 w-4" /> Quick Create Event
          </Link>
        </Button>
      </FadeIn>

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <StaggerItem key={kpi.label}>
              <Card className="transition-all hover:-translate-y-0.5 hover:shadow-md">
                <CardContent className="flex items-center justify-between p-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {kpi.label}
                    </p>
                    <p className="mt-2 text-3xl font-extrabold text-slate-900">
                      <AnimatedCounter value={kpi.value} />
                    </p>
                    {kpi.sub && <p className="mt-0.5 text-xs text-slate-400">{kpi.sub}</p>}
                  </div>
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${kpi.tone}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                </CardContent>
              </Card>
            </StaggerItem>
          );
        })}
      </StaggerGrid>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Registrations Over Time (Last 30 Days)</CardTitle>
            <CardDescription>Daily confirmed free ticket registrations across your events.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {data?.registrationTrend && data.registrationTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.registrationTrend}>
                  <defs>
                    <linearGradient id="regGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#4F46E5"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#regGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center text-sm text-slate-400">
                <CalendarCheck2 className="mb-2 h-8 w-8 text-slate-300" />
                Registration trend chart will appear once attendees register.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Registrations</CardTitle>
              <CardDescription>Latest participant check-ins & passes</CardDescription>
            </div>
            <Link href="/participants" className="text-xs font-semibold text-indigo-600 hover:underline">
              View All
            </Link>
          </CardHeader>
          <CardContent>
            {data?.recentRegistrations && data.recentRegistrations.length > 0 ? (
              <div className="space-y-3">
                {data.recentRegistrations.slice(0, 6).map((reg) => {
                  const evObj = typeof reg.eventId === 'object' ? reg.eventId : null;
                  return (
                    <div
                      key={reg._id || reg.registrationCode}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {reg.participantName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {evObj?.title || 'Event'} · {reg.ticketCategoryName}
                        </p>
                      </div>
                      <Badge variant="neutral" className="ml-2 shrink-0 font-mono text-[11px]">
                        {reg.registrationCode}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-10 text-center text-sm text-slate-400">
                No registrations collected yet.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Upcoming & Past Events */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Upcoming Events</CardTitle>
              <CardDescription>Scheduled upcoming programs</CardDescription>
            </div>
            <Link href="/events" className="text-xs font-semibold text-indigo-600 hover:underline">
              Manage All
            </Link>
          </CardHeader>
          <CardContent>
            {data?.upcomingEvents && data.upcomingEvents.length > 0 ? (
              <div className="space-y-3">
                {data.upcomingEvents.map((ev) => (
                  <Link
                    key={ev._id}
                    href={`/events/${ev._id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3.5 transition-colors hover:border-indigo-300 hover:bg-indigo-50/30"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">{ev.title}</p>
                      <p className="text-xs text-slate-500">
                        {formatEventDate(ev.eventDate)} · {ev.totalRegistrations} registered
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={ev.publicationStatus === 'published' ? 'success' : 'neutral'}>
                        {ev.publicationStatus}
                      </Badge>
                      <ArrowUpRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-slate-400">
                No upcoming events yet.{' '}
                <Link href="/events/new" className="font-semibold text-indigo-600 hover:underline">
                  Create one
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Past Events</CardTitle>
            <CardDescription>Completed event archives</CardDescription>
          </CardHeader>
          <CardContent>
            {data?.pastEvents && data.pastEvents.length > 0 ? (
              <div className="space-y-3">
                {data.pastEvents.map((ev) => (
                  <Link
                    key={ev._id}
                    href={`/events/${ev._id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3.5 transition-colors hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">{ev.title}</p>
                      <p className="text-xs text-slate-500">
                        {formatEventDate(ev.eventDate)} · {ev.totalRegistrations} attendees
                      </p>
                    </div>
                    <Badge variant="neutral">{ev.publicationStatus}</Badge>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-slate-400">No past events recorded yet.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
