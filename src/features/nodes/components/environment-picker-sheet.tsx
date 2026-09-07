import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { CreateEnvironmentRow } from '@/features/nodes/components/create-environment-row';
import { EnvironmentRow } from '@/features/nodes/components/environment-row';
import { useCreateNodeMutation } from '@/features/nodes/hooks/use-create-node-mutation';
import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Button } from '@/shared/components/ui/button';
import { DEFAULT_ENVIRONMENT_ICON } from '@/shared/components/ui/icon-3d';
import { Input } from '@/shared/components/ui/input';
import { Radio } from '@/shared/components/ui/radio';
import { SearchBar } from '@/shared/components/ui/search-bar';
import { Sheet, useSheet } from '@/shared/components/ui/sheet';
import { getApiErrorMessage } from '@/shared/services/api-error';

type EnvironmentPickerSheetProps = {
  visible: boolean;
  selectedId: string;
  onConfirm: (environment: NodeListItem) => void;
  onClose: () => void;
};

const SNAP_POINTS = ['88%'];

/**
 * Sheet "Onde está?": lista de ambientes com busca local, seleção por radio e criação rápida
 * (nome + ícone padrão; o ícone pode ser trocado depois na edição do ambiente).
 */
export function EnvironmentPickerSheet({
  visible,
  selectedId,
  onConfirm,
  onClose,
}: EnvironmentPickerSheetProps) {
  const { ref, present, dismiss } = useSheet();
  const rootsQuery = useRootNodesQuery();
  const createMutation = useCreateNodeMutation();
  const [query, setQuery] = useState('');
  const [pendingId, setPendingId] = useState(selectedId);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [createError, setCreateError] = useState<string>();

  useEffect(() => {
    console.log('[debug] EnvironmentPickerSheet visible =', visible);
    if (visible) {
      present();
    } else {
      dismiss();
    }
  }, [visible, present, dismiss]);

  const environments = rootsQuery.data ?? [];
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const visibleEnvironments = normalizedQuery
    ? environments.filter((node) => node.title.toLocaleLowerCase().includes(normalizedQuery))
    : environments;
  const selected = environments.find((node) => node.id === pendingId);

  async function createEnvironment(): Promise<void> {
    const title = newName.trim();
    if (!title) {
      setCreateError('Informe o nome do ambiente.');
      return;
    }
    setCreateError(undefined);
    try {
      const node = await createMutation.mutateAsync({
        title,
        parentId: null,
        metadata: { icon: DEFAULT_ENVIRONMENT_ICON },
      });
      setPendingId(node.id);
      setCreating(false);
      setNewName('');
    } catch (error) {
      setCreateError(getApiErrorMessage(error));
    }
  }

  return (
    <Sheet
      footer={
        <Button
          disabled={!selected}
          label="Confirmar"
          onPress={() => {
            if (selected) {
              onConfirm(selected);
            }
          }}
        />
      }
      ref={ref}
      scrollable
      snapPoints={SNAP_POINTS}
      title="Onde está?"
      onDismiss={() => {
        setPendingId(selectedId);
        setCreating(false);
        setQuery('');
        onClose();
      }}>
      <View className="gap-3 pb-2">
        <SearchBar
          placeholder="Buscar ambiente"
          size="md"
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
        />

        {rootsQuery.isLoading ? (
          <LoadingState label="Carregando ambientes..." />
        ) : (
          <View className="gap-1">
            {visibleEnvironments.map((node) => (
              <EnvironmentRow
                key={node.id}
                node={node}
                selected={node.id === pendingId}
                trailing={<Radio selected={node.id === pendingId} />}
                onPress={() => setPendingId(node.id)}
              />
            ))}
            {visibleEnvironments.length === 0 && normalizedQuery ? (
              <Text className="px-3 py-4 text-center font-sans text-[14px] text-muted-foreground">
                Nenhum ambiente com “{query.trim()}”.
              </Text>
            ) : null}
          </View>
        )}

        {creating ? (
          <View className="gap-3 rounded-lg border-[1.5px] border-dashed border-primary p-3">
            <Input
              autoFocus
              errorMessage={createError}
              icon="folder"
              label="Nome do novo ambiente"
              placeholder="Ex.: Garagem"
              returnKeyType="done"
              value={newName}
              onChangeText={setNewName}
              onSubmitEditing={() => void createEnvironment()}
            />
            <View className="flex-row gap-2">
              <Button
                className="flex-1"
                label="Cancelar"
                size="md"
                variant="secondary"
                onPress={() => {
                  setCreating(false);
                  setCreateError(undefined);
                }}
              />
              <Button
                className="flex-1"
                label="Criar"
                pending={createMutation.isPending}
                size="md"
                onPress={() => void createEnvironment()}
              />
            </View>
          </View>
        ) : (
          <CreateEnvironmentRow className="mt-1" onPress={() => setCreating(true)} />
        )}
      </View>
    </Sheet>
  );
}
