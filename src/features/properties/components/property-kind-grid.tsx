import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { availableKinds } from '@/features/properties/services/property-rules';
import type { PropertyDraft, PropertyKind } from '@/features/properties/types/property.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { SearchBar } from '@/shared/components/ui/search-bar';
import { cn } from '@/shared/lib/cn';

type PropertyKindGridProps = {
  existing: readonly Pick<PropertyDraft, 'kind'>[];
  onSelect: (kind: PropertyKind) => void;
};

export function PropertyKindGrid({ existing, onSelect }: PropertyKindGridProps) {
  const [search, setSearch] = useState('');
  const kinds = availableKinds(existing, search);

  return (
    <View className="gap-3.5">
      <SearchBar
        placeholder="Buscar detalhe"
        size="md"
        value={search}
        onChangeText={setSearch}
        onClear={() => setSearch('')}
      />
      {kinds.length === 0 ? (
        <Text className="py-6 text-center font-sans text-sm text-muted-foreground">
          Nenhum detalhe encontrado.
        </Text>
      ) : (
        <View className="-m-1.25 flex-row flex-wrap">
          {kinds.map((spec) => (
            <View className="w-1/3 p-1.25" key={spec.kind}>
              <Pressable
                accessibilityRole="button"
                className={cn(
                  'h-23 items-center justify-center gap-2 rounded-lg px-1 active:opacity-70',
                  spec.kind === 'custom'
                    ? 'border-[1.5px] border-dashed border-border-strong bg-card'
                    : 'bg-secondary',
                )}
                onPress={() => onSelect(spec.kind)}>
                <AppIcon colorClassName="accent-primary" name={spec.icon} size={24} />
                <Text
                  className="text-center font-sans-semibold text-footnote text-foreground"
                  numberOfLines={2}>
                  {spec.label}
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
