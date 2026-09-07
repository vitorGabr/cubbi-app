import { Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

type FormErrorProps = {
  message?: string;
};

export function FormError({ message }: FormErrorProps) {
  if (!message) {
    return null;
  }

  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      className="flex-row items-start gap-3 rounded-lg border border-destructive-border bg-destructive-soft px-4 py-3">
      <AppIcon color={colors.destructive} name="location-alert" size={20} />
      <Text className="min-w-0 flex-1 font-sans-medium text-[14px] leading-5 text-destructive-foreground">
        {message}
      </Text>
    </View>
  );
}
