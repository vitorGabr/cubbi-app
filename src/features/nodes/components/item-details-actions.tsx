import { router } from 'expo-router';
import { View } from 'react-native';

import type { ItemDetailsState } from '@/features/nodes/hooks/use-item-details';
import { Button } from '@/shared/components/ui/button';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { IconButton } from '@/shared/components/ui/icon-button';

type ItemDetailsActionsProps = Pick<ItemDetailsState, 'moveMutation' | 'node'> & {
  paddingBottom: number;
  onMove: () => void;
};

export function ItemDetailsActions({
  moveMutation,
  node,
  paddingBottom,
  onMove,
}: ItemDetailsActionsProps) {
  return (
    <View
      className="absolute inset-x-0 bottom-0 flex-row gap-2.5 bg-card px-5 pt-3"
      style={{ paddingBottom }}>
      <Button
        className="flex-1"
        label="Mudou de lugar"
        leading={<Icon3D name="localizacao" size={22} />}
        pending={moveMutation.isPending}
        onPress={onMove}
      />
      <IconButton
        accessibilityLabel="Editar item"
        icon="edit"
        size="lg"
        variant="primary"
        onPress={() => router.push(`/nodes/${node.id}/edit`)}
      />
    </View>
  );
}
