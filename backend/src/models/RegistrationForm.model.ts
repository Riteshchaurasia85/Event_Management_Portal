import mongoose, { Document, Schema, Types } from 'mongoose';
import { FORM_FIELD_TYPES, FormFieldType } from '../constants/enums';

export interface IFieldValidation {
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
}

export interface IFormField {
  id: string;
  key: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  required: boolean;
  order: number;
  options: string[];
  validation?: IFieldValidation;
}

export interface IRegistrationForm extends Document {
  eventId: Types.ObjectId;
  organizationId: Types.ObjectId;
  fields: IFormField[];
  createdAt: Date;
  updatedAt: Date;
}

const fieldSchema = new Schema<IFormField>(
  {
    id: { type: String, required: true },
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true, maxlength: 120 },
    type: {
      type: String,
      enum: [...FORM_FIELD_TYPES],
      required: true,
    },
    placeholder: { type: String, trim: true, default: '' },
    required: { type: Boolean, default: false },
    order: { type: Number, required: true },
    options: { type: [String], default: [] },
    validation: {
      minLength: { type: Number },
      maxLength: { type: Number },
      min: { type: Number },
      max: { type: Number },
    },
  },
  { _id: false }
);

const registrationFormSchema = new Schema<IRegistrationForm>(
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
    fields: {
      type: [fieldSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export const RegistrationForm = mongoose.model<IRegistrationForm>(
  'RegistrationForm',
  registrationFormSchema
);
