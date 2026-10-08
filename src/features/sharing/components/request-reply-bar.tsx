import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { useKeyboardVisible } from '@/shared/hooks/use-keyboard-visible';
import { cn } from '@/shared/lib/cn';

const REPLY_MAX_LENGTH = 1000;

type RequestReplyBarProps = {
  value: string;
  autoFocus: boolean;
  replying: boolean;
  resolving: boolean;
  onChangeText: (value: string) => void;
  onReply: () => void;
  onResolve: () => void;
};

export function RequestReplyBar({
  value,
  autoFocus,
  replying,
  resolving,
  onChangeText,
  onReply,
  onResolve,
}: RequestReplyBarProps) {
  const { t } = useTranslation('requests');
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const canSend = value.trim().length > 0 && !replying;

  return (
    <View
      className="flex-row items-center gap-2.5 border-t border-border-soft bg-card px-4 pt-2.5"
      // O fundo branco precisa cobrir a área do home indicator; sem a borda `bottom` do Screen,
      // a barra assume o inset por conta própria.
      style={{ paddingBottom: keyboardVisible ? 10 : Math.max(insets.bottom, 10) }}>
      <View className="h-12 min-w-0 flex-1 flex-row items-center rounded-full bg-secondary pl-4 pr-1.5">
        <TextInput
          accessibilityLabel={t('request.replyPlaceholder')}
          autoFocus={autoFocus}
          className="min-w-0 flex-1 p-0 font-sans text-subhead text-foreground"
          maxLength={REPLY_MAX_LENGTH}
          placeholder={t('request.replyPlaceholder')}
          placeholderTextColorClassName="accent-muted-foreground-3"
          returnKeyType="send"
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={() => canSend && onReply()}
        />
        {value.trim().length > 0 ? (
          <Pressable
            accessibilityLabel={t('request.sendReply')}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSend }}
            className={cn(
              'size-8 items-center justify-center rounded-full bg-primary active:bg-primary-strong',
              !canSend && 'opacity-50',
            )}
            disabled={!canSend}
            onPress={onReply}>
            <AppIcon colorClassName="accent-primary-foreground" name="arrow-up" size={16} />
          </Pressable>
        ) : null}
      </View>
      <Button
        icon="check"
        label={t('request.found')}
        pending={resolving}
        size="md"
        onPress={onResolve}
      />
    </View>
  );
}
