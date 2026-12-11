'use client';

import { Search } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { Organization } from '@/types';

export default function AdminOrganizationsPage() {
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadOrgs() {
    setLoading(true);
    try {
      const res = await apiClient.get('/admin/organizations', {
        params: search.trim() ? { search: search.trim() } : {},
      });
      setOrgs(res.data.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(loadOrgs, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  async function toggleStatus(orgId: string, nextStatus: 'active' | 'suspended') {
    try {
      await apiClient.patch(`/admin/organizations/${orgId}/status`, { status: nextStatus });
      toast.success(`Organization ${nextStatus === 'active' ? 'activated' : 'deactivated'}`);
      loadOrgs();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Organizations Directory</h1>
          <p className="text-sm text-slate-500">Activate or suspend registered organizations.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search organizations..."
            className="pl-9"
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-400">Loading organizations...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Organization</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Events</th>
                    <th className="px-4 py-3">Registrations</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orgs.map((org) => {
                    const oid = org._id || org.id;
                    return (
                      <tr key={oid}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{org.name}</p>
                          <p className="text-xs text-slate-500">{org.email}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{org.phone}</td>
                        <td className="px-4 py-3">{org.eventCount ?? 0}</td>
                        <td className="px-4 py-3">{org.totalRegistrations ?? 0}</td>
                        <td className="px-4 py-3">
                          <Badge variant={org.status === 'active' ? 'success' : 'danger'}>
                            {org.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {org.status === 'active' ? (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => toggleStatus(oid, 'suspended')}
                            >
                              Deactivate
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => toggleStatus(oid, 'active')}
                            >
                              Activate
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
