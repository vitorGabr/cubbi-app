import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import {
  useRemoveShareMemberMutation,
  useUpdateShareMemberMutation,
} from '@/features/sharing/hooks/use-share-mutations';
import type { ShareMember } from '@/features/sharing/types/share.types';
import { ActionSheet, type ActionSheetItem } from '@/shared/components/ui/action-sheet';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function useShareMemberActions(shareId: string) {
  const { t } = useTranslation(['sharing', 'common']);
  const [member, setMember] = useState<ShareMember | null>(null);
  const updateMember = useUpdateShareMemberMutation(shareId);
  const removeMember = useRemoveShareMemberMutation(shareId);

  function close(): void {
    setMember(null);
  }

  function showError(error: unknown): void {
    Alert.alert(t('sharing:errors.title'), getApiErrorMessage(error));
  }

  function confirmRemove(target: ShareMember): void {
    Alert.alert(
      t('sharing:memberActions.removeTitle', { name: target.name }),
      t('sharing:memberActions.removeBody', { name: target.name }),
      [
        { text: t('common:cancel'), style: 'cancel' },
        {
          text: t('common:remove'),
          style: 'destructive',
          onPress: () => removeMember.mutate(target.id, { onSuccess: close, onError: showError }),
        },
      ],
    );
  }

  function itemsOf(target: ShareMember): ActionSheetItem[] {
    const promote = target.role === 'viewer';

    return [
      {
        key: 'role',
        label: promote
          ? t('sharing:memberActions.makeEditor')
          : t('sharing:memberActions.makeViewer'),
        description: promote
          ? t('sharing:memberActions.makeEditorDescription')
          : t('sharing:memberActions.makeViewerDescription'),
        icon: promote ? 'edit' : 'lock',
        symbol: promote ? 'pencil' : 'lock',
        pending: updateMember.isPending,
        onPress: () =>
          updateMember.mutate(
            { memberId: target.id, input: { role: promote ? 'editor' : 'viewer' } },
            { onSuccess: close, onError: showError },
          ),
      },
      {
        key: 'remove',
        label: t('sharing:memberActions.remove'),
        description: t('sharing:memberActions.removeDescription'),
        icon: 'delete',
        symbol: 'trash',
        destructive: true,
        pending: removeMember.isPending,
        onPress: () => confirmRemove(target),
      },
    ];
  }

  return {
    openMember: setMember,
    memberActionsSheet: (
      <ActionSheet
        items={member ? itemsOf(member) : []}
        subtitle={member?.email}
        title={member?.name}
        visible={member !== null}
        onClose={close}
      />
    ),
  };
}
