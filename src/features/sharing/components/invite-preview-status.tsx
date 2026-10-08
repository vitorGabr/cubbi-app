import { Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';

type InvitePreviewStatusProps = {
  icon: AppIconName;
  title: string;
  description: string;
};

export function InvitePreviewStatus({ icon, title, description }: InvitePreviewStatusProps) {
  return (
    <View className="items-center gap-4 px-8">
      <View className="h-18 w-18 items-center justify-center rounded-full bg-white/15">
        <AppIcon colorClassName="accent-white" name={icon} size={32} />
      </View>
      <View className="items-center gap-2">
        <Text className="text-center font-sans-extrabold text-3xl leading-9 tracking-tighter text-white">
          {title}
        </Text>
        <Text className="text-center font-sans text-subhead leading-5.5 text-white/80">
          {description}
        </Text>
      </View>
    </View>
  );
}
