import type { TFunction } from 'i18next';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';

import { CreateEnvironmentRow } from '@/features/nodes/components/create-environment-row';
import { EnvironmentQuickCreate } from '@/features/nodes/components/environment-quick-create';
import { EnvironmentRow } from '@/features/nodes/components/environment-row';
import { LocationRow } from '@/features/nodes/components/location-row';
import { LocationSearchResults } from '@/features/nodes/components/location-search-results';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { useLocationPicker } from '@/features/nodes/hooks/use-location-picker';
import { useNodeChildrenQuery, useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { useNodePathQuery } from '@/features/nodes/hooks/use-node-path-query';
import { isWithin, parentTrail, trailLabel } from '@/features/nodes/services/location-trail';
import {
  type LocationPickerParams,
  openLocationLevel,
} from '@/features/nodes/services/open-location-picker';
import type { Node, NodeListItem, NodePathItem } from '@/features/nodes/types/node.types';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { SearchBar } from '@/shared/components/ui/search-bar';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

type LocationPickerLevelProps = {
  params: LocationPickerParams;
  location?: NodePathItem;
};

export function LocationPickerLevel({ params, location }: LocationPickerLevelProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const queryClient = useQueryClient();
  const picker = useLocationPicker(params);
  const [text, setText] = useState('');
  const [creating, setCreating] = useState(false);
  const rootsQuery = useRootNodesQuery();
  const childrenQuery = useNodeChildrenQuery(location?.id);
  const pathQuery = useNodePathQuery(location?.id);
  const levelQuery = location ? childrenQuery : rootsQuery;
  const nodes = (levelQuery.data ?? []).filter((node) => !isWithin(node, params.nodeId));
  const above = parentTrail(pathQuery.data ?? []);

  function open(node: Node | NodeListItem): void {
    queryClient.setQueryData<Node>(nodeKeys.detail(node.id), (cached) => cached ?? node);
    setText('');
    setCreating(false);
    openLocationLevel(params, node);
  }

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader
          action={{ label: t('common:cancel'), onPress: picker.close }}
          icon="back"
          showBack={!!location}
          subtitle={above.length > 0 ? trailLabel(above) : undefined}
          title={
            location?.title ??
            (picker.isPicking
              ? t('nodes:environments.picker.title')
              : t('nodes:locationPicker.moveTitle'))
          }
          variant="modal"
        />
        <ScrollView
          contentContainerClassName="gap-3.5 pb-6 pt-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {location ? null : (
            <SearchBar
              placeholder={t('nodes:location.searchPlaceholder')}
              size="md"
              value={text}
              onChangeText={setText}
              onClear={() => setText('')}
            />
          )}

          {text.trim() ? (
            <LocationSearchResults excludeId={params.nodeId} text={text} onOpen={open} />
          ) : (
            <View className="gap-1">
              {isFirstLoad(levelQuery) ? (
                <LoadingState label={t('nodes:location.loading')} />
              ) : isWaitingForNetwork(levelQuery) ? (
                <Text className="px-1 py-1 font-sans text-footnote text-muted-foreground">
                  {t('common:offline.notCachedDescription')}
                </Text>
              ) : (
                nodes.map((node) =>
                  location ? (
                    <LocationRow key={node.id} node={node} onPress={() => open(node)} />
                  ) : (
                    <EnvironmentRow key={node.id} node={node} onPress={() => open(node)} />
                  ),
                )
              )}
              {location && levelQuery.isSuccess && nodes.length === 0 ? (
                <Text className="px-1 py-1 font-sans text-footnote text-muted-foreground">
                  {t('nodes:location.emptyInside', { title: location.title })}
                </Text>
              ) : null}

              {creating ? (
                <View className="pt-2">
                  <EnvironmentQuickCreate
                    parent={location}
                    onCancel={() => setCreating(false)}
                    onCreated={open}
                  />
                </View>
              ) : location ? (
                <CreateEnvironmentRow
                  hint={t('nodes:location.createInsideHint')}
                  label={t('nodes:location.createInside', { title: location.title })}
                  onPress={() => setCreating(true)}
                />
              ) : (
                <CreateEnvironmentRow onPress={() => setCreating(true)} />
              )}
            </View>
          )}
        </ScrollView>

        {location ? (
          <View className="pb-2 pt-3">
            <Button
              disabled={location.id === params.currentId}
              label={confirmLabel(t, location, params, picker.isPicking)}
              pending={picker.pending}
              onPress={() => picker.confirm(location.id)}
            />
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}

function confirmLabel(
  t: TFunction<['nodes', 'common']>,
  location: NodePathItem,
  params: LocationPickerParams,
  isPicking: boolean,
): string {
  if (location.id === params.currentId) {
    return t('nodes:locationPicker.alreadyHere');
  }
  return isPicking
    ? t('nodes:locationPicker.storeIn', { title: location.title })
    : t('nodes:location.confirmTo', { title: location.title });
}
