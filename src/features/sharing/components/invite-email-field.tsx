import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';

type InviteEmailFieldProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onUseLink: () => void;
};

export function InviteEmailField({ value, onChange, onSubmit, onUseLink }: InviteEmailFieldProps) {
  const { t } = useTranslation('invites');

  return (
    <View className="gap-1">
      <Input
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        autoFocus
        icon="email"
        keyboardType="email-address"
        label={t('invite.email.label')}
        placeholder={t('invite.email.placeholder')}
        returnKeyType="send"
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
      />
      <Button label={t('invite.email.useLink')} variant="link" onPress={onUseLink} />
    </View>
  );
}
