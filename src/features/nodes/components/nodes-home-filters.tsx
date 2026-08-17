import { ScrollView } from 'react-native';

import { Chip } from '@/shared/components/ui/chip';

export type NodesHomeFilter = {
  key: string;
  label: string;
};

type NodesHomeFiltersProps = {
  filters: NodesHomeFilter[];
  selectedKey: string;
  onSelect: (key: string) => void;
};

export function NodesHomeFilters({ filters, selectedKey, onSelect }: NodesHomeFiltersProps) {
  return (
    <ScrollView
      horizontal
      className="-mx-5"
      contentContainerClassName="gap-2 px-5"
      showsHorizontalScrollIndicator={false}>
      {filters.map((filter) => (
        <Chip
          key={filter.key}
          label={filter.label}
          selected={filter.key === selectedKey}
          size="lg"
          onPress={() => onSelect(filter.key)}
        />
      ))}
    </ScrollView>
  );
}
