import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EnvironmentPickerSheet } from '@/features/nodes/components/environment-picker-sheet';
import { useItemActions } from '@/features/nodes/components/item-actions-sheet';
import { ItemHistory } from '@/features/nodes/components/item-history';
import { ItemPhotoHero } from '@/features/nodes/components/item-photo-hero';
import { ItemRow } from '@/features/nodes/components/item-row';
import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { NodeDetailsSkeleton } from '@/features/nodes/components/node-details-skeleton';
import { useMoveNodeMutation } from '@/features/nodes/hooks/use-move-node-mutation';
import { useDeleteNodeImageMutation } from '@/features/nodes/hooks/use-node-image-mutations';
import {
  useNodeChildrenQuery,
  useNodeDetailsQuery,
  useNodeQuery,
} from '@/features/nodes/hooks/use-node-query';
import { usePhotoGate } from '@/features/nodes/hooks/use-photo-gate';
import { environmentIconOf } from '@/features/nodes/services/environment';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { photosFromImages } from '@/features/nodes/services/photo-draft';
import { startPhotoSession } from '@/features/nodes/services/photo-session';
import type { NodeDetails, NodeImage } from '@/features/nodes/types/node.types';
import { NodeRemindersSection } from '@/features/reminders/components/node-reminders-section';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { IconButton } from '@/shared/components/ui/icon-button';
import { ListDivider } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { formatShortRelativeDate } from '@/shared/lib/date';
import { getApiErrorMessage } from '@/shared/services/api-error';

const INLINE_NOTE_MAX_LENGTH = 48;

export default function NodeDetailsScreen() {
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();
  const detailsQuery = useNodeDetailsQuery(nodeId);
  const pullToRefresh = usePullToRefresh(() => detailsQuery.refetch());

  if (detailsQuery.isLoading) {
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

  return <ItemDetails details={detailsQuery.data} onRefresh={pullToRefresh.onRefresh} />;
}

type ItemDetailsProps = {
  details: NodeDetails;
  onRefresh: () => void;
};

function ItemDetails({ details, onRefresh }: ItemDetailsProps) {
  const item = useItemDetails(details, onRefresh);
  const {
    addPhotos,
    confirmDeletePhoto,
    gate,
    images,
    insets,
    itemActionsSheet,
    moveMutation,
    moveTo,
    node,
    nodeActionsSheet,
    openItemActions,
    pickerVisible,
    setPickerVisible,
  } = item;

  return (
    <Screen contentClassName="px-0" edges={['left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView contentContainerClassName="grow pb-28" showsVerticalScrollIndicator={false}>
        <ItemPhotoHero
          addNeedsPremium={gate.needsPremium(images.length)}
          canAddPhotos={!(gate.isPremium && images.length >= gate.imagesPerNode)}
          icon={itemIconOf(node)}
          images={images}
          title={node.title}
          topInset={insets.top}
          onAddPhotos={addPhotos}
          onBack={() => router.back()}
          onDeletePhoto={confirmDeletePhoto}
          onMore={openItemActions}
        />

        <ItemDetailsBody {...item} />
      </ScrollView>
      <ItemDetailsActions
        moveMutation={moveMutation}
        node={node}
        paddingBottom={Math.max(insets.bottom, 12)}
        onMove={() => setPickerVisible(true)}
      />
      <EnvironmentPickerSheet
        selectedId={node.parentId ?? ''}
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        onConfirm={(target) => void moveTo(target.id)}
      />
      {itemActionsSheet}
      {nodeActionsSheet}
    </Screen>
  );
}

function useItemDetails({ node, images, history }: NodeDetails, onRefresh: () => void) {
  const insets = useSafeAreaInsets();
  const gate = usePhotoGate();
  const environmentQuery = useNodeQuery(node.parentId ?? undefined);
  const childrenQuery = useNodeChildrenQuery(node.childrenCount > 0 ? node.id : undefined);
  const moveMutation = useMoveNodeMutation(node.id, node.parentId);
  const deleteImageMutation = useDeleteNodeImageMutation(node.id, node.parentId);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [remindRequest, setRemindRequest] = useState(0);
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const { openItemActions, itemActionsSheet } = useItemActions({
    node,
    photoCount: images.length,
    onManagePhotos: () => openPhotoFlow('/photos/manage'),
    onMove: () => setPickerVisible(true),
    onRemind: () => setRemindRequest((current) => current + 1),
  });

  function openPhotoFlow(pathname: '/photos/camera' | '/photos/manage'): void {
    const session = startPhotoSession({
      nodeId: node.id,
      parentId: node.parentId,
      title: node.title,
      savedImages: images,
      photos: photosFromImages(images),
    });
    router.push({ pathname, params: { session, mode: 'commit' } });
  }

  function addPhotos(): void {
    if (gate.requestSlot(images.length)) {
      openPhotoFlow('/photos/camera');
    }
  }

  function confirmDeletePhoto(image: NodeImage): void {
    Alert.alert('Excluir foto?', 'A foto será removida permanentemente.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          deleteImageMutation
            .mutateAsync(image.id)
            .catch((error: unknown) =>
              Alert.alert('Não foi possível excluir', getApiErrorMessage(error)),
            );
        },
      },
    ]);
  }

  const environment = environmentQuery.data;
  const environmentTitle = environment?.title ?? null;
  const note = node.description?.trim() ?? '';
  const inlineNote = note.length > 0 && note.length <= INLINE_NOTE_MAX_LENGTH;
  const children = childrenQuery.data ?? [];

  async function moveTo(parentId: string): Promise<void> {
    setPickerVisible(false);
    if (parentId === node.parentId) {
      return;
    }
    try {
      await moveMutation.mutateAsync({ parentId });
      onRefresh();
    } catch (error) {
      Alert.alert('Não foi possível mover', getApiErrorMessage(error));
    }
  }

  return {
    addPhotos,
    children,
    confirmDeletePhoto,
    environment,
    environmentTitle,
    gate,
    history,
    images,
    insets,
    inlineNote,
    itemActionsSheet,
    moveMutation,
    moveTo,
    node,
    nodeActionsSheet,
    note,
    openItemActions,
    openNodeActions,
    pickerVisible,
    remindRequest,
    setPickerVisible,
  };
}

