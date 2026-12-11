import { IEvent } from '../models/Event.model';
import { IPageSection, IPageTheme } from '../models/EventPage.model';
import { IFormField } from '../models/RegistrationForm.model';
import { LANDING_TEMPLATES, LandingTemplate } from './enums';

export const TEMPLATE_THEMES: Record<LandingTemplate, IPageTheme> = {
  [LANDING_TEMPLATES.MODERN_SUMMIT]: {
    primaryColor: '#4F46E5',
    accentColor: '#06B6D4',
    backgroundColor: '#09090B',
    surfaceColor: '#18181B',
    textColor: '#FAFAFA',
    fontFamily: 'Plus Jakarta Sans',
  },
  [LANDING_TEMPLATES.TECH_FEST]: {
    primaryColor: '#7C3AED',
    accentColor: '#10B981',
    backgroundColor: '#030712',
    surfaceColor: '#111827',
    textColor: '#F9FAFB',
    fontFamily: 'Space Grotesk',
  },
  [LANDING_TEMPLATES.MINIMAL_WORKSHOP]: {
    primaryColor: '#0F172A',
    accentColor: '#2563EB',
    backgroundColor: '#FFFFFF',
    surfaceColor: '#F8FAFC',
    textColor: '#0F172A',
    fontFamily: 'Inter',
  },
};

export function createDefaultEventSections(event: Pick<IEvent, 'title' | 'description' | 'eventDate' | 'startTime' | 'endTime' | 'mode' | 'venue' | 'organizer' | 'media'>): IPageSection[] {
  const formattedDate = new Date(event.eventDate).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const locationLine =
    event.mode === 'online'
      ? 'Online Live Event'
      : [event.venue?.venueName, event.venue?.city, event.venue?.country].filter(Boolean).join(', ') ||
        'Venue To Be Announced';

  return [
    {
      id: 'sec-hero',
      type: 'hero',
      title: event.title,
      subtitle: `${formattedDate} · ${event.startTime} - ${event.endTime} · ${locationLine}`,
      visible: true,
      order: 0,
      content: {
        badge: 'Free Official Registration Open',
        ctaLabel: 'Claim Your Free Pass',
        bannerUrl: event.media?.bannerUrl || '',
        highlights: ['Live Keynotes', 'Interactive Q&A', 'Digital QR Pass'],
      },
    },
    {
      id: 'sec-about',
      type: 'about',
      title: 'About the Event',
      subtitle: 'What to expect when you join us',
      visible: true,
      order: 1,
      content: {
        description: event.description,
        highlights: [
          { title: 'Curated Sessions', detail: 'Actionable talks from practitioners and leaders.' },
          { title: 'Community Networking', detail: 'Connect with peers, builders, and organizers.' },
          { title: 'Instant QR Entry', detail: 'Seamless check-in with your digital ticket pass.' },
        ],
      },
    },
    {
      id: 'sec-schedule',
      type: 'schedule',
      title: 'Event Schedule',
      subtitle: 'Key sessions and milestones',
      visible: true,
      order: 2,
      content: {
        items: [
          { time: event.startTime, title: 'Check-in & Welcome Keynote', speaker: event.organizer.name },
          { time: 'Mid-Session', title: 'Main Track & Interactive Workshop', speaker: 'Featured Guests' },
          { time: event.endTime, title: 'Closing Remarks & Networking', speaker: event.organizer.name },
        ],
      },
    },
    {
      id: 'sec-speakers',
      type: 'speakers',
      title: 'Speakers & Guests',
      subtitle: 'Meet the voices shaping the event',
      visible: true,
      order: 3,
      content: {
        items: [
          {
            name: event.organizer.name,
            role: 'Event Host & Lead Organizer',
            bio: 'Guiding the program and welcoming participants.',
            avatarUrl: '',
          },
        ],
      },
    },
    {
      id: 'sec-sponsors',
      type: 'sponsors',
      title: 'Partners & Sponsors',
      subtitle: 'Supported by organizations making this event free for everyone',
      visible: true,
      order: 4,
      content: {
        items: [
          { name: 'Community Partner', tier: 'Gold', logoUrl: '' },
        ],
      },
    },
    {
      id: 'sec-venue',
      type: 'venue',
      title: 'Venue & Access Details',
      subtitle: 'How to attend',
      visible: true,
      order: 5,
      content: {
        mode: event.mode,
        venueName: event.venue?.venueName || '',
        address: event.venue?.address || '',
        city: event.venue?.city || '',
        state: event.venue?.state || '',
        country: event.venue?.country || '',
        meetingNote:
          event.mode === 'online' || event.mode === 'hybrid'
            ? 'Join link is provided upon registration confirmation.'
            : 'Bring your digital QR pass for smooth entry.',
      },
    },
    {
      id: 'sec-faqs',
      type: 'faqs',
      title: 'Frequently Asked Questions',
      subtitle: 'Everything you need to know before registering',
      visible: true,
      order: 6,
      content: {
        items: [
          {
            question: 'Is this event free to attend?',
            answer: 'Yes! All ticket categories for this event are completely free upon registration.',
          },
          {
            question: 'How do I receive my ticket?',
            answer: 'Immediately after submitting the form, you will receive a Registration ID and QR Digital Pass.',
          },
        ],
      },
    },
    {
      id: 'sec-contact',
      type: 'contact',
      title: 'Contact Organizer',
      subtitle: 'Have questions? Reach out directly',
      visible: true,
      order: 7,
      content: {
        organizerName: event.organizer.name,
        email: event.organizer.contactEmail,
        phone: event.organizer.contactPhone,
      },
    },
  ];
}

