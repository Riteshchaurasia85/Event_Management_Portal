'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Globe2,
  Layers,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { FadeIn, StaggerGrid, StaggerItem, TiltCard3D } from '@/components/shared/MotionPrimitives';
import { ThreeHeroScene } from '@/components/shared/ThreeHeroScene';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiClient } from '@/lib/api';
import { formatEventDate, getMediaUrl } from '@/lib/utils';
import { EventItem } from '@/types';

const PLATFORM_FEATURES = [
  {
    icon: Layers,
    title: 'No-Code Landing Page Builder',
    desc: 'Choose templates, customize colors & fonts, reorder sections with drag-and-drop, and preview live.',
  },
  {
    icon: CheckCircle2,
    title: 'Dynamic Form Builder',
    desc: 'Collect exact participant data with 10 field types, validation rules, and instant server enforcement.',
  },
  {
    icon: Ticket,
    title: 'Free Tickets & Atomic Capacity',
    desc: 'Create multiple free pass categories with start/end windows and concurrency-safe seat protection.',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Analytics & CSV Export',
    desc: 'Track registration velocity, filter attendees, generate QR passes, and export clean CSV reports.',
  },
  {
    icon: ShieldCheck,
    title: 'Multi-Tenant Isolation',
    desc: 'Every organization operates in an isolated workspace protected by JWT RBAC and server ownership checks.',
  },
  {
    icon: Globe2,
    title: 'Instant Public URLs & QR Passes',
    desc: 'Publish readable event links in one click and issue interactive digital QR passes automatically.',
  },
];

export default function HomePage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('all');

  useEffect(() => {
    let active = true;
    async function loadPublicEvents() {
      setLoading(true);
      try {
        const res = await apiClient.get('/public/events', {
          params: {
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(modeFilter !== 'all' ? { mode: modeFilter } : {}),
          },
        });
        if (active) {
          setEvents(res.data.data || []);
        }
      } catch {
        if (active) setEvents([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    const timer = setTimeout(loadPublicEvents, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, modeFilter]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      {/* Hero Section with Interactive 3D Three.js Scene */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(79,70,229,0.28),transparent_50%),radial-gradient(circle_at_bottom_left,rgba(6,182,212,0.18),transparent_45%)]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <FadeIn className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              100% Free Event Ticketing & No-Code Landing Pages
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Launch remarkable events,{' '}
              <span className="bg-gradient-to-r from-indigo-400 via-cyan-300 to-indigo-300 bg-clip-text text-transparent">
                collect registrations effortlessly.
              </span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Built for tech communities, universities, and organizations. Design custom event
              pages with drag-and-drop, build tailored registration forms, manage free ticket
              tiers, and issue digital QR passes in minutes.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button asChild size="lg" className="bg-indigo-600 hover:bg-indigo-500">
                <Link href="/register" className="gap-2">
                  Start Your Organization <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"
              >
                <a href="#events">Browse Live Events</a>
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-6 sm:max-w-md">
              <div>
                <p className="text-xl font-bold text-white">No-Code</p>
                <p className="text-xs text-slate-400">Page & Form Builders</p>
              </div>
              <div>
                <p className="text-xl font-bold text-cyan-300">Atomic</p>
                <p className="text-xs text-slate-400">Seat Cap Protection</p>
              </div>
              <div>
                <p className="text-xl font-bold text-indigo-300">Instant QR</p>
                <p className="text-xs text-slate-400">Digital Ticket Passes</p>
              </div>
            </div>
          </FadeIn>

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="relative lg:col-span-5"
          >
            <div className="relative rounded-3xl border border-white/10 bg-white/[0.03] p-2 backdrop-blur-sm">
              <ThreeHeroScene />
              <div className="pointer-events-none absolute bottom-5 left-5 right-5 flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 backdrop-blur-md">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                    <Ticket className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">Interactive 3D Digital Pass</p>
                    <p className="text-[11px] text-slate-400">Move cursor to interact</p>
                  </div>
                </div>
                <span className="rounded-full bg-indigo-500/20 px-2.5 py-1 text-[11px] font-semibold text-indigo-200">
                  Live WebGL
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Public Live Events Explorer */}
      <section id="events" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge className="mb-2">Open Public Events</Badge>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Discover & Register for Free
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              No participant account required. Pick an event, choose a free pass, and get your QR ticket.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search events..."
                className="pl-9"
              />
            </div>
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              aria-label="Filter by event mode"
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All Formats</option>
              <option value="offline">In-Person</option>
              <option value="online">Online</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Calendar className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-bold text-slate-900">No published events match yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Organizations can register and publish their first event in minutes.
            </p>
            <Button asChild className="mt-5">
              <Link href="/register">Create an Organization & Publish</Link>
            </Button>
          </div>
        ) : (
          <StaggerGrid className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <StaggerItem key={ev._id}>
                <TiltCard3D className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-xl hover:shadow-indigo-500/10">
                  <div className="relative h-44 w-full overflow-hidden bg-slate-900">
                    {ev.media?.bannerUrl ? (
                      <img
                        src={getMediaUrl(ev.media.bannerUrl)}
                        alt={ev.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 p-6 text-white">
                        <span className="text-center text-lg font-extrabold tracking-tight">
                          {ev.title}
                        </span>
                      </div>
                    )}
                    <div className="absolute left-3 top-3 flex gap-2">
                      <Badge className="bg-white/95 text-slate-900 backdrop-blur-xs">
                        {ev.category}
                      </Badge>
                      <Badge variant="success" className="bg-emerald-500/95 text-white border-0">
                        Free
                      </Badge>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      {ev.organization?.name && (
                        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                          {ev.organization.name}
                        </p>
                      )}
                      <h3 className="mt-1 line-clamp-1 text-lg font-bold text-slate-900">
                        {ev.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-500">
                        {ev.description}
                      </p>

                      <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                          <span>
                            {formatEventDate(ev.eventDate)} · {ev.startTime}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-cyan-600" />
                          <span className="truncate">
                            {ev.mode === 'online'
                              ? 'Online Event'
                              : [ev.venue?.venueName, ev.venue?.city].filter(Boolean).join(', ') ||
                                ev.mode}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        <Users className="h-3.5 w-3.5" /> {ev.totalRegistrations} registered
                      </span>
                      <Button asChild size="sm">
                        <Link href={`/event/${ev.slug}`} className="gap-1">
                          Register <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </TiltCard3D>
              </StaggerItem>
            ))}
          </StaggerGrid>
        )}
      </section>

      {/* Platform Features */}
      <section id="features" className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge className="mb-2">Full-Stack SaaS Architecture</Badge>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Everything Organizations Need Under One Roof
            </h2>
          </div>

          <StaggerGrid className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <StaggerItem key={feat.title}>
                  <div className="h-full rounded-2xl border border-slate-200/80 bg-slate-50/60 p-6 transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-white hover:shadow-md">
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/10 text-indigo-600">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{feat.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-slate-950 py-8 text-center text-xs text-slate-400">
        <p>EventFlow — Multi-Organization Event Management & Free Registration Platform</p>
      </footer>
    </div>
  );
}
