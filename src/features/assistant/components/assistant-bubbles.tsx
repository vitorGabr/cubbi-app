import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { AssistantTypingDots } from '@/features/assistant/components/assistant-typing-dots';
import { Button } from '@/shared/components/ui/button';

type BubbleTextProps = {
  text: string;
};

export function UserBubble({ text }: BubbleTextProps) {
  return (
    <View className="max-w-[78%] self-end rounded-2xl rounded-br-xs bg-primary px-4 py-2.75">
      <Text
        selectable
        className="font-sans-semibold text-subhead leading-5.5 text-primary-foreground">
        {text}
      </Text>
    </View>
  );
}

export function BibiBubble({ text }: BubbleTextProps) {
  return (
    <View className="max-w-[82%] self-start rounded-2xl rounded-bl-xs bg-secondary px-4 py-2.75">
      <Text selectable className="font-sans-medium text-subhead leading-5.5 text-foreground">
        {text}
      </Text>
    </View>
  );
}

type ErrorBubbleProps = BubbleTextProps & {
  disabled: boolean;
  onRetry: () => void;
};

export function ErrorBubble({ text, disabled, onRetry }: ErrorBubbleProps) {
  const { t } = useTranslation(['assistant']);

  return (
    <View className="max-w-[82%] gap-3 self-start rounded-2xl rounded-bl-xs bg-destructive-subtle px-4 py-3">
      <Text className="font-sans-medium text-subhead leading-5.5 text-foreground">{text}</Text>
      <Button
        className="self-start"
        disabled={disabled}
        icon="refresh"
        label={t('assistant:retry')}
        size="sm"
        variant="outline"
        onPress={onRetry}
      />
    </View>
  );
}

type TypingBubbleProps = {
  label: string;
};

export function TypingBubble({ label }: TypingBubbleProps) {
  return (
    <View
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      className="flex-row items-center gap-2.5 self-start rounded-2xl rounded-bl-xs bg-secondary px-4 py-3.5">
      <AssistantTypingDots />
      <Text className="font-sans-semibold text-footnote text-muted-foreground">{label}</Text>
    </View>
  );
}