export const DEFAULT_FORM_FIELDS: IFormField[] = [
  {
    id: 'fld-full-name',
    key: 'full_name',
    label: 'Full Name',
    type: 'short_text',
    placeholder: 'Enter your full name',
    required: true,
    order: 0,
    options: [],
    validation: { minLength: 2, maxLength: 100 },
  },
  {
    id: 'fld-email',
    key: 'email',
    label: 'Email Address',
    type: 'email',
    placeholder: 'you@example.com',
    required: true,
    order: 1,
    options: [],
  },
  {
    id: 'fld-phone',
    key: 'phone',
    label: 'Phone Number',
    type: 'phone',
    placeholder: '+1 (555) 123-4567',
    required: true,
    order: 2,
    options: [],
    validation: { minLength: 7, maxLength: 20 },
  },
  {
    id: 'fld-organization',
    key: 'college_or_company',
    label: 'College / University / Company',
    type: 'short_text',
    placeholder: 'Where do you study or work?',
    required: false,
    order: 3,
    options: [],
  },
];

export const PRESET_FORM_FIELDS_CATALOG: Omit<IFormField, 'order'>[] = [
  { id: 'preset-full-name', key: 'full_name', label: 'Full Name', type: 'short_text', placeholder: 'Enter full name', required: true, options: [] },
  { id: 'preset-email', key: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', required: true, options: [] },
  { id: 'preset-phone', key: 'phone', label: 'Phone', type: 'phone', placeholder: '+1 555 000 0000', required: true, options: [] },
  { id: 'preset-college', key: 'college_university', label: 'College / University', type: 'short_text', placeholder: 'Enter institution name', required: false, options: [] },
  { id: 'preset-course', key: 'course_branch', label: 'Course / Branch', type: 'short_text', placeholder: 'e.g. B.Tech Computer Science', required: false, options: [] },
  { id: 'preset-year', key: 'year_of_study', label: 'Year of Study', type: 'dropdown', placeholder: 'Select year', required: false, options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate', 'Not Applicable'] },
  { id: 'preset-company', key: 'company', label: 'Company', type: 'short_text', placeholder: 'Company name', required: false, options: [] },
  { id: 'preset-designation', key: 'designation', label: 'Designation', type: 'short_text', placeholder: 'Job title / role', required: false, options: [] },
  { id: 'preset-age', key: 'age', label: 'Age', type: 'number', placeholder: '18', required: false, options: [], validation: { min: 10, max: 120 } },
  { id: 'preset-gender', key: 'gender', label: 'Gender', type: 'radio', placeholder: '', required: false, options: ['Female', 'Male', 'Non-binary', 'Prefer not to say'] },
  { id: 'preset-address', key: 'address', label: 'Address', type: 'long_text', placeholder: 'Street, City, State', required: false, options: [] },
];
