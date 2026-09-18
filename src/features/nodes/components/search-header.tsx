import { router, Stack } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { SearchBarCommands } from 'react-native-screens';

import type { SearchState } from '@/features/nodes/hooks/use-search';
import { NativeHeader } from '@/shared/components/ui/native-header';
import { SearchBar } from '@/shared/components/ui/search-bar';
import { hasNativeHeader } from '@/shared/lib/native-header';

const MAX_QUERY_LENGTH = 200;

type SearchHeaderProps = Pick<SearchState, 'rememberSearch' | 'setQuery' | 'setText' | 'text'>;

export function SearchHeader(props: SearchHeaderProps) {
  if (hasNativeHeader) {
    return <NativeSearchHeader {...props} />;
  }

  const { setText, text } = props;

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
        onSubmitEditing={() => submitSearch(text, props)}
      />
      <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.back()}>
        <Text className="font-sans-semibold text-subhead text-primary">Cancelar</Text>
      </Pressable>
    </View>
  );
}

function NativeSearchHeader(props: SearchHeaderProps) {
  const { setText, text } = props;
  const searchBarRef = useRef<SearchBarCommands>(null);
  const nativeText = useRef(text);

  // A barra nativa não é controlada: só empurra o texto quando ele muda por fora dela (ex.: ao
  // tocar numa busca recente), para não atrapalhar a digitação.
  useEffect(() => {
    if (text !== nativeText.current) {
      nativeText.current = text;
      searchBarRef.current?.setText(text);
    }
  }, [text]);

  function changeText(value: string): void {
    const next = value.slice(0, MAX_QUERY_LENGTH);
    nativeText.current = next;
    setText(next);
    // A barra nativa não tem `maxLength`: devolve o texto cortado para ela.
    if (next !== value) {
      searchBarRef.current?.setText(next);
    }
  }

  return (
    <>
      <NativeHeader title="Buscar" />
      <Stack.SearchBar
        ref={searchBarRef}
        autoCapitalize="none"
        autoFocus
        hideNavigationBar={false}
        hideWhenScrolling={false}
        obscureBackground={false}
        placeholder="Buscar um item..."
        placement="stacked"
        onChangeText={(event) => changeText(event.nativeEvent.text)}
        onSearchButtonPress={(event) => submitSearch(event.nativeEvent.text, props)}
      />
    </>
  );
}

function submitSearch(
  value: string,
  { rememberSearch, setQuery }: Pick<SearchHeaderProps, 'rememberSearch' | 'setQuery'>,
): void {
  const term = value.trim();
  setQuery(term);
  if (term) {
    rememberSearch(term);
  }
}
