import { LinearGradient } from 'expo-linear-gradient';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EnvironmentPickerSheet } from '@/features/nodes/components/environment-picker-sheet';
import { useItemActions } from '@/features/nodes/components/item-actions-sheet';
import { ItemHistory } from '@/features/nodes/components/item-history';
import { ItemRow } from '@/features/nodes/components/item-row';
import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { NodeDetailsSkeleton } from '@/features/nodes/components/node-details-skeleton';
import { useMoveNodeMutation } from '@/features/nodes/hooks/use-move-node-mutation';
import {
  useNodeChildrenQuery,
  useNodeDetailsQuery,
  useNodeQuery,
} from '@/features/nodes/hooks/use-node-query';
import { environmentIconOf } from '@/features/nodes/services/environment';
import { itemIconOf, type ItemIconName } from '@/features/nodes/services/item-icon';
import type { NodeDetails, NodeImage } from '@/features/nodes/types/node.types';
import { NodeRemindersSection } from '@/features/reminders/components/node-reminders-section';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { IconButton } from '@/shared/components/ui/icon-button';
import { ListDivider } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { useTints } from '@/shared/design/use-colors';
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
    images,
    insets,
    itemActionsSheet,
    moveMutation,
    moveTo,
    node,
    nodeActionsSheet,
    openItemActions,
    photo,
    pickerVisible,
    setPickerVisible,
  } = item;

  return (
    <Screen contentClassName="px-0" edges={['left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView contentContainerClassName="grow pb-28" showsVerticalScrollIndicator={false}>
        <Hero
          icon={itemIconOf(node)}
          photo={photo}
          photosCount={images.length}
          title={node.title}
          topInset={insets.top}
          onBack={() => router.back()}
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
  const photo = images[0];
  const insets = useSafeAreaInsets();
  const environmentQuery = useNodeQuery(node.parentId ?? undefined);
  const childrenQuery = useNodeChildrenQuery(node.childrenCount > 0 ? node.id : undefined);
  const moveMutation = useMoveNodeMutation(node.id, node.parentId);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [remindRequest, setRemindRequest] = useState(0);
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const { openItemActions, itemActionsSheet } = useItemActions({
    node,
    photo,
    onMove: () => setPickerVisible(true),
    onRemind: () => setRemindRequest((current) => current + 1),
  });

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
    children,
    environment,
    environmentTitle,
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
    photo,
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

type HeroProps = {
  icon: ItemIconName;
  title: string;
  photo?: NodeImage;
  photosCount: number;
  topInset: number;
  onBack: () => void;
  onMore: () => void;
};

function Hero({ title, icon, photo, photosCount, topInset, onBack, onMore }: HeroProps) {
  const tints = useTints();
  return (
    <LinearGradient colors={[tints.teal, tints.mint]} style={{ height: 380 + topInset }}>
      <View className="flex-1 items-center justify-center" style={{ paddingTop: topInset }}>
        <View className="absolute h-75 w-75 rounded-full bg-white/45 dark:bg-white/5" />
        <View className="absolute h-50 w-50 rounded-full bg-white/60 dark:bg-white/8" />
        <Link.AppleZoomTarget>
          {photo ? (
            <Pressable accessibilityLabel={`Foto de ${title}`} accessibilityRole="image">
              <AppImage
                cachePolicy="disk"
                className="h-60 w-60 rounded-full"
                contentFit="cover"
                recyclingKey={photo.id}
                source={{ uri: photo.url, cacheKey: `image-${photo.id}` }}
                transition={200}
              />
            </Pressable>
          ) : (
            <Icon3D name={icon} size={200} />
          )}
        </Link.AppleZoomTarget>
      </View>

      <View
        className="absolute inset-x-5 flex-row items-center justify-between"
        style={{ top: topInset + 12 }}>
        <IconButton accessibilityLabel="Voltar" icon="back" variant="floating" onPress={onBack} />
        <IconButton
          accessibilityLabel="Mais opções"
          icon="more-vertical"
          variant="floating"
          onPress={onMore}
        />
      </View>

      {photosCount > 0 ? (
        <View className="absolute bottom-10 left-5 flex-row items-center gap-1.5 rounded-sm bg-card px-3 py-2 shadow-float">
          <Icon3D name="camera" size={20} />
          <Text className="font-sans-bold text-[13px] text-foreground">
            {photosCount} {photosCount === 1 ? 'foto' : 'fotos'}
          </Text>
        </View>
      ) : null}
    </LinearGradient>
  );
}
