'use client';

import { ArrowLeft, Edit2, Plus, Ticket, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { formatEventDate } from '@/lib/utils';
import { TicketCategory } from '@/types';

export default function EventTicketsPage() {
  const { id } = useParams<{ id: string }>();
  const [tickets, setTickets] = useState<TicketCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TicketCategory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TicketCategory | null>(null);
  const [saving, setSaving] = useState(false);

  const nowDate = new Date().toISOString().slice(0, 10);
  const nextMonthDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  const [form, setForm] = useState({
    name: '',
    description: '',
    totalQuantity: 100,
    registrationStartDate: nowDate,
    registrationEndDate: nextMonthDate,
    isActive: true,
  });

  async function loadTickets() {
    setLoading(true);
    try {
      const res = await apiClient.get(`/events/${id}/tickets`);
      setTickets(res.data.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function openCreate() {
    setEditing(null);
    setForm({
      name: '',
      description: '',
      totalQuantity: 100,
      registrationStartDate: nowDate,
      registrationEndDate: nextMonthDate,
      isActive: true,
    });
    setModalOpen(true);
  }

  function openEdit(ticket: TicketCategory) {
    setEditing(ticket);
    setForm({
      name: ticket.name,
      description: ticket.description,
      totalQuantity: ticket.totalQuantity,
      registrationStartDate: ticket.registrationStartDate.slice(0, 10),
      registrationEndDate: ticket.registrationEndDate.slice(0, 10),
      isActive: ticket.isActive,
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiClient.patch(`/events/${id}/tickets/${editing._id}`, form);
        toast.success('Ticket category updated');
      } else {
        await apiClient.post(`/events/${id}/tickets`, form);
        toast.success('Free ticket category created');
      }
      setModalOpen(false);
      await loadTickets();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await apiClient.delete(`/events/${id}/tickets/${deleteTarget._id}`);
      toast.success('Ticket category deleted');
      setDeleteTarget(null);
      await loadTickets();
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
            <h1 className="text-xl font-extrabold text-slate-900">Free Ticket Categories & Capacity</h1>
            <p className="text-xs text-slate-500">
              All tickets are 100% free. Seat counts are enforced atomically to prevent overbooking.
            </p>
          </div>
        </div>
        <Button onClick={openCreate} className="gap-1.5">
          <Plus className="h-4 w-4" /> Create Free Ticket Tier
        </Button>
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : tickets.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Ticket className="h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-bold text-slate-900">No ticket categories yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Create at least one free pass (e.g. General Pass, Student Pass, VIP Pass) before
              publishing.
            </p>
            <Button onClick={openCreate} className="mt-4">
              Create First Ticket Category
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {tickets.map((t) => {
            const remaining = Math.max(0, t.totalQuantity - t.registeredCount);
            const pct = Math.min(100, Math.round((t.registeredCount / t.totalQuantity) * 100));
            return (
              <Card key={t._id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900">{t.name}</h3>
                        <Badge variant="success">Free</Badge>
                        <Badge variant={t.isActive ? 'default' : 'neutral'}>
                          {t.isActive ? 'Active' : 'Paused'}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">{t.description || 'Free admission pass'}</p>
                    </div>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(t)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setDeleteTarget(t)}
                        className="text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex justify-between text-xs font-semibold text-slate-600">
                      <span>
                        {t.registeredCount} / {t.totalQuantity} claimed
                      </span>
                      <span className="text-emerald-600">{remaining} seats left</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Window: {formatEventDate(t.registrationStartDate)} —{' '}
                      {formatEventDate(t.registrationEndDate)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Ticket Category' : 'Create Free Ticket Category'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Category Name *</label>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. General Pass, Student Pass, VIP Pass"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Description</label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="What is included with this pass?"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Total Quantity *</label>
            <Input
              type="number"
              min={1}
              required
              value={form.totalQuantity}
              onChange={(e) => setForm((f) => ({ ...f, totalQuantity: Number(e.target.value) }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Registration Starts *
              </label>
              <Input
                type="date"
                required
                value={form.registrationStartDate}
                onChange={(e) =>
                  setForm((f) => ({ ...f, registrationStartDate: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Registration Ends *
              </label>
              <Input
                type="date"
                required
                value={form.registrationEndDate}
                onChange={(e) =>
                  setForm((f) => ({ ...f, registrationEndDate: e.target.value }))
                }
              />
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Ticket Category Active
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Update Ticket' : 'Create Ticket'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Ticket Category?"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}
