import { describe, expect, it } from 'bun:test';

import { avatarTintFor, initialsFor } from '@/shared/components/ui/avatar-utils';
import { splitHighlight } from '@/shared/components/ui/highlighted-text-utils';

describe('utilitários dos componentes', () => {
  it('forma iniciais com o primeiro e o último nome', () => {
    expect(initialsFor('  Marina   Souza ')).toBe('MS');
    expect(initialsFor('')).toBe('?');
  });

  it('dá sempre a mesma cor ao mesmo nome', () => {
    expect(avatarTintFor('Marina Souza')).toBe(avatarTintFor('  marina souza'));
    expect(avatarTintFor('')).toBeString();
  });

  it('preserva o texto ao não encontrar o destaque', () => {
    expect(splitHighlight('Caixa de ferramentas', 'ferramentas')).toEqual([
      'Caixa de ',
      'ferramentas',
      '',
    ]);
    expect(splitHighlight('Caixa', 'chave')).toEqual(['Caixa', '', '']);
  });
});
