'use client';

import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  GripVertical,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { FormField, FormFieldType } from '@/types';

const PRESET_FIELDS: Array<Omit<FormField, 'id' | 'order'>> = [
  { key: 'full_name', label: 'Full Name', type: 'short_text', placeholder: 'Enter full name', required: true, options: [] },
  { key: 'email', label: 'Email Address', type: 'email', placeholder: 'you@example.com', required: true, options: [] },
  { key: 'phone', label: 'Phone Number', type: 'phone', placeholder: '+1 555 000 0000', required: true, options: [] },
  { key: 'college_university', label: 'College / University', type: 'short_text', placeholder: 'Institution name', required: false, options: [] },
  { key: 'course_branch', label: 'Course / Branch', type: 'short_text', placeholder: 'e.g. Computer Science', required: false, options: [] },
  { key: 'year_of_study', label: 'Year of Study', type: 'dropdown', placeholder: 'Select year', required: false, options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate', 'Other'] },
  { key: 'company', label: 'Company', type: 'short_text', placeholder: 'Company name', required: false, options: [] },
  { key: 'designation', label: 'Designation', type: 'short_text', placeholder: 'Your role or title', required: false, options: [] },
  { key: 'age', label: 'Age', type: 'number', placeholder: '18', required: false, options: [], validation: { min: 10, max: 120 } },
  { key: 'gender', label: 'Gender', type: 'radio', placeholder: '', required: false, options: ['Female', 'Male', 'Non-binary', 'Prefer not to say'] },
  { key: 'address', label: 'Address', type: 'long_text', placeholder: 'Street, City, State', required: false, options: [] },
];

const FIELD_TYPES: Array<{ value: FormFieldType; label: string }> = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Choice' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'date', label: 'Date' },
  { value: 'file', label: 'File Upload (Bonus)' },
];

