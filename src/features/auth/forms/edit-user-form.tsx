import { useState } from 'react';
import { Text, View } from 'react-native';

import { useUpdateUserMutation } from '@/features/auth/hooks/use-update-user-mutation';
import { updateUserSchema } from '@/features/auth/schemas/auth.schema';
import { FormError, useAppForm } from '@/shared/components/form';

type EditUserFormProps = {
  currentName: string;
  onSuccess: () => void;
};

export function EditUserForm({ currentName, onSuccess }: EditUserFormProps) {
  const updateMutation = useUpdateUserMutation();
  const [serverError, setServerError] = useState<string>();
  const form = useAppForm({
    defaultValues: { name: currentName },
    validators: { onSubmit: updateUserSchema },
    onSubmit: async ({ value }) => {
      setServerError(undefined);

      try {
        await updateMutation.mutateAsync({ name: value.name.trim() });
        onSuccess();
      } catch (error) {
        setServerError(
          error instanceof Error ? error.message : 'Não foi possível atualizar seu perfil.',
        );
      }
    },
  });

  return (
    <View className="gap-5">
      <Text className="font-sans text-[13px] leading-5 text-muted-foreground-2">
        Altere o nome exibido no aplicativo. A foto e o e-mail permanecem como estão.
      </Text>

      <form.AppField name="name">
        {(field) => (
          <field.TextField
            autoComplete="name"
            autoFocus
            label="Nome"
            placeholder="Como podemos chamar você?"
            returnKeyType="done"
            onSubmitEditing={() => void form.handleSubmit()}
          />
        )}
      </form.AppField>

      <FormError message={serverError} />

      <form.AppForm>
        <form.SubmitButton label="Salvar alterações" />
      </form.AppForm>
    </View>
  );
}
