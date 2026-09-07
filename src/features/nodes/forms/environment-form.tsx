import { useState } from 'react';
import { View } from 'react-native';

import { EnvironmentIconPicker } from '@/features/nodes/components/environment-icon-picker';
import { useCreateNodeMutation } from '@/features/nodes/hooks/use-create-node-mutation';
import { useUpdateNodeMutation } from '@/features/nodes/hooks/use-update-node-mutation';
import { environmentFormSchema } from '@/features/nodes/schemas/node.schema';
import { environmentIconOf } from '@/features/nodes/services/environment';
import type { Node } from '@/features/nodes/types/node.types';
import { FormError, useAppForm } from '@/shared/components/form';
import { DEFAULT_ENVIRONMENT_ICON, type EnvironmentIconName } from '@/shared/components/ui/icon-3d';
import { firstFormError } from '@/shared/lib/form-errors';
import { getApiErrorMessage } from '@/shared/services/api-error';

type EnvironmentFormProps = {
  /** Presente na edição; ausente na criação (o node nasce no topo da árvore). */
  node?: Node;
  onSuccess: (node: Node) => void;
};

export function EnvironmentForm({ node, onSuccess }: EnvironmentFormProps) {
  const [serverError, setServerError] = useState<string>();
  const createMutation = useCreateNodeMutation();
  const updateMutation = useUpdateNodeMutation(node?.id ?? '');
  const form = useAppForm({
    defaultValues: {
      title: node?.title ?? '',
      icon: (node ? environmentIconOf(node) : DEFAULT_ENVIRONMENT_ICON) as EnvironmentIconName,
    },
    validators: { onSubmit: environmentFormSchema },
    onSubmit: async ({ value }) => {
      setServerError(undefined);
      const input = {
        title: value.title.trim(),
        // Preserva outras chaves livres de metadata que a v1 possa ter gravado.
        metadata: { ...node?.metadata, icon: value.icon },
      };

      try {
        const saved = node
          ? await updateMutation.mutateAsync(input)
          : await createMutation.mutateAsync({ ...input, parentId: null });
        onSuccess(saved);
      } catch (error) {
        setServerError(getApiErrorMessage(error));
      }
    },
  });

  return (
    <View className="gap-5">
      <form.AppField name="title">
        {(field) => (
          <field.TextField
            autoFocus={!node}
            icon="folder"
            label="Nome do ambiente"
            maxLength={200}
            placeholder="Ex.: Quarto, Cozinha, Garagem"
            returnKeyType="done"
          />
        )}
      </form.AppField>

      <form.Field name="icon">
        {(field) => (
          <EnvironmentIconPicker
            errorMessage={firstFormError(field.state.meta.errors)}
            value={field.state.value}
            onChange={field.handleChange}
          />
        )}
      </form.Field>

      <FormError message={serverError} />

      <form.AppForm>
        <form.SubmitButton label={node ? 'Salvar alterações' : 'Criar ambiente'} />
      </form.AppForm>
    </View>
  );
}
