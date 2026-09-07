import { useState } from 'react';
import { View } from 'react-native';

import { useChangePasswordMutation } from '@/features/auth/hooks/use-change-password-mutation';
import { changePasswordSchema } from '@/features/auth/schemas/auth.schema';
import { FormError, useAppForm } from '@/shared/components/form';

type ChangePasswordFormProps = {
  onSuccess: (revokedOtherSessions: boolean) => void;
};

export function ChangePasswordForm({ onSuccess }: ChangePasswordFormProps) {
  const changePasswordMutation = useChangePasswordMutation();
  const [serverError, setServerError] = useState<string>();
  const form = useAppForm({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
      revokeOtherSessions: true,
    },
    validators: { onSubmit: changePasswordSchema },
    onSubmit: async ({ value }) => {
      setServerError(undefined);

      try {
        await changePasswordMutation.mutateAsync({
          currentPassword: value.currentPassword,
          newPassword: value.newPassword,
          revokeOtherSessions: value.revokeOtherSessions,
        });
        onSuccess(value.revokeOtherSessions);
      } catch (error) {
        setServerError(
          error instanceof Error ? error.message : 'Não foi possível alterar sua senha.',
        );
      }
    },
  });

  return (
    <View className="gap-5">
      <form.AppField name="currentPassword">
        {(field) => (
          <field.PasswordField
            autoComplete="current-password"
            autoFocus
            label="Senha atual"
            placeholder="Digite sua senha atual"
          />
        )}
      </form.AppField>

      <form.AppField name="newPassword">
        {(field) => (
          <field.PasswordField
            autoComplete="new-password"
            label="Nova senha"
            placeholder="Pelo menos 6 caracteres"
          />
        )}
      </form.AppField>

      <form.AppField name="confirmPassword">
        {(field) => (
          <field.PasswordField
            autoComplete="new-password"
            label="Confirme a nova senha"
            placeholder="Digite a nova senha novamente"
            returnKeyType="done"
            onSubmitEditing={() => void form.handleSubmit()}
          />
        )}
      </form.AppField>

      <form.AppField name="revokeOtherSessions">
        {(field) => (
          <field.SwitchField
            hint="Mantém somente este dispositivo conectado depois da alteração."
            label="Sair dos outros dispositivos"
          />
        )}
      </form.AppField>

      <FormError message={serverError} />

      <form.AppForm>
        <form.SubmitButton label="Alterar senha" />
      </form.AppForm>
    </View>
  );
}
