import { Spinner } from 'panelui-native/components/spinner';
import { Pressable, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

export type SubscriptionAction = {
  icon: AppIconName;
  title: string;
  subtitle?: string;
  /** `external` marca as linhas que saem do app para a loja. */
  trailing?: 'chevron' | 'external';
  pending?: boolean;
  onPress: () => void;
};

type SubscriptionActionsCardProps = {
  actions: SubscriptionAction[];
};

export function SubscriptionActionsCard({ actions }: SubscriptionActionsCardProps) {
  return (
    <View className="overflow-hidden rounded-xl bg-white">
      {actions.map((action, index) => (
        <View key={action.title}>
          {index > 0 ? <View className="mx-5 h-px bg-border-soft" /> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: action.pending, disabled: action.pending }}
            className="flex-row items-center gap-4 px-5 py-4 active:bg-background"
            disabled={action.pending}
            onPress={action.onPress}>
            <AppIcon color={colors.primary} name={action.icon} size={22} />
            <View className="min-w-0 flex-1">
              <Text className="font-sans-semibold text-[17px] text-foreground" numberOfLines={1}>
                {action.title}
              </Text>
              {action.subtitle ? (
                <Text
                  className="mt-0.5 font-sans text-sm text-muted-foreground-3"
                  numberOfLines={1}>
                  {action.subtitle}
                </Text>
              ) : null}
            </View>
            {action.pending ? (
              <Spinner />
            ) : (
              <AppIcon
                color={colors.borderStrong}
                name={action.trailing === 'external' ? 'external-link' : 'chevron-right'}
                size={18}
              />
            )}
          </Pressable>
        </View>
      ))}
    </View>
  );
}
