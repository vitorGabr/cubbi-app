import { StatusBar } from 'expo-status-bar';
import { Alert, FlatList, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTrashNodesQuery } from '@/features/nodes/hooks/use-node-query';
import {
  usePurgeNodeMutation,
  useRestoreNodeMutation,
} from '@/features/nodes/hooks/use-trash-mutations';
import {
  environmentIconOf,
  isEnvironment,
  itemCountLabel,
} from '@/features/nodes/services/environment';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { CenteredInView } from '@/shared/components/feedback/centered-in-view';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { AppImage } from '@/shared/components/ui/app-image';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { thumbnailCacheKey } from '@/features/nodes/services/node-thumbnail';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { cn } from '@/shared/lib/cn';
import { formatRelativeDate } from '@/shared/lib/date';
import { getApiErrorMessage } from '@/shared/services/api-error';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

export default function TrashScreen() {
  const { t } = useTranslation(['settings', 'common']);
  const trashQuery = useTrashNodesQuery();
  const pullToRefresh = usePullToRefresh(() => trashQuery.refetch());
  const restoreMutation = useRestoreNodeMutation();
  const purgeMutation = usePurgeNodeMutation();

  function restore(node: NodeListItem): void {
    void restoreMutation
      .mutateAsync(node.id)
      .catch((error: unknown) =>
        Alert.alert(t('settings:trash.restoreErrorTitle'), getApiErrorMessage(error)),
      );
  }

  function confirmPurge(node: NodeListItem): void {
    Alert.alert(
      t('settings:trash.purgeTitle'),
      t('settings:trash.purgeBody', { title: node.title }),
      [
        { text: t('common:cancel'), style: 'cancel' },
        {
          text: t('common:delete'),
          style: 'destructive',
          onPress: () => {
            void purgeMutation
              .mutateAsync(node.id)
              .catch((error: unknown) =>
                Alert.alert(t('settings:trash.purgeErrorTitle'), getApiErrorMessage(error)),
              );
          },
        },
      ],
    );
  }

  const nodes = trashQuery.data ?? [];
  const isBusy = restoreMutation.isPending || purgeMutation.isPending;
  const restoringId = restoreMutation.isPending ? restoreMutation.variables : undefined;
  const purgingId = purgeMutation.isPending ? purgeMutation.variables : undefined;

  return (
    <Screen background="inset" contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <FlatList
        contentContainerClassName="grow gap-3 px-5 pb-10"
        contentInsetAdjustmentBehavior="automatic"
        data={nodes}
        keyExtractor={(node) => node.id}
        refreshing={pullToRefresh.refreshing}
        renderItem={({ item }) => {
          const busyHere = restoringId === item.id || purgingId === item.id;
          const environment = isEnvironment(item);
          return (
            <Card className={cn('gap-3 p-3.5', busyHere && 'opacity-60')} variant="outlined">
              <View className="flex-row items-center gap-3">
                {item.thumbnailUrl ? (
                  <AppImage
                    cachePolicy="disk"
                    className="h-12 w-12 rounded-md bg-secondary"
                    contentFit="cover"
                    recyclingKey={item.id}
                    source={{
                      uri: item.thumbnailUrl,
                      cacheKey: thumbnailCacheKey(item.thumbnailUrl),
                    }}
                  />
                ) : (
                  <Icon3D
                    name={environment ? environmentIconOf(item) : itemIconOf(item)}
                    size={48}
                  />
                )}
                <View className="min-w-0 flex-1">
                  <Text className="font-sans-bold text-subhead text-foreground" numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text
                    className="mt-0.5 font-sans text-footnote text-muted-foreground"
                    numberOfLines={1}>
                    {environment
                      ? `${t('settings:trash.environment')} · ${itemCountLabel(item.childrenCount)}`
                      : t('settings:trash.item')}
                    {item.archivedAt
                      ? t('settings:trash.deletedAt', {
                          relativeDate: formatRelativeDate(item.archivedAt),
                        })
                      : ''}
                  </Text>
                </View>
              </View>
              <View className="flex-row gap-2">
                <Button
                  className="flex-1"
                  disabled={isBusy}
                  icon="restore"
                  label={t('settings:trash.restore')}
                  pending={restoringId === item.id}
                  size="sm"
                  variant="secondary"
                  onPress={() => restore(item)}
                />
                <Button
                  className="flex-1"
                  disabled={isBusy}
                  icon="delete"
                  label={t('settings:trash.purge')}
                  pending={purgingId === item.id}
                  size="sm"
                  variant="outline"
                  onPress={() => confirmPurge(item)}
                />
              </View>
            </Card>
          );
        }}
        showsVerticalScrollIndicator={false}
        onRefresh={pullToRefresh.onRefresh}
        ListHeaderComponent={
          <ScreenHeader subtitle={t('settings:trash.subtitle')} title={t('settings:trash.title')} />
        }
        ListEmptyComponent={
          <CenteredInView>
            {isFirstLoad(trashQuery) ? (
              <LoadingState label={t('settings:trash.loading')} />
            ) : isWaitingForNetwork(trashQuery) ? (
              <OfflineState />
            ) : trashQuery.isError ? (
              <ErrorState error={trashQuery.error} onRetry={() => void trashQuery.refetch()} />
            ) : (
              <EmptyState
                description={t('settings:trash.emptyDescription')}
                icon3d="caixa-aberta"
                title={t('settings:trash.emptyTitle')}
              />
            )}
          </CenteredInView>
        }
      />
    </Screen>
  );
}
