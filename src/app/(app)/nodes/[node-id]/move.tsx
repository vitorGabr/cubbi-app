import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Text, View } from 'react-native';

import { NodeCard } from '@/features/nodes/components/node-card';
import { useMoveNodeMutation } from '@/features/nodes/hooks/use-move-node-mutation';
import {
  useNodeChildrenQuery,
  useNodePathQuery,
  useNodeQuery,
} from '@/features/nodes/hooks/use-node-query';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { colors } from '@/shared/design/theme';
import { getApiErrorMessage } from '@/shared/services/api-error';

export default function MoveNodeScreen() {
  const params = useLocalSearchParams<{ 'node-id': string }>();
  const nodeId = params['node-id'];
  const nodeQuery = useNodeQuery(nodeId);
  const pathQuery = useNodePathQuery(nodeId);
  // O inventário do node é a raiz do caminho: é por ele que a navegação começa.
  const inventory = pathQuery.data?.[0];
  const [browseNodeId, setBrowseNodeId] = useState<string>();
  const destinationId = browseNodeId ?? inventory?.id ?? '';
  const destinationsQuery = useNodeChildrenQuery(destinationId);
  const destinationPathQuery = useNodePathQuery(destinationId);
  const currentParentId = nodeQuery.data?.parentId ?? null;
  const moveMutation = useMoveNodeMutation(nodeId, currentParentId);

  if (nodeQuery.isLoading || pathQuery.isLoading || destinationsQuery.isLoading) {
    return (
      <Screen>
        <LoadingState label="Carregando locais..." />
      </Screen>
    );
  }

  const error = nodeQuery.error ?? pathQuery.error ?? destinationsQuery.error;

  if (error || !nodeQuery.data || !inventory) {
    return (
      <Screen>
        <ErrorState
          error={error}
          onRetry={() =>
            void Promise.all([
              nodeQuery.refetch(),
              pathQuery.refetch(),
              destinationsQuery.refetch(),
            ])
          }
        />
      </Screen>
    );
  }

  // Sem `isContainer`, qualquer node serve de destino — menos o próprio node,
  // que não pode ser guardado dentro de si mesmo.
  const destinations = (destinationsQuery.data ?? []).filter(
    (candidate) => candidate.id !== nodeId,
  );
  const destinationPath = destinationPathQuery.data ?? [];
  const destinationTitle = destinationPath.at(-1)?.title ?? inventory.title;
  const isCurrentParent = destinationId === currentParentId;

  function goUp(): void {
    if (!browseNodeId) {
      router.back();
      return;
    }

    // O penúltimo item do caminho é o pai do destino aberto; na raiz volta ao
    // inventário, representado por `undefined`.
    const parent = destinationPath.at(-2);
    setBrowseNodeId(parent && parent.id !== inventory?.id ? parent.id : undefined);
  }

  async function moveHere(): Promise<void> {
    try {
      await moveMutation.mutateAsync({ parentId: destinationId });
      router.back();
    } catch (moveError) {
      Alert.alert('Não foi possível mover', getApiErrorMessage(moveError));
    }
  }

  return (
    <Screen contentClassName="px-0">
      <FlatList
        data={destinations}
        keyExtractor={(destination) => destination.id}
        contentContainerClassName="grow gap-3 px-6 pb-8"
        renderItem={({ item }) => <NodeCard node={item} onPress={() => setBrowseNodeId(item.id)} />}
        ListHeaderComponent={
          <View className="gap-4 pb-2">
            <ScreenHeader title="Mover para..." onBack={goUp} />
            <View className="rounded-xl border border-border-soft bg-white p-5">
              <Text className="font-sans-bold text-[13px] text-muted-foreground">
                Destino atual
              </Text>
              <View className="mt-3 flex-row items-center gap-3.5">
                <View className="h-12 w-12 -rotate-4 items-center justify-center rounded-sm bg-accent">
                  <AppIcon
                    color={colors.accentForeground}
                    name={browseNodeId ? 'folder' : 'home'}
                    size={24}
                  />
                </View>
                <Text
                  className="min-w-0 flex-1 font-sans-bold text-[17px] text-foreground"
                  numberOfLines={1}>
                  {destinationTitle}
                </Text>
              </View>
              <Button
                className="mt-4"
                disabled={isCurrentParent}
                label={isCurrentParent ? 'Este já é o local atual' : 'Mover para aqui'}
                pending={moveMutation.isPending}
                size="md"
                onPress={() => void moveHere()}
              />
            </View>
            <Text className="font-sans-bold text-[13px] text-muted-foreground">
              Abrir outro local
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View className="items-center gap-3 py-10">
            <View className="h-14 w-14 -rotate-4 items-center justify-center rounded-sm bg-muted">
              <AppIcon color={colors.mutedForeground3} name="folder" size={26} />
            </View>
            <Text className="text-center font-sans text-[13px] text-muted-foreground-2">
              Não há outros itens dentro deste local.
            </Text>
          </View>
        }
      />
    </Screen>
  );
}
