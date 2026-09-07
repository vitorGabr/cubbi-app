import { Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { Icon3D, type Icon3DName } from '@/shared/components/ui/icon-3d';
import { colors } from '@/shared/design/theme';

type EmptyStateProps = {
  /** Ícone 3D grande (padrão do design v2). */
  icon3d?: Icon3DName;
  /** Ícone flat, usado só onde ainda não há ícone 3D equivalente. */
  icon?: AppIconName;
  title: string;
  description: string;
  actionLabel?: string;
  actionIcon?: AppIconName;
  onAction?: () => void;
};

export function EmptyState({
  icon3d = 'caixa-com-lupa',
  icon,
  title,
  description,
  actionLabel,
  actionIcon,
  onAction,
}: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center gap-2 px-8 py-12">
      {icon ? (
        <View className="mb-2 h-16 w-16 items-center justify-center rounded-xl bg-accent">
          <AppIcon color={colors.accentForeground} name={icon} size={30} />
        </View>
      ) : (
        <Icon3D name={icon3d} size={180} />
      )}
      <Text className="mt-4 text-center font-sans-extrabold text-[26px] leading-[30px] tracking-[-0.6px] text-foreground">
        {title}
      </Text>
      <Text className="text-center font-sans text-[16px] leading-6 text-muted-foreground">
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Button
          className="mt-5 self-center px-6"
          icon={actionIcon}
          label={actionLabel}
          size="md"
          onPress={onAction}
        />
      ) : null}
    </View>
  );
}
