import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { BibiMascot } from '@/features/assistant/components/bibi-mascot';
import type { BibiPose } from '@/features/assistant/types/assistant.types';
import { IconButton } from '@/shared/components/ui/icon-button';
import { cn } from '@/shared/lib/cn';

const MASCOT_SIZE = 56;

type AssistantHeaderProps = {
  pose: BibiPose;
  status: string;
  canClear: boolean;
  onClear: () => void;
};

export function AssistantHeader({ pose, status, canClear, onClear }: AssistantHeaderProps) {
  const { t } = useTranslation(['assistant']);

  return (
    <View className="h-18 flex-row items-center gap-2.5 border-b border-border-soft pl-2 pr-5">
      <IconButton
        accessibilityLabel={t('assistant:back')}
        icon="back"
        variant="ghost"
        onPress={() => router.back()}
      />
      <View className="size-15 items-center justify-center rounded-full bg-accent">
        <BibiMascot pose={pose} size={MASCOT_SIZE} />
      </View>
      <View accessibilityLiveRegion="polite" className="min-w-0 flex-1 gap-0.5">
        <Text className="font-sans-extrabold text-body text-foreground">{t('assistant:name')}</Text>
        <View className="flex-row items-center gap-1.5">
          <View
            className={cn(
              'size-1.75 rounded-full',
              pose === 'alerta' ? 'bg-destructive' : 'bg-primary',
            )}
          />
          <Text className="font-sans-semibold text-footnote text-primary" numberOfLines={1}>
            {status}
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !canClear }}
        className={cn(
          'h-8.5 justify-center rounded-full border border-border bg-card px-3.5 active:bg-secondary',
          !canClear && 'opacity-50',
        )}
        disabled={!canClear}
        hitSlop={6}
        onPress={onClear}>
        <Text className="font-sans-bold text-footnote text-primary">{t('assistant:clear')}</Text>
      </Pressable>
    </View>
  );
}
