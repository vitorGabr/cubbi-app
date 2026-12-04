import { cubbiDownloadUrl } from '@/shared/config/app-links';
import { t } from '@/shared/i18n/translate';

type LocationMessageInput = {
  title: string;
  place: string;
  photoUrl: string | null;
};

export function locationMessage({ title, place, photoUrl }: LocationMessageInput): string {
  const headline =
    place === ''
      ? t('requests:share.messageWithoutPlace', { title })
      : t('requests:share.message', { title, path: place });
  const lines = [headline];

  if (photoUrl) {
    lines.push(t('requests:share.messagePhoto', { url: photoUrl }));
  }

  lines.push(t('requests:share.messageSignature'));
  lines.push(t('common:downloadApp', { url: cubbiDownloadUrl('share') }));

  return lines.join('\n');
}
