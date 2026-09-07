import { Spinner } from 'panelui-native/components/spinner';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';

import { nodeIconFor } from '@/features/nodes/components/node-icon';
import { useTrashNodesQuery } from '@/features/nodes/hooks/use-node-query';
import {
  usePurgeNodeMutation,
  useRestoreNodeMutation,
} from '@/features/nodes/hooks/use-trash-mutations';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { colors } from '@/shared/design/theme';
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

  if (trashQuery.isLoading) {
    return (
      <Screen>
        <ScreenHeader title="Lixeira" />
        <LoadingState label="Abrindo a lixeira..." />
      </Screen>
    );
  }

  if (trashQuery.isError) {
    return (
      <Screen>
        <ScreenHeader title="Lixeira" />
        <ErrorState error={trashQuery.error} onRetry={() => void trashQuery.refetch()} />
      </Screen>
    );
  }

  const nodes = trashQuery.data ?? [];
  const isBusy = restoreMutation.isPending || purgeMutation.isPending;
  /** Enquanto pendente, `variables` guarda o id do node que está sendo processado. */
  const restoringId = restoreMutation.isPending ? restoreMutation.variables : undefined;
  const purgingId = purgeMutation.isPending ? purgeMutation.variables : undefined;

  return (
    <Screen contentClassName="px-0">
      <View className="px-6">
        <ScreenHeader title="Lixeira" />
      </View>
      <FlatList
        data={nodes}
        keyExtractor={(node) => node.id}
        contentContainerClassName="grow gap-3 px-6 pb-8"
        refreshing={pullToRefresh.refreshing}
        onRefresh={pullToRefresh.onRefresh}
        renderItem={({ item }) => {
          const isRestoring = restoringId === item.id;
          const isPurging = purgingId === item.id;

          return (
            <View
              className={cn(
                'gap-3 rounded-lg border border-border-soft bg-white p-3',
                (isRestoring || isPurging) && 'opacity-60',
              )}>
              <View className="flex-row items-center gap-3.5">
                <View className="h-15 w-15 items-center justify-center overflow-hidden rounded-sm bg-muted">
                  {item.thumbnailUrl ? (
                    <AppImage
                      accessibilityLabel={`Foto de ${item.title}`}
                      cachePolicy="memory-disk"
                      className="h-full w-full"
                      contentFit="cover"
                      recyclingKey={item.id}
                      source={item.thumbnailUrl}
                      transition={180}
                    />
                  ) : (
                    <AppIcon
                      color={colors.mutedForeground3}
                      name={nodeIconFor(item.childrenCount)}
                      size={26}
                    />
                  )}
                </View>
                <View className="min-w-0 flex-1 gap-[3px]">
                  <Text className="font-sans-bold text-base text-foreground" numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text className="font-sans text-[13px] text-muted-foreground-2" numberOfLines={1}>
                    {item.childrenCount > 0
                      ? `com ${item.childrenCount === 1 ? '1 item' : `${item.childrenCount} itens`} dentro`
                      : 'sem itens dentro'}
                  </Text>
                  <Text className="font-sans text-xs text-muted-foreground-3">
                    excluído {item.archivedAt ? formatRelativeDate(item.archivedAt) : ''}
                  </Text>
                </View>
              </View>
              <View className="flex-row gap-2">
                <Pressable
                  accessibilityLabel={`Restaurar ${item.title}`}
                  accessibilityRole="button"
                  accessibilityState={{ busy: isRestoring, disabled: isBusy }}
                  className="min-h-11 flex-1 flex-row items-center justify-center gap-2 rounded-sm bg-accent active:opacity-70"
                  disabled={isBusy}
                  onPress={() => restore(item)}>
                  {isRestoring ? (
                    <Spinner
                      className="border-accent-border/40 border-t-accent-foreground"
                      size="sm"
                    />
                  ) : (
                    <AppIcon color={colors.accentForeground} name="restore" size={16} />
                  )}
                  <Text className="font-sans-bold text-[15px] text-accent-foreground">
                    {isRestoring ? 'Restaurando...' : 'Restaurar'}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityLabel={`Excluir ${item.title} de vez`}
                  accessibilityRole="button"
                  accessibilityState={{ busy: isPurging, disabled: isBusy }}
                  className="h-11 w-11 items-center justify-center rounded-sm bg-destructive-muted active:opacity-70"
                  disabled={isBusy}
                  onPress={() => confirmPurge(item)}>
                  {isPurging ? (
                    <Spinner className="border-destructive/24 border-t-destructive" size="sm" />
                  ) : (
                    <AppIcon color={colors.destructive} name="delete" size={20} />
                  )}
                </Pressable>
              </View>
            </View>
          );
        }}
        ListHeaderComponent={
          nodes.length > 0 ? (
            <Text className="pb-1 pt-2 font-sans text-[13px] leading-5 text-muted-foreground-2">
              Itens excluídos ficam aqui com todo o conteúdo que tinham dentro. Restaure para
              devolvê-los ao lugar de origem.
            </Text>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            description="Tudo o que você excluir aparece aqui antes de sumir de vez."
            icon="delete"
            title="Lixeira vazia"
          />
        }
      />
    </Screen>
  );
}
