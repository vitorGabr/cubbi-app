import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import {
  useDeleteShareMutation,
  useRemoveShareMemberMutation,
} from '@/features/sharing/hooks/use-share-mutations';
import { findViewerMember, isShareOwner } from '@/features/sharing/services/share-participants';
import type { Share } from '@/features/sharing/types/share.types';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function useShareExit(share: Share, viewerId: string | undefined) {
  const { t } = useTranslation(['sharing', 'common']);
  const [leaving, setLeaving] = useState(false);
  const deleteShare = useDeleteShareMutation();
  const removeMember = useRemoveShareMemberMutation(share.id);
  const owner = isShareOwner(share);
  const viewerMember = findViewerMember(share, viewerId);

  function finish(): void {
    setLeaving(true);
    router.dismissTo('/share');
  }

  function fail(error: unknown): void {
    Alert.alert(t('sharing:errors.title'), getApiErrorMessage(error));
  }

  function run(): void {
    if (owner) {
      deleteShare.mutate(share.id, { onSuccess: finish, onError: fail });
      return;
    }
    if (viewerMember) {
      removeMember.mutate(viewerMember.id, { onSuccess: finish, onError: fail });
    }
  }

  function confirmExit(): void {
    const title = owner
      ? t('sharing:people.stopTitle', { title: share.title })
      : t('sharing:people.leaveTitle', { context: share.kind, title: share.title });
    const body = owner
      ? t('sharing:people.stopBody')
      : t('sharing:people.leaveBody', { context: share.kind });
    const action = owner
      ? t('sharing:people.stop')
      : t('sharing:people.leave', { context: share.kind });

    Alert.alert(title, body, [
      { text: t('common:cancel'), style: 'cancel' },
      { text: action, style: 'destructive', onPress: run },
    ]);
  }

  return {
    exitLabel: owner
      ? t('sharing:people.stop')
      : t('sharing:people.leave', { context: share.kind }),
    leaving,
    pending: deleteShare.isPending || removeMember.isPending,
    canExit: owner || viewerMember !== undefined,
    confirmExit,
  };
}
