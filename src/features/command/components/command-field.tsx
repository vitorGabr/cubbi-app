import type { PropsWithChildren, Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, TextInput, type TextInputInstance, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { IconButton } from '@/shared/components/ui/icon-button';
import { cn } from '@/shared/lib/cn';

const COMMAND_MAX_LENGTH = 200;

type CommandFrameProps = PropsWithChildren<{
  onAdd: () => void;
}>;

function CommandFrame({ onAdd, children }: CommandFrameProps) {
  const { t } = useTranslation('command');

  return (
    <View className="h-14 flex-row items-center gap-0.5 rounded-full border border-border bg-input px-1.5">
      <IconButton accessibilityLabel={t('field.add')} icon="add" variant="ghost" onPress={onAdd} />
      {children}
    </View>
  );
}

function VoiceButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation('command');

  return (
    <IconButton
      accessibilityLabel={t('field.voice')}
      icon="mic"
      variant="ghost"
      onPress={onPress}
    />
  );
}

type CommandLauncherProps = {
  onAdd: () => void;
  onSearch: () => void;
  onVoice: () => void;
};

export function CommandLauncher({ onAdd, onSearch, onVoice }: CommandLauncherProps) {
  const { t } = useTranslation('command');

  return (
    <CommandFrame onAdd={onAdd}>
      <Pressable
        accessibilityLabel={t('field.placeholder')}
        accessibilityRole="search"
        className="h-11 min-w-0 flex-1 justify-center active:opacity-60"
        onPress={onSearch}>
        <Text className="font-sans text-base text-muted-foreground" numberOfLines={1}>
          {t('field.placeholder')}
        </Text>
      </Pressable>
      <VoiceButton onPress={onVoice} />
    </CommandFrame>
  );
}

type CommandInputProps = {
  ref?: Ref<TextInputInstance>;
  value: string;
  placeholder?: string;
  submitLabel?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  maxLength?: number;
  onChangeText: (value: string) => void;
  onSubmit: () => void;
  onAdd: () => void;
  onVoice: () => void;
};

export function CommandInput({
  ref,
  value,
  placeholder,
  submitLabel,
  disabled = false,
  autoFocus = false,
  maxLength = COMMAND_MAX_LENGTH,
  onChangeText,
  onSubmit,
  onAdd,
  onVoice,
}: CommandInputProps) {
  const { t } = useTranslation('command');
  const hasText = value.trim().length > 0;
  const label = placeholder ?? t('field.placeholder');

  return (
    <CommandFrame onAdd={onAdd}>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="sentences"
        autoFocus={autoFocus}
        className="h-11 min-w-0 flex-1 py-0 font-sans text-base text-foreground"
        maxLength={maxLength}
        placeholder={label}
        placeholderTextColorClassName="accent-muted-foreground"
        ref={ref}
        returnKeyType="send"
        submitBehavior="blurAndSubmit"
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={() => {
          if (hasText && !disabled) onSubmit();
        }}
      />
      {hasText ? (
        <Pressable
          accessibilityLabel={submitLabel ?? t('field.ask')}
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          className={cn(
            'mr-0.5 size-10 items-center justify-center rounded-full bg-primary active:opacity-85',
            disabled && 'opacity-40',
          )}
          disabled={disabled}
          hitSlop={4}
          onPress={onSubmit}>
          <AppIcon
            colorClassName="accent-primary-foreground"
            name="arrow-up"
            size={20}
            strokeWidth={2.2}
          />
        </Pressable>
      ) : (
        <VoiceButton onPress={onVoice} />
      )}
    </CommandFrame>
  );
}
