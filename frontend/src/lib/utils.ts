import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatEventDate(dateStr: string | Date): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getMediaUrl(pathOrUrl?: string): string {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  const apiUrl = process.env.NEXT_PUBLIC_APL || 'https://event-management-portal-awyw.onrender.com/api/v1';
  const baseOrigin = apiUrl.replace(/\/api\/v1\/?$/, '');
  return `${baseOrigin}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}
