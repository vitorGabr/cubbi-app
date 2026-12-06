import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { BibiMascot } from '@/shared/components/ui/art';

type AskBibiRowProps = {
  query: string;
  onPress: () => void;
};

export function AskBibiRow({ query, onPress }: AskBibiRowProps) {
  const { t } = useTranslation('nodes');

  return (
    <Pressable
      accessibilityHint={t('search.askBibiHint', { query })}
      accessibilityLabel={t('search.askBibi')}
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 py-2 active:opacity-70"
      onPress={onPress}>
      <View className="size-12 items-center justify-center overflow-hidden rounded-full bg-accent">
        <BibiMascot pose="procurando" size={40} still />
      </View>
      <View className="min-w-0 flex-1 gap-0.75">
        <Text className="font-sans-medium text-subhead text-foreground">{t('search.askBibi')}</Text>
        <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
          {t('search.askBibiHint', { query })}
        </Text>
      </View>
      <AppIcon colorClassName="accent-muted-foreground" name="chevron-right" size={18} />
    </Pressable>
  );
}
