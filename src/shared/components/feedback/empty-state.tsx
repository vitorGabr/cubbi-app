import { Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Button, type ButtonVariant } from '@/shared/components/ui/button';
import { Icon3D, type Icon3DName } from '@/shared/components/ui/icon-3d';
import { Illustration, type IllustrationName } from '@/shared/components/ui/illustration';
import { cn } from '@/shared/lib/cn';

type EmptyStateAction = {
  label: string;
  icon?: AppIconName;
  variant?: ButtonVariant;
  onPress: () => void;
};

type EmptyStateProps = {
  illustration?: IllustrationName;
  icon3d?: Icon3DName;
  icon?: AppIconName;
  title: string;
  description: string;
  actionLabel?: string;
  actionIcon?: AppIconName;
  onAction?: () => void;
  secondaryAction?: EmptyStateAction;
};

const ILLUSTRATION_SIZE = 200;
const ICON_3D_SIZE = 180;

export function EmptyState({
  illustration = 'caixa-vazia',
  icon3d,
  icon,
  title,
  description,
  actionLabel,
  actionIcon,
  onAction,
  secondaryAction,
}: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center gap-3.5 px-8 py-12">
      <EmptyStateArt icon={icon} icon3d={icon3d} illustration={illustration} />
      <Text className="mt-2 text-center font-sans-bold text-2xl leading-7.5 tracking-snug text-foreground">
        {title}
      </Text>
      <Text className="text-center font-sans text-subhead leading-5.5 text-muted-foreground">
        {description}
      </Text>
      {(actionLabel && onAction) || secondaryAction ? (
        <View
          className={cn(
            'mt-2.5 gap-2.5',
            actionLabel && onAction && secondaryAction ? 'w-full' : 'items-center',
          )}>
          {actionLabel && onAction ? (
            <Button icon={actionIcon} label={actionLabel} size="md" onPress={onAction} />
          ) : null}
          {secondaryAction ? (
            <Button
              icon={secondaryAction.icon}
              label={secondaryAction.label}
              size="md"
              variant={secondaryAction.variant ?? 'secondary'}
              onPress={secondaryAction.onPress}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

type EmptyStateArtProps = {
  illustration: IllustrationName;
  icon3d?: Icon3DName;
  icon?: AppIconName;
};

function EmptyStateArt({ illustration, icon3d, icon }: EmptyStateArtProps) {
  if (icon) {
    return (
      <View className="mb-2 h-16 w-16 items-center justify-center rounded-xl bg-accent">
        <AppIcon colorClassName="accent-accent-foreground" name={icon} size={30} />
      </View>
    );
  }

  if (icon3d) {
    return <Icon3D name={icon3d} size={ICON_3D_SIZE} />;
  }

  return <Illustration name={illustration} size={ILLUSTRATION_SIZE} />;
}
