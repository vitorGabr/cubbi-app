import { View } from 'react-native';
import * as v from 'valibot';

import { useRequestEmailSignInMutation } from '@/features/auth/hooks/use-email-sign-in-mutations';
import { emailSignInSchema } from '@/features/auth/schemas/auth.schema';
import { FormError, useAppForm } from '@/shared/components/form';

type EmailSignInFormProps = {
  disabled?: boolean;
  onSent: (email: string) => void;
};

export function EmailSignInForm({ disabled = false, onSent }: EmailSignInFormProps) {
  const request = useRequestEmailSignInMutation();
  const form = useAppForm({
    defaultValues: { email: '' },
    validators: { onSubmit: emailSignInSchema },
    onSubmit: ({ value }) => {
      const input = v.parse(emailSignInSchema, value);
      request.mutate(input, { onSuccess: () => onSent(input.email) });
    },
  });

  return (
    <View className="gap-3">
      <form.AppField name="email">
        {(field) => (
          <field.TextField
            accessibilityLabel="Seu e-mail"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            disabled={disabled}
            icon="email"
            keyboardType="email-address"
            placeholder="Seu e-mail"
            returnKeyType="send"
            onSubmitEditing={() => void form.handleSubmit()}
          />
        )}
      </form.AppField>
      <FormError message={request.error?.message} />
      <form.AppForm>
        <form.SubmitButton
          disabled={disabled}
          pending={request.isPending}
          label="Continuar com e-mail"
        />
      </form.AppForm>
    </View>
  );
}
