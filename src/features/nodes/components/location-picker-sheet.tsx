import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { LocationBrowser } from '@/features/nodes/components/location-browser';
import type { NodePathItem } from '@/features/nodes/types/node.types';
import { Button } from '@/shared/components/ui/button';
import { Sheet } from '@/shared/components/ui/sheet';
import { useSheet } from '@/shared/hooks/use-sheet';

type LocationPickerSheetProps = {
  visible: boolean;
  selectedId: string;
  excludeId?: string;
  onConfirm: (trail: NodePathItem[]) => void;
  onClose: () => void;
};

const SNAP_POINTS = ['88%'];

export function LocationPickerSheet({
  visible,
  selectedId,
  excludeId,
  onConfirm,
  onClose,
}: LocationPickerSheetProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const { ref, present, dismiss, onDismiss } = useSheet();
  const [pendingTrail, setPendingTrail] = useState<NodePathItem[] | null>(null);
  const [session, setSession] = useState(0);
  const target = pendingTrail?.at(-1);

  useEffect(() => {
    if (visible) present();
    else dismiss();
  }, [visible, present, dismiss]);

  return (
    <Sheet
      footer={
        <Button
          disabled={!target}
          label={
            target
              ? t('nodes:location.confirmTo', { title: target.title })
              : t('nodes:environments.picker.confirm')
          }
          onPress={() => {
            if (pendingTrail && target) {
              onConfirm(pendingTrail);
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
        setPendingTrail(null);
        setSession((current) => current + 1);
        onClose();
      }}>
      <View className="pb-2">
        <LocationBrowser
          excludeId={excludeId}
          key={session}
          layout="list"
          selectedId={selectedId}
          onChange={setPendingTrail}
        />
      </View>
    </Sheet>
  );
}
