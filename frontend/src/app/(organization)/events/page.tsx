'use client';

import {
  Calendar,
  Copy,
  ExternalLink,
  PlusCircle,
  Search,
  Settings2,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { FadeIn, StaggerGrid, StaggerItem } from '@/components/shared/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { formatEventDate } from '@/lib/utils';
import { EventItem } from '@/types';

const STATUS_BADGE: Record<string, 'success' | 'warning' | 'danger' | 'neutral' | 'default'> = {
  published: 'success',
  draft: 'neutral',
  unpublished: 'warning',
  cancelled: 'danger',
  taken_down: 'danger',
};

export default function OrganizationEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  async function fetchEvents() {
    setLoading(true);
    try {
      const res = await apiClient.get('/events', {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(status !== 'all' ? { status } : {}),
        },
      });
      setEvents(res.data.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(fetchEvents, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status]);

  function copyPublicUrl(slug: string) {
    const url = `${window.location.origin}/event/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success('Public event URL copied!');
  }

  return (
    <div className="space-y-6">
      <FadeIn className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Your Events</h1>
          <p className="text-sm text-slate-500">
            Manage landing pages, registration forms, free tickets, and attendees.
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link href="/events/new">
            <PlusCircle className="h-4 w-4" /> Create New Event
          </Link>
        </Button>
      </FadeIn>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, category, slug..."
            className="pl-9"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter by status"
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="unpublished">Unpublished</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Calendar className="h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-bold text-slate-900">No events found</h3>
            <p className="mt-1 text-sm text-slate-500">
              Start creating your first event with our step-by-step wizard.
            </p>
            <Button asChild className="mt-4">
              <Link href="/events/new">Create First Event</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <StaggerGrid className="grid gap-5 md:grid-cols-2">
          {events.map((ev) => (
            <StaggerItem key={ev._id}>
              <Card className="flex h-full flex-col justify-between transition-all hover:border-indigo-200 hover:shadow-md">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={STATUS_BADGE[ev.publicationStatus] || 'neutral'}>
                          {ev.publicationStatus}
                        </Badge>
                        <Badge variant="neutral">{ev.category}</Badge>
                        <Badge variant={ev.registrationStatus === 'open' ? 'default' : 'warning'}>
                          Reg: {ev.registrationStatus}
                        </Badge>
                      </div>
                      <h2 className="mt-2.5 truncate text-lg font-bold text-slate-900">
                        {ev.title}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-500">{ev.description}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                      {formatEventDate(ev.eventDate)} ({ev.startTime})
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-cyan-600" />
                      {ev.totalRegistrations}
                      {ev.maxRegistrations > 0 ? ` / ${ev.maxRegistrations}` : ''} registered
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    <div className="flex flex-wrap gap-2">
                      <Button asChild size="sm">
                        <Link href={`/events/${ev._id}`} className="gap-1.5">
                          <Settings2 className="h-3.5 w-3.5" /> Manage
                        </Link>
                      </Button>
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/events/${ev._id}/builder`}>Page Builder</Link>
                      </Button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => copyPublicUrl(ev.slug)}
                        title="Copy Public Link"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button asChild size="icon" variant="ghost" title="Open Public Event Page">
                        <Link
                          href={
                            ev.publicationStatus === 'published'
                              ? `/event/${ev.slug}`
                              : `/event/${ev.slug}?preview=true`
                          }
                          target="_blank"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}
    </div>
  );
}
