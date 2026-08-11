import { router } from 'expo-router';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { NodeBreadcrumb } from '@/features/nodes/components/node-breadcrumb';
import { NodeCard } from '@/features/nodes/components/node-card';
import { NodeDetailsSkeleton } from '@/features/nodes/components/node-details-skeleton';
import { nodeIconFor } from '@/features/nodes/components/node-icon';
import { useDeleteNodeImageMutation } from '@/features/nodes/hooks/use-node-image-mutations';
import {
  useNodeChildrenQuery,
  useNodeImagesQuery,
  useNodePathQuery,
  useNodeQuery,
} from '@/features/nodes/hooks/use-node-query';
import { useTrashNodeMutation } from '@/features/nodes/hooks/use-trash-node-mutation';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { colors, shadows } from '@/shared/design/theme';
import { formatDate, formatRelativeDate } from '@/shared/lib/date';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function NodeDetailsView({ nodeId }: { nodeId: string }) {
  const insets = useSafeAreaInsets();
  const nodeQuery = useNodeQuery(nodeId);
  const pathQuery = useNodePathQuery(nodeId);
  const imagesQuery = useNodeImagesQuery(nodeId);
  const childrenQuery = useNodeChildrenQuery(nodeId);
  const parentId = nodeQuery.data?.parentId ?? null;
  const trashMutation = useTrashNodeMutation(nodeId, parentId);
  const deleteImageMutation = useDeleteNodeImageMutation(nodeId, parentId);
  const { openNodeActions, nodeActionsSheet } = useNodeActions();

  if (nodeQuery.isLoading) {
    return (
      <Screen className="bg-white" contentClassName="px-0" edges={['left', 'right']}>
        <NodeDetailsSkeleton />
      </Screen>
    );
  }

  if (nodeQuery.isError || !nodeQuery.data) {
    return (
      <Screen>
        <ErrorState error={nodeQuery.error} onRetry={() => void nodeQuery.refetch()} />
      </Screen>
    );
  }

  const node = nodeQuery.data;
  const path = pathQuery.data ?? [];
  const images = imagesQuery.data ?? [];
  const heroImage = images[0];
  const children = childrenQuery.data ?? [];
  // O primeiro item do caminho é o inventário; se ele for o pai, voltar é ir
  // para a tela do inventário em vez da tela de outro node.
  const parentIsInventory = parentId !== null && path[0]?.id === parentId;

  function openCreateChild(): void {
    router.push({ pathname: '/nodes/create', params: { parentId: nodeId } });
  }

  function confirmTrash(): void {
    Alert.alert(
      'Mover para a lixeira?',
      'Tudo o que estiver guardado dentro vai junto. Você pode restaurar depois.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Mover',
          style: 'destructive',
          onPress: () => {
            void trashMutation
              .mutateAsync()
              .then(() => {
                if (!parentId) {
                  router.replace('/inventories');
                  return;
                }

                router.replace(
                  parentIsInventory ? `/inventories/${parentId}` : `/nodes/${parentId}`,
                );
              })
              .catch((trashError: unknown) =>
                Alert.alert('Não foi possível excluir', getApiErrorMessage(trashError)),
              );
          },
        },
      ],
    );
  }

  function confirmDeleteImage(imageId: string): void {
    Alert.alert('Excluir foto?', 'A foto será removida permanentemente.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          void deleteImageMutation
            .mutateAsync(imageId)
            .catch((deleteError: unknown) =>
              Alert.alert('Não foi possível excluir', getApiErrorMessage(deleteError)),
            );
        },
      },
    ]);
  }

  return (
    <Screen className="bg-white" contentClassName="px-0" edges={['left', 'right']}>
      <FlatList
        contentContainerClassName="grow gap-3 pb-10"
        data={children}
        keyExtractor={(child) => child.id}
        refreshing={
          nodeQuery.isRefetching || childrenQuery.isRefetching || imagesQuery.isRefetching
        }
        renderItem={({ item }) => (
          <View className="px-7">
            <NodeCard
              node={item}
              onLongPress={() => openNodeActions(item)}
              onPress={() => router.push(`/nodes/${item.id}`)}
            />
          </View>
        )}
        onRefresh={() =>
          void Promise.all([
            nodeQuery.refetch(),
            pathQuery.refetch(),
            imagesQuery.refetch(),
            childrenQuery.refetch(),
          ])
        }
        ListHeaderComponent={
          <View className="gap-4">
            <View className="h-[340px] w-full items-center justify-center bg-brand-soft">
              {heroImage ? (
                <AppImage
                  accessibilityLabel={`Foto de ${node.title}`}
                  cachePolicy="memory-disk"
                  className="h-full w-full"
                  contentFit="cover"
                  recyclingKey={heroImage.id}
                  source={heroImage.url}
                  transition={200}
                />
              ) : (
                <View className="items-center gap-3">
                  <View className="h-16 w-16 -rotate-6 items-center justify-center rounded-tile bg-white">
                    <AppIcon
                      color={colors.brandStrong}
                      name={nodeIconFor(node.title, node.metadata, node.childrenCount)}
                      size={32}
                    />
                  </View>
                  <Text className="font-jakarta text-[13px] text-muted">
                    Nenhuma foto registrada
                  </Text>
                </View>
              )}

              <Pressable
                accessibilityLabel="Voltar"
                accessibilityRole="button"
                className="absolute left-6 h-10 w-10 items-center justify-center rounded-full bg-white active:opacity-70"
                style={{ top: insets.top + 12, boxShadow: shadows.card }}
                onPress={() => router.back()}>
                <AppIcon color={colors.ink} name="back" size={16} />
              </Pressable>

              {heroImage && (
                // Rótulo explícito: sem ele o ícone de lixeira era confundido com
                // o "Excluir" do item, que fica no rodapé da tela.
                <Pressable
                  accessibilityLabel="Excluir foto"
                  accessibilityRole="button"
                  className="absolute right-6 h-10 flex-row items-center gap-1.5 rounded-full bg-white px-3.5 active:opacity-70"
                  disabled={deleteImageMutation.isPending}
                  style={{ top: insets.top + 12, boxShadow: shadows.card }}
                  onPress={() => confirmDeleteImage(heroImage.id)}>
                  <AppIcon color={colors.danger} name="delete" size={16} />
                  <Text className="font-jakarta-bold text-xs text-danger">Excluir foto</Text>
                </Pressable>
              )}
            </View>

            <View className="gap-4.5 px-7 pt-3">
              <NodeBreadcrumb includeCurrent={false} path={path} />

              <View className="gap-2.5">
                <Text className="font-jakarta text-xs text-subtle">
                  registrado em {formatDate(node.createdAt)}
                </Text>
                <Text className="font-jakarta-extrabold text-[28px] leading-9 text-ink">
                  {node.title}
                </Text>
              </View>

              <View className="gap-1.5">
                <Text className="font-jakarta-bold text-[13px] text-label">Descrição do local</Text>
                <Text className="font-jakarta text-[15px] leading-6 text-ink-soft">
                  {node.description || 'Nenhuma descrição foi adicionada.'}
                </Text>
              </View>

              <View className="flex-row items-center gap-3 rounded-input bg-canvas px-4 py-3.5">
                <AppIcon color={colors.brand} name="clock" size={18} />
                <Text className="min-w-0 flex-1 font-jakarta text-[13px] text-label">
                  Última confirmação:{' '}
                  <Text className="font-jakarta-bold text-ink">
                    {formatRelativeDate(node.updatedAt)}
                  </Text>
                </Text>
              </View>

              <View className="flex-row gap-3">
                <Button
                  className="flex-1"
                  label="Editar"
                  onPress={() => router.push(`/nodes/${nodeId}/edit`)}
                />
                <Button
                  className="flex-1"
                  label="Excluir item"
                  pending={trashMutation.isPending}
                  variant="danger"
                  onPress={confirmTrash}
                />
              </View>

              <Button
                icon="move"
                label="Mover para outro local"
                size="md"
                variant="secondary"
                onPress={() => router.push(`/nodes/${nodeId}/move`)}
              />

              <View className="flex-row items-center justify-between pt-1">
                <View>
                  <Text className="font-jakarta-extrabold text-xl text-ink">Guardado aqui</Text>
                  <Text className="mt-0.5 font-jakarta text-[13px] text-muted">
                    {node.childrenCount === 1 ? '1 item' : `${node.childrenCount} itens`}
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel="Adicionar item aqui"
                  accessibilityRole="button"
                  className="h-12 w-12 items-center justify-center rounded-full bg-brand active:opacity-75"
                  style={{ boxShadow: shadows.brand }}
                  onPress={openCreateChild}>
                  <AppIcon color={colors.surface} name="add" size={22} strokeWidth={2.4} />
                </Pressable>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            actionLabel="Adicionar item"
            description="Qualquer item pode guardar outros. Adicione o primeiro aqui dentro."
            icon="folder"
            title="Nada guardado aqui"
            onAction={openCreateChild}
          />
        }
      />

      {nodeActionsSheet}
    </Screen>
  );
}
