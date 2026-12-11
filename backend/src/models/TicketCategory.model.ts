import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ITicketCategory extends Document {
  eventId: Types.ObjectId;
  organizationId: Types.ObjectId;
  name: string;
  description: string;
  totalQuantity: number;
  registeredCount: number;
  registrationStartDate: Date;
  registrationEndDate: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ticketCategorySchema = new Schema<ITicketCategory>(
  {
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
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    totalQuantity: {
      type: Number,
      required: true,
      min: 1,
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    registrationStartDate: {
      type: Date,
      required: true,
    },
    registrationEndDate: {
      type: Date,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

ticketCategorySchema.index({ eventId: 1, name: 1 });

export const TicketCategory = mongoose.model<ITicketCategory>(
  'TicketCategory',
  ticketCategorySchema
);
