import type { TFunction } from 'i18next';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { LocationCreate } from '@/features/nodes/components/location-create';
import { LocationLevelList } from '@/features/nodes/components/location-level-list';
import { LocationPickerFrame } from '@/features/nodes/components/location-picker-frame';
import { LocationRow } from '@/features/nodes/components/location-row';
import { useLocationPicker } from '@/features/nodes/hooks/use-location-picker';
import { useNodeChildrenQuery } from '@/features/nodes/hooks/use-node-query';
import { useNodePathQuery } from '@/features/nodes/hooks/use-node-path-query';
import { parentTrail, trailLabel } from '@/features/nodes/services/location-trail';
import {
  type LocationPickerParams,
  openLocationLevel,
} from '@/features/nodes/services/open-location-picker';
import type { NodePathItem } from '@/features/nodes/types/node.types';
import { Button } from '@/shared/components/ui/button';

type LocationLevelParams = LocationPickerParams & { 'location-id': string; title: string };

export default function LocationLevelScreen() {
  const { t } = useTranslation(['nodes', 'common']);
  const { 'location-id': id, title, ...params } = useLocalSearchParams<LocationLevelParams>();
  const location: NodePathItem = { id, title };
  const picker = useLocationPicker(params);
  const childrenQuery = useNodeChildrenQuery(location.id);
  const above = trailLabel(parentTrail(useNodePathQuery(location.id).data ?? []));
  const children = childrenQuery.data?.filter((node) => node.id !== params.nodeId) ?? [];
  const open = (node: NodePathItem) => openLocationLevel(params, node);

  return (
    <LocationPickerFrame
      footer={
        <Button
          disabled={location.id === params.currentId}
          label={confirmLabel(t, location, params.currentId, picker.isPicking)}
          pending={picker.pending}
          onPress={() => picker.confirm(location.id)}
        />
      }
      nested
      subtitle={above || undefined}
      title={location.title}
      onClose={picker.close}>
      <LocationLevelList query={childrenQuery}>
        {children.map((node) => (
          <LocationRow key={node.id} node={node} onPress={() => open(node)} />
        ))}
        {childrenQuery.isSuccess && children.length === 0 ? (
          <Text className="px-1 py-1 font-sans text-footnote text-muted-foreground">
            {t('nodes:location.emptyInside', { title: location.title })}
          </Text>
        ) : null}
        <LocationCreate parent={location} onCreated={open} />
      </LocationLevelList>
    </LocationPickerFrame>
  );
}

function confirmLabel(
  t: TFunction<['nodes', 'common']>,
  location: NodePathItem,
  currentId: string | undefined,
  isPicking: boolean,
): string {
  if (location.id === currentId) {
    return t('nodes:locationPicker.alreadyHere');
  }
  return isPicking
    ? t('nodes:locationPicker.storeIn', { title: location.title })
    : t('nodes:location.confirmTo', { title: location.title });
}
