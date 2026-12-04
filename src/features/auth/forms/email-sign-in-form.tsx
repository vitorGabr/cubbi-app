import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import * as v from 'valibot';

import { useRequestEmailSignInMutation } from '@/features/auth/hooks/use-email-sign-in-mutations';
import { emailSignInSchema } from '@/features/auth/schemas/auth.schema';
import { markSignInStarted } from '@/shared/analytics/analytics';
import { FormError, useAppForm } from '@/shared/components/form';

type EmailSignInFormProps = {
  disabled?: boolean;
  onSent: (email: string) => void;
};

export function EmailSignInForm({ disabled = false, onSent }: EmailSignInFormProps) {
  const { t } = useTranslation(['auth']);
  const request = useRequestEmailSignInMutation();
  const form = useAppForm({
    defaultValues: { email: '' },
    validators: { onSubmit: emailSignInSchema },
    onSubmit: ({ value }) => {
      const input = v.parse(emailSignInSchema, value);
      markSignInStarted('email');
      request.mutate(input, { onSuccess: () => onSent(input.email) });
    },
  });

  return (
    <View className="gap-3">
      <form.AppField name="email">
        {(field) => (
          <field.TextField
            accessibilityLabel={t('auth:signIn.emailPlaceholder')}
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            disabled={disabled}
            icon="email"
            keyboardType="email-address"
            placeholder={t('auth:signIn.emailPlaceholder')}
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
          label={t('auth:signIn.continueWithEmail')}
        />
      </form.AppForm>
    </View>
  );
}
