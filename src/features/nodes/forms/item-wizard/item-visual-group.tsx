import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { ItemIconQuickPicker } from '@/features/nodes/components/item-icon-quick-picker';
import { ItemPhotosField } from '@/features/nodes/components/photos/item-photos-field';
import { ITEM_VISUAL_DEFAULTS } from '@/features/nodes/forms/item-wizard/item-wizard.types';
import type { PhotoStart } from '@/features/nodes/services/photo-start';
import { StepHeading } from '@/features/nodes/forms/item-wizard/step-heading';
import { withFieldGroup } from '@/shared/components/form';

type ItemVisualGroupProps = {
  photoSessionId: string;
  photoStart?: PhotoStart;
  onPhotoStart?: () => void;
};

/** Etapa 1 · fotos ou ícone do item. */
export const ItemVisualGroup = withFieldGroup({
  defaultValues: ITEM_VISUAL_DEFAULTS,
  props: {} as ItemVisualGroupProps,
  render: function Render({ group, photoSessionId, photoStart, onPhotoStart }) {
    const { t } = useTranslation(['nodes', 'common']);

    return (
      <View className="gap-5">
        <StepHeading
          subtitle={t('nodes:itemWizard.visualStep.subtitle')}
          title={t('nodes:itemWizard.visualStep.title')}
        />

        <ItemPhotosField
          autoStart={photoStart}
          sessionId={photoSessionId}
          onAutoStart={onPhotoStart}
        />

        <View className="flex-row items-center gap-3">
          <View className="h-px flex-1 bg-border" />
          <Text className="font-sans-semibold text-footnote text-muted-foreground-3">
            {t('nodes:itemWizard.visualStep.orIcon')}
          </Text>
          <View className="h-px flex-1 bg-border" />
        </View>

        <group.Field name="icon">
          {(field) => (
            <ItemIconQuickPicker value={field.state.value} onChange={field.handleChange} />
          )}
        </group.Field>
      </View>
    );
  },
});
