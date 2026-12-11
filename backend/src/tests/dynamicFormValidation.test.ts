import { describe, expect, it } from 'vitest';
import { IFormField } from '../models/RegistrationForm.model';
import { validateDynamicAnswers } from '../services/dynamicFormValidation.service';

describe('validateDynamicAnswers unit tests', () => {
  const sampleFields: IFormField[] = [
    {
      id: '1',
      key: 'full_name',
      label: 'Full Name',
      type: 'short_text',
      required: true,
      order: 0,
      options: [],
      validation: { minLength: 2, maxLength: 50 },
    },
    {
      id: '2',
      key: 'email',
      label: 'Email',
      type: 'email',
      required: true,
      order: 1,
      options: [],
    },
    {
      id: '3',
      key: 'phone',
      label: 'Phone',
      type: 'phone',
      required: true,
      order: 2,
      options: [],
    },
    {
      id: '4',
      key: 'age',
      label: 'Age',
      type: 'number',
      required: false,
      order: 3,
      options: [],
      validation: { min: 16, max: 99 },
    },
    {
      id: '5',
      key: 'track',
      label: 'Track',
      type: 'dropdown',
      required: true,
      order: 4,
      options: ['AI', 'Web', 'Cloud'],
    },
  ];

  it('passes valid dynamic answers and trims strings', () => {
    const res = validateDynamicAnswers(sampleFields, {
      full_name: '  Aarav Sharma ',
      email: 'aarav@example.com',
      phone: '+91 9876543210',
      age: '21',
      track: 'AI',
    });

    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
    expect(res.sanitizedAnswers.full_name).toBe('Aarav Sharma');
    expect(res.sanitizedAnswers.age).toBe(21);
  });

  it('rejects missing required fields and invalid email/number/dropdown values', () => {
    const res = validateDynamicAnswers(sampleFields, {
      full_name: 'A',
      email: 'not-an-email',
      phone: '123',
      age: 12,
      track: 'InvalidTrack',
    });

    expect(res.valid).toBe(false);
    expect(res.errors.map((e) => e.field)).toEqual(
      expect.arrayContaining(['full_name', 'email', 'phone', 'age', 'track'])
    );
  });
});
