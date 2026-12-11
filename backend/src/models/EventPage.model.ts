import mongoose, { Document, Schema, Types } from 'mongoose';
import { LANDING_TEMPLATES, LandingTemplate, SECTION_TYPES, SectionType } from '../constants/enums';

export interface IPageSection {
  id: string;
  type: SectionType;
  title: string;
  subtitle?: string;
  visible: boolean;
  order: number;
  content: Record<string, unknown>;
}

export interface IPageTheme {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  fontFamily: string;
}

export interface IEventPage extends Document {
  eventId: Types.ObjectId;
  organizationId: Types.ObjectId;
  templateId: LandingTemplate;
  theme: IPageTheme;
  sections: IPageSection[];
  createdAt: Date;
  updatedAt: Date;
}

const sectionSchema = new Schema<IPageSection>(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: [...SECTION_TYPES],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    subtitle: { type: String, trim: true, default: '' },
    visible: { type: Boolean, default: true },
    order: { type: Number, required: true },
    content: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const eventPageSchema = new Schema<IEventPage>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      unique: true,
      index: true,
    },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    templateId: {
      type: String,
      enum: Object.values(LANDING_TEMPLATES),
      default: LANDING_TEMPLATES.MODERN_SUMMIT,
    },
    theme: {
      primaryColor: { type: String, default: '#4F46E5' },
      accentColor: { type: String, default: '#06B6D4' },
      backgroundColor: { type: String, default: '#09090B' },
      surfaceColor: { type: String, default: '#18181B' },
      textColor: { type: String, default: '#FAFAFA' },
      fontFamily: { type: String, default: 'Inter' },
    },
    sections: {
      type: [sectionSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export const EventPage = mongoose.model<IEventPage>('EventPage', eventPageSchema);
