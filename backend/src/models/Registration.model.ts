import mongoose, { Document, Schema, Types } from 'mongoose';
import { REGISTRATION_STATUS, RegistrationStatus } from '../constants/enums';

export interface IRegistration extends Document {
  registrationCode: string;
  eventId: Types.ObjectId;
  organizationId: Types.ObjectId;
  ticketCategoryId: Types.ObjectId;
  ticketCategoryName: string;
  participantName: string;
  participantEmail: string;
  participantPhone: string;
  answers: Record<string, unknown>;
  qrCodeDataUrl: string;
  status: RegistrationStatus;
  emailStatus: 'sent' | 'pending_config' | 'failed';
  registeredAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const registrationSchema = new Schema<IRegistration>(
  {
    registrationCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    ticketCategoryId: {
      type: Schema.Types.ObjectId,
      ref: 'TicketCategory',
      required: true,
      index: true,
    },
    ticketCategoryName: {
      type: String,
      required: true,
      trim: true,
    },
    participantName: {
      type: String,
      required: true,
      trim: true,
    },
    participantEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    participantPhone: {
      type: String,
      trim: true,
      default: '',
    },
    answers: {
      type: Schema.Types.Mixed,
      default: {},
    },
    qrCodeDataUrl: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: Object.values(REGISTRATION_STATUS),
      default: REGISTRATION_STATUS.CONFIRMED,
      index: true,
    },
    emailStatus: {
      type: String,
      enum: ['sent', 'pending_config', 'failed'],
      default: 'pending_config',
    },
    registeredAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

registrationSchema.index({ eventId: 1, registeredAt: -1 });
registrationSchema.index({ organizationId: 1, registeredAt: -1 });
registrationSchema.index({ eventId: 1, participantEmail: 1 });
registrationSchema.index({ eventId: 1, ticketCategoryId: 1 });

export const Registration = mongoose.model<IRegistration>('Registration', registrationSchema);
