import { router } from 'expo-router';
import { FlatList, Text, View } from 'react-native';

import { InventoryCard } from '@/features/inventories/components/inventory-card';
import { useInventoriesQuery } from '@/features/inventories/hooks/use-inventories-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function InventoriesScreen() {
  const inventoriesQuery = useInventoriesQuery();
  const pullToRefresh = usePullToRefresh(() => inventoriesQuery.refetch());

  if (inventoriesQuery.isLoading) {
    return (
      <Screen>
        <ScreenHeader title="Meus inventários" />
        <LoadingState label="Carregando seus inventários..." />
      </Screen>
    );
  }

  if (inventoriesQuery.isError) {
    return (
      <Screen>
        <ScreenHeader title="Meus inventários" />
        <ErrorState
          error={inventoriesQuery.error}
          onRetry={() => void inventoriesQuery.refetch()}
        />
      </Screen>
    );
  }

  const inventories = inventoriesQuery.data ?? [];

  return (
    <Screen contentClassName="px-0">
      <View className="px-6">
        <ScreenHeader title="Meus inventários" />
      </View>
      <FlatList
        data={inventories}
        keyExtractor={(inventory) => inventory.id}
        contentContainerClassName="grow gap-3 px-6 pb-8"
        refreshing={pullToRefresh.refreshing}
        onRefresh={pullToRefresh.onRefresh}
        renderItem={({ item }) => (
          <InventoryCard inventory={item} onPress={() => router.push(`/inventories/${item.id}`)} />
        )}
        ListHeaderComponent={
          <View className="gap-4 pb-3 pt-2">
            <Text className="font-sans text-[13px] leading-5 text-muted-foreground-2">
              Cada inventário pode representar uma casa, apartamento ou espaço que você organiza.
            </Text>
            {inventories.length > 0 && (
              <Button
                icon="add"
                label="Novo inventário"
                onPress={() => router.push('/inventories/create')}
              />
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            description="Crie seu primeiro inventário para começar a registrar itens e pastas."
            actionLabel="Criar inventário"
            onAction={() => router.push('/inventories/create')}
            title="Sua casa começa aqui"
          />
        }
      />
    </Screen>
  );
}
