import { Pressable, Text, View } from 'react-native';

import type { SearchState } from '@/features/nodes/hooks/use-search';
import { AppIcon } from '@/shared/components/ui/app-icon';

type RecentSearchesProps = Pick<
  SearchState,
  'clearRecent' | 'forgetSearch' | 'recent' | 'setQuery' | 'setText'
>;

export function RecentSearches({
  clearRecent,
  forgetSearch,
  recent,
  setQuery,
  setText,
}: RecentSearchesProps) {
  if (recent.length === 0) return null;
  return (
    <View className="gap-1 pt-4">
      <View className="flex-row items-baseline justify-between">
        <Text className="font-sans-bold text-subhead text-foreground">Buscas recentes</Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={clearRecent}>
          <Text className="font-sans-semibold text-footnote text-muted-foreground">Limpar</Text>
        </Pressable>
      </View>
      {recent.map((term, index) => (
        <View
          className={`flex-row items-center gap-3 py-3 ${index < recent.length - 1 ? 'border-b border-border-soft' : ''}`}
          key={term}>
          <AppIcon colorClassName="accent-muted-foreground-3" name="clock" size={18} />
          <Pressable
            accessibilityLabel={`Buscar ${term}`}
            accessibilityRole="button"
            className="flex-1 py-0.5"
            onPress={() => {
              setText(term);
              setQuery(term);
            }}>
            <Text className="font-sans text-subhead text-foreground">{term}</Text>
          </Pressable>
          <Pressable
            accessibilityLabel={`Remover ${term} das buscas recentes`}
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
