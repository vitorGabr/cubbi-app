import { StatusBar } from 'expo-status-bar';
import { Alert, FlatList, Text, View } from 'react-native';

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
import { LoadingState } from '@/shared/components/feedback/loading-state';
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

export default function TrashScreen() {
  const trashQuery = useTrashNodesQuery();
  const pullToRefresh = usePullToRefresh(() => trashQuery.refetch());
  const restoreMutation = useRestoreNodeMutation();
  const purgeMutation = usePurgeNodeMutation();

  function restore(node: NodeListItem): void {
    void restoreMutation
      .mutateAsync(node.id)
      .catch((error: unknown) =>
        Alert.alert('Não foi possível restaurar', getApiErrorMessage(error)),
      );
  }

  function confirmPurge(node: NodeListItem): void {
    Alert.alert(
      'Excluir de vez?',
      `“${node.title}” e tudo o que está dentro serão apagados permanentemente.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            void purgeMutation
              .mutateAsync(node.id)
              .catch((error: unknown) =>
                Alert.alert('Não foi possível excluir', getApiErrorMessage(error)),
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
      <View className="px-5">
        <ScreenHeader
          subtitle="O que está aqui pode ser restaurado ou apagado de vez."
          title="Lixeira"
        />
      </View>
      {trashQuery.isLoading ? (
        <LoadingState label="Abrindo a lixeira..." />
      ) : trashQuery.isError ? (
        <ErrorState error={trashQuery.error} onRetry={() => void trashQuery.refetch()} />
      ) : (
        <FlatList
          contentContainerClassName="grow gap-3 px-5 pb-10 pt-2"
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
                    <Text className="font-sans-bold text-[15px] text-foreground" numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text
                      className="mt-0.5 font-sans text-[13px] text-muted-foreground"
                      numberOfLines={1}>
                      {environment ? `Ambiente · ${itemCountLabel(item.childrenCount)}` : 'Item'}
                      {item.archivedAt ? ` · excluído ${formatRelativeDate(item.archivedAt)}` : ''}
                    </Text>
                  </View>
                </View>
                <View className="flex-row gap-2">
                  <Button
                    className="flex-1"
                    disabled={isBusy}
                    icon="restore"
                    label="Restaurar"
                    pending={restoringId === item.id}
                    size="sm"
                    variant="secondary"
                    onPress={() => restore(item)}
                  />
                  <Button
                    className="flex-1"
                    disabled={isBusy}
                    icon="delete"
                    label="Excluir de vez"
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
          ListEmptyComponent={
            <EmptyState
              description="Itens e ambientes excluídos aparecem aqui até você apagá-los de vez."
              icon3d="caixa-aberta"
              title="Lixeira vazia"
            />
          }
        />
      )}
    </Screen>
  );
}
