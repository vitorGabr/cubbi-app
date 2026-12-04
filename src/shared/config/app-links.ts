const CUBBI_SITE = 'https://cubbi.site';

export type AppDownloadRef = 'share' | 'loan';

export function cubbiDownloadUrl(ref: AppDownloadRef): string {
  return `${CUBBI_SITE}?ref=${ref}`;
}
