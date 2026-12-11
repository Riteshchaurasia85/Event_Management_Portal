'use client';

import {
  BarChart3,
  Copy,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Layers,
  Lock,
  PauseCircle,
  PlayCircle,
  Ticket,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { FadeIn } from '@/components/shared/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { formatEventDate } from '@/lib/utils';
import { EventItem, TicketCategory } from '@/types';

interface EventAnalytics {
  totalRegistrations: number;
  totalCapacity: number;
  remainingSeats: number;
  ticketBreakdown: Array<{
    id: string;
    name: string;
    totalQuantity: number;
    registeredCount: number;
    remainingSeats: number;
  }>;
  registrationsOverTime: Array<{ date: string; count: number }>;
}

export default function EventDetailDashboardPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [tickets, setTickets] = useState<TicketCategory[]>([]);
  const [analytics, setAnalytics] = useState<EventAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    eventDate: '',
    startTime: '',
    endTime: '',
    maxRegistrations: 0,
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmAction, setConfirmAction] = useState<{
    type: 'cancel' | 'delete';
    title: string;
    message: string;
  } | null>(null);
  const [processingAction, setProcessingAction] = useState(false);

  async function loadEventData() {
    setLoading(true);
    try {
      const [evRes, analyticsRes] = await Promise.all([
        apiClient.get(`/events/${id}`),
        apiClient.get(`/events/${id}/analytics`),
      ]);
      const ev = evRes.data.data.event as EventItem;
      setEvent(ev);
      setTickets(evRes.data.data.tickets || []);
      setAnalytics(analyticsRes.data.data);
      setEditForm({
        title: ev.title,
        description: ev.description,
        eventDate: ev.eventDate.slice(0, 10),
        startTime: ev.startTime,
        endTime: ev.endTime,
        maxRegistrations: ev.maxRegistrations,
      });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load event dashboard'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEventData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleStatusChange(payload: {
    publicationStatus?: string;
    registrationStatus?: string;
  }) {
    try {
      const res = await apiClient.patch(`/events/${id}/status`, payload);
      setEvent(res.data.data);
      toast.success('Event status updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const res = await apiClient.patch(`/events/${id}`, editForm);
      setEvent(res.data.data);
      setEditModalOpen(false);
      toast.success('Event details updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmedDestructiveAction() {
    if (!confirmAction) return;
    setProcessingAction(true);
    try {
      if (confirmAction.type === 'cancel') {
        const res = await apiClient.patch(`/events/${id}/status`, {
          publicationStatus: 'cancelled',
        });
        setEvent(res.data.data);
        toast.success('Event cancelled');
      } else {
        await apiClient.delete(`/events/${id}`);
        toast.success('Event permanently deleted');
        router.push('/events');
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setProcessingAction(false);
    }
  }

  if (loading || !event) {
    return <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />;
  }

  const publicUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/event/${event.slug}` : `/event/${event.slug}`;

  return (
    <div className="space-y-6">
      <FadeIn className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 lg:flex-row lg:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={event.publicationStatus === 'published' ? 'success' : 'warning'}>
              {event.publicationStatus}
            </Badge>
            <Badge variant={event.registrationStatus === 'open' ? 'default' : 'danger'}>
              Registration: {event.registrationStatus}
            </Badge>
            <Badge variant="neutral">{event.category}</Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{event.title}</h1>
          <p className="text-sm text-slate-500">
            {formatEventDate(event.eventDate)} · {event.startTime} - {event.endTime} · Public Link:{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-indigo-700">
              /event/{event.slug}
            </code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              navigator.clipboard.writeText(publicUrl);
              toast.success('Public link copied');
            }}
            className="gap-1.5"
          >
            <Copy className="h-3.5 w-3.5" /> Copy URL
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link
              href={
                event.publicationStatus === 'published'
                  ? `/event/${event.slug}`
                  : `/event/${event.slug}?preview=true`
              }
              target="_blank"
              className="gap-1.5"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {event.publicationStatus === 'published' ? 'View Live' : 'Preview'}
            </Link>
          </Button>

          {event.publicationStatus !== 'published' ? (
            <Button
              size="sm"
              onClick={() => handleStatusChange({ publicationStatus: 'published' })}
              className="gap-1.5 bg-emerald-600 hover:bg-emerald-700"
            >
              <Globe className="h-3.5 w-3.5" /> Publish Event
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleStatusChange({ publicationStatus: 'unpublished' })}
              className="gap-1.5"
            >
              <PauseCircle className="h-3.5 w-3.5" /> Unpublish
            </Button>
          )}

          {event.registrationStatus === 'open' ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => handleStatusChange({ registrationStatus: 'closed' })}
              className="gap-1.5"
            >
              <Lock className="h-3.5 w-3.5" /> Close Registrations
            </Button>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => handleStatusChange({ registrationStatus: 'open' })}
              className="gap-1.5"
            >
              <PlayCircle className="h-3.5 w-3.5" /> Reopen Registrations
            </Button>
          )}
        </div>
      </FadeIn>

      {/* Builder & Management Shortcuts */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Button asChild variant="outline" className="h-auto justify-start gap-3 p-4">
          <Link href={`/events/${id}/builder`}>
            <Layers className="h-5 w-5 text-indigo-600" />
            <div className="text-left">
              <p className="text-sm font-bold">Landing Page</p>
              <p className="text-xs font-normal text-slate-500">No-code builder</p>
            </div>
          </Link>
        </Button>

        <Button asChild variant="outline" className="h-auto justify-start gap-3 p-4">
          <Link href={`/events/${id}/form-builder`}>
            <FileSpreadsheet className="h-5 w-5 text-cyan-600" />
            <div className="text-left">
              <p className="text-sm font-bold">Form Builder</p>
              <p className="text-xs font-normal text-slate-500">Dynamic fields</p>
            </div>
          </Link>
        </Button>

        <Button asChild variant="outline" className="h-auto justify-start gap-3 p-4">
          <Link href={`/events/${id}/tickets`}>
            <Ticket className="h-5 w-5 text-emerald-600" />
            <div className="text-left">
              <p className="text-sm font-bold">Tickets ({tickets.length})</p>
              <p className="text-xs font-normal text-slate-500">Free tiers & caps</p>
            </div>
          </Link>
        </Button>

        <Button asChild variant="outline" className="h-auto justify-start gap-3 p-4">
          <Link href={`/events/${id}/participants`}>
            <Users className="h-5 w-5 text-violet-600" />
            <div className="text-left">
              <p className="text-sm font-bold">Participants</p>
              <p className="text-xs font-normal text-slate-500">Search & export CSV</p>
            </div>
          </Link>
        </Button>

        <Button
          variant="outline"
          onClick={() => setEditModalOpen(true)}
          className="h-auto justify-start gap-3 p-4"
        >
          <Edit3 className="h-5 w-5 text-slate-600" />
          <div className="text-left">
            <p className="text-sm font-bold">Edit Details</p>
            <p className="text-xs font-normal text-slate-500">Date, capacity, info</p>
          </div>
        </Button>
      </div>

      {/* Event KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Registrations
            </p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {analytics?.totalRegistrations ?? event.totalRegistrations}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Ticket Capacity
            </p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {analytics?.totalCapacity ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Remaining Seats
            </p>
            <p className="mt-2 text-3xl font-extrabold text-emerald-600">
              {analytics?.remainingSeats ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-indigo-600" /> Registrations Per Ticket Category
            </CardTitle>
            <CardDescription>Filled vs. available capacity per free pass tier</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {analytics && analytics.ticketBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.ticketBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="registeredCount" name="Registered" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="remainingSeats" name="Remaining" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Create a ticket category to see capacity analytics.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Registrations Over Time</CardTitle>
            <CardDescription>Daily registration trend for this event</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {analytics && analytics.registrationsOverTime.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.registrationsOverTime}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#06B6D4" fill="#06B6D430" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No participant registrations recorded yet.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Destructive Actions */}
      <Card className="border-rose-200/80">
        <CardHeader>
          <CardTitle className="text-base text-rose-700">Danger Zone</CardTitle>
          <CardDescription>
            Cancel this event to notify/block further signups, or delete it permanently.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {event.publicationStatus !== 'cancelled' && (
            <Button
              variant="outline"
              onClick={() =>
                setConfirmAction({
                  type: 'cancel',
                  title: 'Cancel This Event?',
                  message:
                    'Cancelling this event will close all registrations immediately and mark the event as cancelled.',
                })
              }
              className="gap-1.5 border-amber-300 text-amber-700 hover:bg-amber-50"
            >
              <XCircle className="h-4 w-4" /> Cancel Event
            </Button>
          )}
          <Button
            variant="destructive"
            onClick={() =>
              setConfirmAction({
                type: 'delete',
                title: 'Permanently Delete Event?',
                message:
                  'This will permanently delete the event, landing page, registration form, ticket categories, and participant records. This cannot be undone.',
              })
            }
            className="gap-1.5"
          >
            <Trash2 className="h-4 w-4" /> Delete Event
          </Button>
        </CardContent>
      </Card>

      <Modal open={editModalOpen} onClose={() => setEditModalOpen(false)} title="Edit Event Details">
        <form onSubmit={handleSaveDetails} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Event Name</label>
            <Input
              value={editForm.title}
              onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Description</label>
            <Textarea
              value={editForm.description}
              onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
              required
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Date</label>
              <Input
                type="date"
                value={editForm.eventDate}
                onChange={(e) => setEditForm((f) => ({ ...f, eventDate: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Start</label>
              <Input
                type="time"
                value={editForm.startTime}
                onChange={(e) => setEditForm((f) => ({ ...f, startTime: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">End</label>
              <Input
                type="time"
                value={editForm.endTime}
                onChange={(e) => setEditForm((f) => ({ ...f, endTime: e.target.value }))}
                required
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Max Registrations (0 = unlimited)
            </label>
            <Input
              type="number"
              min={0}
              value={editForm.maxRegistrations}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, maxRegistrations: Number(e.target.value) }))
              }
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingEdit}>
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmedDestructiveAction}
        title={confirmAction?.title || ''}
        message={confirmAction?.message || ''}
        confirmLabel={confirmAction?.type === 'delete' ? 'Delete Permanently' : 'Yes, Cancel Event'}
        destructive
        loading={processingAction}
      />
    </div>
  );
}
