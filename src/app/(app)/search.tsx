import { StatusBar } from 'expo-status-bar';

import { SearchHeader } from '@/features/nodes/components/search-header';
import { SearchResults } from '@/features/nodes/components/search-results';
import { SearchScopes } from '@/features/nodes/components/search-scopes';
import { useSearch } from '@/features/nodes/hooks/use-search';
import { Screen } from '@/shared/components/ui/screen';

export default function SearchScreen() {
  const search = useSearch();
  const { environments, nodeActionsSheet, scopeId } = search;

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <SearchHeader {...search} />
      <SearchResults
        {...search}
        header={
          <SearchScopes
            environments={environments}
            scopeId={scopeId}
            onSelect={search.setScopeId}
          />
        }
      />
      {nodeActionsSheet}
    </Screen>
  );
}
