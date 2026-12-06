import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ITEM_NAME_DEFAULTS } from '@/features/nodes/forms/item-wizard/item-wizard.types';
import { ItemVisualPreview } from '@/features/nodes/forms/item-wizard/item-visual-preview';
import { StepHeading } from '@/features/nodes/forms/item-wizard/step-heading';
import { itemNameStepSchema } from '@/features/nodes/schemas/node.schema';
import { type ItemIconName, itemNameSuggestions } from '@/features/nodes/services/item-icon';
import type { LocalNodeImage } from '@/features/nodes/types/node.types';
import { withFieldGroup } from '@/shared/components/form';
import { Chip } from '@/shared/components/ui/chip';
import { GlyphTile } from '@/shared/components/ui/glyph';

type ItemNameGroupProps = {
  icon: ItemIconName;
  photo: LocalNodeImage | null;
  onSubmitEditing: () => void;
};

/** Etapa 2 · nome do item. */
export const ItemNameGroup = withFieldGroup({
  defaultValues: ITEM_NAME_DEFAULTS,
  props: {} as ItemNameGroupProps,
  render: function Render({ group, icon, photo, onSubmitEditing }) {
    const { t } = useTranslation(['nodes', 'common']);
    return (
      <View className="gap-6">
        <View className="items-center">
          <ItemVisualPreview icon={icon} photo={photo} size={96} />
        </View>
        <StepHeading
          align="center"
          subtitle={t('nodes:itemWizard.nameStep.subtitle')}
          title={t('nodes:itemWizard.nameStep.title')}
        />

        <group.AppField name="title" validators={{ onSubmit: itemNameStepSchema.entries.title }}>
          {(field) => (
            <View className="gap-3.5">
              <field.TextField
                autoFocus
                className="min-h-[64px] rounded-xl"
                inputClassName="text-xl leading-6.5 font-sans-bold"
                leading={<GlyphTile name="etiqueta" size={36} />}
                maxLength={200}
                placeholder={t('nodes:itemWizard.nameStep.placeholder')}
                returnKeyType="next"
                onSubmitEditing={onSubmitEditing}
              />
              <View className="flex-row flex-wrap gap-2">
                {itemNameSuggestions(icon).map((suggestion) => (
                  <Chip
                    key={suggestion}
                    label={suggestion}
                    selected={field.state.value.trim() === suggestion}
                    size="sm"
                    onPress={() => field.handleChange(suggestion)}
                  />
                ))}
              </View>
            </View>
          )}
        </group.AppField>
      </View>
    );
  },
});
