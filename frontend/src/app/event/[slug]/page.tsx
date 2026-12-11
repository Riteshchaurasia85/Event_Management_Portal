'use client';

import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  Lock,
  Ticket,
  Upload,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { LandingPageRenderer } from '@/components/landing-page-builder/LandingPageRenderer';
import { TicketPass3D } from '@/components/shared/TicketPass3D';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import {
  EventItem,
  EventPageConfig,
  FormField,
  RegistrationFormConfig,
  RegistrationRecord,
  TicketCategory,
} from '@/types';

interface PublicEventPayload {
  event: EventItem;
  organization: { name: string; slug: string; description: string } | null;
  pageConfig: EventPageConfig;
  formConfig: RegistrationFormConfig;
  tickets: TicketCategory[];
  isPreview: boolean;
}

function PublicEventInner() {
  const { slug } = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const isPreview = searchParams.get('preview') === 'true';

  const registerSectionRef = useRef<HTMLDivElement>(null);

  const [data, setData] = useState<PublicEventPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedTicketId, setSelectedTicketId] = useState<string>('');
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmedReg, setConfirmedReg] = useState<RegistrationRecord | null>(null);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportForm, setReportForm] = useState({
    reporterEmail: '',
    reason: 'Spam or Misleading Content',
    details: '',
  });
  const [submittingReport, setSubmittingReport] = useState(false);

  async function loadEvent() {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get(`/public/events/${slug}`, {
        params: isPreview ? { preview: 'true' } : {},
      });
      const payload = res.data.data as PublicEventPayload;
      setData(payload);
      const firstAvail = payload.tickets.find((t) => t.isAvailable);
      if (firstAvail) {
        setSelectedTicketId(firstAvail.id || firstAvail._id);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'This event could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEvent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, isPreview]);

  function setAnswer(key: string, val: unknown) {
    setAnswers((prev) => ({ ...prev, [key]: val }));
  }

  async function handleAttachmentUpload(key: string, file: File) {
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiClient.post('/public/attachments', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAnswer(key, res.data.data.url);
      toast.success('File uploaded');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTicketId) {
      toast.error('Please select an available free ticket category');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post(`/public/events/${slug}/register`, {
        ticketCategoryId: selectedTicketId,
        answers,
      });
      setConfirmedReg(res.data.data.registration);
      toast.success('Registration confirmed!');
      await loadEvent();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration could not be completed'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingReport(true);
    try {
      await apiClient.post(`/public/events/${slug}/report`, reportForm);
      toast.success('Report submitted for administrator review');
      setReportModalOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmittingReport(false);
    }
  }

  function renderDynamicField(field: FormField) {
    const val = answers[field.key];

    if (field.type === 'long_text') {
      return (
        <Textarea
          required={field.required}
          placeholder={field.placeholder}
          value={String(val || '')}
          onChange={(e) => setAnswer(field.key, e.target.value)}
        />
      );
    }

    if (field.type === 'dropdown') {
      return (
        <select
          required={field.required}
          value={String(val || '')}
          onChange={(e) => setAnswer(field.key, e.target.value)}
          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="">{field.placeholder || 'Select an option'}</option>
          {field.options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );
    }

    if (field.type === 'radio') {
      return (
        <div className="flex flex-wrap gap-3 pt-1">
          {field.options.map((opt) => (
            <label key={opt} className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name={field.key}
                required={field.required}
                checked={val === opt}
                onChange={() => setAnswer(field.key, opt)}
                className="h-4 w-4 text-indigo-600"
              />
              {opt}
            </label>
          ))}
        </div>
      );
    }

    if (field.type === 'checkbox') {
      if (field.options.length > 0) {
        const selectedArr = Array.isArray(val) ? (val as string[]) : [];
        return (
          <div className="flex flex-wrap gap-3 pt-1">
            {field.options.map((opt) => (
              <label key={opt} className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={selectedArr.includes(opt)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setAnswer(field.key, [...selectedArr, opt]);
                    } else {
                      setAnswer(
                        field.key,
                        selectedArr.filter((x) => x !== opt)
                      );
                    }
                  }}
                  className="h-4 w-4 rounded text-indigo-600"
                />
                {opt}
              </label>
            ))}
          </div>
        );
      }
      return (
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            required={field.required}
            checked={Boolean(val)}
            onChange={(e) => setAnswer(field.key, e.target.checked)}
            className="h-4 w-4 rounded text-indigo-600"
          />
          {field.placeholder || 'Yes, I agree'}
        </label>
      );
    }

    if (field.type === 'file') {
      return (
        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
            <Upload className="h-3.5 w-3.5" />
            {val ? 'Replace File' : 'Upload File'}
            <input
              type="file"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleAttachmentUpload(field.key, file);
              }}
            />
          </label>
          {Boolean(val) && <span className="text-xs text-emerald-600">Uploaded</span>}
        </div>
      );
    }

    const inputType =
      field.type === 'email'
        ? 'email'
        : field.type === 'phone'
        ? 'tel'
        : field.type === 'number'
        ? 'number'
        : field.type === 'date'
        ? 'date'
        : 'text';

    return (
      <Input
        type={inputType}
        required={field.required}
        placeholder={field.placeholder}
        minLength={field.validation?.minLength}
        maxLength={field.validation?.maxLength}
        min={field.validation?.min}
        max={field.validation?.max}
        value={val !== undefined ? String(val) : ''}
        onChange={(e) => setAnswer(field.key, e.target.value)}
      />
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="h-10 w-10 animate-spin rounded-full border-3 border-indigo-400 border-t-transparent" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <AlertTriangle className="h-12 w-12 text-amber-500" />
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Event Unavailable</h1>
        <p className="mt-2 max-w-md text-sm text-slate-600">{error}</p>
        <Button asChild className="mt-6">
          <Link href="/">Back to EventFlow</Link>
        </Button>
      </div>
    );
  }

  const { event, organization, pageConfig, formConfig, tickets } = data;
  const sortedFields = [...(formConfig?.fields || [])].sort((a, b) => a.order - b.order);

  return (
    <div className="min-h-screen bg-slate-50">
      {data.isPreview && (
        <div className="sticky top-0 z-50 bg-amber-500 px-4 py-2 text-center text-xs font-bold text-slate-950">
          OWNER PREVIEW MODE — This event is currently &quot;{event.publicationStatus}&quot; and is
          not visible to the public until published.
        </div>
      )}

      {/* Dynamically Rendered Landing Page */}
      {pageConfig && (
        <LandingPageRenderer
          event={event}
          pageConfig={pageConfig}
          organizationName={organization?.name}
          onCtaClick={() => registerSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
        />
      )}

      {/* Registration & Free Ticket Selection Section */}
      <section
        id="register"
        ref={registerSectionRef}
        className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8"
      >
        {confirmedReg ? (
          <div className="space-y-6">
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="text-3xl font-extrabold text-slate-900">Registration Confirmed!</h2>
              <p className="mt-1 text-sm text-slate-600">
                Your digital pass is ready below.{' '}
                {confirmedReg.emailStatus === 'sent'
                  ? 'A confirmation email has been sent to your inbox.'
                  : 'Save or print your QR pass now (SMTP email delivery awaiting server configuration).'}
              </p>
            </div>

            <TicketPass3D
              registration={confirmedReg}
              eventTitle={event.title}
              eventDate={event.eventDate}
              startTime={event.startTime}
              venueSummary={
                event.mode === 'online'
                  ? 'Online Event'
                  : [event.venue?.venueName, event.venue?.city].filter(Boolean).join(', ') || 'TBA'
              }
              organizationName={organization?.name}
            />

            <div className="text-center">
              <Button asChild variant="outline">
                <Link href={`/event/${slug}/ticket/${confirmedReg.registrationCode}`}>
                  Open Permanent Ticket Link
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Ticket Category Selection */}
            <div className="space-y-4 lg:col-span-5">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">Select Your Free Pass</h2>
                <p className="mt-1 text-sm text-slate-500">
                  All tickets are 100% free. Availability updates in real time.
                </p>
              </div>

              {tickets.length === 0 ? (
                <Card className="border-dashed">
                  <CardContent className="p-6 text-center text-sm text-slate-500">
                    No ticket categories configured yet.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {tickets.map((t) => {
                    const tid = t.id || t._id;
                    const active = selectedTicketId === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        disabled={!t.isAvailable}
                        onClick={() => setSelectedTicketId(tid)}
                        className={`w-full rounded-2xl border p-4 text-left transition-all ${
                          !t.isAvailable
                            ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-60'
                            : active
                            ? 'cursor-pointer border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20'
                            : 'cursor-pointer border-slate-200 bg-white hover:border-indigo-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 font-bold text-slate-900">
                            <Ticket className="h-4 w-4 text-indigo-600" />
                            {t.name}
                          </span>
                          <Badge variant={t.isAvailable ? 'success' : 'neutral'}>
                            {t.statusLabel || `${t.remainingSeats ?? 0} left`}
                          </Badge>
                        </div>
                        {t.description && (
                          <p className="mt-1.5 text-xs text-slate-500">{t.description}</p>
                        )}
                        <p className="mt-2 text-xs font-bold text-emerald-600">FREE ADMISSION</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Dynamic Participant Form */}
            <div className="lg:col-span-7">
              <Card className="shadow-lg shadow-slate-900/5">
                <CardHeader>
                  <CardTitle>Participant Registration</CardTitle>
                  <CardDescription>
                    No account needed. Complete the form below to receive your instant QR ticket.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {event.registrationStatus !== 'open' || event.publicationStatus !== 'published' ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <Lock className="h-9 w-9 text-slate-300" />
                      <p className="mt-3 font-bold text-slate-800">
                        Registrations are currently closed
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {data.isPreview
                          ? 'Publish the event with active tickets to accept public signups.'
                          : 'Please contact the organizer for inquiries.'}
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleRegisterSubmit} className="space-y-4">
                      {sortedFields.map((field) => (
                        <div key={field.id}>
                          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                            {field.label}{' '}
                            {field.required && <span className="text-rose-500">*</span>}
                          </label>
                          {renderDynamicField(field)}
                        </div>
                      ))}

                      <Button
                        type="submit"
                        size="lg"
                        className="mt-2 w-full"
                        disabled={submitting || !selectedTicketId}
                      >
                        {submitting ? 'Confirming Registration...' : 'Complete Free Registration'}
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500">
          <Link href="/" className="font-semibold text-indigo-600 hover:underline">
            Powered by EventFlow
          </Link>
          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 text-slate-500 hover:text-rose-600"
          >
            <Flag className="h-3.5 w-3.5" /> Report Event
          </button>
        </div>
      </section>

      <Modal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="Report This Event"
        description="Flag inappropriate or misleading content for platform administrators."
      >
        <form onSubmit={handleSubmitReport} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Your Email *</label>
            <Input
              type="email"
              required
              value={reportForm.reporterEmail}
              onChange={(e) => setReportForm((f) => ({ ...f, reporterEmail: e.target.value }))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Reason *</label>
            <Input
              required
              value={reportForm.reason}
              onChange={(e) => setReportForm((f) => ({ ...f, reason: e.target.value }))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Details *</label>
            <Textarea
              required
              minLength={10}
              value={reportForm.details}
              onChange={(e) => setReportForm((f) => ({ ...f, details: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReportModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={submittingReport}>
              {submittingReport ? 'Submitting...' : 'Submit Report'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function PublicEventPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <PublicEventInner />
    </Suspense>
  );
}
