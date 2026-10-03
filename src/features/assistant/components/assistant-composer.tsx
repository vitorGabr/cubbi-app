import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import { ASSISTANT_MESSAGE_MAX_LENGTH } from '@/features/assistant/services/assistant-conversation';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { GlassSurface } from '@/shared/components/ui/glass-surface';
import { cn } from '@/shared/lib/cn';

type AssistantComposerProps = {
  value: string;
  disabled: boolean;
  onChangeText: (value: string) => void;
  onSubmit: () => void;
};

export function AssistantComposer({
  value,
  disabled,
  onChangeText,
  onSubmit,
}: AssistantComposerProps) {
  const { t } = useTranslation(['assistant']);
  const [focused, setFocused] = useState(false);
  const placeholderColor = useCSSVariable('--color-muted-foreground-3') as string;
  const canSend = !disabled && value.trim().length > 0;

  return (
    <View className="mx-3">
      <GlassSurface highlighted={focused || value.length > 0} variant="field">
        <TextInput
          multiline
          accessibilityLabel={t('assistant:placeholder')}
          className="max-h-28 min-h-6 px-2 py-0 font-sans-medium text-body text-foreground"
          maxLength={ASSISTANT_MESSAGE_MAX_LENGTH}
          placeholder={t('assistant:placeholder')}
          placeholderTextColor={placeholderColor}
          returnKeyType="send"
          submitBehavior="submit"
          value={value}
          onBlur={() => setFocused(false)}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onSubmitEditing={onSubmit}
        />
        <View className="flex-row items-center gap-2.5">
          <View className="min-w-0 flex-1 flex-row items-baseline gap-1.25 pl-2">
            <Text className="font-sans-extrabold text-subhead tracking-snug text-foreground">
              cubbi
            </Text>
            <Text className="font-sans-bold text-subhead text-primary">{t('assistant:name')}</Text>
          </View>
          <Pressable
            accessibilityLabel={t('assistant:send')}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSend }}
            className={cn(
              'size-11.5 items-center justify-center rounded-full bg-primary active:bg-primary-strong',
              !canSend && 'opacity-35',
            )}
            disabled={!canSend}
            hitSlop={4}
            onPress={onSubmit}>
            <AppIcon
              colorClassName="accent-primary-foreground"
              name="arrow-up"
              size={20}
              strokeWidth={2.4}
            />
          </Pressable>
        </View>
      </GlassSurface>
    </View>
  );
}
