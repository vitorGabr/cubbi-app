import { View } from 'react-native';
import * as v from 'valibot';

import { useUpdateUserMutation } from '@/features/auth/hooks/use-update-user-mutation';
import { updateUserSchema } from '@/features/auth/schemas/auth.schema';
import { FormError, useAppForm } from '@/shared/components/form';

export function ProfileNameForm() {
  const updateUser = useUpdateUserMutation();
  const form = useAppForm({
    defaultValues: { name: '' },
    validators: { onSubmit: updateUserSchema },
    onSubmit: ({ value }) => {
      updateUser.mutate(v.parse(updateUserSchema, value));
    },
  });

  return (
    <View className="flex-1 pt-8">
      <form.AppField name="name">
        {(field) => (
          <field.TextField
            accessibilityLabel="Seu nome"
            autoCapitalize="words"
            autoComplete="given-name"
            autoFocus
            icon="person"
            placeholder="Seu nome"
            returnKeyType="done"
            textContentType="givenName"
            onSubmitEditing={() => void form.handleSubmit()}
          />
        )}
      </form.AppField>
      <FormError message={updateUser.error?.message} />
      <View className="min-h-6 flex-1" />
      <form.AppForm>
        <View className="pb-5.5">
          <form.SubmitButton label="Continuar" pending={updateUser.isPending} />
        </View>
      </form.AppForm>
    </View>
  );
}
