import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import * as v from 'valibot';

import { useUpdateUserMutation } from '@/features/auth/hooks/use-update-user-mutation';
import { updateUserSchema } from '@/features/auth/schemas/auth.schema';
import { FormError, useAppForm } from '@/shared/components/form';

export function ProfileNameForm() {
  const { t } = useTranslation(['auth', 'common']);
  const updateUser = useUpdateUserMutation();
  const form = useAppForm({
    defaultValues: { name: '' },
    validators: { onSubmit: updateUserSchema },
    onSubmit: ({ value }) => {
      updateUser.mutate(v.parse(updateUserSchema, value));
    },
  });

  return (
    <View className="flex-1 gap-2.5 pt-8">
      <Text className="font-sans text-footnote text-muted-foreground">
        {t('auth:onboarding.namePlaceholder')}
      </Text>
      <form.AppField name="name">
        {(field) => (
          <field.TextField
            accessibilityLabel={t('auth:onboarding.namePlaceholder')}
            autoCapitalize="words"
            autoComplete="given-name"
            autoFocus
            hint={t('auth:onboarding.hint')}
            placeholder={t('auth:onboarding.namePlaceholder')}
            returnKeyType="done"
            textContentType="givenName"
            onSubmitEditing={() => void form.handleSubmit()}
          />
        )}
      </form.AppField>
      <FormError message={updateUser.error?.message} />
      <View className="min-h-6 flex-1" />
      <form.AppForm>
        <form.SubmitButton label={t('common:next')} pending={updateUser.isPending} />
      </form.AppForm>
    </View>
  );
}
