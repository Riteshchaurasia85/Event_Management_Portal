'use client';

import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Palette,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { LandingPageRenderer } from '@/components/landing-page-builder/LandingPageRenderer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { EventItem, EventPageConfig, LandingTemplate, PageSection, SectionType } from '@/types';

const TEMPLATE_PRESETS: Record<
  LandingTemplate,
  { label: string; theme: EventPageConfig['theme'] }
> = {
  'modern-summit': {
    label: 'Modern Summit (Dark Indigo)',
    theme: {
      primaryColor: '#4F46E5',
      accentColor: '#06B6D4',
      backgroundColor: '#09090B',
      surfaceColor: '#18181B',
      textColor: '#FAFAFA',
      fontFamily: 'Plus Jakarta Sans',
    },
  },
  'tech-fest': {
    label: 'Tech Fest (Violet Neon)',
    theme: {
      primaryColor: '#7C3AED',
      accentColor: '#10B981',
      backgroundColor: '#030712',
      surfaceColor: '#111827',
      textColor: '#F9FAFB',
      fontFamily: 'Space Grotesk',
    },
  },
  'minimal-workshop': {
    label: 'Minimal Workshop (Clean Light)',
    theme: {
      primaryColor: '#2563EB',
      accentColor: '#0F172A',
      backgroundColor: '#FFFFFF',
      surfaceColor: '#F8FAFC',
      textColor: '#0F172A',
      fontFamily: 'Inter',
    },
  },
};