function SortableFieldRow({
  field,
  index,
  total,
  selected,
  onSelect,
  onMove,
  onDelete,
}: {
  field: FormField;
  index: number;
  total: number;
  selected: boolean;
  onSelect: () => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: field.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
        selected ? 'border-indigo-600 bg-indigo-50/70' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab rounded p-1 text-slate-400 hover:bg-slate-100"
          aria-label="Drag field"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <button type="button" onClick={onSelect} className="min-w-0 flex-1 text-left cursor-pointer">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-bold text-slate-900">{field.label}</p>
            {field.required && <Badge variant="danger">Required</Badge>}
          </div>
          <p className="text-[11px] font-mono text-slate-500">
            {field.type} · key: {field.key}
          </p>
        </button>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onMove(-1)}
          disabled={index === 0}
          className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onMove(1)}
          disabled={index === total - 1}
          className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function DynamicFormBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const [fields, setFields] = useState<FormField[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor));

  useEffect(() => {
    apiClient
      .get(`/events/${id}/form`)
      .then((res) => {
        const loaded = (res.data.data?.fields || []) as FormField[];
        setFields(loaded);
        if (loaded.length > 0) setSelectedId(loaded[0].id);
      })
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const selectedField = fields.find((f) => f.id === selectedId) || null;

  function updateField(fieldId: string, updater: (prev: FormField) => FormField) {
    setFields((prev) => prev.map((f) => (f.id === fieldId ? updater(f) : f)));
  }

  function addPreset(preset: Omit<FormField, 'id' | 'order'>) {
    if (fields.some((f) => f.key === preset.key)) {
      toast.info(`${preset.label} is already on your form`);
      return;
    }
    const created: FormField = {
      ...preset,
      id: `fld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      order: fields.length,
    };
    setFields((prev) => [...prev, created]);
    setSelectedId(created.id);
  }

  function addCustomField() {
    const idx = fields.length + 1;
    const created: FormField = {
      id: `fld-${Date.now()}`,
      key: `custom_field_${idx}`,
      label: `Custom Question ${idx}`,
      type: 'short_text',
      placeholder: 'Enter your answer',
      required: false,
      order: fields.length,
      options: [],
    };
    setFields((prev) => [...prev, created]);
    setSelectedId(created.id);
  }

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setFields((prev) => {
      const oldIdx = prev.findIndex((f) => f.id === active.id);
      const newIdx = prev.findIndex((f) => f.id === over.id);
      return arrayMove(prev, oldIdx, newIdx).map((f, i) => ({ ...f, order: i }));
    });
  }

  function moveField(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) =>
      arrayMove(prev, index, target).map((f, i) => ({ ...f, order: i }))
    );
  }

  async function handleSave() {
    if (fields.length === 0) {
      toast.error('At least one field is required');
      return;
    }
    setSaving(true);
    try {
      await apiClient.put(`/events/${id}/form`, { fields });
      toast.success('Registration form saved!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />;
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
            <h1 className="text-xl font-extrabold text-slate-900">Dynamic Registration Form Builder</h1>
            <p className="text-xs text-slate-500">
              Configure participant fields, validation rules, and ordering.
            </p>
          </div>
        </div>
        <Button onClick={handleSave} disabled={saving} className="gap-1.5">
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Form'}
        </Button>
      </div>

      {/* Quick Presets */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Quick-Add Default Participant Fields</CardTitle>
          <CardDescription>Click any preset to add it, or add a custom field below.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {PRESET_FIELDS.map((preset) => (
            <Button
              key={preset.key}
              type="button"
              size="sm"
              variant="outline"
              onClick={() => addPreset(preset)}
              className="gap-1 text-xs"
            >
              <Plus className="h-3 w-3" /> {preset.label}
            </Button>
          ))}
          <Button type="button" size="sm" onClick={addCustomField} className="gap-1 text-xs">
            <Plus className="h-3 w-3" /> Add Custom Field
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Form Fields ({fields.length})
          </h2>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={fields.map((f) => f.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2">
                {fields.map((f, idx) => (
                  <SortableFieldRow
                    key={f.id}
                    field={f}
                    index={idx}
                    total={fields.length}
                    selected={selectedId === f.id}
                    onSelect={() => setSelectedId(f.id)}
                    onMove={(dir) => moveField(idx, dir)}
                    onDelete={() => {
                      setFields((prev) =>
                        prev.filter((item) => item.id !== f.id).map((item, i) => ({ ...item, order: i }))
                      );
                      if (selectedId === f.id) setSelectedId('');
                    }}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>

        <div className="lg:col-span-6">
          {selectedField ? (
            <Card className="sticky top-6">
              <CardHeader>
                <CardTitle className="text-base">Field Settings: {selectedField.label}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Label</label>
                    <Input
                      value={selectedField.label}
                      onChange={(e) =>
                        updateField(selectedField.id, (p) => ({ ...p, label: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Field Key (alphanumeric_only)
                    </label>
                    <Input
                      value={selectedField.key}
                      onChange={(e) =>
                        updateField(selectedField.id, (p) => ({
                          ...p,
                          key: e.target.value.replace(/[^a-zA-Z0-9_]/g, '_'),
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Field Type
                    </label>
                    <select
                      value={selectedField.type}
                      onChange={(e) =>
                        updateField(selectedField.id, (p) => ({
                          ...p,
                          type: e.target.value as FormFieldType,
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                    >
                      {FIELD_TYPES.map((ft) => (
                        <option key={ft.value} value={ft.value}>
                          {ft.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Placeholder
                    </label>
                    <Input
                      value={selectedField.placeholder || ''}
                      onChange={(e) =>
                        updateField(selectedField.id, (p) => ({
                          ...p,
                          placeholder: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={selectedField.required}
                    onChange={(e) =>
                      updateField(selectedField.id, (p) => ({ ...p, required: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  Mandatory Field (Required for Registration)
                </label>

                {['dropdown', 'radio', 'checkbox'].includes(selectedField.type) && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Options (comma-separated)
                    </label>
                    <Input
                      value={selectedField.options.join(', ')}
                      onChange={(e) =>
                        updateField(selectedField.id, (p) => ({
                          ...p,
                          options: e.target.value
                            .split(',')
                            .map((o) => o.trim())
                            .filter(Boolean),
                        }))
                      }
                      placeholder="Option A, Option B, Option C"
                    />
                  </div>
                )}

                {['short_text', 'long_text', 'phone'].includes(selectedField.type) && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Min Length
                      </label>
                      <Input
                        type="number"
                        value={selectedField.validation?.minLength ?? ''}
                        onChange={(e) =>
                          updateField(selectedField.id, (p) => ({
                            ...p,
                            validation: {
                              ...p.validation,
                              minLength: e.target.value ? Number(e.target.value) : undefined,
                            },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Max Length
                      </label>
                      <Input
                        type="number"
                        value={selectedField.validation?.maxLength ?? ''}
                        onChange={(e) =>
                          updateField(selectedField.id, (p) => ({
                            ...p,
                            validation: {
                              ...p.validation,
                              maxLength: e.target.value ? Number(e.target.value) : undefined,
                            },
                          }))
                        }
                      />
                    </div>
                  </div>
                )}

                {selectedField.type === 'number' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Min Value
                      </label>
                      <Input
                        type="number"
                        value={selectedField.validation?.min ?? ''}
                        onChange={(e) =>
                          updateField(selectedField.id, (p) => ({
                            ...p,
                            validation: {
                              ...p.validation,
                              min: e.target.value ? Number(e.target.value) : undefined,
                            },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Max Value
                      </label>
                      <Input
                        type="number"
                        value={selectedField.validation?.max ?? ''}
                        onChange={(e) =>
                          updateField(selectedField.id, (p) => ({
                            ...p,
                            validation: {
                              ...p.validation,
                              max: e.target.value ? Number(e.target.value) : undefined,
                            },
                          }))
                        }
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed">
              <CardContent className="py-16 text-center text-sm text-slate-400">
                Select a field on the left to customize its label, validation, or options.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
