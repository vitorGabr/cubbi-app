import { describe, expect, it } from 'bun:test';

import { authErrorMessage } from '@/features/auth/services/apis/auth-error';

describe('mensagens de erro de autenticação', () => {
  it('explica quando a senha atual está incorreta', () => {
    expect(authErrorMessage('Invalid password', 'INVALID_PASSWORD')).toBe(
      'A senha atual está incorreta.',
    );
  });

  it('orienta contas que não possuem senha', () => {
    expect(authErrorMessage('Credential account not found', 'CREDENTIAL_ACCOUNT_NOT_FOUND')).toBe(
      'Esta conta não possui senha. Entre usando o provedor conectado.',
    );
  });
});
