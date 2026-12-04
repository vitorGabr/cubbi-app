import { describe, expect, it } from 'bun:test';

import { STARTER_ENVIRONMENTS } from '@/features/nodes/services/starter-environments';
import { ENVIRONMENT_ICONS } from '@/shared/components/ui/icon-3d/icon-3d.catalog';

describe('ambientes prontos', () => {
  it('usa ícones de ambiente', () => {
    const icons = new Set(ENVIRONMENT_ICONS.map((entry) => entry.name));

    expect(STARTER_ENVIRONMENTS.map((starter) => starter.id)).toEqual([
      'kitchen',
      'bedroom',
      'living',
      'bathroom',
      'garage',
      'office',
    ]);

    for (const starter of STARTER_ENVIRONMENTS) {
      expect(icons.has(starter.icon)).toBe(true);
    }
  });
});
