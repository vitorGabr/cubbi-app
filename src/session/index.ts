export type CubbiUser = { id: string; name: string; email: string };

type AuthRequest = {
  method: 'GET' | 'POST';
  credentials: 'omit';
  headers: Record<string, string>;
  signal: AbortSignal;
  body?: string;
};

type Transport = (
  url: string,
  options: AuthRequest,
) => Promise<{
  ok: boolean;
  status: number;
  redirected: boolean;
  headers: { getSetCookie(): string[] };
  json(): Promise<unknown>;
}>;

function readUser(data: unknown): CubbiUser {
  if (data && typeof data === 'object' && 'user' in data) {
    const { user } = data;
    if (
      user &&
      typeof user === 'object' &&
      'id' in user &&
      typeof user.id === 'string' &&
      'name' in user &&
      typeof user.name === 'string' &&
      'email' in user &&
      typeof user.email === 'string'
    ) {
      return { id: user.id, name: user.name, email: user.email };
    }
  }
  throw new Error('O servidor não confirmou a identidade da conta.');
}

export function createCubbiAuth(apiUrl: string, locale = 'pt-BR', send: Transport = fetch) {
  const url = new URL(apiUrl);
  if (
    url.protocol !== 'https:' &&
    !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
  ) {
    throw new Error('Use HTTPS para acessar o Cubbi.');
  }
  const base = url.origin + '/api/auth';
  let cookie: string | undefined;

  async function request(path: string, body?: Record<string, string>) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const headers: Record<string, string> = {
        'Accept-Language': locale,
        Origin: 'ondetaapp://',
      };
      if (body) headers['Content-Type'] = 'application/json';
      if (cookie) headers.Cookie = cookie;
      const response = await send(base + path, {
        method: body ? 'POST' : 'GET',
        body: body ? JSON.stringify(body) : undefined,
        headers,
        credentials: 'omit',
        signal: controller.signal,
      });
      if (response.redirected || !response.ok) {
        if (response.status === 429) throw new Error('Aguarde antes de tentar novamente.');
        throw new Error('Não foi possível autenticar. Confira os dados e tente novamente.');
      }
      const data = await response.json();
      const token = response.headers
        .getSetCookie()
        .map((value) => value.split(';')[0])
        .find((value) => /^(?:__Secure-)?better-auth\.session_token=/.test(value));
      if (token !== undefined) cookie = token.indexOf('=') === token.length - 1 ? undefined : token;
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async requestCode(email: string) {
      await request('/email-otp/send-verification-otp', { email: email.trim(), type: 'sign-in' });
    },
    async verifyCode(email: string, code: string) {
      cookie = undefined;
      const data = await request('/sign-in/email-otp', { email: email.trim(), otp: code.trim() });
      if (!cookie) throw new Error('O servidor não retornou o cookie de sessão.');
      return readUser(data);
    },
    async getUser() {
      if (!cookie) return null;
      const data = await request('/get-session?disableCookieCache=true');
      if (!data) {
        cookie = undefined;
        return null;
      }
      return readUser(data);
    },
    async signOut() {
      try {
        if (cookie) await request('/sign-out', {});
      } finally {
        cookie = undefined;
      }
    },
  };
}
