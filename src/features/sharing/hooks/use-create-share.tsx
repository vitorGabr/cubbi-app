import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { CreateShareSheet } from '@/features/sharing/components/create-share-sheet';
import { sharesQueryOptions } from '@/features/sharing/hooks/share.query-options';
import { useCreateShareMutation } from '@/features/sharing/hooks/use-share-mutations';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function useCreateShare() {
  const { t } = useTranslation('sharing');
  const [visible, setVisible] = useState(false);
  const rootsQuery = useRootNodesQuery();
  const sharesQuery = useQuery(sharesQueryOptions());
  const createShare = useCreateShareMutation();

  const sharedNodeIds = new Set(
    [...(sharesQuery.data?.owned ?? []), ...(sharesQuery.data?.joined ?? [])].map(
      (share) => share.nodeId,
    ),
  );
  const availableRoots = (rootsQuery.data ?? []).filter((node) => !sharedNodeIds.has(node.id));

  function close(): void {
    setVisible(false);
  }

  function select(node: NodeListItem): void {
    createShare.mutate(node.id, {
      onSuccess: (share) => {
        close();
        router.push(`/shares/${share.id}`);
      },
      onError: (error) => Alert.alert(t('errors.title'), getApiErrorMessage(error)),
    });
  }

  return {
    open: () => setVisible(true),
    sheet: (
      <CreateShareSheet
        loading={rootsQuery.isPending || sharesQuery.isPending}
        pendingNodeId={createShare.isPending ? createShare.variables : undefined}
        roots={availableRoots}
        visible={visible}
        onClose={close}
        onSelect={select}
      />
    ),
  };
}
