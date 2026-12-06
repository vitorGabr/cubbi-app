import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { BibiMascot } from '@/features/assistant/components/bibi-mascot';
import { AppIcon } from '@/shared/components/ui/app-icon';

type AskBibiRowProps = {
  query: string;
  onPress: () => void;
};

const MASCOT_SIZE = 40;

export function AskBibiRow({ query, onPress }: AskBibiRowProps) {
  const { t } = useTranslation('assistant');

  return (
    <Pressable
      accessibilityHint={t('ask.hint', { query })}
      accessibilityLabel={t('ask.title')}
      accessibilityRole="button"
      className="min-h-16 flex-row items-center gap-3.5 rounded-lg px-2 py-2 active:bg-secondary"
      onPress={onPress}>
      <View className="size-12 items-center justify-center rounded-full bg-accent">
        <BibiMascot pose="procurando" size={MASCOT_SIZE} />
      </View>
      <View className="min-w-0 flex-1 gap-0.75">
        <Text className="font-sans-medium text-subhead leading-5 text-foreground">
          {t('ask.title')}
        </Text>
        <Text
          className="font-sans text-footnote leading-4.5 text-muted-foreground"
          numberOfLines={1}>
          {t('ask.subtitle', { query })}
        </Text>
      </View>
      <AppIcon colorClassName="accent-muted-foreground" name="chevron-right" size={18} />
    </Pressable>
  );
}
