import mongoose, { Document, Schema, Types } from 'mongoose';
import {
  EVENT_MODES,
  EVENT_PUBLICATION_STATUS,
  EVENT_REGISTRATION_STATUS,
  EventMode,
  EventPublicationStatus,
  EventRegistrationStatus,
} from '../constants/enums';

export interface IEventVenue {
  venueName?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  meetingUrl?: string;
}

export interface IEventOrganizer {
  name: string;
  contactEmail: string;
  contactPhone: string;
}

export interface IEventMedia {
  bannerUrl?: string;
  galleryUrls: string[];
  promoVideoUrl?: string;
}

export interface IEvent extends Document {
  organizationId: Types.ObjectId;
  title: string;
  slug: string;
  description: string;
  category: string;
  eventDate: Date;
  startTime: string;
  endTime: string;
  mode: EventMode;
  venue: IEventVenue;
  organizer: IEventOrganizer;
  media: IEventMedia;
  maxRegistrations: number;
  totalRegistrations: number;
  allowMultipleRegistrationsPerEmail: boolean;
  publicationStatus: EventPublicationStatus;
  registrationStatus: EventRegistrationStatus;
  publishedAt?: Date;
  takedownReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    eventDate: {
      type: Date,
      required: true,
      index: true,
    },
    startTime: {
      type: String,
      required: true,
      trim: true,
    },
    endTime: {
      type: String,
      required: true,
      trim: true,
    },
    mode: {
      type: String,
      enum: Object.values(EVENT_MODES),
      required: true,
      default: EVENT_MODES.OFFLINE,
    },
    venue: {
      venueName: { type: String, trim: true, default: '' },
      address: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: '' },
      meetingUrl: { type: String, trim: true, default: '' },
    },
    organizer: {
      name: { type: String, required: true, trim: true },
      contactEmail: { type: String, required: true, trim: true, lowercase: true },
      contactPhone: { type: String, required: true, trim: true },
    },
    media: {
      bannerUrl: { type: String, trim: true, default: '' },
      galleryUrls: { type: [String], default: [] },
      promoVideoUrl: { type: String, trim: true, default: '' },
    },
    maxRegistrations: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalRegistrations: {
      type: Number,
      default: 0,
      min: 0,
    },
    allowMultipleRegistrationsPerEmail: {
      type: Boolean,
      default: false,
    },
    publicationStatus: {
      type: String,
      enum: Object.values(EVENT_PUBLICATION_STATUS),
      default: EVENT_PUBLICATION_STATUS.DRAFT,
      index: true,
    },
    registrationStatus: {
      type: String,
      enum: Object.values(EVENT_REGISTRATION_STATUS),
      default: EVENT_REGISTRATION_STATUS.OPEN,
    },
    publishedAt: {
      type: Date,
    },
    takedownReason: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

eventSchema.index({ organizationId: 1, createdAt: -1 });
eventSchema.index({ publicationStatus: 1, eventDate: 1 });

export const Event = mongoose.model<IEvent>('Event', eventSchema);
