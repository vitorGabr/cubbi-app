import { describe, expect, it } from 'bun:test';

import { formatActivityAge, formatRequestAge } from '@/features/sharing/services/relative-time';

const now = new Date('2026-10-08T12:00:00.000Z');

describe('formatRequestAge', () => {
  it('writes minutes, hours and days in the past', () => {
    expect(formatRequestAge('2026-10-08T11:55:00.000Z', now)).toBe('há 5 min');
    expect(formatRequestAge('2026-10-08T09:00:00.000Z', now)).toBe('há 3 h');
    expect(formatRequestAge('2026-10-05T12:00:00.000Z', now)).toBe('há 3 dias');
    expect(formatRequestAge('2026-10-07T11:00:00.000Z', now)).toBe('há 1 dia');
  });

  it('says now for the first minute and never goes negative', () => {
    expect(formatRequestAge('2026-10-08T11:59:30.000Z', now)).toBe('agora');
    expect(formatRequestAge('2026-10-08T12:05:00.000Z', now)).toBe('agora');
  });

  it('returns empty text for invalid dates', () => {
    expect(formatRequestAge('invalid', now)).toBe('');
  });
});

describe('formatActivityAge', () => {
  it('abbreviates the same day', () => {
    expect(formatActivityAge('2026-10-08T11:30:00.000Z', now)).toBe('30 min');
    expect(formatActivityAge('2026-10-08T10:00:00.000Z', now)).toBe('2h');
  });

  it('switches to calendar words after midnight', () => {
    expect(formatActivityAge('2026-10-07T20:00:00.000Z', now)).toBe('Ontem');
    expect(formatActivityAge('2026-10-06T12:00:00.000Z', now)).toBe('2 dias');
  });

  it('returns empty text for invalid dates', () => {
    expect(formatActivityAge('invalid', now)).toBe('');
  });
});
