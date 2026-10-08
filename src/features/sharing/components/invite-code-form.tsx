import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { inviteCodeFromInput } from '@/features/sharing/services/invite-link';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';

type InviteCodeFormProps = {
  onSubmit: (code: string) => void;
};

export function InviteCodeForm({ onSubmit }: InviteCodeFormProps) {
  const { t } = useTranslation('invites');
  const [value, setValue] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const code = inviteCodeFromInput(value);
  const invalid = submitted && value.trim().length > 0 && code === undefined;

  function submit(): void {
    setSubmitted(true);
    if (code) {
      onSubmit(code);
    }
  }

  return (
    <View className="gap-4">
      <Input
        autoCapitalize="characters"
        autoCorrect={false}
        autoFocus
        errorMessage={invalid ? t('code.invalid') : undefined}
        icon="hash"
        label={t('code.label')}
        placeholder={t('code.placeholder')}
        returnKeyType="go"
        value={value}
        onChangeText={(text) => {
          setSubmitted(false);
          setValue(text);
        }}
        onSubmitEditing={submit}
      />
      <Button disabled={value.trim().length === 0} label={t('code.continue')} onPress={submit} />
    </View>
  );
}
