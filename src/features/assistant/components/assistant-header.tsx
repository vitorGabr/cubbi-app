import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { BibiMascot } from '@/features/assistant/components/bibi-mascot';
import type { BibiPose } from '@/features/assistant/types/assistant.types';
import { IconButton } from '@/shared/components/ui/icon-button';
import { NativeHeader } from '@/shared/components/ui/native-header';
import { cn } from '@/shared/lib/cn';
import { hasNativeHeader } from '@/shared/lib/native-header';

type AssistantHeaderProps = {
  pose: BibiPose;
  canClear: boolean;
  onClear: () => void;
};

export function AssistantHeader({ pose, canClear, onClear }: AssistantHeaderProps) {
  const { t } = useTranslation(['assistant']);

  if (hasNativeHeader) {
    return (
      <NativeHeader
        actions={[
          {
            label: t('assistant:newChat'),
            icon: 'new-chat',
            disabled: !canClear,
            onPress: onClear,
          },
        ]}
        titleView={<BibiIdentity compact pose={pose} />}
      />
    );
  }

  return (
    <View className="h-18 flex-row items-center gap-2.5 border-b border-border-soft pl-2 pr-5">
      <IconButton
        accessibilityLabel={t('assistant:back')}
        icon="back"
        variant="ghost"
        onPress={() => router.back()}
      />
      <BibiIdentity pose={pose} />
      <IconButton
        accessibilityLabel={t('assistant:newChat')}
        disabled={!canClear}
        icon="new-chat"
        variant="ghost"
        onPress={onClear}
      />
    </View>
  );
}

type BibiIdentityProps = {
  pose: BibiPose;
  compact?: boolean;
};

function BibiIdentity({ pose, compact = false }: BibiIdentityProps) {
  const { t } = useTranslation(['assistant']);

  return (
    <View className={cn('flex-row items-center', compact ? 'gap-2' : 'min-w-0 flex-1 gap-2.5')}>
      <View
        className={cn(
          'items-center justify-center rounded-full bg-accent',
          compact ? 'size-9' : 'size-15',
        )}>
        <BibiMascot pose={pose} size={compact ? 32 : 56} />
      </View>
      <Text className="font-sans-extrabold text-body text-foreground">{t('assistant:name')}</Text>
    </View>
  );
}
