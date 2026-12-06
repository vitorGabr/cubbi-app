import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { AssistantTypingDots } from '@/features/assistant/components/assistant-typing-dots';
import { BibiMascot, type BibiPose } from '@/shared/components/ui/art';
import { Button } from '@/shared/components/ui/button';

type BubbleTextProps = {
  text: string;
};

export function UserBubble({ text }: BubbleTextProps) {
  return (
    <View className="max-w-65 self-end rounded-2xl bg-secondary px-4 py-3">
      <Text selectable className="font-sans text-subhead leading-5.25 text-foreground">
        {text}
      </Text>
    </View>
  );
}

export function BibiLabel({ pose = 'neutra' }: { pose?: BibiPose }) {
  const { t } = useTranslation(['assistant']);

  return (
    <View className="flex-row items-center gap-2.5">
      <View className="size-8 items-center justify-center overflow-hidden rounded-full bg-accent">
        <BibiMascot pose={pose} size={30} still />
      </View>
      <Text className="font-sans text-footnote text-muted-foreground">{t('assistant:name')}</Text>
    </View>
  );
}

export function BibiBubble({ text }: BubbleTextProps) {
  return (
    <Text selectable className="font-sans text-base leading-6 text-foreground">
      {text}
    </Text>
  );
}

type ErrorBubbleProps = BubbleTextProps & {
  onRetry: () => void;
};

export function ErrorBubble({ text, onRetry }: ErrorBubbleProps) {
  const { t } = useTranslation(['assistant']);

  return (
    <View className="gap-3">
      <BibiLabel pose="surpresa" />
      <Text className="font-sans text-base leading-6 text-foreground">{text}</Text>
      <Button
        className="self-start"
        icon="refresh"
        label={t('assistant:retry')}
        size="sm"
        variant="secondary"
        onPress={onRetry}
      />
    </View>
  );
}

type TypingBubbleProps = {
  label: string;
  pose: BibiPose;
};

export function TypingBubble({ label, pose }: TypingBubbleProps) {
  return (
    <View accessibilityLabel={label} accessibilityLiveRegion="polite" className="gap-3">
      <BibiLabel pose={pose} />
      <View className="flex-row items-center gap-2.5">
        <AssistantTypingDots />
        <Text className="font-sans text-footnote text-muted-foreground">{label}</Text>
      </View>
    </View>
  );
}
