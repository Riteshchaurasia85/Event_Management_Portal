'use client';

import { Search, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { formatEventDate } from '@/lib/utils';
import { RegistrationRecord } from '@/types';

export default function OrganizationAllParticipantsPage() {
  const [rows, setRows] = useState<RegistrationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiClient.get('/organizations/participants', {
          params: {
            page,
            limit: 20,
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        });
        setRows(res.data.data || []);
        setTotalPages(res.data.meta?.totalPages || 1);
      } catch (err) {
        toast.error(getApiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(t);
  }, [page, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">All Participants</h1>
          <p className="text-sm text-slate-500">
            Directory of attendees registered across all of your organization&apos;s events.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search name, email, phone, ID..."
            className="pl-9"
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-400">Loading directory...</div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Users className="h-10 w-10 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">No participants found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Reg ID</th>
                    <th className="px-4 py-3">Participant</th>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Ticket Pass</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => {
                    const evObj = typeof r.eventId === 'object' ? r.eventId : null;
                    return (
                      <tr key={r._id || r.registrationCode}>
                        <td className="px-4 py-3 font-mono text-xs font-bold text-indigo-700">
                          {r.registrationCode}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{r.participantName}</p>
                          <p className="text-xs text-slate-500">{r.participantEmail}</p>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-700">
                          {evObj?.title || 'Event'}
                        </td>
                        <td className="px-4 py-3">
                          <Badge>{r.ticketCategoryName}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={r.status === 'confirmed' ? 'success' : 'danger'}>
                            {r.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {formatEventDate(r.registeredAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-xs font-semibold text-slate-600">
            Page {page} of {totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
