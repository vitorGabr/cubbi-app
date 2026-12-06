import { Pressable, Text } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';

type SearchLauncherProps = {
  label: string;
  placeholder: string;
  onPress: () => void;
};

export function SearchLauncher({ label, placeholder, onPress }: SearchLauncherProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="search"
      className="h-12 flex-row items-center gap-3 rounded-full border border-border bg-input px-4 active:opacity-85"
      onPress={onPress}>
      <AppIcon colorClassName="accent-muted-foreground" name="search" size={20} />
      <Text className="min-w-0 flex-1 font-sans text-base text-muted-foreground" numberOfLines={1}>
        {placeholder}
      </Text>
    </Pressable>
  );
}
