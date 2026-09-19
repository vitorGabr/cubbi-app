import { describe, expect, it } from 'bun:test';

import { emailSignInRoute } from '@/features/auth/services/email-sign-in-link';

describe('link de acesso por e-mail', () => {
  it('leva o link do site para a verificação com e-mail e código', () => {
    expect(
      emailSignInRoute('https://cubbi.site/entrar#email=ana%2Bcasa%40email.com&code=482913'),
    ).toBe('/verify-email?email=ana%2Bcasa%40email.com&code=482913');
    expect(
      emailSignInRoute('https://www.cubbi.site/entrar/#email=ana%40email.com&code=482913'),
    ).toBe('/verify-email?email=ana%40email.com&code=482913');
  });

  it('ignora outros endereços e links sem credenciais', () => {
    expect(emailSignInRoute('https://cubbi.site/entrar')).toBeUndefined();
    expect(emailSignInRoute('https://cubbi.site/politica-de-privacidade')).toBeUndefined();
    expect(
      emailSignInRoute('https://outro.site/entrar#email=a%40b.com&code=482913'),
    ).toBeUndefined();
    expect(
      emailSignInRoute('ondetaapp://verify-email?email=a%40b.com&code=482913'),
    ).toBeUndefined();
  });
});
