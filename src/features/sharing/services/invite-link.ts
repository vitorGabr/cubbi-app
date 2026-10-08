import * as v from 'valibot';

const INVITE_CODE_PATTERN = /^[A-Z0-9-]{4,32}$/;
const INVITE_LINK_PATTERN =
  /^(?:https?:\/\/(?:www\.)?cubbi\.site|ondetaapp:\/\/)?\/?c\/([A-Za-z0-9-]+)\/?(?:[?#].*)?$/;
const emailSchema = v.pipe(v.string(), v.trim(), v.email());

export function inviteCodeFromInput(input: string): string | undefined {
  const withoutQuery = input.trim().split(/[?#]/)[0] ?? '';
  const lastSegment = withoutQuery.split('/').findLast((segment) => segment.length > 0) ?? '';
  const code = lastSegment.toUpperCase();

  return INVITE_CODE_PATTERN.test(code) ? code : undefined;
}

export function inviteRoute(url: string): string | undefined {
  const code = INVITE_LINK_PATTERN.exec(url)?.[1];
  return code ? `/invites/${code.toUpperCase()}` : undefined;
}

export function inviteDisplayUrl(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/^www\./, '');
}

export function normalizedInviteEmail(value: string): string | undefined {
  const result = v.safeParse(emailSchema, value);
  return result.success ? result.output : undefined;
}
