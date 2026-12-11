'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

export default function OrganizationSettingsPage() {
  const { setOrganization } = useAuthStore();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    description: '',
    website: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiClient
      .get('/organizations/profile')
      .then((res) => {
        const o = res.data.data;
        setForm({
          name: o.name || '',
          phone: o.phone || '',
          description: o.description || '',
          website: o.website || '',
        });
      })
      .catch((err) => toast.error(getApiErrorMessage(err)));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiClient.patch('/organizations/profile', form);
      setOrganization(res.data.data);
      toast.success('Organization profile updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Organization Settings</h1>
        <p className="text-sm text-slate-500">Update your public organizer profile details.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Organization Profile</CardTitle>
          <CardDescription>Displayed on your published event pages and confirmation tickets.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Organization Name</label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Phone</label>
                <Input
                  required
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Website</label>
                <Input
                  value={form.website}
                  onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                  placeholder="https://yourorg.com"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Description</label>
              <Textarea
                required
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
