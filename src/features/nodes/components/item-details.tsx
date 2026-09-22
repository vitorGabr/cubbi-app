import { StatusBar } from 'expo-status-bar';
import { ScrollView } from 'react-native';

import { LocationPickerSheet } from '@/features/nodes/components/location-picker-sheet';
import { ItemDetailsActions } from '@/features/nodes/components/item-details-actions';
import { ItemDetailsBody } from '@/features/nodes/components/item-details-body';
import { ItemPhotoHero } from '@/features/nodes/components/item-photo-hero';
import { useItemDetails } from '@/features/nodes/hooks/use-item-details';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import type { NodeDetails } from '@/features/nodes/types/node.types';
import { Screen } from '@/shared/components/ui/screen';

type ItemDetailsProps = {
  details: NodeDetails;
  onRefresh: () => void;
};

export function ItemDetails({ details, onRefresh }: ItemDetailsProps) {
  const item = useItemDetails(details, onRefresh);
  const {
    addPhotos,
    confirmDeletePhoto,
    gate,
    images,
    insets,
    itemActionsSheet,
    itemMenu,
    moveMutation,
    moveTo,
    node,
    nodeActionsSheet,
    pickerVisible,
    setPickerVisible,
  } = item;

  return (
    <Screen contentClassName="px-0" edges={['left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView contentContainerClassName="grow pb-28" showsVerticalScrollIndicator={false}>
        <ItemPhotoHero
          addNeedsPremium={gate.needsPremium(images.length)}
          canAddPhotos={gate.canAdd(images.length)}
          icon={itemIconOf(node)}
          images={images}
          title={node.title}
          topInset={insets.top}
          onAddPhotos={addPhotos}
          onDeletePhoto={confirmDeletePhoto}
          menu={itemMenu}
        />

        <ItemDetailsBody {...item} />
      </ScrollView>
      <ItemDetailsActions
        moveMutation={moveMutation}
        node={node}
        paddingBottom={Math.max(insets.bottom, 12)}
        onMove={() => setPickerVisible(true)}
      />
      <LocationPickerSheet
        excludeId={node.id}
        selectedId={node.parentId ?? ''}
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        onConfirm={(trail) => moveTo(trail.at(-1)?.id ?? '')}
      />
      {itemActionsSheet}
      {nodeActionsSheet}
    </Screen>
  );
}
