'use client';

import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

export default function AdminLoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/admin/login', { email, password });
      setAuth(res.data.data);
      toast.success('Super Admin authenticated');
      router.push('/admin/dashboard');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Administrator login failed'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />
      <div className="mx-auto max-w-md px-4 py-16">
        <Card className="border-slate-800 bg-slate-900 text-white">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-600 text-white">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl text-white">Platform Super Admin</CardTitle>
            <CardDescription className="text-slate-400">
              Restricted portal for platform governance, organization activation, and moderation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@eventflow.local"
                  className="border-slate-700 bg-slate-950 pl-9 text-white"
                />
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="border-slate-700 bg-slate-950 pl-9 text-white"
                />
              </div>
              <Button type="submit" className="w-full bg-rose-600 hover:bg-rose-700" disabled={loading}>
                {loading ? 'Authenticating...' : 'Enter Admin Console'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
