'use client';

import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Calendar, CheckCircle2, Download, MapPin, Printer, Sparkles, Ticket } from 'lucide-react';
import React from 'react';
import { Button } from '@/components/ui/button';
import { formatEventDate } from '@/lib/utils';
import { RegistrationRecord } from '@/types';

export function TicketPass3D({
  registration,
  eventTitle,
  eventDate,
  startTime,
  venueSummary,
  organizationName,
}: {
  registration: RegistrationRecord;
  eventTitle: string;
  eventDate?: string;
  startTime?: string;
  venueSummary: string;
  organizationName?: string;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [10, -10]), {
    stiffness: 200,
    damping: 20,
  });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-10, 10]), {
    stiffness: 200,
    damping: 20,
  });

  function onMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function onMouseLeave() {
    x.set(0);
    y.set(0);
  }

  function downloadQrPass() {
    if (!registration.qrCodeDataUrl) return;
    const link = document.createElement('a');
    link.href = registration.qrCodeDataUrl;
    link.download = `${registration.registrationCode}-ticket-qr.png`;
    link.click();
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="perspective-1200 w-full max-w-2xl">
        <motion.div
          style={{ rotateX, rotateY }}
          onMouseMove={onMouseMove}
          onMouseLeave={onMouseLeave}
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="preserve-3d relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-slate-950 text-white shadow-2xl shadow-indigo-950/35"
        >
          {/* Ambient holographic top accent */}
          <div className="h-2 w-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-violet-500" />

          <div className="grid gap-6 p-6 sm:grid-cols-3 sm:p-8">
            <div className="flex flex-col justify-between space-y-5 sm:col-span-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 border border-emerald-500/30">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Confirmed Free Pass
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300 border border-indigo-500/30">
                    <Ticket className="h-3.5 w-3.5" /> {registration.ticketCategoryName}
                  </span>
                </div>

                {organizationName && (
                  <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-cyan-400">
                    Hosted by {organizationName}
                  </p>
                )}
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {eventTitle}
                </h2>
              </div>

              <div className="grid gap-3 rounded-2xl bg-white/5 p-4 text-sm text-slate-300 sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                  <div>
                    <p className="text-xs text-slate-400">Date & Time</p>
                    <p className="font-medium text-white">
                      {eventDate ? formatEventDate(eventDate) : 'Scheduled'}{' '}
                      {startTime ? `· ${startTime}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                  <div>
                    <p className="text-xs text-slate-400">Location</p>
                    <p className="font-medium text-white">{venueSummary}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-400">Attendee</p>
                  <p className="text-base font-bold text-white">{registration.participantName}</p>
                  <p className="text-xs text-slate-400">{registration.participantEmail}</p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs uppercase tracking-wider text-slate-400">Registration ID</p>
                  <p className="font-mono text-base font-bold tracking-wider text-cyan-300">
                    {registration.registrationCode}
                  </p>
                </div>
              </div>
            </div>

            {/* QR Section */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/5 p-5 text-center">
              {registration.qrCodeDataUrl ? (
                <img
                  src={registration.qrCodeDataUrl}
                  alt={`QR code for ${registration.registrationCode}`}
                  className="h-40 w-40 rounded-xl bg-white p-2 shadow-lg"
                />
              ) : (
                <div className="flex h-40 w-40 items-center justify-center rounded-xl bg-slate-800 text-xs text-slate-400">
                  QR Unavailable
                </div>
              )}
              <p className="mt-3 flex items-center gap-1 text-xs font-medium text-slate-300">
                <Sparkles className="h-3.5 w-3.5 text-cyan-400" /> Scan at Check-in
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="no-print flex flex-wrap items-center justify-center gap-3">
        <Button onClick={downloadQrPass} variant="outline" className="gap-2">
          <Download className="h-4 w-4" /> Download QR Image
        </Button>
        <Button onClick={() => window.print()} className="gap-2">
          <Printer className="h-4 w-4" /> Print / Save PDF Pass
        </Button>
      </div>
    </div>
  );
}
