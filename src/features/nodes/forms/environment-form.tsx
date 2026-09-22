import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import * as v from 'valibot';

import { EnvironmentIconPicker } from '@/features/nodes/components/environment-icon-picker';
import { useCreateNodeMutation } from '@/features/nodes/hooks/use-create-node-mutation';
import { useUpdateNodeMutation } from '@/features/nodes/hooks/use-update-node-mutation';
import { environmentFormSchema } from '@/features/nodes/schemas/node.schema';
import { environmentIconOf } from '@/features/nodes/services/environment';
import type { Node } from '@/features/nodes/types/node.types';
import { FormError, useAppForm } from '@/shared/components/form';
import { DEFAULT_ENVIRONMENT_ICON } from '@/shared/components/ui/icon-3d';
import { firstFormError } from '@/shared/lib/form-errors';
import { getApiErrorMessage } from '@/shared/services/api-error';

type EnvironmentFormProps = {
  node?: Node;
  onSuccess: (node: Node) => void;
};

export function EnvironmentForm({ node, onSuccess }: EnvironmentFormProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const createMutation = useCreateNodeMutation();
  const updateMutation = useUpdateNodeMutation(node?.id ?? '');
  const error = createMutation.error ?? updateMutation.error;
  const form = useAppForm({
    defaultValues: {
      title: node?.title ?? '',
      icon: node ? environmentIconOf(node) : DEFAULT_ENVIRONMENT_ICON,
    },
    validators: { onSubmit: environmentFormSchema },
    onSubmit: async ({ value }) => {
      const data = v.parse(environmentFormSchema, value);
      const input = {
        title: data.title,
        metadata: { ...node?.metadata, icon: data.icon },
      };

      const request = node
        ? updateMutation.mutateAsync(input)
        : createMutation.mutateAsync({ ...input, parentId: null });

      await request.then(onSuccess, () => undefined);
    },
  });

  return (
    <View className="gap-5">
      <form.AppField name="title">
        {(field) => (
          <field.TextField
            autoFocus={!node}
            icon="folder"
            label={t('nodes:environments.form.nameLabel')}
            maxLength={200}
            placeholder={t('nodes:environments.form.namePlaceholder')}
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

      <FormError message={error ? getApiErrorMessage(error) : undefined} />

      <form.AppForm>
        <form.SubmitButton
          label={node ? t('nodes:environments.form.saveChanges') : t('nodes:environments.create')}
        />
      </form.AppForm>
    </View>
  );
}
