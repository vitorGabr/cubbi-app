import { useState } from 'react';
import { View } from 'react-native';

import { useCreateNodeMutation } from '@/features/nodes/hooks/use-create-node-mutation';
import type { Node } from '@/features/nodes/types/node.types';
import { Button } from '@/shared/components/ui/button';
import { DEFAULT_ENVIRONMENT_ICON } from '@/shared/components/ui/icon-3d';
import { Input } from '@/shared/components/ui/input';
import { getApiErrorMessage } from '@/shared/services/api-error';

type EnvironmentQuickCreateProps = {
  onCreated: (node: Node) => void;
  onCancel: () => void;
};

/** Formulário compacto para criar um ambiente sem sair do fluxo atual. */
export function EnvironmentQuickCreate({ onCreated, onCancel }: EnvironmentQuickCreateProps) {
  const createMutation = useCreateNodeMutation();
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();

  async function create(): Promise<void> {
    const title = name.trim();
    if (!title) {
      setError('Informe o nome do ambiente.');
      return;
    }
    setError(undefined);
    try {
      const node = await createMutation.mutateAsync({
        title,
        parentId: null,
        metadata: { icon: DEFAULT_ENVIRONMENT_ICON },
      });
      setName('');
      onCreated(node);
    } catch (cause) {
      setError(getApiErrorMessage(cause));
    }
  }

  return (
    <View className="gap-3 rounded-lg border-[1.5px] border-dashed border-primary p-3">
      <Input
        autoFocus
        errorMessage={error}
        icon="folder"
        label="Nome do novo ambiente"
        placeholder="Ex.: Garagem"
        returnKeyType="done"
        value={name}
        onChangeText={setName}
        onSubmitEditing={() => void create()}
      />
      <View className="flex-row gap-2">
        <Button
          className="flex-1"
          label="Cancelar"
          size="md"
          variant="secondary"
          onPress={() => {
            setError(undefined);
            onCancel();
          }}
        />
        <Button
          className="flex-1"
          label="Criar"
          pending={createMutation.isPending}
          size="md"
          onPress={() => void create()}
        />
      </View>
    </View>
  );
}
