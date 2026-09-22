import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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

export function EnvironmentQuickCreate({ onCreated, onCancel }: EnvironmentQuickCreateProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const createMutation = useCreateNodeMutation();
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string>();
  const serverError = createMutation.error ? getApiErrorMessage(createMutation.error) : undefined;

  function create(): void {
    const title = name.trim();
    if (!title) {
      setNameError(t('nodes:environments.form.nameRequired'));
      return;
    }
    setNameError(undefined);
    createMutation.mutate(
      { title, parentId: null, metadata: { icon: DEFAULT_ENVIRONMENT_ICON } },
      { onSuccess: onCreated },
    );
  }

  return (
    <View className="gap-3 rounded-lg border-[1.5px] border-dashed border-primary p-3">
      <Input
        autoFocus
        errorMessage={nameError ?? serverError}
        icon="folder"
        label={t('nodes:environments.quickCreate.nameLabel')}
        placeholder={t('nodes:environments.quickCreate.namePlaceholder')}
        returnKeyType="done"
        value={name}
        onChangeText={setName}
        onSubmitEditing={create}
      />
      <View className="flex-row gap-2">
        <Button
          className="flex-1"
          label={t('common:cancel')}
          size="md"
          variant="secondary"
          onPress={onCancel}
        />
        <Button
          className="flex-1"
          label={t('nodes:environments.quickCreate.create')}
          pending={createMutation.isPending}
          size="md"
          onPress={create}
        />
      </View>
    </View>
  );
}
