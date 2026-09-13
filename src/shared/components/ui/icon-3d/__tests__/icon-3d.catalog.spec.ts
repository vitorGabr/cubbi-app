import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import {
  DEFAULT_ENVIRONMENT_ICON,
  ENVIRONMENT_ICONS,
  ICON_3D_NAMES,
  ICON_3D_VARIANTS,
  environmentIconFor,
  isIcon3DName,
} from '@/shared/components/ui/icon-3d/icon-3d.catalog';

const ASSETS_DIR = join(import.meta.dir, '..', '..', '..', '..', '..', '..', 'assets', 'icons-3d');

describe('registro de ícones 3D', () => {
  it('todo ícone registrado tem todas as variantes geradas em disco', () => {
    for (const name of ICON_3D_NAMES) {
      for (const variant of ICON_3D_VARIANTS) {
        expect(existsSync(join(ASSETS_DIR, String(variant), `${name}.webp`))).toBe(true);
      }
    }
  });

  it('reconhece apenas chaves conhecidas', () => {
    expect(isIcon3DName('chave')).toBe(true);
    expect(isIcon3DName('key')).toBe(false);
    expect(isIcon3DName(undefined)).toBe(false);
  });

  it('ambiente sem ícone válido cai no ícone padrão', () => {
    expect(environmentIconFor(undefined)).toBe(DEFAULT_ENVIRONMENT_ICON);
    expect(environmentIconFor('camera')).toBe(DEFAULT_ENVIRONMENT_ICON);
    expect(environmentIconFor('cama')).toBe('cama');
  });

  it('ícones de ambiente não se repetem', () => {
    const names = ENVIRONMENT_ICONS.map((entry) => entry.name);
    expect(new Set(names).size).toBe(names.length);
  });
});
