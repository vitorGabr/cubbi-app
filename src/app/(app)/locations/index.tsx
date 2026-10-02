import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { EnvironmentRow } from '@/features/nodes/components/environment-row';
import { LocationCreate } from '@/features/nodes/components/location-create';
import { LocationLevelList } from '@/features/nodes/components/location-level-list';
import { LocationPickerFrame } from '@/features/nodes/components/location-picker-frame';
import { LocationSearchResults } from '@/features/nodes/components/location-search-results';
import { useLocationPicker } from '@/features/nodes/hooks/use-location-picker';
import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import {
  type LocationPickerParams,
  openLocationLevel,
} from '@/features/nodes/services/open-location-picker';
import type { NodePathItem } from '@/features/nodes/types/node.types';
import { SearchBar } from '@/shared/components/ui/search-bar';

export default function LocationPickerScreen() {
  const { t } = useTranslation(['nodes', 'common']);
  const params = useLocalSearchParams<LocationPickerParams>();
  const picker = useLocationPicker(params);
  const [text, setText] = useState('');
  const rootsQuery = useRootNodesQuery();
  const open = (node: NodePathItem) => openLocationLevel(params, node);

  return (
    <LocationPickerFrame
      title={
        picker.isPicking
          ? t('nodes:environments.picker.title')
          : t('nodes:locationPicker.moveTitle')
      }
      onClose={picker.close}>
      <SearchBar
        placeholder={t('nodes:location.searchPlaceholder')}
        size="md"
        value={text}
        onChangeText={setText}
        onClear={() => setText('')}
      />
      {text.trim() ? (
        <LocationSearchResults excludeId={params.nodeId} text={text} onOpen={open} />
      ) : (
        <LocationLevelList query={rootsQuery}>
          {rootsQuery.data?.map((node) => (
            <EnvironmentRow key={node.id} node={node} onPress={() => open(node)} />
          ))}
          <LocationCreate onCreated={open} />
        </LocationLevelList>
      )}
    </LocationPickerFrame>
  );
}
