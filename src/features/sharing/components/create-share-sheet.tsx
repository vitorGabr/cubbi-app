import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { EnvironmentRow } from '@/features/nodes/components/environment-row';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { Sheet } from '@/shared/components/ui/sheet';
import { Spinner } from '@/shared/components/ui/spinner';
import { useSheet } from '@/shared/hooks/use-sheet';

type CreateShareSheetProps = {
  visible: boolean;
  loading: boolean;
  roots: readonly NodeListItem[];
  pendingNodeId: string | undefined;
  onSelect: (node: NodeListItem) => void;
  onClose: () => void;
};

export function CreateShareSheet({
  visible,
  loading,
  roots,
  pendingNodeId,
  onSelect,
  onClose,
}: CreateShareSheetProps) {
  const { t } = useTranslation('sharing');
  const { ref, present, dismiss, onDismiss } = useSheet();

  useEffect(() => {
    if (visible) {
      present();
    } else {
      dismiss();
    }
  }, [visible, present, dismiss]);

  return (
    <Sheet
      actionLabel=""
      ref={ref}
      title={t('create.title')}
      onDismiss={() => {
        onDismiss();
        onClose();
      }}>
      <Text className="-mt-2 mb-2 font-sans text-sm text-muted-foreground">{t('create.hint')}</Text>
      {loading ? (
        <View className="items-center py-8">
          <Spinner />
        </View>
      ) : roots.length === 0 ? (
        <Text className="py-6 text-center font-sans text-subhead text-muted-foreground">
          {t('create.none')}
        </Text>
      ) : (
        <View className="gap-1">
          {roots.map((node) => (
            <EnvironmentRow
              key={node.id}
              node={node}
              trailing={node.id === pendingNodeId ? <Spinner size="sm" /> : undefined}
              onPress={() => onSelect(node)}
            />
          ))}
        </View>
      )}
    </Sheet>
  );
}
