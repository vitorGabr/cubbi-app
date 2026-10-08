import { EMPHASIS_MARK, splitAtEmphasis } from '@/features/sharing/services/emphasis';
import { firstNameOf } from '@/features/sharing/services/share-participants';
import type { ShareActivity } from '@/features/sharing/types/share-request.types';
import { t } from '@/shared/i18n/translate';

export type ActivityText = {
  before: string;
  subject: string;
  after: string;
};

export type ActivityPerson = {
  name: string;
  imageUri: string | null;
};

export function activityPerson(activity: ShareActivity): ActivityPerson {
  if (activity.kind === 'lent') {
    return { name: activity.borrowerName ?? '', imageUri: null };
  }

  return {
    name: activity.actor?.name ?? '',
    imageUri: activity.actor?.image ?? null,
  };
}

function activitySentence(activity: ShareActivity): string {
  const subject = EMPHASIS_MARK;
  const place = activity.place?.title ?? '';
  const actor = firstNameOf(activityPerson(activity).name);

  switch (activity.kind) {
    case 'created':
      return activity.place
        ? t('requests:activity.createdIn', { actor, subject, place })
        : t('requests:activity.created', { actor, subject });
    case 'moved':
      return activity.place
        ? t('requests:activity.movedTo', { actor, subject, place })
        : t('requests:activity.moved', { actor, subject });
    case 'lent':
      return t('requests:activity.lent', { actor, subject });
  }
}

export function activityText(activity: ShareActivity): ActivityText {
  return { ...splitAtEmphasis(activitySentence(activity)), subject: activity.node.title };
}
