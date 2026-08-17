import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { hasSeenWelcome, markWelcomeAsSeen } from '@/features/auth/services/welcome-seen-storage';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { BrandMark } from '@/shared/components/ui/brand-mark';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/lib/cn';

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

export default function WelcomeScreen() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function resolveWelcome(): Promise<void> {
      const seen = await hasSeenWelcome();

      if (!isMounted) {
        return;
      }

      if (seen) {
        router.replace('/sign-in');
        return;
      }

      // O marco é global ao dispositivo: sair da conta não deve reabrir a apresentação.
      await markWelcomeAsSeen();

      if (isMounted) {
        setIsReady(true);
      }
    }

    void resolveWelcome().catch(() => {
      if (isMounted) {
        setIsReady(true);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  if (!isReady) {
    return (
      <StyledSafeAreaView className="flex-1 bg-primary">
        <StatusBar style="light" />
      </StyledSafeAreaView>
    );
  }

  return (
    <StyledSafeAreaView className="flex-1 bg-primary" edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />

      <View className="flex-1 items-center justify-center gap-8 px-10">
        {floatingIcons.map(({ icon, className, size }) => (
          <View
            key={icon}
            className={cn(
              'absolute items-center justify-center rounded-full bg-white/[0.18]',
              className,
            )}>
            <AppIcon color="#FFFFFF" name={icon} size={size} strokeWidth={2.2} />
          </View>
        ))}

        <BrandMark inverted squiggle />

        <Text className="max-w-[270px] text-center font-sans text-[17px] leading-[26px] text-white/90">
          Nunca mais esqueça onde guardou. Registre por foto ou texto e encontre em segundos.
        </Text>
      </View>

      <View className="items-center px-8 pb-8">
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
