import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { SearchState } from '@/features/nodes/hooks/use-search';
import { AppIcon } from '@/shared/components/ui/app-icon';

type RecentSearchesProps = Pick<SearchState, 'clearRecent' | 'forgetSearch' | 'recent'> & {
  setQuery: (term: string) => void;
  setText: (term: string) => void;
};

export function RecentSearches({
  clearRecent,
  forgetSearch,
  recent,
  setQuery,
  setText,
}: RecentSearchesProps) {
  const { t } = useTranslation(['nodes', 'common']);
  if (recent.length === 0) return null;
  return (
    <View className="gap-1 px-2 pt-2">
      <View className="flex-row items-baseline justify-between">
        <Text className="font-sans-semibold text-subhead text-foreground">
          {t('nodes:search.recentTitle')}
        </Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={clearRecent}>
          <Text className="font-sans text-sm text-muted-foreground">{t('nodes:search.clear')}</Text>
        </Pressable>
      </View>
      {recent.map((term, index) => (
        <View
          className={`flex-row items-center gap-3 py-3 ${index < recent.length - 1 ? 'border-b border-border-soft' : ''}`}
          key={term}>
          <AppIcon colorClassName="accent-muted-foreground-3" name="clock" size={18} />
          <Pressable
            accessibilityLabel={t('nodes:search.searchFor', { term })}
            accessibilityRole="button"
            className="flex-1 py-0.5"
            onPress={() => {
              setText(term);
              setQuery(term);
            }}>
            <Text className="font-sans text-subhead text-foreground">{term}</Text>
          </Pressable>
          <Pressable
            accessibilityLabel={t('nodes:search.forget', { term })}
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => forgetSearch(term)}>
            <AppIcon colorClassName="accent-muted-foreground-3" name="close" size={18} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}
