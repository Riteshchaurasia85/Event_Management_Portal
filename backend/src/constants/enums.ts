export const USER_ROLES = {
  ORGANIZATION: 'organization',
  SUPER_ADMIN: 'super_admin',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const ORGANIZATION_STATUS = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
} as const;

export type OrganizationStatus = (typeof ORGANIZATION_STATUS)[keyof typeof ORGANIZATION_STATUS];

export const EVENT_PUBLICATION_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  UNPUBLISHED: 'unpublished',
  CANCELLED: 'cancelled',
  TAKEN_DOWN: 'taken_down',
} as const;

export type EventPublicationStatus =
  (typeof EVENT_PUBLICATION_STATUS)[keyof typeof EVENT_PUBLICATION_STATUS];

export const EVENT_REGISTRATION_STATUS = {
  OPEN: 'open',
  CLOSED: 'closed',
} as const;

export type EventRegistrationStatus =
  (typeof EVENT_REGISTRATION_STATUS)[keyof typeof EVENT_REGISTRATION_STATUS];

export const EVENT_MODES = {
  ONLINE: 'online',
  OFFLINE: 'offline',
  HYBRID: 'hybrid',
} as const;

export type EventMode = (typeof EVENT_MODES)[keyof typeof EVENT_MODES];

export const LANDING_TEMPLATES = {
  MODERN_SUMMIT: 'modern-summit',
  TECH_FEST: 'tech-fest',
  MINIMAL_WORKSHOP: 'minimal-workshop',
} as const;

export type LandingTemplate = (typeof LANDING_TEMPLATES)[keyof typeof LANDING_TEMPLATES];

export const SECTION_TYPES = [
  'hero',
  'about',
  'schedule',
  'speakers',
  'sponsors',
  'venue',
  'faqs',
  'contact',
] as const;

export type SectionType = (typeof SECTION_TYPES)[number];

export const FORM_FIELD_TYPES = [
  'short_text',
  'long_text',
  'email',
  'phone',
  'number',
  'dropdown',
  'radio',
  'checkbox',
  'date',
  'file',
] as const;

export type FormFieldType = (typeof FORM_FIELD_TYPES)[number];

export const REGISTRATION_STATUS = {
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
} as const;

export type RegistrationStatus = (typeof REGISTRATION_STATUS)[keyof typeof REGISTRATION_STATUS];

export const REPORT_STATUS = {
  PENDING: 'pending',
  REVIEWED: 'reviewed',
  DISMISSED: 'dismissed',
  ACTION_TAKEN: 'action_taken',
} as const;

export type ReportStatus = (typeof REPORT_STATUS)[keyof typeof REPORT_STATUS];
