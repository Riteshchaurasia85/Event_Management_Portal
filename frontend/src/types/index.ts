export type UserRole = 'organization' | 'super_admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
  organizationId?: string;
}

export interface Organization {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  email: string;
  phone: string;
  description: string;
  logoUrl?: string;
  website?: string;
  status: 'active' | 'suspended';
  eventCount?: number;
  totalRegistrations?: number;
  createdAt?: string;
}

export type EventMode = 'online' | 'offline' | 'hybrid';
export type EventPublicationStatus =
  | 'draft'
  | 'published'
  | 'unpublished'
  | 'cancelled'
  | 'taken_down';
export type EventRegistrationStatus = 'open' | 'closed';

export interface EventVenue {
  venueName?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  meetingUrl?: string;
}

export interface EventItem {
  _id: string;
  organizationId: string | { _id: string; name: string; email?: string; status?: string };
  title: string;
  slug: string;
  description: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  mode: EventMode;
  venue: EventVenue;
  organizer: {
    name: string;
    contactEmail: string;
    contactPhone: string;
  };
  media: {
    bannerUrl?: string;
    galleryUrls: string[];
    promoVideoUrl?: string;
  };
  maxRegistrations: number;
  totalRegistrations: number;
  allowMultipleRegistrationsPerEmail: boolean;
  publicationStatus: EventPublicationStatus;
  registrationStatus: EventRegistrationStatus;
  publishedAt?: string;
  takedownReason?: string;
  organization?: {
    _id: string;
    name: string;
    slug: string;
    logoUrl?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export type LandingTemplate = 'modern-summit' | 'tech-fest' | 'minimal-workshop';
export type SectionType =
  | 'hero'
  | 'about'
  | 'schedule'
  | 'speakers'
  | 'sponsors'
  | 'venue'
  | 'faqs'
  | 'contact';

export interface PageSection {
  id: string;
  type: SectionType;
  title: string;
  subtitle?: string;
  visible: boolean;
  order: number;
  content: Record<string, unknown>;
}

export interface PageTheme {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  fontFamily: string;
}

export interface EventPageConfig {
  _id?: string;
  eventId: string;
  templateId: LandingTemplate;
  theme: PageTheme;
  sections: PageSection[];
}

export type FormFieldType =
  | 'short_text'
  | 'long_text'
  | 'email'
  | 'phone'
  | 'number'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'file';

export interface FormField {
  id: string;
  key: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  required: boolean;
  order: number;
  options: string[];
  validation?: {
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
  };
}

export interface RegistrationFormConfig {
  _id?: string;
  eventId: string;
  fields: FormField[];
}

export interface TicketCategory {
  _id: string;
  id?: string;
  eventId: string;
  name: string;
  description: string;
  totalQuantity: number;
  registeredCount: number;
  remainingSeats?: number;
  registrationStartDate: string;
  registrationEndDate: string;
  isActive: boolean;
  isAvailable?: boolean;
  statusLabel?: string;
}

export interface RegistrationRecord {
  _id?: string;
  id?: string;
  registrationCode: string;
  eventId: string | { _id: string; title: string; slug: string; eventDate: string };
  ticketCategoryId: string;
  ticketCategoryName: string;
  participantName: string;
  participantEmail: string;
  participantPhone: string;
  answers: Record<string, unknown>;
  qrCodeDataUrl: string;
  status: 'confirmed' | 'cancelled';
  emailStatus: 'sent' | 'pending_config' | 'failed';
  registeredAt: string;
  eventTitle?: string;
  eventSlug?: string;
  eventDate?: string;
  startTime?: string;
  endTime?: string;
  mode?: EventMode;
  venue?: EventVenue;
  organizationName?: string;
}

export interface EventReportItem {
  _id: string;
  eventId: { _id: string; title: string; slug: string; publicationStatus: string } | string;
  organizationId: { _id: string; name: string; email: string } | string;
  reporterEmail: string;
  reason: string;
  details: string;
  status: 'pending' | 'reviewed' | 'dismissed' | 'action_taken';
  adminNote?: string;
  createdAt: string;
}
