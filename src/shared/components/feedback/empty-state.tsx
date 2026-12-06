import { Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { BibiMascot, Illustration } from '@/shared/components/ui/art';
import type { BibiPose, IllustrationName } from '@/shared/components/ui/art';
import { Button, type ButtonVariant } from '@/shared/components/ui/button';

type EmptyStateArt = {
  illustration?: IllustrationName;
  bibi?: BibiPose;
  icon?: AppIconName;
};

type EmptyStateProps = EmptyStateArt & {
  title: string;
  description: string;
  actionLabel?: string;
  actionIcon?: AppIconName;
  actionVariant?: ButtonVariant;
  onAction?: () => void;
};

const ART_SIZE = 184;

export function EmptyState({
  illustration,
  bibi,
  icon,
  title,
  description,
  actionLabel,
  actionIcon,
  actionVariant = 'primary',
  onAction,
}: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center gap-3.5 px-8 py-12">
      <EmptyStateVisual bibi={bibi} icon={icon} illustration={illustration} />
      <Text className="mt-2 text-center font-sans-bold text-2xl leading-7.5 tracking-snug text-foreground">
        {title}
      </Text>
      <Text className="text-center font-sans text-subhead leading-5.5 text-muted-foreground">
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Button
          className="mt-2.5 self-center"
          icon={actionIcon}
          label={actionLabel}
          size={actionVariant === 'primary' ? 'lg' : 'md'}
          variant={actionVariant}
          onPress={onAction}
        />
      ) : null}
    </View>
  );
}

function EmptyStateVisual({ illustration, bibi, icon }: EmptyStateArt) {
  if (illustration) {
    return <Illustration name={illustration} size={ART_SIZE} />;
  }
  if (bibi) {
    return <BibiMascot pose={bibi} size={ART_SIZE} />;
  }
  if (icon) {
    return (
      <View className="mb-1 h-16 w-16 items-center justify-center rounded-2xl bg-accent">
        <AppIcon colorClassName="accent-accent-foreground" name={icon} size={30} />
      </View>
    );
  }
  return null;
}
