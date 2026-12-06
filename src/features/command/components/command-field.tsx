import type { PropsWithChildren, Ref } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  Text,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
} from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';

const ICON_STROKE = 1.9;

type CommandFieldActions = {
  onAdd: () => void;
  onVoice: () => void;
};

function CommandFieldFrame({ children }: PropsWithChildren) {
  return (
    <View className="min-h-14 flex-row items-end gap-0.5 rounded-3xl border border-border bg-input px-1.5 py-1.25">
      {children}
    </View>
  );
}

function AddButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation('nodes');

  return (
    <Pressable
      accessibilityLabel={t('commandBar.add')}
      accessibilityRole="button"
      className="size-11 items-center justify-center rounded-full active:bg-secondary"
      onPress={onPress}>
      <AppIcon name="add" size={24} strokeWidth={ICON_STROKE} />
    </Pressable>
  );
}

function VoiceButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation('nodes');

  return (
    <Pressable
      accessibilityLabel={t('commandBar.voice')}
      accessibilityRole="button"
      className="size-11 items-center justify-center rounded-full active:bg-secondary"
      onPress={onPress}>
      <AppIcon name="mic" size={22} strokeWidth={ICON_STROKE} />
    </Pressable>
  );
}

type SendButtonProps = {
  label: string;
  disabled: boolean;
  onPress: () => void;
};

function SendButton({ label, disabled, onPress }: SendButtonProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={cn(
        'm-0.5 size-10 items-center justify-center rounded-full bg-primary active:bg-primary-strong',
        disabled && 'opacity-40',
      )}
      disabled={disabled}
      onPress={onPress}>
      <AppIcon
        colorClassName="accent-primary-foreground"
        name="arrow-up"
        size={20}
        strokeWidth={2.2}
      />
    </Pressable>
  );
}

type CommandLauncherProps = CommandFieldActions & {
  onOpen: () => void;
};

export function CommandLauncher({ onAdd, onOpen, onVoice }: CommandLauncherProps) {
  const { t } = useTranslation('nodes');
  const placeholder = t('commandBar.placeholder');

  return (
    <CommandFieldFrame>
      <AddButton onPress={onAdd} />
      <Pressable
        accessibilityLabel={placeholder}
        accessibilityRole="search"
        className="h-11 flex-1 justify-center px-1"
        onPress={onOpen}>
        <Text className="font-sans text-base text-muted-foreground" numberOfLines={1}>
          {placeholder}
        </Text>
      </Pressable>
      <VoiceButton onPress={onVoice} />
    </CommandFieldFrame>
  );
}

type CommandInputProps = CommandFieldActions &
  Omit<TextInputProps, 'className' | 'onSubmitEditing' | 'style' | 'value'> & {
    value: string;
    submitLabel: string;
    submitDisabled?: boolean;
    onSubmit: () => void;
    inputRef?: Ref<TextInputInstance>;
  };

export function CommandInput({
  value,
  submitLabel,
  submitDisabled = false,
  onAdd,
  onSubmit,
  onVoice,
  inputRef,
  placeholder,
  ...props
}: CommandInputProps) {
  const { t } = useTranslation('nodes');
  const hasText = value.trim().length > 0;
  const canSubmit = hasText && !submitDisabled;

  return (
    <CommandFieldFrame>
      <AddButton onPress={onAdd} />
      <TextInput
        accessibilityLabel={placeholder ?? t('commandBar.placeholder')}
        className="max-h-28 min-h-11 flex-1 px-1 py-2.75 font-sans text-base leading-5.5 text-foreground"
        placeholder={placeholder ?? t('commandBar.placeholder')}
        placeholderTextColorClassName="accent-muted-foreground"
        ref={inputRef}
        returnKeyType="send"
        selectionColorClassName="accent-primary"
        submitBehavior="submit"
        value={value}
        onSubmitEditing={() => {
          if (canSubmit) onSubmit();
        }}
        {...props}
      />
      {hasText ? (
        <SendButton disabled={!canSubmit} label={submitLabel} onPress={onSubmit} />
      ) : (
        <VoiceButton onPress={onVoice} />
      )}
    </CommandFieldFrame>
  );
}
