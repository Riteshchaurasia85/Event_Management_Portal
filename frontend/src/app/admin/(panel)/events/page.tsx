'use client';

import { ShieldAlert } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { formatEventDate } from '@/lib/utils';
import { EventItem, EventReportItem } from '@/types';

export default function AdminEventsAndReportsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [reports, setReports] = useState<EventReportItem[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    setLoading(true);
    try {
      const [evRes, repRes] = await Promise.all([
        apiClient.get('/admin/events'),
        apiClient.get('/admin/reports'),
      ]);
      setEvents(evRes.data.data || []);
      setReports(repRes.data.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleModeration(eventId: string, action: 'takedown' | 'restore') {
    try {
      await apiClient.patch(`/admin/events/${eventId}/moderation`, {
        action,
        reason: action === 'takedown' ? 'Taken down by Super Admin moderation' : undefined,
      });
      toast.success(action === 'takedown' ? 'Event taken down' : 'Event restored');
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function handleReviewReport(
    reportId: string,
    status: 'dismissed' | 'action_taken'
  ) {
    try {
      await apiClient.patch(`/admin/reports/${reportId}`, {
        status,
        adminNote: status === 'action_taken' ? 'Event taken down after report review' : 'Dismissed',
      });
      toast.success('Report updated');
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  if (loading) {
    return <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Events & Moderation</h1>
        <p className="text-sm text-slate-500">
          Review reported events and take down policy-violating listings.
        </p>
      </div>

      {/* Reported Events */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="h-4 w-4 text-rose-600" /> Reported Events ({reports.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {reports.length === 0 ? (
            <p className="text-sm text-slate-400">No event reports submitted.</p>
          ) : (
            <div className="space-y-3">
              {reports.map((rep) => {
                const ev = typeof rep.eventId === 'object' ? rep.eventId : null;
                return (
                  <div
                    key={rep._id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900">{ev?.title || 'Event'}</p>
                        <Badge variant={rep.status === 'pending' ? 'warning' : 'neutral'}>
                          {rep.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-rose-600">{rep.reason}</p>
                      <p className="text-xs text-slate-600">{rep.details}</p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Reported by {rep.reporterEmail} on {formatEventDate(rep.createdAt)}
                      </p>
                    </div>
                    {rep.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleReviewReport(rep._id, 'dismissed')}
                        >
                          Dismiss
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleReviewReport(rep._id, 'action_taken')}
                        >
                          Take Down Event
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* All Platform Events */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Platform Events ({events.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Registrations</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => {
                  const orgObj = typeof ev.organizationId === 'object' ? ev.organizationId : null;
                  return (
                    <tr key={ev._id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{ev.title}</p>
                        <p className="text-xs text-slate-500">/event/{ev.slug}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{orgObj?.name || 'Organization'}</td>
                      <td className="px-4 py-3">{ev.totalRegistrations}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            ev.publicationStatus === 'published'
                              ? 'success'
                              : ev.publicationStatus === 'taken_down'
                              ? 'danger'
                              : 'neutral'
                          }
                        >
                          {ev.publicationStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {ev.publicationStatus === 'taken_down' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleModeration(ev._id, 'restore')}
                          >
                            Restore
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleModeration(ev._id, 'takedown')}
                          >
                            Take Down
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
