import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { CreateEnvironmentRow } from '@/features/nodes/components/create-environment-row';
import { EnvironmentQuickCreate } from '@/features/nodes/components/environment-quick-create';
import { EnvironmentRow } from '@/features/nodes/components/environment-row';
import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Button } from '@/shared/components/ui/button';
import { Radio } from '@/shared/components/ui/radio';
import { SearchBar } from '@/shared/components/ui/search-bar';
import { Sheet } from '@/shared/components/ui/sheet';
import { useSheet } from '@/shared/hooks/use-sheet';

type EnvironmentPickerSheetProps = {
  visible: boolean;
  selectedId: string;
  onConfirm: (environment: NodeListItem) => void;
  onClose: () => void;
};

const SNAP_POINTS = ['88%'];

export function EnvironmentPickerSheet({
  visible,
  selectedId,
  onConfirm,
  onClose,
}: EnvironmentPickerSheetProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const { ref, present, dismiss, onDismiss } = useSheet();
  const rootsQuery = useRootNodesQuery();
  const [query, setQuery] = useState('');
  const [pendingId, setPendingId] = useState(selectedId);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (visible) present();
    else dismiss();
  }, [visible, present, dismiss]);

  const environments = rootsQuery.data ?? [];
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const visibleEnvironments = normalizedQuery
    ? environments.filter((node) => node.title.toLocaleLowerCase().includes(normalizedQuery))
    : environments;
  const selected = environments.find((node) => node.id === pendingId);

  return (
    <Sheet
      footer={
        <Button
          disabled={!selected}
          label={t('nodes:environments.picker.confirm')}
          onPress={() => {
            if (selected) {
              onConfirm(selected);
            }
          }}
        />
      }
      ref={ref}
      scrollable
      snapPoints={SNAP_POINTS}
      title={t('nodes:environments.picker.title')}
      onDismiss={() => {
        onDismiss();
        setPendingId(selectedId);
        setCreating(false);
        setQuery('');
        onClose();
      }}>
      <View className="gap-3 pb-2">
        <SearchBar
          placeholder={t('nodes:environments.picker.searchPlaceholder')}
          size="md"
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
        />

        {rootsQuery.isLoading ? (
          <LoadingState label={t('nodes:environments.loading')} />
        ) : (
          <View className="gap-1">
            {visibleEnvironments.map((node) => (
              <EnvironmentRow
                key={node.id}
                node={node}
                selected={node.id === pendingId}
                trailing={<Radio selected={node.id === pendingId} />}
                onPress={() => setPendingId(node.id)}
              />
            ))}
            {visibleEnvironments.length === 0 && normalizedQuery ? (
              <Text className="px-3 py-4 text-center font-sans text-sm text-muted-foreground">
                {t('nodes:environments.picker.noMatch', { query: query.trim() })}
              </Text>
            ) : null}
          </View>
        )}

        {creating ? (
          <EnvironmentQuickCreate
            onCancel={() => setCreating(false)}
            onCreated={(node) => {
              setPendingId(node.id);
              setCreating(false);
            }}
          />
        ) : (
          <CreateEnvironmentRow className="mt-1" onPress={() => setCreating(true)} />
        )}
      </View>
    </Sheet>
  );
}
