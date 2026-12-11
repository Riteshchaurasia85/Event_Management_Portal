import { describe, expect, it } from 'vitest';
import { formatEventDate, getMediaUrl } from '../utils';

describe('frontend utils unit tests', () => {
  it('formats event dates cleanly', () => {
    const formatted = formatEventDate('2027-03-15T00:00:00.000Z');
    expect(formatted).toContain('2027');
  });

  it('resolves relative upload paths against backend origin', () => {
    expect(getMediaUrl('https://res.cloudinary.com/demo/image/upload/sample.jpg')).toBe(
      'https://res.cloudinary.com/demo/image/upload/sample.jpg'
    );
    expect(getMediaUrl('/uploads/banner.png')).toBe('http://localhost:5000/uploads/banner.png');
    expect(getMediaUrl('')).toBe('');
  });
});
