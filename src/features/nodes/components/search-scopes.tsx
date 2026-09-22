import { useTranslation } from 'react-i18next';
import { FlatList } from 'react-native';

import type { NodeListItem } from '@/features/nodes/types/node.types';
import { Chip } from '@/shared/components/ui/chip';

type SearchScopesProps = {
  environments: NodeListItem[];
  scopeId: string;
  onSelect: (id: string) => void;
};

export function SearchScopes({ environments, scopeId, onSelect }: SearchScopesProps) {
  const { t } = useTranslation(['nodes', 'common']);
  if (environments.length === 0) return null;
  return (
    <FlatList
      className="-mx-5 max-h-12"
      contentContainerClassName="gap-2 px-5"
      data={environments}
      extraData={scopeId}
      horizontal
      keyboardShouldPersistTaps="handled"
      keyExtractor={(environment) => environment.id}
      showsHorizontalScrollIndicator={false}
      ListHeaderComponent={
        <Chip
          label={t('nodes:search.all')}
          selected={scopeId === ''}
          size="sm"
          onPress={() => onSelect('')}
        />
      }
      renderItem={({ item: environment }) => (
        <Chip
          label={environment.title}
          selected={scopeId === environment.id}
          size="sm"
          onPress={() => onSelect(environment.id)}
        />
      )}
    />
  );
}
