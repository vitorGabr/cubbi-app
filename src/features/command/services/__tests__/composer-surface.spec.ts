import { describe, expect, it } from 'bun:test';

import { composerSurfaceFor } from '@/features/command/services/composer-surface';

describe('superfície do composer', () => {
  it('usa Liquid Glass quando o sistema oferece', () => {
    expect(composerSurfaceFor(true, 'ios')).toBe('glass');
  });

  it('usa desfoque no iOS sem Liquid Glass', () => {
    expect(composerSurfaceFor(false, 'ios')).toBe('blur');
  });

  it('usa fundo sólido no Android', () => {
    expect(composerSurfaceFor(false, 'android')).toBe('solid');
  });
});
