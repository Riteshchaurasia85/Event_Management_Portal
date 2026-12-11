'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { TicketPass3D } from '@/components/shared/TicketPass3D';
import { Button } from '@/components/ui/button';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { EventItem, RegistrationRecord } from '@/types';

export default function PublicTicketPage() {
  const { slug, registrationId } = useParams<{ slug: string; registrationId: string }>();
  const [ticketData, setTicketData] = useState<{
    registration: RegistrationRecord;
    event: EventItem;
    organization: { name: string } | null;
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get(`/public/tickets/${registrationId}`)
      .then((res) => setTicketData(res.data.data))
      .catch((err) => setError(getApiErrorMessage(err, 'Ticket pass not found')));
  }, [registrationId]);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="no-print">
        <Navbar />
      </div>
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="no-print mb-6">
          <Button asChild variant="outline" size="sm">
            <Link href={`/event/${slug}`} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back to Event Page
            </Link>
          </Button>
        </div>

        {error ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-10 text-center text-sm text-rose-600">
            {error}
          </div>
        ) : !ticketData ? (
          <div className="h-72 animate-pulse rounded-3xl bg-slate-200" />
        ) : (
          <TicketPass3D
            registration={ticketData.registration}
            eventTitle={ticketData.event.title}
            eventDate={ticketData.event.eventDate}
            startTime={ticketData.event.startTime}
            venueSummary={
              ticketData.event.mode === 'online'
                ? 'Online Event'
                : [ticketData.event.venue?.venueName, ticketData.event.venue?.city]
                    .filter(Boolean)
                    .join(', ') || 'Venue TBA'
            }
            organizationName={ticketData.organization?.name}
          />
        )}
      </div>
    </div>
  );
}
