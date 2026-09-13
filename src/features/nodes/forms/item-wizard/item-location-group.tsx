import { useState } from 'react';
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

/** Etapa 3 · ambiente onde o item está guardado. */
export const ItemLocationGroup = withFieldGroup({
  defaultValues: ITEM_LOCATION_DEFAULTS,
  props: {} as ItemLocationGroupProps,
  render: function Render({ group, itemTitle }) {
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
          subtitle="Escolha o ambiente onde você guardou."
          title={title ? `Onde está “${title}”?` : 'Onde está o item?'}
        />

        <SearchBar
          placeholder="Buscar ambiente"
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
                  <LoadingState label="Carregando ambientes..." />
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
                  <Text className="px-1 py-2 text-center font-sans text-[14px] text-muted-foreground">
                    Nenhum ambiente com “{query.trim()}”.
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
                    className="px-1 font-sans-medium text-[13px] text-destructive-foreground">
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
