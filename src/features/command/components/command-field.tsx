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

const ICON_STROKE = 1.9;

type CommandFieldActions = {
  onAdd: () => void;
  onVoice: () => void;
};

function CommandFieldFrame({ children }: PropsWithChildren) {
  return (
    <View className="h-14 flex-row items-center gap-0.5 rounded-full border border-border bg-input px-1.5">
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

function SendButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className="mx-0.5 size-10 items-center justify-center rounded-full bg-primary active:bg-primary-strong"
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
    onSubmit: () => void;
    inputRef?: Ref<TextInputInstance>;
  };

export function CommandInput({
  value,
  submitLabel,
  onAdd,
  onSubmit,
  onVoice,
  inputRef,
  placeholder,
  ...props
}: CommandInputProps) {
  const { t } = useTranslation('nodes');
  const hasText = value.trim().length > 0;

  return (
    <CommandFieldFrame>
      <AddButton onPress={onAdd} />
      <TextInput
        accessibilityLabel={placeholder ?? t('commandBar.placeholder')}
        className="h-full flex-1 px-1 font-sans text-base text-foreground"
        placeholder={placeholder ?? t('commandBar.placeholder')}
        placeholderTextColorClassName="accent-muted-foreground"
        ref={inputRef}
        returnKeyType="send"
        selectionColorClassName="accent-primary"
        submitBehavior="submit"
        value={value}
        onSubmitEditing={() => {
          if (hasText) onSubmit();
        }}
        {...props}
      />
      {hasText ? (
        <SendButton label={submitLabel} onPress={onSubmit} />
      ) : (
        <VoiceButton onPress={onVoice} />
      )}
    </CommandFieldFrame>
  );
}
