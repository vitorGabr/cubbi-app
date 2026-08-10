import { router } from 'expo-router';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { InventoryBreadcrumb } from '@/features/inventory-entries/components/inventory-breadcrumb';
import { InventoryEntryCard } from '@/features/inventory-entries/components/inventory-entry-card';
import { InventoryEntryDetailsSkeleton } from '@/features/inventory-entries/components/inventory-entry-details-skeleton';
import {
  inventoryEntryKindIcons,
  inventoryEntryKindLabels,
} from '@/features/inventory-entries/components/inventory-entry-kind';
import { useDeleteInventoryEntryMutation } from '@/features/inventory-entries/hooks/use-delete-inventory-entry-mutation';
import { useDeleteEntryImageMutation } from '@/features/inventory-entries/hooks/use-entry-image-mutations';
import { useInventoryEntriesQuery } from '@/features/inventory-entries/hooks/use-inventory-entries-query';
import {
  useEntryImagesQuery,
  useInventoryEntryPathQuery,
  useInventoryEntryQuery,
} from '@/features/inventory-entries/hooks/use-inventory-entry-query';
import { useInventoryQuery } from '@/features/inventories/hooks/use-inventory-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { colors, shadows } from '@/shared/design/theme';
import { formatDate, formatRelativeDate } from '@/shared/lib/date';
import { getApiErrorMessage } from '@/shared/services/api-error';

type InventoryEntryDetailsViewProps = {
  inventoryId: string;
  entryId: string;
};

