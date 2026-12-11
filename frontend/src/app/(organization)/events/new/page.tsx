'use client';

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  MapPin,
  Sparkles,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { FadeIn } from '@/components/shared/MotionPrimitives';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { getMediaUrl } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { EventMode } from '@/types';

const STEPS = [
  { id: 1, title: 'Basic Details', icon: Sparkles },
  { id: 2, title: 'Location & Mode', icon: MapPin },
  { id: 3, title: 'Organizer Contact', icon: UserCheck },
  { id: 4, title: 'Media & Capacity', icon: ImagePlus },
];

export default function NewEventWizardPage() {
  const router = useRouter();
  const organization = useAuthStore((s) => s.organization);
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Technology',
    eventDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    startTime: '10:00',
    endTime: '17:00',
    mode: 'offline' as EventMode,
    venueName: '',
    address: '',
    city: '',
    state: '',
    country: '',
    meetingUrl: '',
    organizerName: organization?.name || '',
    contactEmail: organization?.email || '',
    contactPhone: organization?.phone || '',
    bannerUrl: '',
    galleryUrls: [] as string[],
    promoVideoUrl: '',
    maxRegistrations: 0,
    allowMultipleRegistrationsPerEmail: false,
  });

  function updateField<K extends keyof typeof form>(key: K, val: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: val }));
  }

  function validateStep(current: number): boolean {
    if (current === 1) {
      if (form.title.trim().length < 3) {
        toast.error('Event name must be at least 3 characters');
        return false;
      }
      if (form.description.trim().length < 10) {
        toast.error('Description must be at least 10 characters');
        return false;
      }
      if (!form.eventDate || !form.startTime || !form.endTime) {
        toast.error('Please set event date, start time, and end time');
        return false;
      }
    }
    if (current === 2) {
      if ((form.mode === 'online' || form.mode === 'hybrid') && !form.meetingUrl.trim()) {
        toast.error('Please enter an online meeting URL for online/hybrid events');
        return false;
      }
      if ((form.mode === 'offline' || form.mode === 'hybrid') && !form.venueName.trim()) {
        toast.error('Please enter a venue name for offline/hybrid events');
        return false;
      }
    }
    if (current === 3) {
      if (!form.organizerName.trim() || !form.contactEmail.trim() || !form.contactPhone.trim()) {
        toast.error('Please complete organizer contact details');
        return false;
      }
    }
    return true;
  }

  async function handleBannerUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiClient.post('/events/upload-media', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateField('bannerUrl', res.data.data.url);
      toast.success('Event banner uploaded');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Banner upload failed'));
    } finally {
      setUploadingBanner(false);
    }
  }

  async function handleGalleryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiClient.post('/events/upload-media', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateField('galleryUrls', [...form.galleryUrls, res.data.data.url]);
      toast.success('Gallery image added');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Image upload failed'));
    }
  }

  async function handleSaveDraft() {
    if (!validateStep(1) || !validateStep(3)) return;
    setSubmitting(true);
    try {
      const res = await apiClient.post('/events', {
        title: form.title,
        description: form.description,
        category: form.category,
        eventDate: form.eventDate,
        startTime: form.startTime,
        endTime: form.endTime,
        mode: form.mode,
        venue: {
          venueName: form.venueName,
          address: form.address,
          city: form.city,
          state: form.state,
          country: form.country,
          meetingUrl: form.meetingUrl,
        },
        organizer: {
          name: form.organizerName,
          contactEmail: form.contactEmail,
          contactPhone: form.contactPhone,
        },
        media: {
          bannerUrl: form.bannerUrl,
          galleryUrls: form.galleryUrls,
          promoVideoUrl: form.promoVideoUrl,
        },
        maxRegistrations: Number(form.maxRegistrations) || 0,
        allowMultipleRegistrationsPerEmail: form.allowMultipleRegistrationsPerEmail,
        publicationStatus: 'draft',
      });
      toast.success('Event saved as draft! Now configure tickets or customize the landing page.');
      router.push(`/events/${res.data.data._id}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create event'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <FadeIn>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Create New Event
        </h1>
        <p className="text-sm text-slate-500">
          Complete the 4-step wizard to save your event draft, then customize your landing page and
          free ticket categories.
        </p>
      </FadeIn>

      {/* Stepper */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          const completed = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (s.id < step || validateStep(step)) setStep(s.id);
              }}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                  : completed
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white shadow-xs">
                {completed ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Icon className="h-3.5 w-3.5" />}
              </span>
              <span className="truncate">{s.title}</span>
            </button>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{STEPS[step - 1].title}</CardTitle>
          <CardDescription>Step {step} of 4</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {step === 1 && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Event Name *
                </label>
                <Input
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="e.g. TechFest Summit 2027"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Event Description *
                </label>
                <Textarea
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="Describe the agenda, speakers, and who should attend..."
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => updateField('category', e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="Technology">Technology</option>
                    <option value="Business">Business & Startups</option>
                    <option value="Education">Education & Campus</option>
                    <option value="Design">Design & Creative</option>
                    <option value="Community">Community Meetup</option>
                    <option value="Workshop">Hands-on Workshop</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Event Date *
                  </label>
                  <Input
                    type="date"
                    value={form.eventDate}
                    onChange={(e) => updateField('eventDate', e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Start Time *
                  </label>
                  <Input
                    type="time"
                    value={form.startTime}
                    onChange={(e) => updateField('startTime', e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    End Time *
                  </label>
                  <Input
                    type="time"
                    value={form.endTime}
                    onChange={(e) => updateField('endTime', e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Event Mode *
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {(['offline', 'online', 'hybrid'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updateField('mode', m)}
                      className={`rounded-xl border px-3 py-2.5 text-sm font-semibold capitalize cursor-pointer ${
                        form.mode === m
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {(form.mode === 'online' || form.mode === 'hybrid') && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Online Meeting URL *
                  </label>
                  <Input
                    value={form.meetingUrl}
                    onChange={(e) => updateField('meetingUrl', e.target.value)}
                    placeholder="https://meet.google.com/..."
                  />
                </div>
              )}

              {(form.mode === 'offline' || form.mode === 'hybrid') && (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Venue Name *
                    </label>
                    <Input
                      value={form.venueName}
                      onChange={(e) => updateField('venueName', e.target.value)}
                      placeholder="Grand Auditorium"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Street Address
                    </label>
                    <Input
                      value={form.address}
                      onChange={(e) => updateField('address', e.target.value)}
                      placeholder="123 Innovation Way"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Input
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      placeholder="City"
                    />
                    <Input
                      value={form.state}
                      onChange={(e) => updateField('state', e.target.value)}
                      placeholder="State"
                    />
                    <Input
                      value={form.country}
                      onChange={(e) => updateField('country', e.target.value)}
                      placeholder="Country"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Organizer Name *
                </label>
                <Input
                  value={form.organizerName}
                  onChange={(e) => updateField('organizerName', e.target.value)}
                  placeholder="Lead Organizer or Team Name"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Contact Email *
                  </label>
                  <Input
                    type="email"
                    value={form.contactEmail}
                    onChange={(e) => updateField('contactEmail', e.target.value)}
                    placeholder="contact@org.com"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Contact Phone *
                  </label>
                  <Input
                    value={form.contactPhone}
                    onChange={(e) => updateField('contactPhone', e.target.value)}
                    placeholder="+1 555 000 0000"
                  />
                </div>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Event Banner Image
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-4 w-4" />
                    {uploadingBanner ? 'Uploading...' : 'Upload Banner'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleBannerUpload}
                    />
                  </label>
                  <Input
                    value={form.bannerUrl}
                    onChange={(e) => updateField('bannerUrl', e.target.value)}
                    placeholder="Or paste image URL"
                    className="flex-1"
                  />
                </div>
                {form.bannerUrl && (
                  <img
                    src={getMediaUrl(form.bannerUrl)}
                    alt="Event banner preview"
                    className="mt-3 h-40 w-full rounded-xl object-cover border border-slate-200"
                  />
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Additional Gallery Images (Optional)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                  <ImagePlus className="h-4 w-4" /> Add Gallery Image
                  <input type="file" accept="image/*" className="hidden" onChange={handleGalleryUpload} />
                </label>
                {form.galleryUrls.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {form.galleryUrls.map((url, idx) => (
                      <img
                        key={idx}
                        src={getMediaUrl(url)}
                        alt={`Gallery ${idx + 1}`}
                        className="h-16 w-24 rounded-lg object-cover border border-slate-200"
                      />
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Promotional Video Link (Optional)
                </label>
                <Input
                  value={form.promoVideoUrl}
                  onChange={(e) => updateField('promoVideoUrl', e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Event-wide Max Capacity (0 = unlimited)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={form.maxRegistrations}
                    onChange={(e) => updateField('maxRegistrations', Number(e.target.value))}
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.allowMultipleRegistrationsPerEmail}
                      onChange={(e) =>
                        updateField('allowMultipleRegistrationsPerEmail', e.target.checked)
                      }
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    />
                    Allow duplicate email registrations
                  </label>
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 pt-5">
            <Button
              type="button"
              variant="outline"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" /> Previous
            </Button>

            {step < 4 ? (
              <Button
                type="button"
                onClick={() => {
                  if (validateStep(step)) setStep((s) => s + 1);
                }}
                className="gap-1.5"
              >
                Next Step <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" onClick={handleSaveDraft} disabled={submitting}>
                {submitting ? 'Saving Draft...' : 'Save Event Draft & Continue'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
