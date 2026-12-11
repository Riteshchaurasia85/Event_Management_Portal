'use client';

import { CheckCircle2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect, useState } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiClient, getApiErrorMessage } from '@/lib/api';

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email...');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing.');
      return;
    }
    apiClient
      .post('/auth/verify-email', { token })
      .then(() => {
        setStatus('success');
        setMessage('Your organization email has been verified!');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(getApiErrorMessage(err, 'Verification failed or expired.'));
      });
  }, [token]);

  return (
    <Card className="mx-auto max-w-md text-center">
      <CardHeader>
        <CardTitle>Email Verification</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {status === 'loading' && (
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
        )}
        {status === 'success' && <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />}
        {status === 'error' && <XCircle className="mx-auto h-12 w-12 text-rose-600" />}
        <p className="text-sm text-slate-600">{message}</p>
        <Button asChild className="w-full">
          <Link href="/dashboard">Go to Dashboard</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="px-4 py-16">
        <Suspense fallback={<div className="text-center text-sm text-slate-500">Loading...</div>}>
          <VerifyEmailInner />
        </Suspense>
      </div>
    </div>
  );
}