function SortableSectionCard({
  section,
  isSelected,
  index,
  total,
  onSelect,
  onToggleVisible,
  onMove,
  onDelete,
}: {
  section: PageSection;
  isSelected: boolean;
  index: number;
  total: number;
  onSelect: () => void;
  onToggleVisible: () => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: section.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition-colors ${
        isSelected
          ? 'border-indigo-600 bg-indigo-50/70'
          : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Drag section"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <button type="button" onClick={onSelect} className="min-w-0 flex-1 text-left cursor-pointer">
          <p className="truncate text-sm font-bold text-slate-900">{section.title}</p>
          <p className="text-[11px] uppercase tracking-wider text-slate-500">{section.type}</p>
        </button>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onMove(-1)}
          disabled={index === 0}
          className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
          aria-label="Move section up"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onMove(1)}
          disabled={index === total - 1}
          className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
          aria-label="Move section down"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleVisible}
          className="rounded p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
          aria-label="Toggle visibility"
        >
          {section.visible ? <Eye className="h-3.5 w-3.5 text-emerald-600" /> : <EyeOff className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          aria-label="Remove section"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function LandingPageBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [pageConfig, setPageConfig] = useState<EventPageConfig | null>(null);
  const [selectedId, setSelectedId] = useState<string>('');
  const [tab, setTab] = useState<'sections' | 'theme' | 'preview'>('sections');
  const [saving, setSaving] = useState(false);
  const [newSectionType, setNewSectionType] = useState<SectionType>('about');

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    async function load() {
      try {
        const [evRes, pageRes] = await Promise.all([
          apiClient.get(`/events/${id}`),
          apiClient.get(`/events/${id}/page`),
        ]);
        setEvent(evRes.data.data.event);
        const cfg = pageRes.data.data as EventPageConfig;
        setPageConfig(cfg);
        if (cfg.sections.length > 0) {
          setSelectedId(cfg.sections[0].id);
        }
      } catch (err) {
        toast.error(getApiErrorMessage(err));
      }
    }
    load();
  }, [id]);

  if (!event || !pageConfig) {
    return <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />;
  }

  const selectedSection = pageConfig.sections.find((s) => s.id === selectedId) || null;

  function updateSection(sectionId: string, updater: (prev: PageSection) => PageSection) {
    setPageConfig((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) => (s.id === sectionId ? updater(s) : s)),
          }
        : prev
    );
  }

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setPageConfig((prev) => {
      if (!prev) return prev;
      const oldIdx = prev.sections.findIndex((s) => s.id === active.id);
      const newIdx = prev.sections.findIndex((s) => s.id === over.id);
      const reordered = arrayMove(prev.sections, oldIdx, newIdx).map((s, idx) => ({
        ...s,
        order: idx,
      }));
      return { ...prev, sections: reordered };
    });
  }

  function moveSection(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (!pageConfig || target < 0 || target >= pageConfig.sections.length) return;
    const reordered = arrayMove(pageConfig.sections, index, target).map((s, idx) => ({
      ...s,
      order: idx,
    }));
    setPageConfig({ ...pageConfig, sections: reordered });
  }

  function addSection() {
    const newId = `sec-${newSectionType}-${Date.now()}`;
    const defaultContent: Record<string, unknown> =
      newSectionType === 'schedule'
        ? { items: [{ time: '11:00 AM', title: 'Session Title', speaker: 'Speaker Name' }] }
        : newSectionType === 'speakers'
        ? { items: [{ name: 'Guest Speaker', role: 'Keynote Speaker', bio: 'Industry expert', avatarUrl: '' }] }
        : newSectionType === 'sponsors'
        ? { items: [{ name: 'Partner Name', tier: 'Gold', logoUrl: '' }] }
        : newSectionType === 'faqs'
        ? { items: [{ question: 'Sample question?', answer: 'Sample answer.' }] }
        : newSectionType === 'about'
        ? { description: event?.description || '', highlights: [] }
        : {};

    const created: PageSection = {
      id: newId,
      type: newSectionType,
      title: `New ${newSectionType.charAt(0).toUpperCase() + newSectionType.slice(1)} Section`,
      subtitle: '',
      visible: true,
      order: pageConfig!.sections.length,
      content: defaultContent,
    };

    setPageConfig((prev) =>
      prev ? { ...prev, sections: [...prev.sections, created] } : prev
    );
    setSelectedId(newId);
    toast.success('Section added');
  }

  function removeSection(sectionId: string) {
    setPageConfig((prev) => {
      if (!prev) return prev;
      const next = prev.sections
        .filter((s) => s.id !== sectionId)
        .map((s, idx) => ({ ...s, order: idx }));
      return { ...prev, sections: next };
    });
    if (selectedId === sectionId) {
      setSelectedId('');
    }
  }

  async function handleImageUploadForHero(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedSection) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiClient.post('/events/upload-media', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateSection(selectedSection.id, (prev) => ({
        ...prev,
        content: { ...prev.content, bannerUrl: res.data.data.url },
      }));
      toast.success('Banner image updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function handleSave() {
    if (!pageConfig) return;
    setSaving(true);
    try {
      await apiClient.put(`/events/${id}/page`, {
        templateId: pageConfig.templateId,
        theme: pageConfig.theme,
        sections: pageConfig.sections,
      });
      toast.success('Landing page configuration saved!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href={`/events/${id}`} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back to Event
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Landing Page Builder</h1>
            <p className="text-xs text-slate-500">{event.title}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1">
            {(['sections', 'theme', 'preview'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                  tab === t ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t === 'preview' ? 'Full Live Preview' : t}
              </button>
            ))}
          </div>

          <Button onClick={handleSave} disabled={saving} className="gap-1.5">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Page'}
          </Button>
        </div>
      </div>

      {tab === 'preview' ? (
        <LandingPageRenderer event={event} pageConfig={pageConfig} isPreview />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Panel: Section Reordering or Theme Settings */}
          <div className="space-y-4 lg:col-span-5">
            {tab === 'sections' ? (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Page Sections (Drag or Arrow Reorder)</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={pageConfig.sections.map((s) => s.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-2">
                        {pageConfig.sections.map((section, idx) => (
                          <SortableSectionCard
                            key={section.id}
                            section={section}
                            index={idx}
                            total={pageConfig.sections.length}
                            isSelected={selectedId === section.id}
                            onSelect={() => setSelectedId(section.id)}
                            onToggleVisible={() =>
                              updateSection(section.id, (prev) => ({
                                ...prev,
                                visible: !prev.visible,
                              }))
                            }
                            onMove={(dir) => moveSection(idx, dir)}
                            onDelete={() => removeSection(section.id)}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>

                  <div className="flex gap-2 border-t border-slate-100 pt-3">
                    <select
                      value={newSectionType}
                      onChange={(e) => setNewSectionType(e.target.value as SectionType)}
                      className="h-9 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
                    >
                      <option value="hero">Hero</option>
                      <option value="about">About</option>
                      <option value="schedule">Schedule</option>
                      <option value="speakers">Speakers</option>
                      <option value="sponsors">Sponsors</option>
                      <option value="venue">Venue</option>
                      <option value="faqs">FAQs</option>
                      <option value="contact">Contact</option>
                    </select>
                    <Button size="sm" variant="outline" onClick={addSection} className="gap-1">
                      <Plus className="h-3.5 w-3.5" /> Add Section
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Palette className="h-4 w-4 text-indigo-600" /> Template & Appearance
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-500">
                      Design Template
                    </label>
                    <div className="space-y-2">
                      {(Object.keys(TEMPLATE_PRESETS) as LandingTemplate[]).map((tpl) => (
                        <button
                          key={tpl}
                          type="button"
                          onClick={() =>
                            setPageConfig({
                              ...pageConfig,
                              templateId: tpl,
                              theme: TEMPLATE_PRESETS[tpl].theme,
                            })
                          }
                          className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-sm font-semibold cursor-pointer ${
                            pageConfig.templateId === tpl
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <span>{TEMPLATE_PRESETS[tpl].label}</span>
                          <span
                            className="h-4 w-4 rounded-full"
                            style={{ backgroundColor: TEMPLATE_PRESETS[tpl].theme.primaryColor }}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Primary Color
                      </label>
                      <Input
                        type="color"
                        value={pageConfig.theme.primaryColor}
                        onChange={(e) =>
                          setPageConfig({
                            ...pageConfig,
                            theme: { ...pageConfig.theme, primaryColor: e.target.value },
                          })
                        }
                        className="h-10 p-1"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Accent Color
                      </label>
                      <Input
                        type="color"
                        value={pageConfig.theme.accentColor}
                        onChange={(e) =>
                          setPageConfig({
                            ...pageConfig,
                            theme: { ...pageConfig.theme, accentColor: e.target.value },
                          })
                        }
                        className="h-10 p-1"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Font Family
                    </label>
                    <select
                      value={pageConfig.theme.fontFamily}
                      onChange={(e) =>
                        setPageConfig({
                          ...pageConfig,
                          theme: { ...pageConfig.theme, fontFamily: e.target.value },
                        })
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                      <option value="Inter">Inter</option>
                      <option value="Space Grotesk">Space Grotesk</option>
                      <option value="Georgia">Georgia Serif</option>
                    </select>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Section Content Editor */}
            {selectedSection && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    Edit: {selectedSection.title} ({selectedSection.type})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Heading / Title
                    </label>
                    <Input
                      value={selectedSection.title}
                      onChange={(e) =>
                        updateSection(selectedSection.id, (p) => ({
                          ...p,
                          title: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Subtitle
                    </label>
                    <Input
                      value={selectedSection.subtitle || ''}
                      onChange={(e) =>
                        updateSection(selectedSection.id, (p) => ({
                          ...p,
                          subtitle: e.target.value,
                        }))
                      }
                    />
                  </div>

                  {selectedSection.type === 'hero' && (
                    <>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          CTA Button Label
                        </label>
                        <Input
                          value={String(selectedSection.content.ctaLabel || '')}
                          onChange={(e) =>
                            updateSection(selectedSection.id, (p) => ({
                              ...p,
                              content: { ...p.content, ctaLabel: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Highlights (comma-separated)
                        </label>
                        <Input
                          value={
                            Array.isArray(selectedSection.content.highlights)
                              ? selectedSection.content.highlights.join(', ')
                              : ''
                          }
                          onChange={(e) =>
                            updateSection(selectedSection.id, (p) => ({
                              ...p,
                              content: {
                                ...p.content,
                                highlights: e.target.value
                                  .split(',')
                                  .map((x) => x.trim())
                                  .filter(Boolean),
                              },
                            }))
                          }
                        />
                      </div>
                      <div>
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                          <Upload className="h-3.5 w-3.5" /> Upload Custom Hero Banner
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleImageUploadForHero}
                          />
                        </label>
                      </div>
                    </>
                  )}

                  {selectedSection.type === 'about' && (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Event Story / Description
                      </label>
                      <Textarea
                        value={String(selectedSection.content.description || '')}
                        onChange={(e) =>
                          updateSection(selectedSection.id, (p) => ({
                            ...p,
                            content: { ...p.content, description: e.target.value },
                          }))
                        }
                      />
                    </div>
                  )}

                  {['schedule', 'speakers', 'sponsors', 'faqs'].includes(selectedSection.type) && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-600">Section Items</label>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const existing = Array.isArray(selectedSection.content.items)
                              ? selectedSection.content.items
                              : [];
                            const blank =
                              selectedSection.type === 'schedule'
                                ? { time: '12:00 PM', title: 'New Session', speaker: 'Speaker' }
                                : selectedSection.type === 'speakers'
                                ? { name: 'New Speaker', role: 'Role', bio: '' }
                                : selectedSection.type === 'sponsors'
                                ? { name: 'Sponsor Name', tier: 'Partner' }
                                : { question: 'Question?', answer: 'Answer.' };
                            updateSection(selectedSection.id, (p) => ({
                              ...p,
                              content: { ...p.content, items: [...existing, blank] },
                            }));
                          }}
                        >
                          + Add Item
                        </Button>
                      </div>

                      {(Array.isArray(selectedSection.content.items)
                        ? (selectedSection.content.items as Array<Record<string, string>>)
                        : []
                      ).map((item, idx) => (
                        <div key={idx} className="space-y-2 rounded-xl border border-slate-200 p-3">
                          <div className="flex justify-between">
                            <span className="text-[11px] font-bold text-slate-400">
                              Item #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const arr = [...(selectedSection.content.items as unknown[])];
                                arr.splice(idx, 1);
                                updateSection(selectedSection.id, (p) => ({
                                  ...p,
                                  content: { ...p.content, items: arr },
                                }));
                              }}
                              className="text-xs text-rose-600 hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                          {Object.keys(item)
                            .filter((k) => k !== 'avatarUrl' && k !== 'logoUrl')
                            .map((k) => (
                              <Input
                                key={k}
                                placeholder={k}
                                value={item[k] || ''}
                                onChange={(e) => {
                                  const arr = [
                                    ...(selectedSection.content.items as Array<Record<string, string>>),
                                  ];
                                  arr[idx] = { ...arr[idx], [k]: e.target.value };
                                  updateSection(selectedSection.id, (p) => ({
                                    ...p,
                                    content: { ...p.content, items: arr },
                                  }));
                                }}
                              />
                            ))}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Live Preview Pane */}
          <div className="lg:col-span-7">
            <div className="sticky top-6 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Live Visitor Preview
                </span>
                <span className="text-xs text-slate-400">
                  Updates instantly as you edit
                </span>
              </div>
              <div className="max-h-[78vh] overflow-y-auto rounded-2xl border border-slate-200 shadow-lg">
                <LandingPageRenderer event={event} pageConfig={pageConfig} isPreview />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