type ItemDetailsState = ReturnType<typeof useItemDetails>;

function ItemDetailsBody({
  children,
  environment,
  environmentTitle,
  history,
  inlineNote,
  node,
  note,
  openNodeActions,
  remindRequest,
}: ItemDetailsState) {
  return (
    <View className="-mt-7 gap-4 rounded-t-3xl bg-card px-5 pb-6 pt-6">
      <View className="flex-row items-start justify-between gap-3">
        <Text
          className="min-w-0 flex-1 font-sans-extrabold text-[28px] leading-8 tracking-[-0.8px] text-foreground"
          numberOfLines={3}>
          {node.title}
        </Text>
        <Badge
          className="mt-1"
          label={`Salvo ${formatShortRelativeDate(node.createdAt).toLowerCase()}`}
        />
      </View>

      <Card
        accessibilityLabel={environmentTitle ? `Tá em ${environmentTitle}` : 'Sem ambiente'}
        className="flex-row items-center gap-3.5 px-4 py-3.5"
        variant="accent"
        onPress={node.parentId ? () => router.push(`/environments/${node.parentId}`) : undefined}>
        {environment ? (
          <Icon3D name={environmentIconOf(environment)} size={52} />
        ) : (
          <Icon3D name="caixa-aberta" size={52} />
        )}
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-[12px] uppercase tracking-[0.3px] text-primary">
            Tá em
          </Text>
          <Text
            className="mt-0.5 font-sans-extrabold text-[18px] tracking-[-0.3px] text-foreground"
            numberOfLines={1}>
            {environmentTitle ?? 'Sem ambiente'}
          </Text>
          {inlineNote ? (
            <View className="mt-0.5 flex-row items-center gap-1">
              <Icon3D name="localizacao" size={16} />
              <Text
                className="min-w-0 flex-1 font-sans-semibold text-[13px] text-primary"
                numberOfLines={1}>
                {note}
              </Text>
            </View>
          ) : null}
        </View>
        {node.parentId ? (
          <AppIcon colorClassName="accent-brand" name="chevron-right" size={16} />
        ) : null}
      </Card>

      {note.length > 0 && !inlineNote ? (
        <Card className="flex-row items-start gap-3 px-3.5 py-3" variant="filled">
          <Icon3D name="bloco-de-notas" size={30} />
          <Text className="min-w-0 flex-1 font-sans text-[14px] leading-5.25 text-foreground">
            {note}
          </Text>
        </Card>
      ) : null}

      {node.childrenCount > 0 ? (
        <View className="gap-2.5">
          <SectionTitle
            actionLabel="Adicionar"
            title="Dentro deste item"
            variant="overline"
            onAction={() =>
              router.push({ pathname: '/nodes/create', params: { parentId: node.id } })
            }
          />
          <Card variant="outlined">
            {children.map((child, index) => (
              <View key={child.id}>
                {index > 0 ? <ListDivider /> : null}
                <ItemRow
                  node={child}
                  showDate={false}
                  subtitle={child.description ?? undefined}
                  onLongPress={() => openNodeActions(child)}
                  href={`/nodes/${child.id}`}
                />
              </View>
            ))}
          </Card>
        </View>
      ) : null}

      <NodeRemindersSection
        contextLabel={environmentTitle ?? undefined}
        nodeId={node.id}
        nodeTitle={node.title}
        openRequest={remindRequest}
      />

      <ItemHistory
        createdAt={node.createdAt}
        currentParentTitle={environmentTitle}
        history={history}
      />
    </View>
  );
}

function ItemDetailsActions({
  moveMutation,
  node,
  paddingBottom,
  onMove,
}: Pick<ItemDetailsState, 'moveMutation' | 'node'> & {
  paddingBottom: number;
  onMove: () => void;
}) {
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
