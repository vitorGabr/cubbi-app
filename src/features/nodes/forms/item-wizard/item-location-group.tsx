import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import {
  CreateEnvironmentCard,
  EnvironmentChoiceCard,
} from '@/features/nodes/components/environment-choice-card';
import { EnvironmentQuickCreate } from '@/features/nodes/components/environment-quick-create';
import { ITEM_LOCATION_DEFAULTS } from '@/features/nodes/forms/item-wizard/item-wizard.types';
import { StepHeading } from '@/features/nodes/forms/item-wizard/step-heading';
import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { itemLocationStepSchema } from '@/features/nodes/schemas/node.schema';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { withFieldGroup } from '@/shared/components/form';
import { SearchBar } from '@/shared/components/ui/search-bar';
import { firstFormError } from '@/shared/lib/form-errors';

type ItemLocationGroupProps = {
  itemTitle: string;
};

export const ItemLocationGroup = withFieldGroup({
  defaultValues: ITEM_LOCATION_DEFAULTS,
  props: {} as ItemLocationGroupProps,
  render: function Render({ group, itemTitle }) {
    const { t } = useTranslation(['nodes', 'common']);
    const rootsQuery = useRootNodesQuery();
    const [query, setQuery] = useState('');
    const [creating, setCreating] = useState(false);

    const normalizedQuery = query.trim().toLocaleLowerCase();
    const environments = (rootsQuery.data ?? []).filter(
      (node) => !normalizedQuery || node.title.toLocaleLowerCase().includes(normalizedQuery),
    );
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

        <SearchBar
          placeholder={t('nodes:environments.picker.searchPlaceholder')}
          size="md"
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
        />

        <group.Field
          name="parentId"
          validators={{ onSubmit: itemLocationStepSchema.entries.parentId }}>
          {(field) => {
            const error = firstFormError(field.state.meta.errors);
            return (
              <View className="gap-3">
                {rootsQuery.isLoading ? (
                  <LoadingState label={t('nodes:environments.loading')} />
                ) : (
                  <View className="flex-row flex-wrap gap-3">
                    {environments.map((node) => (
                      <EnvironmentChoiceCard
                        className="w-[47%] grow"
                        key={node.id}
                        node={node}
                        selected={node.id === field.state.value}
                        onPress={() => field.handleChange(node.id)}
                      />
                    ))}
                    {normalizedQuery ? null : (
                      <CreateEnvironmentCard
                        className="w-[47%] grow"
                        onPress={() => setCreating(true)}
                      />
                    )}
                  </View>
                )}
                {environments.length === 0 && normalizedQuery && !rootsQuery.isLoading ? (
                  <Text className="px-1 py-2 text-center font-sans text-sm text-muted-foreground">
                    {t('nodes:environments.picker.noMatch', { query: query.trim() })}
                  </Text>
                ) : null}
                {creating ? (
                  <EnvironmentQuickCreate
                    onCancel={() => setCreating(false)}
                    onCreated={(node) => {
                      field.handleChange(node.id);
                      setCreating(false);
                      setQuery('');
                    }}
                  />
                ) : null}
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
