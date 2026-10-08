import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { ShareAvatarStack } from '@/features/sharing/components/share-avatar-stack';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { Icon3D } from '@/shared/components/ui/icon-3d';

type ShareEmptyStateProps = {
  viewerName: string;
  onCreate: () => void;
  onJoin: () => void;
};

type Benefit = {
  icon: AppIconName;
  title: string;
  body: string;
};

export function ShareEmptyState({ viewerName, onCreate, onJoin }: ShareEmptyStateProps) {
  const { t } = useTranslation('sharing');

  const heroPeople = [
    { key: 'viewer', name: viewerName, imageUri: null },
    { key: 'first', name: t('empty.sampleNameA'), imageUri: null },
    { key: 'second', name: t('empty.sampleNameB'), imageUri: null },
  ];

  const benefits: Benefit[] = [
    { icon: 'search', title: t('empty.findTitle'), body: t('empty.findBody') },
    { icon: 'refresh', title: t('empty.loansTitle'), body: t('empty.loansBody') },
    { icon: 'lock', title: t('empty.privateTitle'), body: t('empty.privateBody') },
  ];

  return (
    <View className="flex-1 gap-5">
      <View className="h-50 overflow-hidden rounded-2xl bg-accent">
        <View className="absolute left-7 top-7">
          <Icon3D name="sofa" size={64} />
        </View>
        <View className="absolute right-9 top-6">
          <Icon3D name="chave" size={52} />
        </View>
        <View className="absolute bottom-5 left-11">
          <Icon3D name="caixa-de-ferramentas" size={58} />
        </View>
        <View className="absolute bottom-5 right-8">
          <Icon3D name="panela" size={56} />
        </View>
        <View className="absolute inset-x-0 top-18 items-center">
          <ShareAvatarStack people={heroPeople} size="lg" />
        </View>
      </View>

      <Text className="font-sans-extrabold text-2xl leading-7 tracking-tight text-foreground">
        {t('empty.headline')}
      </Text>

      <View className="gap-3.5">
        {benefits.map((benefit) => (
          <View className="flex-row items-start gap-3.5" key={benefit.title}>
            <View className="h-10 w-10 items-center justify-center rounded-md bg-secondary">
              <AppIcon colorClassName="accent-primary" name={benefit.icon} size={20} />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="font-sans-bold text-subhead text-foreground">{benefit.title}</Text>
              <Text className="mt-0.5 font-sans text-footnote leading-5 text-muted-foreground">
                {benefit.body}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View className="flex-1" />

      <View className="gap-1">
        <Button label={t('empty.create')} onPress={onCreate} />
        <Button label={t('empty.haveCode')} variant="link" onPress={onJoin} />
      </View>
    </View>
  );
}
