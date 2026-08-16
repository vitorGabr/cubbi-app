import { Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { colors } from '@/shared/design/theme';

type EmptyStateProps = {
  icon?: AppIconName;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon = 'inventory',
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center gap-5 px-6 py-12">
      <View className="h-16 w-16 -rotate-4 items-center justify-center rounded-xl bg-accent">
        <AppIcon color={colors.accentForeground} name={icon} size={30} />
      </View>
      <View className="gap-1.5">
        <Text className="text-center font-sans-extrabold text-lg text-foreground">{title}</Text>
        <Text className="max-w-xs text-center font-sans text-[13px] leading-5 text-muted-foreground-2">
          {description}
        </Text>
      </View>
      {actionLabel && onAction ? (
        <Button className="px-8" label={actionLabel} onPress={onAction} />
      ) : null}
    </View>
  );
}
