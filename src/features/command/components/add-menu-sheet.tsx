import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { AddAction } from '@/features/command/services/add-actions';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Sheet } from '@/shared/components/ui/sheet';
import { useSheet } from '@/shared/hooks/use-sheet';
import { cn } from '@/shared/lib/cn';

type AddMenuSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (action: AddAction) => void;
};

type QuickTile = {
  action: AddAction;
  icon: AppIconName;
  labelKey: 'addMenu.camera' | 'addMenu.gallery';
  primary: boolean;
};

type MenuRow = {
  action: AddAction;
  icon: AppIconName;
  labelKey: 'addMenu.environment' | 'addMenu.reminder' | 'addMenu.loan';
  hintKey: 'addMenu.environmentHint' | 'addMenu.reminderHint' | 'addMenu.loanHint';
};

const QUICK_TILES: readonly QuickTile[] = [
  { action: 'camera', icon: 'camera', labelKey: 'addMenu.camera', primary: true },
  { action: 'gallery', icon: 'gallery', labelKey: 'addMenu.gallery', primary: false },
];

const MENU_ROWS: readonly MenuRow[] = [
  {
    action: 'environment',
    icon: 'box',
    labelKey: 'addMenu.environment',
    hintKey: 'addMenu.environmentHint',
  },
  {
    action: 'reminder',
    icon: 'clock',
    labelKey: 'addMenu.reminder',
    hintKey: 'addMenu.reminderHint',
  },
  { action: 'loan', icon: 'swap', labelKey: 'addMenu.loan', hintKey: 'addMenu.loanHint' },
];

export function AddMenuSheet({ visible, onClose, onSelect }: AddMenuSheetProps) {
  const { t } = useTranslation('nodes');
  const { ref, present, dismiss, onDismiss } = useSheet();
  const chosen = useRef<AddAction | null>(null);

  useEffect(() => {
    if (visible) {
      present();
    } else {
      dismiss();
    }
  }, [visible, present, dismiss]);

  function choose(action: AddAction): void {
    chosen.current = action;
    dismiss();
  }

  return (
    <Sheet
      actionLabel=""
      ref={ref}
      title={t('addMenu.title')}
      onDismiss={() => {
        onDismiss();
        onClose();
        const action = chosen.current;
        chosen.current = null;
        if (action) onSelect(action);
      }}>
      <View className="gap-4">
        <View className="flex-row gap-2.5">
          {QUICK_TILES.map((tile) => (
            <Pressable
              accessibilityLabel={t(tile.labelKey)}
              accessibilityRole="button"
              className={cn(
                'h-26 flex-1 justify-between rounded-panel p-4',
                tile.primary
                  ? 'bg-primary active:bg-primary-strong'
                  : 'bg-secondary active:bg-surface-tertiary',
              )}
              key={tile.action}
              onPress={() => choose(tile.action)}>
              <AppIcon
                colorClassName={tile.primary ? 'accent-primary-foreground' : 'accent-foreground'}
                name={tile.icon}
                size={26}
                strokeWidth={1.8}
              />
              <Text
                className={cn(
                  'font-sans-semibold text-subhead',
                  tile.primary ? 'text-primary-foreground' : 'text-foreground',
                )}>
                {t(tile.labelKey)}
              </Text>
            </Pressable>
          ))}
        </View>
        <View>
          {MENU_ROWS.map((row) => (
            <Pressable
              accessibilityHint={t(row.hintKey)}
              accessibilityLabel={t(row.labelKey)}
              accessibilityRole="button"
              className="flex-row items-center gap-3.5 rounded-lg px-2 py-3 active:bg-secondary"
              key={row.action}
              onPress={() => choose(row.action)}>
              <AppIcon name={row.icon} size={22} strokeWidth={1.8} />
              <View className="min-w-0 flex-1 gap-0.5">
                <Text className="font-sans-medium text-subhead text-foreground">
                  {t(row.labelKey)}
                </Text>
                <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
                  {t(row.hintKey)}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    </Sheet>
  );
}
