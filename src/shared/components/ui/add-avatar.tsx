import { View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';

export function AddAvatar() {
  return (
    <View className="h-13.5 w-13.5 items-center justify-center rounded-full border-[1.5px] border-dashed border-border-strong bg-card">
      <AppIcon colorClassName="accent-primary" name="add" size={22} />
    </View>
  );
}