export function InventoryEntryDetailsView({
  inventoryId,
  entryId,
}: InventoryEntryDetailsViewProps) {
  const insets = useSafeAreaInsets();
  const inventoryQuery = useInventoryQuery(inventoryId);
  const entryQuery = useInventoryEntryQuery(inventoryId, entryId);
  const pathQuery = useInventoryEntryPathQuery(inventoryId, entryId);
  const imagesQuery = useEntryImagesQuery(inventoryId, entryId);
  const childrenQuery = useInventoryEntriesQuery(inventoryId, entryId);
  const parentId = entryQuery.data?.parentId ?? null;
  const deleteMutation = useDeleteInventoryEntryMutation(inventoryId, entryId, parentId);
  const deleteImageMutation = useDeleteEntryImageMutation(inventoryId, entryId);

  if (inventoryQuery.isLoading || entryQuery.isLoading) {
    return (
      <Screen className="bg-white" contentClassName="px-0" edges={['left', 'right']}>
        <InventoryEntryDetailsSkeleton />
      </Screen>
    );
  }

  const error = inventoryQuery.error ?? entryQuery.error;

  if (error || !inventoryQuery.data || !entryQuery.data) {
    return (
      <Screen>
        <ErrorState
          error={error}
          onRetry={() => void Promise.all([inventoryQuery.refetch(), entryQuery.refetch()])}
        />
      </Screen>
    );
  }

  const inventory = inventoryQuery.data;
  const entry = entryQuery.data;
  const images = imagesQuery.data ?? [];
  const heroImage = images[0];
  const children = childrenQuery.data ?? [];

  function confirmDelete(): void {
    Alert.alert('Excluir este item?', 'Esta ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          void deleteMutation
            .mutateAsync()
            .then(() => {
              router.replace(
                entry.parentId
                  ? `/inventories/${inventoryId}/entries/${entry.parentId}`
                  : `/inventories/${inventoryId}`,
              );
            })
            .catch((deleteError: unknown) =>
              Alert.alert('Não foi possível excluir', getApiErrorMessage(deleteError)),
            );
        },
      },
    ]);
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
        data={entry.isContainer ? children : []}
        keyExtractor={(child) => child.id}
        refreshing={
          entryQuery.isRefetching || childrenQuery.isRefetching || imagesQuery.isRefetching
        }
        renderItem={({ item }) => (
          <View className="px-7">
            <InventoryEntryCard
              entry={item}
              onPress={() => router.push(`/inventories/${inventoryId}/entries/${item.id}`)}
            />
          </View>
        )}
        onRefresh={() =>
          void Promise.all([
            entryQuery.refetch(),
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
                  accessibilityLabel={`Foto de ${entry.title}`}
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
                      name={inventoryEntryKindIcons[entry.kind]}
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
              <InventoryBreadcrumb
                includeCurrent={false}
                inventoryId={inventoryId}
                inventoryName={inventory.name}
                path={pathQuery.data}
              />

              <View className="gap-2.5">
                <View className="flex-row items-center gap-2.5">
                  <View className="rounded-icon bg-brand-soft px-3 py-1.5">
                    <Text className="font-jakarta-bold text-xs text-brand-strong">
                      {inventoryEntryKindLabels[entry.kind]}
                    </Text>
                  </View>
                  <Text className="font-jakarta text-xs text-subtle">
                    registrado em {formatDate(entry.createdAt)}
                  </Text>
                </View>
                <Text className="font-jakarta-extrabold text-[28px] leading-9 text-ink">
                  {entry.title}
                </Text>
              </View>

              <View className="gap-1.5">
                <Text className="font-jakarta-bold text-[13px] text-label">Descrição do local</Text>
                <Text className="font-jakarta text-[15px] leading-6 text-ink-soft">
                  {entry.description || 'Nenhuma descrição foi adicionada.'}
                </Text>
              </View>

              <View className="flex-row items-center gap-3 rounded-input bg-canvas px-4 py-3.5">
                <AppIcon color={colors.brand} name="clock" size={18} />
                <Text className="min-w-0 flex-1 font-jakarta text-[13px] text-label">
                  Última confirmação:{' '}
                  <Text className="font-jakarta-bold text-ink">
                    {formatRelativeDate(entry.updatedAt)}
                  </Text>
                </Text>
              </View>

              <View className="flex-row gap-3">
                <Button
                  className="flex-1"
                  label="Editar"
                  onPress={() => router.push(`/inventories/${inventoryId}/entries/${entryId}/edit`)}
                />
                <Button
                  className="flex-1"
                  label="Excluir item"
                  pending={deleteMutation.isPending}
                  variant="danger"
                  onPress={confirmDelete}
                />
              </View>

              <Button
                icon="move"
                label="Mover para outro local"
                size="md"
                variant="secondary"
                onPress={() => router.push(`/inventories/${inventoryId}/entries/${entryId}/move`)}
              />

              {entry.isContainer && (
                <View className="flex-row items-center justify-between pt-1">
                  <View>
                    <Text className="font-jakarta-extrabold text-xl text-ink">Guardado aqui</Text>
                    <Text className="mt-0.5 font-jakarta text-[13px] text-muted">
                      {entry.childrenCount === 1 ? '1 item' : `${entry.childrenCount} itens`}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityLabel="Adicionar item aqui"
                    accessibilityRole="button"
                    className="h-12 w-12 items-center justify-center rounded-full bg-brand active:opacity-75"
                    style={{ boxShadow: shadows.brand }}
                    onPress={() =>
                      router.push({
                        pathname: '/inventories/[inventory-id]/entries/create',
                        params: { 'inventory-id': inventoryId, parentId: entryId },
                      })
                    }>
                    <AppIcon color={colors.surface} name="add" size={22} strokeWidth={2.4} />
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          entry.isContainer ? (
            <EmptyState
              actionLabel="Adicionar item"
              description="Adicione o primeiro item dentro deste local."
              icon="folder"
              title="Nada guardado aqui"
              onAction={() =>
                router.push({
                  pathname: '/inventories/[inventory-id]/entries/create',
                  params: { 'inventory-id': inventoryId, parentId: entryId },
                })
              }
            />
          ) : null
        }
      />
    </Screen>
  );
}
