import { describe, expect, it } from 'bun:test';

import { dayPeriodOf, firstNameOf } from '@/shared/lib/greeting';

function at(hour: number, minute = 0): Date {
  return new Date(2026, 0, 15, hour, minute);
}

describe('dayPeriodOf', () => {
  it('greets the morning from 5h until noon', () => {
    expect(dayPeriodOf(at(5))).toBe('morning');
    expect(dayPeriodOf(at(11, 59))).toBe('morning');
  });

  it('greets the afternoon from noon until 18h', () => {
    expect(dayPeriodOf(at(12))).toBe('afternoon');
    expect(dayPeriodOf(at(17, 59))).toBe('afternoon');
  });

  it('greets the evening from 18h through the small hours', () => {
    expect(dayPeriodOf(at(18))).toBe('evening');
    expect(dayPeriodOf(at(23, 30))).toBe('evening');
    expect(dayPeriodOf(at(0))).toBe('evening');
    expect(dayPeriodOf(at(4, 59))).toBe('evening');
  });
});

describe('firstNameOf', () => {
  it('keeps only the first word of the name', () => {
    expect(firstNameOf('  Vitor Gabriel Souza ')).toBe('Vitor');
    expect(firstNameOf('Ana')).toBe('Ana');
  });

  it('returns an empty string when there is no name', () => {
    expect(firstNameOf('')).toBe('');
    expect(firstNameOf('   ')).toBe('');
    expect(firstNameOf(null)).toBe('');
    expect(firstNameOf(undefined)).toBe('');
  });
});
