import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { useAnimatedRef, useScrollOffset } from 'react-native-reanimated';

import { ItemDetailsActions } from '@/features/nodes/components/item-details-actions';
import { ItemDetailsBody } from '@/features/nodes/components/item-details-body';
import { ItemPhotoHero } from '@/features/nodes/components/item-photo-hero';
import { NodeDetailsSkeleton } from '@/features/nodes/components/node-details-skeleton';
import { useItemDetails } from '@/features/nodes/hooks/use-item-details';
import { useNodeDetailsQuery } from '@/features/nodes/hooks/use-node-query';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import type { NodeDetails } from '@/features/nodes/types/node.types';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { Screen } from '@/shared/components/ui/screen';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

const scrollContentStyle = { flexGrow: 1, paddingBottom: 112 } as const;

export default function NodeDetailsScreen() {
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();
  const detailsQuery = useNodeDetailsQuery(nodeId);

  if (isWaitingForNetwork(detailsQuery)) {
    return (
      <Screen>
        <OfflineState />
      </Screen>
    );
  }

  if (isFirstLoad(detailsQuery)) {
    return (
      <Screen contentClassName="px-0" edges={['left', 'right']}>
        <NodeDetailsSkeleton />
      </Screen>
    );
  }

  if (detailsQuery.isError || !detailsQuery.data) {
    return (
      <Screen>
        <ErrorState error={detailsQuery.error} onRetry={() => void detailsQuery.refetch()} />
      </Screen>
    );
  }

  return <LoadedNodeDetails details={detailsQuery.data} />;
}

type LoadedNodeDetailsProps = {
  details: NodeDetails;
};

function LoadedNodeDetails({ details }: LoadedNodeDetailsProps) {
  const item = useItemDetails(details);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollOffset = useScrollOffset(scrollRef);
  const {
    addPhotos,
    confirmDeletePhoto,
    gate,
    images,
    insets,
    itemActionsSheet,
    itemMenu,
    node,
    nodeActionsSheet,
    openMovePicker,
  } = item;

  return (
    <Screen contentClassName="px-0" edges={['left', 'right']}>
      <StatusBar style="auto" />
      <Animated.ScrollView
        ref={scrollRef}
        contentContainerStyle={scrollContentStyle}
        showsVerticalScrollIndicator={false}>
        <ItemPhotoHero
          addNeedsPremium={gate.needsPremium(images.length)}
          canAddPhotos={gate.canAdd(images.length)}
          icon={itemIconOf(node)}
          images={images}
          scrollOffset={scrollOffset}
          title={node.title}
          topInset={insets.top}
          onAddPhotos={addPhotos}
          onDeletePhoto={confirmDeletePhoto}
          menu={itemMenu}
        />

        <ItemDetailsBody {...item} />
      </Animated.ScrollView>
      <ItemDetailsActions
        node={node}
        paddingBottom={Math.max(insets.bottom, 12)}
        onMove={openMovePicker}
      />
      {itemActionsSheet}
      {nodeActionsSheet}
    </Screen>
  );
}
