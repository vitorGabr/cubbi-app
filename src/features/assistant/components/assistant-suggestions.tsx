import { ScrollView } from 'react-native';

import { Chip } from '@/shared/components/ui/chip';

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
      className="-mx-4 grow-0"
      contentContainerClassName="gap-2 px-4"
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}>
      {suggestions.map((suggestion) => (
        <Chip
          disabled={disabled}
          key={suggestion}
          label={suggestion}
          selected={false}
          size="md"
          onPress={() => onSelect(suggestion)}
        />
      ))}
    </ScrollView>
  );
}
