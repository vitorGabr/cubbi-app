import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { ItemIconGrid } from '@/features/nodes/components/item-icon-grid';
import { ItemIconSheet } from '@/features/nodes/components/item-icon-sheet';
import { ItemPhotosField } from '@/features/nodes/components/photos/item-photos-field';
import { ITEM_VISUAL_DEFAULTS } from '@/features/nodes/forms/item-wizard/item-wizard.types';
import { StepHeading } from '@/features/nodes/forms/item-wizard/step-heading';
import { FEATURED_ITEM_ICONS, type ItemIconName } from '@/features/nodes/services/item-icon';
import { withFieldGroup } from '@/shared/components/form';

type ItemVisualGroupProps = {
  photoSessionId: string;
};

/** Etapa 1 · fotos ou ícone do item. */
export const ItemVisualGroup = withFieldGroup({
  defaultValues: ITEM_VISUAL_DEFAULTS,
  props: {} as ItemVisualGroupProps,
  render: function Render({ group, photoSessionId }) {
    const { t } = useTranslation(['nodes', 'common']);
    const [sheetVisible, setSheetVisible] = useState(false);

    return (
      <View className="gap-5">
        <StepHeading
          subtitle={t('nodes:itemWizard.visualStep.subtitle')}
          title={t('nodes:itemWizard.visualStep.title')}
        />

        <ItemPhotosField sessionId={photoSessionId} />

        <View className="flex-row items-center gap-3">
          <View className="h-px flex-1 bg-border" />
          <Text className="font-sans-semibold text-footnote text-muted-foreground-3">
            {t('nodes:itemWizard.visualStep.orIcon')}
          </Text>
          <View className="h-px flex-1 bg-border" />
        </View>

        <group.Field name="icon">
          {(field) => (
            <>
              <ItemIconGrid
                icons={featuredIcons(field.state.value)}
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
                value={field.state.value}
                onChange={field.handleChange}
              />
              <ItemIconSheet
                value={field.state.value}
                visible={sheetVisible}
                onClose={() => setSheetVisible(false)}
                onConfirm={(icon) => {
                  field.handleChange(icon);
                  setSheetVisible(false);
                }}
              />
            </>
          )}
        </group.Field>
      </View>
    );
  },
});

/** Ícones em destaque; o selecionado entra no início se não estiver na lista. */
function featuredIcons(selected: ItemIconName): ItemIconName[] {
  if (FEATURED_ITEM_ICONS.includes(selected)) {
    return [...FEATURED_ITEM_ICONS];
  }
  return [selected, ...FEATURED_ITEM_ICONS.slice(0, FEATURED_ITEM_ICONS.length - 1)];
}
