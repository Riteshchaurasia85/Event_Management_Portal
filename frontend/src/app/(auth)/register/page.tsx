'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Building2, Mail, Phone, Lock } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Navbar } from '@/components/layout/Navbar';
import { FadeIn } from '@/components/shared/MotionPrimitives';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { apiClient, getApiErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

const registerSchema = z.object({
  organizationName: z.string().min(2, 'Organization name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().min(7, 'Phone number must be at least 7 characters'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[a-z]/, 'Include at least one lowercase letter')
    .regex(/[0-9]/, 'Include at least one number'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
});

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(values: RegisterValues) {
    setSubmitting(true);
    try {
      const res = await apiClient.post('/auth/register', values);
      setAuth(res.data.data);
      toast.success('Organization registered! Welcome to EventFlow.');
      router.push('/dashboard');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="mx-auto max-w-lg px-4 py-12">
        <FadeIn>
          <Card className="border-slate-200/90 shadow-xl shadow-slate-900/5">
            <CardHeader className="text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/25">
                <Building2 className="h-6 w-6" />
              </div>
              <CardTitle className="text-2xl">Register Your Organization</CardTitle>
              <CardDescription>
                Create your isolated organizer workspace and launch free events in minutes.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Organization Name
                  </label>
                  <Input
                    placeholder="e.g. Acme Developer Community"
                    {...register('organizationName')}
                  />
                  {errors.organizationName && (
                    <p className="mt-1 text-xs text-rose-600">{errors.organizationName.message}</p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        type="email"
                        placeholder="team@acme.org"
                        className="pl-9"
                        {...register('email')}
                      />
                    </div>
                    {errors.email && (
                      <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        placeholder="+1 555 234 5678"
                        className="pl-9"
                        {...register('phone')}
                      />
                    </div>
                    {errors.phone && (
                      <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      type="password"
                      placeholder="Min 8 chars, upper, lower, number"
                      className="pl-9"
                      {...register('password')}
                    />
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Organization Description
                  </label>
                  <Textarea
                    placeholder="Tell participants about your organization and the events you host..."
                    {...register('description')}
                  />
                  {errors.description && (
                    <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
                  )}
                </div>

                <Button type="submit" className="w-full gap-2" disabled={submitting}>
                  {submitting ? 'Creating Organization...' : 'Create Organization Account'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-500">
                Already have an organization account?{' '}
                <Link href="/login" className="font-semibold text-indigo-600 hover:underline">
                  Sign in
                </Link>
              </p>
            </CardContent>
          </Card>
        </FadeIn>
      </div>
    </div>
  );
}
