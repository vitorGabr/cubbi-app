type ApiCookieProvider = () => Promise<string>;
type ApiSessionUserProvider = () => string | undefined;
type ApiSessionRecovery = () => Promise<string | undefined>;

let cookieProvider: ApiCookieProvider | undefined;
let sessionUserProvider: ApiSessionUserProvider | undefined;
let sessionRecovery: ApiSessionRecovery | undefined;
type PendingRecovery = { userId: string; result: Promise<string | undefined> };

let pendingRecovery: PendingRecovery | undefined;

export function registerApiCookieProvider(provider: ApiCookieProvider): void {
  cookieProvider = provider;
}

export async function getApiAuthCookie(): Promise<string | undefined> {
  const cookie = await cookieProvider?.();
  return cookie || undefined;
}

export function registerApiSessionUserProvider(provider: ApiSessionUserProvider): void {
  sessionUserProvider = provider;
}

export function getApiSessionUserId(): string | undefined {
  return sessionUserProvider?.();
}

export function registerApiSessionRecovery(recovery: ApiSessionRecovery): void {
  sessionRecovery = recovery;
}

export async function recoverApiSession(expectedUserId: string | undefined): Promise<boolean> {
  if (!sessionRecovery || !expectedUserId) {
    return false;
  }

  if (pendingRecovery?.userId !== expectedUserId) {
    pendingRecovery = startRecovery(expectedUserId);
  }

  return (await pendingRecovery.result) === expectedUserId;
}

function startRecovery(userId: string): PendingRecovery {
  const attempt: PendingRecovery = {
    userId,
    result: sessionRecovery?.().catch(() => undefined) ?? Promise.resolve(undefined),
  };

  void attempt.result.finally(() => {
    if (pendingRecovery === attempt) {
      pendingRecovery = undefined;
    }
  });

  return attempt;
}
