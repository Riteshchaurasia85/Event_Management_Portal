import { IFormField } from '../models/RegistrationForm.model';

export interface FieldValidationError {
  field: string;
  label: string;
  message: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

export function validateDynamicAnswers(
  fields: IFormField[],
  rawAnswers: Record<string, unknown>
): { valid: boolean; sanitizedAnswers: Record<string, unknown>; errors: FieldValidationError[] } {
  const errors: FieldValidationError[] = [];
  const sanitizedAnswers: Record<string, unknown> = {};

  const sortedFields = [...fields].sort((a, b) => a.order - b.order);

  for (const field of sortedFields) {
    const rawValue = rawAnswers[field.key];

    if (field.required && isEmpty(rawValue)) {
      errors.push({
        field: field.key,
        label: field.label,
        message: `${field.label} is required`,
      });
      continue;
    }

    if (isEmpty(rawValue)) {
      continue;
    }

    if (field.type === 'number') {
      const num = typeof rawValue === 'number' ? rawValue : Number(rawValue);
      if (Number.isNaN(num)) {
        errors.push({
          field: field.key,
          label: field.label,
          message: `${field.label} must be a valid number`,
        });
        continue;
      }
      if (field.validation?.min !== undefined && num < field.validation.min) {
        errors.push({
          field: field.key,
          label: field.label,
          message: `${field.label} must be at least ${field.validation.min}`,
        });
        continue;
      }
      if (field.validation?.max !== undefined && num > field.validation.max) {
        errors.push({
          field: field.key,
          label: field.label,
          message: `${field.label} must be at most ${field.validation.max}`,
        });
        continue;
      }
      sanitizedAnswers[field.key] = num;
      continue;
    }

    if (field.type === 'checkbox') {
      if (field.options.length > 0) {
        const selected = Array.isArray(rawValue)
          ? rawValue.map((item) => String(item).trim())
          : [String(rawValue).trim()];
        const invalidOption = selected.find((opt) => !field.options.includes(opt));
        if (invalidOption) {
          errors.push({
            field: field.key,
            label: field.label,
            message: `${field.label} contains an invalid selection`,
          });
          continue;
        }
        sanitizedAnswers[field.key] = selected;
      } else {
        sanitizedAnswers[field.key] = Boolean(rawValue);
      }
      continue;
    }

    const strValue = String(rawValue).trim();

    if (field.type === 'email' && !EMAIL_REGEX.test(strValue)) {
      errors.push({
        field: field.key,
        label: field.label,
        message: `${field.label} must be a valid email address`,
      });
      continue;
    }

    if (field.type === 'phone' && !PHONE_REGEX.test(strValue)) {
      errors.push({
        field: field.key,
        label: field.label,
        message: `${field.label} must be a valid phone number`,
      });
      continue;
    }

    if (field.type === 'date' && Number.isNaN(Date.parse(strValue))) {
      errors.push({
        field: field.key,
        label: field.label,
        message: `${field.label} must be a valid date`,
      });
      continue;
    }

    if (
      (field.type === 'dropdown' || field.type === 'radio') &&
      field.options.length > 0 &&
      !field.options.includes(strValue)
    ) {
      errors.push({
        field: field.key,
        label: field.label,
        message: `Please select a valid option for ${field.label}`,
      });
      continue;
    }

    if (field.validation?.minLength !== undefined && strValue.length < field.validation.minLength) {
      errors.push({
        field: field.key,
        label: field.label,
        message: `${field.label} must be at least ${field.validation.minLength} characters`,
      });
      continue;
    }

    if (field.validation?.maxLength !== undefined && strValue.length > field.validation.maxLength) {
      errors.push({
        field: field.key,
        label: field.label,
        message: `${field.label} must be at most ${field.validation.maxLength} characters`,
      });
      continue;
    }

    sanitizedAnswers[field.key] = strValue;
  }

  return {
    valid: errors.length === 0,
    sanitizedAnswers,
    errors,
  };
}
