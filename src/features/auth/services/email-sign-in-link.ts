const SIGN_IN_LINK_PATTERN = /^https:\/\/(?:www\.)?cubbi\.site\/entrar\/?#(.+)$/;
const VERIFY_EMAIL_ROUTE = '/verify-email';

function fragmentParams(fragment: string): Map<string, string> {
  return new Map(
    fragment.split('&').map((pair) => {
      const [key = '', value = ''] = pair.split('=');
      return [decodeURIComponent(key), decodeURIComponent(value)];
    }),
  );
}

export function emailSignInRoute(url: string): string | undefined {
  const fragment = SIGN_IN_LINK_PATTERN.exec(url)?.[1];
  if (!fragment) {
    return undefined;
  }

  const params = fragmentParams(fragment);
  const email = params.get('email');
  const code = params.get('code');
  if (!email || !code) {
    return undefined;
  }

  return `${VERIFY_EMAIL_ROUTE}?email=${encodeURIComponent(email)}&code=${encodeURIComponent(code)}`;
}
