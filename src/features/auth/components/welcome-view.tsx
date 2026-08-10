import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { BrandMark } from '@/shared/components/ui/brand-mark';
import { Button } from '@/shared/components/ui/button';
import { classNames } from '@/shared/lib/class-names';

const StyledSafeAreaView = withUniwind(SafeAreaView);

type FloatingIcon = {
  icon: AppIconName;
  className: string;
  size: number;
};

/** Ícones flutuantes em vidro fosco, posicionados como nos mockups. */
const floatingIcons: FloatingIcon[] = [
  { icon: 'search', className: 'left-11 top-16 h-13 w-13 -rotate-[14deg]', size: 24 },
  { icon: 'glasses', className: 'right-13 top-9 h-11 w-11 rotate-12', size: 22 },
  { icon: 'bag', className: 'bottom-13 right-16 h-12 w-12 -rotate-9', size: 22 },
  { icon: 'drop', className: 'bottom-22 left-13 h-10 w-10 rotate-8', size: 20 },
];

export function WelcomeView() {
  return (
    <StyledSafeAreaView className="flex-1 bg-brand" edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />

      <View className="flex-1 items-center justify-center gap-8 px-10">
        {floatingIcons.map(({ icon, className, size }) => (
          <View
            key={icon}
            className={classNames(
              'absolute items-center justify-center rounded-full bg-white/[0.18]',
              className,
            )}>
            <AppIcon color="#FFFFFF" name={icon} size={size} strokeWidth={2.2} />
          </View>
        ))}

        <BrandMark inverted squiggle />

        <Text className="max-w-[270px] text-center font-jakarta text-[17px] leading-[26px] text-white/90">
          Nunca mais esqueça onde guardou. Registre por foto ou texto e encontre em segundos.
        </Text>
      </View>

      <View className="items-center gap-6 px-8 pb-8">
        <View className="flex-row gap-2">
          <View className="h-2 w-5 rounded-full bg-white" />
          <View className="h-2 w-2 rounded-full bg-white/45" />
          <View className="h-2 w-2 rounded-full bg-white/45" />
        </View>
        <Button
          className="w-full"
          label="Começar"
          variant="inverse"
          onPress={() => router.push('/sign-in')}
        />
      </View>
    </StyledSafeAreaView>
  );
}
