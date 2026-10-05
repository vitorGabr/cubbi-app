import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text } from 'react-native';

import { ItemIconGrid } from '@/features/nodes/components/item-icon-grid';
import { ItemIconSheet } from '@/features/nodes/components/item-icon-sheet';
import { FEATURED_ITEM_ICONS, type ItemIconName } from '@/features/nodes/services/item-icon';

type ItemIconQuickPickerProps = {
  value: ItemIconName;
  onChange: (icon: ItemIconName) => void;
};

export function ItemIconQuickPicker({ value, onChange }: ItemIconQuickPickerProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const [sheetVisible, setSheetVisible] = useState(false);

  return (
    <>
      <ItemIconGrid
        icons={featuredIcons(value)}
        trailing={(size) => (
          <Pressable
            accessibilityLabel={t('nodes:itemWizard.visualStep.moreIcons')}
            accessibilityRole="button"
            className="items-center justify-center rounded-xl bg-secondary active:bg-surface-tertiary"
            style={{ width: size, height: size }}
            onPress={() => setSheetVisible(true)}>
            <Text className="font-sans-bold text-footnote text-primary">
              {t('nodes:itemWizard.visualStep.more')}
            </Text>
          </Pressable>
        )}
        value={value}
        onChange={onChange}
      />
      <ItemIconSheet
        value={value}
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onConfirm={(icon) => {
          onChange(icon);
          setSheetVisible(false);
        }}
      />
    </>
  );
}

function featuredIcons(selected: ItemIconName): ItemIconName[] {
  if (FEATURED_ITEM_ICONS.includes(selected)) {
    return [...FEATURED_ITEM_ICONS];
  }
  return [selected, ...FEATURED_ITEM_ICONS.slice(0, FEATURED_ITEM_ICONS.length - 1)];
}
