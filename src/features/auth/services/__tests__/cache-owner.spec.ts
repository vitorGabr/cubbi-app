import { describe, expect, it } from 'bun:test';

import { belongsToAnotherUser } from '@/features/auth/services/cache-owner';

describe('belongsToAnotherUser', () => {
  it('mantém o cache de quem continua logado', () => {
    expect(belongsToAnotherUser('user-a', 'user-a')).toBe(false);
  });

  it('descarta o cache salvo por outra conta', () => {
    expect(belongsToAnotherUser('user-a', 'user-b')).toBe(true);
  });

  it('descarta o cache restaurado quando a sessão expirou com o app fechado', () => {
    expect(belongsToAnotherUser('user-a', null)).toBe(true);
  });

  it('descarta um cache sem dono conhecido, salvo antes desta regra existir', () => {
    expect(belongsToAnotherUser(undefined, 'user-a')).toBe(true);
  });

  it('deixa quieto quem já estava deslogado', () => {
    expect(belongsToAnotherUser(null, null)).toBe(false);
  });
});
