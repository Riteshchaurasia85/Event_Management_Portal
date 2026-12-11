'use client';

import { ArrowLeft, Download, Eye, Search, Users, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { formatEventDate } from '@/lib/utils';
import { RegistrationRecord, TicketCategory } from '@/types';

export default function EventParticipantsPage() {
  const { id } = useParams<{ id: string }>();
  const [participants, setParticipants] = useState<RegistrationRecord[]>([]);
  const [tickets, setTickets] = useState<TicketCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [ticketFilter, setTicketFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedParticipant, setSelectedParticipant] = useState<RegistrationRecord | null>(null);

  async function loadParticipants() {
    setLoading(true);
    try {
      const [partRes, ticketRes] = await Promise.all([
        apiClient.get(`/events/${id}/participants`, {
          params: {
            page,
            limit: 15,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(ticketFilter !== 'all' ? { ticketCategoryId: ticketFilter } : {}),
            ...(startDate ? { startDate } : {}),
            ...(endDate ? { endDate } : {}),
          },
        }),
        apiClient.get(`/events/${id}/tickets`),
      ]);
      setParticipants(partRes.data.data || []);
      setTotalPages(partRes.data.meta?.totalPages || 1);
      setTickets(ticketRes.data.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(loadParticipants, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, page, search, ticketFilter, startDate, endDate]);

  async function handleExportCsv() {
    try {
      const res = await apiClient.get(`/events/${id}/participants/export`, {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(ticketFilter !== 'all' ? { ticketCategoryId: ticketFilter } : {}),
          ...(startDate ? { startDate } : {}),
          ...(endDate ? { endDate } : {}),
        },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `event-${id}-participants.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('CSV exported!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to export CSV'));
    }
  }

  async function handleCancelRegistration(regId: string) {
    try {
      await apiClient.patch(`/organizations/participants/${regId}/cancel`);
      toast.success('Registration cancelled & seat freed');
      setSelectedParticipant(null);
      loadParticipants();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href={`/events/${id}`} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back to Event
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Participant Management</h1>
            <p className="text-xs text-slate-500">
              Search, filter, inspect dynamic responses, or export CSV.
            </p>
          </div>
        </div>
        <Button onClick={handleExportCsv} variant="outline" className="gap-1.5">
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Name, email, phone, ID..."
            className="pl-9"
          />
        </div>
        <select
          value={ticketFilter}
          onChange={(e) => {
            setPage(1);
            setTicketFilter(e.target.value);
          }}
          aria-label="Filter by ticket category"
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="all">All Ticket Categories</option>
          {tickets.map((t) => (
            <option key={t._id} value={t._id}>
              {t.name}
            </option>
          ))}
        </select>
        <Input
          type="date"
          value={startDate}
          onChange={(e) => {
            setPage(1);
            setStartDate(e.target.value);
          }}
          aria-label="Start date filter"
        />
        <Input
          type="date"
          value={endDate}
          onChange={(e) => {
            setPage(1);
            setEndDate(e.target.value);
          }}
          aria-label="End date filter"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-400">Loading participants...</div>
          ) : participants.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Users className="h-10 w-10 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">No participants match</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Reg ID</th>
                    <th className="px-4 py-3">Participant</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Ticket</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {participants.map((p) => (
                    <tr key={p._id || p.registrationCode} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-indigo-700">
                        {p.registrationCode}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{p.participantName}</p>
                        <p className="text-xs text-slate-500">{p.participantEmail}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.participantPhone || '—'}</td>
                      <td className="px-4 py-3">
                        <Badge variant="default">{p.ticketCategoryName}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={p.status === 'confirmed' ? 'success' : 'danger'}>
                          {p.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatEventDate(p.registeredAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedParticipant(p)}
                          className="gap-1"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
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

      <Modal
        open={Boolean(selectedParticipant)}
        onClose={() => setSelectedParticipant(null)}
        title={`Participant: ${selectedParticipant?.participantName || ''}`}
        description={`Registration Code: ${selectedParticipant?.registrationCode || ''}`}
      >
        {selectedParticipant && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 text-sm">
              <p>
                <strong>Ticket:</strong> {selectedParticipant.ticketCategoryName}
              </p>
              <p>
                <strong>Email:</strong> {selectedParticipant.participantEmail}
              </p>
              <p>
                <strong>Phone:</strong> {selectedParticipant.participantPhone || '—'}
              </p>
              <p>
                <strong>Email Delivery:</strong> {selectedParticipant.emailStatus}
              </p>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Submitted Form Responses
              </h4>
              <div className="max-h-60 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3 text-sm">
                {Object.entries(selectedParticipant.answers || {}).map(([key, val]) => (
                  <div key={key} className="flex justify-between gap-4 border-b border-slate-100 pb-1.5 last:border-0">
                    <span className="font-mono text-xs text-slate-500">{key}</span>
                    <span className="text-right font-medium text-slate-900">
                      {Array.isArray(val) ? val.join(', ') : String(val)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {selectedParticipant.status === 'confirmed' && selectedParticipant._id && (
              <div className="flex justify-end">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleCancelRegistration(selectedParticipant._id!)}
                  className="gap-1.5"
                >
                  <XCircle className="h-4 w-4" /> Cancel Registration
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
