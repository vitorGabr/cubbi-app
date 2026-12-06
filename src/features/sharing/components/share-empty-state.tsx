import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile, type GlyphName } from '@/shared/components/ui/glyph';
import { SectionTitle } from '@/shared/components/ui/section-title';

type ShareEmptyStateProps = {
  onCreate: () => void;
  onJoin: () => void;
};

type Benefit = {
  icon: AppIconName;
  title: string;
  body: string;
};

export function ShareEmptyState({ onCreate, onJoin }: ShareEmptyStateProps) {
  const { t } = useTranslation('sharing');

  const benefits: Benefit[] = [
    { icon: 'search', title: t('empty.findTitle'), body: t('empty.findBody') },
    { icon: 'refresh', title: t('empty.loansTitle'), body: t('empty.loansBody') },
    { icon: 'lock', title: t('empty.privateTitle'), body: t('empty.privateBody') },
  ];

  return (
    <View className="gap-6">
      <View className="gap-1.5">
        <Text className="font-sans-extrabold text-2xl leading-7 tracking-tight text-foreground">
          {t('empty.headline')}
        </Text>
        <Text className="font-sans text-subhead text-muted-foreground">{t('empty.subtitle')}</Text>
      </View>

      <View className="gap-3">
        <StartOption
          body={t('empty.createBody')}
          icon="resumo-da-casa"
          title={t('empty.createTitle')}
          onPress={onCreate}
        />
        <StartOption
          body={t('empty.joinBody')}
          icon="chave"
          title={t('empty.joinTitle')}
          onPress={onJoin}
        />
      </View>

      <View className="gap-3.5">
        <SectionTitle title={t('empty.benefitsTitle')} variant="overline" />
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
    </View>
  );
}

type StartOptionProps = {
  icon: GlyphName;
  title: string;
  body: string;
  onPress: () => void;
};

function StartOption({ icon, title, body, onPress }: StartOptionProps) {
  return (
    <Card accessibilityLabel={`${title}. ${body}`} onPress={onPress}>
      <View className="flex-row items-center gap-3.5 p-4">
        <GlyphTile name={icon} size={48} />
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-body text-foreground">{title}</Text>
          <Text className="mt-0.5 font-sans text-footnote leading-5 text-muted-foreground">
            {body}
          </Text>
        </View>
        <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
      </View>
    </Card>
  );
}
