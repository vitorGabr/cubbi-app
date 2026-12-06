import { describe, expect, it } from 'bun:test';

import { dayPeriodOf, firstNameOf, homeGreeting } from '@/features/nodes/services/home-greeting';

function at(hour: number): Date {
  return new Date(2026, 11, 6, hour, 30);
}

describe('saudação do início', () => {
  it('divide o dia em manhã, tarde e noite', () => {
    expect(dayPeriodOf(at(5))).toBe('morning');
    expect(dayPeriodOf(at(11))).toBe('morning');
    expect(dayPeriodOf(at(12))).toBe('afternoon');
    expect(dayPeriodOf(at(17))).toBe('afternoon');
    expect(dayPeriodOf(at(18))).toBe('evening');
    expect(dayPeriodOf(at(2))).toBe('evening');
  });

  it('usa só o primeiro nome da pessoa', () => {
    expect(firstNameOf('  Vitor Gabriel ')).toBe('Vitor');
    expect(firstNameOf('')).toBe('');
    expect(firstNameOf(undefined)).toBe('');
  });

  it('cumprimenta pelo nome quando ele existe', () => {
    expect(homeGreeting('Vitor Gabriel', at(15))).toBe('Boa tarde, Vitor');
    expect(homeGreeting(null, at(8))).toBe('Bom dia');
  });
});
