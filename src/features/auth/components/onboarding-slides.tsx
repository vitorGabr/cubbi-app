import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { cn } from '@/shared/lib/cn';

export type OnboardingSlideKey = 'photo' | 'environments' | 'search';

export type OnboardingSlide = {
  key: OnboardingSlideKey;
  illustration: () => React.JSX.Element;
};

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  { key: 'photo', illustration: PhotoIllustration },
  { key: 'environments', illustration: EnvironmentsIllustration },
  { key: 'search', illustration: SearchIllustration },
];

function Frame({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <View className={cn('aspect-square w-full overflow-hidden rounded-3xl', className)}>
      {children}
    </View>
  );
}

function PhotoIllustration() {
  const { t } = useTranslation(['auth']);

  return (
    <Frame className="bg-accent">
      <View className="absolute left-6 top-6 rounded-full bg-card px-4 py-2.5 shadow-card">
        <Text className="font-sans-bold text-subhead text-primary">
          {t('auth:welcome.illustrations.photoSaved')}
        </Text>
      </View>
      <View className="flex-1 items-center justify-center">
        <Icon3D name="camera" size={220} />
      </View>
      <View className="absolute bottom-10 right-10">
        <Icon3D name="chave" size={96} />
      </View>
    </Frame>
  );
}

const MINI_CARDS = [
  { icon: 'cama', label: 'bedroom', className: 'bg-tint-blue' },
  { icon: 'panela', label: 'kitchen', className: 'bg-tint-peach' },
  { icon: 'cabide', label: 'wardrobe', className: 'bg-tint-mint' },
  { icon: 'caixa-aberta', label: 'newEnvironment', className: 'bg-card', accent: true },
] as const;

function EnvironmentsIllustration() {
  const { t } = useTranslation(['auth']);

  return (
    <Frame className="bg-tint-yellow p-6">
      <View className="flex-1 flex-row flex-wrap gap-3">
        {MINI_CARDS.map((card) => (
          <View
            key={card.label}
            className={cn('items-center justify-center gap-3 rounded-2xl', card.className)}
            style={{ width: '47%', height: '47%' }}>
            <Icon3D name={card.icon} size={64} />
            <Text
              className={cn(
                'font-sans-bold text-subhead',
                'accent' in card && card.accent ? 'text-primary' : 'text-foreground',
              )}>
              {t(`auth:welcome.illustrations.${card.label}`)}
            </Text>
          </View>
        ))}
      </View>
    </Frame>
  );
}

function SearchIllustration() {
  const { t } = useTranslation(['auth']);

  return (
    <Frame className="bg-tint-blue justify-center gap-4 p-6">
      <View className="h-14 flex-row items-center gap-3 rounded-2xl bg-card px-5 shadow-card">
        <AppIcon colorClassName="accent-foreground" name="search" size={20} />
        <Text className="font-sans-semibold text-base text-foreground">
          {t('auth:welcome.illustrations.searchQuery')}
        </Text>
      </View>
      <View className="flex-row items-center gap-4 rounded-2xl bg-card p-4 shadow-card">
        <Icon3D name="fone-de-ouvido" size={64} />
        <View className="min-w-0 flex-1 gap-1">
          <Text className="font-sans-bold text-body text-foreground">
            {t('auth:welcome.illustrations.resultTitle')}
          </Text>
          <View className="flex-row items-center gap-1.5">
            <Icon3D name="localizacao" size={18} />
            <Text className="font-sans-semibold text-sm text-primary">
              {t('auth:welcome.illustrations.resultLocation')}
            </Text>
          </View>
        </View>
      </View>
      <View className="flex-row items-center gap-4 rounded-2xl bg-card/60 p-4">
        <View className="opacity-60">
          <Icon3D name="livro" size={56} />
        </View>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="font-sans-bold text-body text-muted-foreground">
            {t('auth:welcome.illustrations.secondaryResultTitle')}
          </Text>
          <Text className="font-sans text-sm text-muted-foreground-3">
            {t('auth:welcome.illustrations.secondaryResultLocation')}
          </Text>
        </View>
      </View>
    </Frame>
  );
}
