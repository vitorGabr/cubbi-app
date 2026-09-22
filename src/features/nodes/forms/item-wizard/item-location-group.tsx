import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { LocationBrowser } from '@/features/nodes/components/location-browser';
import { ITEM_LOCATION_DEFAULTS } from '@/features/nodes/forms/item-wizard/item-wizard.types';
import { StepHeading } from '@/features/nodes/forms/item-wizard/step-heading';
import { itemLocationStepSchema } from '@/features/nodes/schemas/node.schema';
import { withFieldGroup } from '@/shared/components/form';
import { firstFormError } from '@/shared/lib/form-errors';

type ItemLocationGroupProps = {
  itemTitle: string;
};

export const ItemLocationGroup = withFieldGroup({
  defaultValues: ITEM_LOCATION_DEFAULTS,
  props: {} as ItemLocationGroupProps,
  render: function Render({ group, itemTitle }) {
    const { t } = useTranslation(['nodes', 'common']);
    const title = itemTitle.trim();

    return (
      <View className="gap-4">
        <StepHeading
          subtitle={t('nodes:itemWizard.locationStep.subtitle')}
          title={
            title
              ? t('nodes:itemWizard.locationStep.title', { itemTitle: title })
              : t('nodes:itemWizard.locationStep.titleFallback')
          }
        />

        <group.Field
          name="parentId"
          validators={{ onSubmit: itemLocationStepSchema.entries.parentId }}>
          {(field) => {
            const error = firstFormError(field.state.meta.errors);
            return (
              <View className="gap-3">
                <LocationBrowser
                  layout="grid"
                  selectedId={field.state.value}
                  onChange={(trail) => field.handleChange(trail.at(-1)?.id ?? '')}
                />
                {error ? (
                  <Text
                    accessibilityLiveRegion="polite"
                    className="px-1 font-sans-medium text-footnote text-destructive-foreground">
                    {error}
                  </Text>
                ) : null}
              </View>
            );
          }}
        </group.Field>
      </View>
    );
  },
});
