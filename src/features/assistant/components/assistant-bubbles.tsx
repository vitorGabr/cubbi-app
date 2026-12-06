import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { AssistantTypingDots } from '@/features/assistant/components/assistant-typing-dots';
import { BibiMascot } from '@/features/assistant/components/bibi-mascot';
import type { BibiPose } from '@/features/assistant/types/assistant.types';
import { Button } from '@/shared/components/ui/button';

const AUTHOR_MASCOT_SIZE = 30;

type BubbleTextProps = {
  text: string;
};

export function UserBubble({ text }: BubbleTextProps) {
  return (
    <View className="max-w-4/5 self-end rounded-2xl bg-secondary px-4 py-3">
      <Text selectable className="font-sans text-subhead leading-5.25 text-foreground">
        {text}
      </Text>
    </View>
  );
}

type BibiAuthorProps = {
  pose: BibiPose;
};

export function BibiAuthor({ pose }: BibiAuthorProps) {
  const { t } = useTranslation(['assistant']);

  return (
    <View className="flex-row items-center gap-2.5">
      <View className="size-8 items-center justify-center rounded-full bg-accent">
        <BibiMascot pose={pose} size={AUTHOR_MASCOT_SIZE} />
      </View>
      <Text className="font-sans text-footnote text-muted-foreground">{t('assistant:name')}</Text>
    </View>
  );
}

type BibiMessageProps = BubbleTextProps & {
  pose: BibiPose;
};

export function BibiMessage({ text, pose }: BibiMessageProps) {
  return (
    <View className="gap-3 self-stretch">
      <BibiAuthor pose={pose} />
      <Text selectable className="font-sans text-base leading-6 text-foreground">
        {text}
      </Text>
    </View>
  );
}

type ErrorMessageProps = BubbleTextProps & {
  onRetry: () => void;
};

export function ErrorMessage({ text, onRetry }: ErrorMessageProps) {
  const { t } = useTranslation(['assistant']);

  return (
    <View className="gap-3 self-stretch">
      <BibiAuthor pose="alerta" />
      <Text className="font-sans text-base leading-6 text-foreground">{text}</Text>
      <Button
        className="self-start"
        icon="refresh"
        label={t('assistant:retry')}
        size="sm"
        variant="outline"
        onPress={onRetry}
      />
    </View>
  );
}

type TypingMessageProps = {
  label: string;
  pose: BibiPose;
};

export function TypingMessage({ label, pose }: TypingMessageProps) {
  return (
    <View
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      className="gap-3 self-stretch">
      <BibiAuthor pose={pose} />
      <View className="flex-row items-center gap-2.5">
        <AssistantTypingDots />
        <Text className="font-sans text-footnote text-muted-foreground">{label}</Text>
      </View>
    </View>
  );
}
