import { useNavigation } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useMoveNodeMutation } from '@/features/nodes/hooks/use-move-node-mutation';
import { resolveLocationPick } from '@/features/nodes/services/location-pick-session';
import type { LocationPickerParams } from '@/features/nodes/services/open-location-picker';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function useLocationPicker({ nodeId, currentId, session }: LocationPickerParams) {
  const { t } = useTranslation(['nodes', 'common']);
  const navigation = useNavigation();
  const moveMutation = useMoveNodeMutation(nodeId, currentId || null);

  function close(): void {
    navigation.getParent()?.goBack();
  }

  function confirm(locationId: string): void {
    if (session) {
      resolveLocationPick(session, locationId);
      close();
      return;
    }
    moveMutation.mutate(
      { parentId: locationId },
      {
        onSuccess: close,
        onError: (error) =>
          Alert.alert(t('nodes:itemDetails.moveFailed'), getApiErrorMessage(error)),
      },
    );
  }

  return { close, confirm, pending: moveMutation.isPending, isPicking: !!session };
}
