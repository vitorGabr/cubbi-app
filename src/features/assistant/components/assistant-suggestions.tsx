import { Pressable, ScrollView, Text } from 'react-native';

import { cn } from '@/shared/lib/cn';

type AssistantSuggestionsProps = {
  suggestions: readonly string[];
  disabled: boolean;
  onSelect: (suggestion: string) => void;
};

export function AssistantSuggestions({
  suggestions,
  disabled,
  onSelect,
}: AssistantSuggestionsProps) {
  if (suggestions.length === 0) {
    return null;
  }

  return (
    <ScrollView
      horizontal
      className={cn('grow-0', disabled && 'opacity-40')}
      contentContainerClassName="gap-2 px-4 pb-3 pt-1"
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}>
      {suggestions.map((suggestion) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          className="h-9.5 justify-center rounded-full bg-accent px-3.5 active:scale-96"
          disabled={disabled}
          key={suggestion}
          onPress={() => onSelect(suggestion)}>
          <Text className="font-sans-bold text-footnote text-accent-foreground">{suggestion}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
