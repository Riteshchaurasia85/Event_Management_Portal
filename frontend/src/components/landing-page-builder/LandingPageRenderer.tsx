'use client';

import { motion } from 'framer-motion';
import {
  Calendar,
  ChevronDown,
  Globe,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Ticket,
  User,
} from 'lucide-react';
import React, { useState } from 'react';
import { formatEventDate, getMediaUrl } from '@/lib/utils';
import { EventItem, EventPageConfig, PageSection } from '@/types';

interface RendererProps {
  event: EventItem;
  pageConfig: EventPageConfig;
  organizationName?: string;
  onCtaClick?: () => void;
  isPreview?: boolean;
}

export function LandingPageRenderer({
  event,
  pageConfig,
  organizationName,
  onCtaClick,
  isPreview = false,
}: RendererProps) {
  const { theme, templateId } = pageConfig;
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const visibleSections = [...(pageConfig.sections || [])]
    .filter((s) => s.visible)
    .sort((a, b) => a.order - b.order);

  const isLight = templateId === 'minimal-workshop' || theme.backgroundColor.toLowerCase() === '#ffffff';
  const borderClass = isLight ? 'border-slate-200' : 'border-white/10';
  const mutedTextStyle = { opacity: 0.78 };

  function renderSection(section: PageSection) {
    const content = section.content || {};

    switch (section.type) {
      case 'hero': {
        const badge = String(content.badge || 'Free Official Registration');
        const ctaLabel = String(content.ctaLabel || 'Claim Free Ticket');
        const bannerUrl = String(content.bannerUrl || event.media?.bannerUrl || '');
        const highlights = Array.isArray(content.highlights) ? content.highlights : [];

        return (
          <section
            key={section.id}
            className="relative overflow-hidden px-4 py-16 sm:px-8 sm:py-24"
            style={{
              background:
                templateId === 'tech-fest'
                  ? `radial-gradient(circle at top right, ${theme.primaryColor}45, transparent 55%), radial-gradient(circle at bottom left, ${theme.accentColor}30, transparent 50%), ${theme.backgroundColor}`
                  : `linear-gradient(135deg, ${theme.backgroundColor} 0%, ${theme.surfaceColor} 100%)`,
            }}
          >
            <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-12">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="space-y-5 lg:col-span-7"
              >
                <span
                  className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: `${theme.primaryColor}22`,
                    color: theme.accentColor,
                    border: `1px solid ${theme.primaryColor}44`,
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" /> {badge}
                </span>

                {organizationName && (
                  <p className="text-xs font-bold uppercase tracking-widest" style={{ color: theme.accentColor }}>
                    Presented by {organizationName}
                  </p>
                )}

                <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
                  {section.title}
                </h1>
                {section.subtitle && (
                  <p className="text-base leading-relaxed sm:text-lg" style={mutedTextStyle}>
                    {section.subtitle}
                  </p>
                )}

                {highlights.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {highlights.map((h, i) => (
                      <span
                        key={i}
                        className={`rounded-lg border px-3 py-1 text-xs font-medium ${borderClass}`}
                        style={{ backgroundColor: `${theme.surfaceColor}` }}
                      >
                        {String(h)}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onCtaClick}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
                    style={{ backgroundColor: theme.primaryColor }}
                  >
                    <Ticket className="h-4 w-4" />
                    {ctaLabel}
                  </button>
                  <span className="text-xs font-semibold" style={mutedTextStyle}>
                    {formatEventDate(event.eventDate)} · {event.startTime} - {event.endTime}
                  </span>
                </div>
              </motion.div>

              <div className="lg:col-span-5">
                {bannerUrl ? (
                  <img
                    src={getMediaUrl(bannerUrl)}
                    alt={event.title}
                    className={`h-64 w-full rounded-2xl border object-cover shadow-2xl sm:h-80 ${borderClass}`}
                  />
                ) : (
                  <div
                    className={`flex h-64 w-full flex-col items-center justify-center rounded-2xl border p-8 text-center sm:h-80 ${borderClass}`}
                    style={{
                      background: `linear-gradient(135deg, ${theme.primaryColor}30, ${theme.accentColor}25)`,
                    }}
                  >
                    <Calendar className="mb-3 h-12 w-12" style={{ color: theme.accentColor }} />
                    <p className="text-lg font-bold">{event.category}</p>
                    <p className="mt-1 text-xs uppercase tracking-wider" style={mutedTextStyle}>
                      {event.mode} event
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      }

      case 'about': {
        const desc = String(content.description || event.description);
        const highlights = Array.isArray(content.highlights)
          ? (content.highlights as Array<{ title?: string; detail?: string }>)
          : [];
        return (
          <section key={section.id} className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{section.title}</h2>
            {section.subtitle && (
              <p className="mt-1 text-sm" style={mutedTextStyle}>
                {section.subtitle}
              </p>
            )}
            <p className="mt-4 max-w-3xl whitespace-pre-line text-base leading-relaxed" style={mutedTextStyle}>
              {desc}
            </p>
            {highlights.length > 0 && (
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {highlights.map((item, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl border p-5 ${borderClass}`}
                    style={{ backgroundColor: theme.surfaceColor }}
                  >
                    <h3 className="font-bold" style={{ color: theme.accentColor }}>
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm" style={mutedTextStyle}>
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      }

      case 'schedule': {
        const items = Array.isArray(content.items)
          ? (content.items as Array<{ time?: string; title?: string; speaker?: string }>)
          : [];
        return (
          <section key={section.id} className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{section.title}</h2>
            {section.subtitle && (
              <p className="mt-1 text-sm" style={mutedTextStyle}>
                {section.subtitle}
              </p>
            )}
            <div className="mt-6 space-y-3">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col justify-between gap-2 rounded-2xl border p-4 sm:flex-row sm:items-center ${borderClass}`}
                  style={{ backgroundColor: theme.surfaceColor }}
                >
                  <div className="flex items-center gap-4">
                    <span
                      className="rounded-lg px-3 py-1 font-mono text-xs font-bold text-white"
                      style={{ backgroundColor: theme.primaryColor }}
                    >
                      {item.time || 'TBA'}
                    </span>
                    <span className="font-bold">{item.title}</span>
                  </div>
                  {item.speaker && (
                    <span className="text-xs font-medium" style={mutedTextStyle}>
                      {item.speaker}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      }

      case 'speakers': {
        const items = Array.isArray(content.items)
          ? (content.items as Array<{ name?: string; role?: string; bio?: string; avatarUrl?: string }>)
          : [];
        return (
          <section key={section.id} className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{section.title}</h2>
            {section.subtitle && (
              <p className="mt-1 text-sm" style={mutedTextStyle}>
                {section.subtitle}
              </p>
            )}
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((sp, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl border p-5 ${borderClass}`}
                  style={{ backgroundColor: theme.surfaceColor }}
                >
                  <div className="flex items-center gap-3">
                    {sp.avatarUrl ? (
                      <img
                        src={getMediaUrl(sp.avatarUrl)}
                        alt={sp.name || 'Speaker'}
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-full"
                        style={{ backgroundColor: `${theme.primaryColor}25`, color: theme.accentColor }}
                      >
                        <User className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold">{sp.name}</h3>
                      <p className="text-xs font-medium" style={{ color: theme.accentColor }}>
                        {sp.role}
                      </p>
                    </div>
                  </div>
                  {sp.bio && (
                    <p className="mt-3 text-sm" style={mutedTextStyle}>
                      {sp.bio}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      }

      case 'sponsors': {
        const items = Array.isArray(content.items)
          ? (content.items as Array<{ name?: string; tier?: string; logoUrl?: string }>)
          : [];
        return (
          <section key={section.id} className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{section.title}</h2>
            {section.subtitle && (
              <p className="mt-1 text-sm" style={mutedTextStyle}>
                {section.subtitle}
              </p>
            )}
            <div className="mt-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((sp, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col items-center justify-center rounded-2xl border p-5 text-center ${borderClass}`}
                  style={{ backgroundColor: theme.surfaceColor }}
                >
                  {sp.logoUrl && (
                    <img
                      src={getMediaUrl(sp.logoUrl)}
                      alt={sp.name || 'Sponsor'}
                      className="mb-2 h-10 object-contain"
                    />
                  )}
                  <p className="font-bold">{sp.name}</p>
                  {sp.tier && (
                    <span className="mt-1 text-xs font-semibold" style={{ color: theme.accentColor }}>
                      {sp.tier}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      }

      case 'venue': {
        return (
          <section key={section.id} className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{section.title}</h2>
            <div
              className={`mt-6 grid gap-6 rounded-2xl border p-6 sm:grid-cols-2 ${borderClass}`}
              style={{ backgroundColor: theme.surfaceColor }}
            >
              <div className="space-y-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase"
                  style={{ backgroundColor: `${theme.primaryColor}25`, color: theme.accentColor }}
                >
                  {event.mode === 'online' ? (
                    <Globe className="h-3.5 w-3.5" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5" />
                  )}
                  {event.mode} Format
                </span>
                <h3 className="text-lg font-bold">
                  {String(content.venueName || event.venue?.venueName || 'Online Live Stream')}
                </h3>
                <p className="text-sm" style={mutedTextStyle}>
                  {[
                    content.address || event.venue?.address,
                    content.city || event.venue?.city,
                    content.state || event.venue?.state,
                    content.country || event.venue?.country,
                  ]
                    .filter(Boolean)
                    .join(', ') || String(content.meetingNote || 'Access details included on registration.')}
                </p>
              </div>
              <div className="flex flex-col justify-center space-y-2 text-sm" style={mutedTextStyle}>
                <p>
                  <strong>Date:</strong> {formatEventDate(event.eventDate)}
                </p>
                <p>
                  <strong>Hours:</strong> {event.startTime} — {event.endTime}
                </p>
                {content.meetingNote ? <p>{String(content.meetingNote)}</p> : null}
              </div>
            </div>
          </section>
        );
      }

      case 'faqs': {
        const items = Array.isArray(content.items)
          ? (content.items as Array<{ question?: string; answer?: string }>)
          : [];
        return (
          <section key={section.id} className="mx-auto max-w-4xl px-4 py-14 sm:px-8">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{section.title}</h2>
            <div className="mt-6 space-y-3">
              {items.map((faq, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl border ${borderClass}`}
                  style={{ backgroundColor: theme.surfaceColor }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="flex w-full cursor-pointer items-center justify-between p-4 text-left font-bold"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {openFaq === idx && (
                    <div className="px-4 pb-4 text-sm" style={mutedTextStyle}>
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      }

      case 'contact': {
        return (
          <section key={section.id} className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
            <div
              className={`flex flex-col justify-between gap-6 rounded-2xl border p-6 sm:flex-row sm:items-center ${borderClass}`}
              style={{ backgroundColor: theme.surfaceColor }}
            >
              <div>
                <h2 className="text-xl font-extrabold">{section.title}</h2>
                <p className="mt-1 text-sm" style={mutedTextStyle}>
                  Organized by {String(content.organizerName || event.organizer.name)}
                </p>
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                <span className="flex items-center gap-2">
                  <Mail className="h-4 w-4" style={{ color: theme.accentColor }} />
                  {String(content.email || event.organizer.contactEmail)}
                </span>
                <span className="flex items-center gap-2">
                  <Phone className="h-4 w-4" style={{ color: theme.accentColor }} />
                  {String(content.phone || event.organizer.contactPhone)}
                </span>
              </div>
            </div>
          </section>
        );
      }

      default:
        return null;
    }
  }

  return (
    <div
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
        fontFamily: theme.fontFamily || 'inherit',
      }}
      className={isPreview ? 'overflow-hidden rounded-2xl border border-slate-200 shadow-lg' : ''}
    >
      {visibleSections.map(renderSection)}
    </div>
  );
}
