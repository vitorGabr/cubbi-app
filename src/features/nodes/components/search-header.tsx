import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import type { SearchState } from '@/features/nodes/hooks/use-search';
import { SearchBar } from '@/shared/components/ui/search-bar';

const MAX_QUERY_LENGTH = 200;

type SearchHeaderProps = Pick<SearchState, 'rememberSearch' | 'setQuery' | 'setText' | 'text'>;

export function SearchHeader({ rememberSearch, setQuery, setText, text }: SearchHeaderProps) {
  return (
    <View className="flex-row items-center gap-2.5 px-5 pb-3 pt-2">
      <SearchBar
        autoFocus
        className="flex-1"
        maxLength={MAX_QUERY_LENGTH}
        placeholder="Buscar um item..."
        value={text}
        onChangeText={setText}
        onClear={() => setText('')}
        onSubmitEditing={() => {
          const term = text.trim();
          setQuery(term);
          if (term) {
            rememberSearch(term);
          }
        }}
      />
      <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.back()}>
        <Text className="font-sans-semibold text-[15px] text-primary">Cancelar</Text>
      </Pressable>
    </View>
  );
}
