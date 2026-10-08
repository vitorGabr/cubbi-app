import { afterEach, describe, expect, it } from 'bun:test';

import {
  FEATURED_ITEM_ICONS,
  guessItemIcon,
  ITEM_ICON_CATEGORIES,
  ITEM_ICONS,
  isItemIconName,
  itemIconCategoryLabel,
  itemIconLabel,
  itemIconOf,
  itemNameSuggestions,
  searchItemIcons,
  withItemIcon,
} from '@/features/nodes/services/item-icon';
import { isIcon3DName } from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import { APP_LOCALES } from '@/shared/i18n/locale';
import { setLocalePreference } from '@/shared/i18n/locale-preference';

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

describe('catálogo de ícones do cadastro', () => {
  afterEach(() => {
    setLocalePreference('pt-BR');
  });

  it('busca ícones por rótulo ou sugestão ignorando acentos', () => {
    expect(searchItemIcons('camera')).toEqual(['camera']);
    expect(searchItemIcons('chaves do carro')).toContain('chave');
    expect(searchItemIcons('chave', 'ferramentas')).toEqual(['chave-de-boca']);
    expect(searchItemIcons('xyz')).toEqual([]);
  });

  it('busca no idioma pedido', () => {
    setLocalePreference('en');
    expect(searchItemIcons('house keys')).toEqual(['chave']);
    expect(searchItemIcons('wrench', 'ferramentas')).toEqual(['chave-de-boca']);
    setLocalePreference('es');
    expect(searchItemIcons('llaves de casa')).toEqual(['chave']);
  });

  it('lista ícones em destaque válidos e sugere nomes por ícone', () => {
    expect(FEATURED_ITEM_ICONS.every(isItemIconName)).toBeTrue();
    expect(itemNameSuggestions('chave')).toContain('Chaves de casa');
    setLocalePreference('en');
    expect(itemNameSuggestions('chave')).toContain('House keys');
    setLocalePreference('es');
    expect(itemNameSuggestions('chave')).toContain('Llaves de casa');
  });

  it('traduz rótulos de ícones e categorias', () => {
    expect(itemIconLabel('chave')).toBe('Chave');
    expect(itemIconCategoryLabel('eletronicos')).toBe('Eletrônicos');
    setLocalePreference('en');
    expect(itemIconLabel('chave')).toBe('Key');
    setLocalePreference('es');
    expect(itemIconCategoryLabel('eletronicos')).toBe('Electrónica');
  });

  it('tem rótulo e sugestões para todo ícone e categoria em todos os idiomas', () => {
    for (const locale of APP_LOCALES) {
      setLocalePreference(locale);
      for (const icon of ITEM_ICONS) {
        expect(itemIconLabel(icon.name).length).toBeGreaterThan(0);
        expect(itemNameSuggestions(icon.name).length).toBeGreaterThan(0);
      }
      for (const category of ITEM_ICON_CATEGORIES) {
        expect(itemIconCategoryLabel(category).length).toBeGreaterThan(0);
      }
    }
  });
});

describe('ícone sugerido pelo nome', () => {
  afterEach(() => {
    setLocalePreference('pt-BR');
  });

  it('reconhece o item pelo nome do ícone, mesmo no singular', () => {
    expect(guessItemIcon('Pilha AA')).toBe('pilhas');
    expect(guessItemIcon('Documentos pessoais')).toBe('documentos');
    expect(guessItemIcon('Tesoura sem ponta')).toBe('tesoura');
  });

  it('usa as sugestões de nome quando o ícone não aparece no título', () => {
    expect(guessItemIcon('Furadeira de impacto')).toBe('caixa-de-ferramentas');
    expect(guessItemIcon('Casaco de inverno')).toBe('cabide');
  });

  it('não confunde palavras curtas parecidas', () => {
    expect(guessItemIcon('Casaco')).not.toBe('chave');
  });

  it('cai na caixa quando nada combina', () => {
    expect(guessItemIcon('Vaso de flores')).toBe('caixa-aberta');
    expect(guessItemIcon('')).toBe('caixa-aberta');
  });
});
