import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';

type CreateEnvironmentRowProps = {
  onPress: () => void;
  label?: string;
  hint?: string;
  className?: string;
};

export function CreateEnvironmentRow({
  onPress,
  label,
  hint,
  className,
}: CreateEnvironmentRowProps) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <Pressable
      accessibilityRole="button"
      className={cn(
        'flex-row items-center gap-3 rounded-lg px-3 py-1.5 active:bg-secondary',
        className,
      )}
      onPress={onPress}>
      <View className="h-11 w-11 items-center justify-center rounded-md bg-accent">
        <AppIcon colorClassName="accent-primary" name="add" size={22} strokeWidth={2.4} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-subhead text-primary" numberOfLines={1}>
          {label ?? t('nodes:environments.createNew')}
        </Text>
        {hint ? (
          <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
            {hint}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
