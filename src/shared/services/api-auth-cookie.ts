type ApiCookieProvider = () => Promise<string>;

let cookieProvider: ApiCookieProvider | undefined;

export function registerApiCookieProvider(provider: ApiCookieProvider): void {
  cookieProvider = provider;
}

export async function getApiAuthCookie(): Promise<string | undefined> {
  const cookie = await cookieProvider?.();
  return cookie || undefined;
}
