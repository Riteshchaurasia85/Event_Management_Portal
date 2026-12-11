'use client';

import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiClient, getApiErrorMessage } from '@/lib/api';

interface AnalyticsPayload {
  registrationTrend: Array<{ date: string; count: number }>;
  topEvents: Array<{
    _id: string;
    title: string;
    totalRegistrations: number;
    maxRegistrations: number;
  }>;
}

export default function OrganizationAnalyticsPage() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/organizations/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Organization Analytics</h1>
        <p className="text-sm text-slate-500">
          Registration performance and attendee volume across all your events.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>30-Day Registration Trend</CardTitle>
            <CardDescription>Daily confirmed participant signups</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {data?.registrationTrend && data.registrationTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.registrationTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#4F46E5" fill="#4F46E525" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No trend data available yet.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Events by Registrations</CardTitle>
            <CardDescription>Comparison of participant turnout per event</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {data?.topEvents && data.topEvents.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topEvents}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="title" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="totalRegistrations" name="Registrations" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Create events to compare performance.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
