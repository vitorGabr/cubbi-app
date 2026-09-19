type ApiCookieProvider = () => Promise<string>;
type ApiSessionRecovery = () => Promise<boolean>;

let cookieProvider: ApiCookieProvider | undefined;
let sessionRecovery: ApiSessionRecovery | undefined;
let pendingRecovery: Promise<boolean> | undefined;

export function registerApiCookieProvider(provider: ApiCookieProvider): void {
  cookieProvider = provider;
}

export async function getApiAuthCookie(): Promise<string | undefined> {
  const cookie = await cookieProvider?.();
  return cookie || undefined;
}

/**
 * Registra a rotina chamada quando a API responde 401. Deve revalidar a sessão
 * no Better Auth e retornar `true` se ela continua válida (o cookie foi renovado)
 * ou `false` se o usuário precisa entrar novamente.
 */
export function registerApiSessionRecovery(recovery: ApiSessionRecovery): void {
  sessionRecovery = recovery;
}

export async function recoverApiSession(): Promise<boolean> {
  if (!sessionRecovery) {
    return false;
  }

  pendingRecovery ??= sessionRecovery()
    .catch(() => false)
    .finally(() => {
      pendingRecovery = undefined;
    });

  return pendingRecovery;
}
