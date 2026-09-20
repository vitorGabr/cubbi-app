import { describe, expect, it } from 'bun:test';

import {
  FEATURED_ITEM_ICONS,
  ITEM_ICONS,
  isItemIconName,
  itemIconOf,
  itemIconOptions,
  itemNameSuggestions,
  searchItemIcons,
  withItemIcon,
} from '@/features/nodes/services/item-icon';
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

describe('opções para a sugestão automática de ícone', () => {
  it('descreve cada ícone com o rótulo e exemplos dentro do limite da API', () => {
    const options = itemIconOptions();

    expect(options.map((option) => option.name)).toEqual(ITEM_ICONS.map((icon) => icon.name));
    expect(options.find((option) => option.name === 'cabide')?.label).toBe(
      'Cabide: Cabides, Roupa de festa, Casaco de inverno',
    );
    expect(options.every((option) => option.label.length <= 160)).toBeTrue();
  });
});

describe('catálogo de ícones do cadastro', () => {
  it('busca ícones por rótulo ou sugestão ignorando acentos', () => {
    expect(searchItemIcons('camera')).toEqual(['camera']);
    expect(searchItemIcons('chaves do carro')).toContain('chave');
    expect(searchItemIcons('chave', 'ferramentas')).toEqual(['chave-de-boca']);
    expect(searchItemIcons('xyz')).toEqual([]);
  });

  it('lista ícones em destaque válidos e sugere nomes por ícone', () => {
    expect(FEATURED_ITEM_ICONS.every(isItemIconName)).toBeTrue();
    expect(itemNameSuggestions('chave')).toContain('Chaves de casa');
  });
});
