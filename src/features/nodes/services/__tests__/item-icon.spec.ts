import { describe, expect, it } from 'bun:test';

import { ITEM_ICONS, itemIconOf, withItemIcon } from '@/features/nodes/services/item-icon';
import { isIcon3DName } from '@/shared/components/ui/icon-3d/icon-3d.catalog';

describe('ícones dos itens', () => {
  it('recupera o ícone salvo e usa caixa para itens antigos ou ícones desconhecidos', () => {
    expect(itemIconOf({ metadata: { icon: 'chave' } })).toBe('chave');
    expect(itemIconOf({ metadata: {} })).toBe('caixa-aberta');
    expect(itemIconOf({ metadata: { icon: 'inexistente' } })).toBe('caixa-aberta');
    expect(itemIconOf({ metadata: { icon: 'adicionar' } })).toBe('caixa-aberta');
  });

  it('preserva os outros metadados ao trocar o ícone sem alterar o objeto original', () => {
    const metadata = { icon: 'livro', custom: { code: 'A1' } };
    expect(withItemIcon(metadata, 'chave')).toEqual({ icon: 'chave', custom: { code: 'A1' } });
    expect(metadata.icon).toBe('livro');
    expect(withItemIcon(undefined, 'panela')).toEqual({ icon: 'panela' });
  });

  it('oferece apenas ícones existentes sem duplicatas', () => {
    expect(ITEM_ICONS.every((icon) => isIcon3DName(icon.name))).toBeTrue();
    expect(new Set(ITEM_ICONS.map((icon) => icon.name)).size).toBe(ITEM_ICONS.length);
  });
});
