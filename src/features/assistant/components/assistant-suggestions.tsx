import { Pressable, ScrollView, Text } from 'react-native';

import { GlassSurface } from '@/shared/components/ui/glass-surface';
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
      className="grow-0"
      contentContainerClassName="gap-2 px-4 pb-3 pt-1"
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}>
      {suggestions.map((suggestion) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          className="active:scale-96"
          disabled={disabled}
          key={suggestion}
          onPress={() => onSelect(suggestion)}>
          <GlassSurface variant="chip">
            <Text
              className={cn(
                'font-sans-bold text-footnote text-accent-foreground',
                disabled && 'opacity-40',
              )}>
              {suggestion}
            </Text>
          </GlassSurface>
        </Pressable>
      ))}
    </ScrollView>
  );
}
