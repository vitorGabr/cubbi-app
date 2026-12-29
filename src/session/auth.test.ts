import { expect, test } from 'bun:test';
import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { emailOTP } from 'better-auth/plugins';

import { createCubbiAuth } from './index';

test('confirma o código com Better Auth e revoga a sessão sem gravar tokens no dispositivo', async () => {
  let code = '';
  const email = 'test@example.com';
  const baseURL = 'https://cubbi.test';
  const server = betterAuth({
    baseURL,
    trustedOrigins: ['ondetaapp://'],
    secret: crypto.randomUUID() + crypto.randomUUID(),
    database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    session: { cookieCache: { enabled: true } },
    plugins: [
      emailOTP({
        storeOTP: 'hashed',
        async sendVerificationOTP({ otp }) {
          code = otp;
        },
      }),
    ],
  });
  let sessionCookie = '';
  const auth = createCubbiAuth(baseURL, 'pt-BR', async (url, options) => {
    expect(options.headers['Accept-Language']).toBe('pt-BR');
    expect(options.credentials).toBe('omit');
    if (options.headers.Cookie) sessionCookie = options.headers.Cookie;
    return server.handler(new Request(url, options));
  });

  expect(await auth.getUser()).toBeNull();
  await auth.requestCode(email);
  expect(code).toMatch(/^\d{6}$/);
  await expect(auth.verifyCode(email, 'invalid')).rejects.toThrow();
  expect(await auth.getUser()).toBeNull();
  const user = await auth.verifyCode(email, code);
  expect(user.email).toBe(email);
  expect(await auth.getUser()).toEqual(user);
  expect(sessionCookie.startsWith('__Secure-better-auth.session_token=')).toBe(true);
  await auth.signOut();
  expect(await auth.getUser()).toBeNull();
  const replay = await server.handler(
    new Request(baseURL + '/api/auth/get-session', { headers: { Cookie: sessionCookie } }),
  );
  expect(await replay.json()).toBeNull();
});

test('rejeita transmissão de códigos sem TLS fora de localhost', () => {
  expect(() => createCubbiAuth('http://cubbi.test')).toThrow('HTTPS');
});
