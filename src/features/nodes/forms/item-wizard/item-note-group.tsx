import { Text, View } from 'react-native';

import { ITEM_NOTE_DEFAULTS } from '@/features/nodes/forms/item-wizard/item-wizard.types';
import { ItemVisualPreview } from '@/features/nodes/forms/item-wizard/item-visual-preview';
import { StepHeading } from '@/features/nodes/forms/item-wizard/step-heading';
import { itemNoteStepSchema } from '@/features/nodes/schemas/node.schema';
import type { ItemIconName } from '@/features/nodes/services/item-icon';
import type { LocalNodeImage } from '@/features/nodes/types/node.types';
import { withFieldGroup } from '@/shared/components/form';
import { Card } from '@/shared/components/ui/card';
import { Chip } from '@/shared/components/ui/chip';
import { Icon3D } from '@/shared/components/ui/icon-3d';

const NOTE_SUGGESTIONS = ['Gaveta de cima', 'Prateleira', 'Caixa', 'Bolso do casaco'] as const;

type ItemNoteGroupProps = {
  icon: ItemIconName;
  photo: LocalNodeImage | null;
  itemTitle: string;
  environmentTitle: string | undefined;
};

/** Etapa 4 · observação opcional e resumo do item. */
export const ItemNoteGroup = withFieldGroup({
  defaultValues: ITEM_NOTE_DEFAULTS,
  props: {} as ItemNoteGroupProps,
  render: function Render({ group, icon, photo, itemTitle, environmentTitle }) {
    return (
      <View className="gap-5">
        <StepHeading
          subtitle="Detalhe o lugar exato. Isso é opcional."
          title="Alguma observação?"
        />

        <group.AppField
          name="description"
          validators={{ onSubmit: itemNoteStepSchema.entries.description }}>
          {(field) => (
            <View className="gap-3.5">
              <field.TextField
                autoFocus
                className="rounded-xl"
                inputClassName="text-[17px] leading-6"
                leading={<Icon3D name="bloco-de-notas" size={36} />}
                maxLength={2000}
                multiline
                placeholder="Ex.: gaveta de cima, dentro da caixa azul"
              />
              <View className="flex-row flex-wrap gap-2">
                {NOTE_SUGGESTIONS.map((suggestion) => (
                  <Chip
                    key={suggestion}
                    label={suggestion}
                    size="sm"
                    onPress={() => field.handleChange(appendNote(field.state.value, suggestion))}
                  />
                ))}
              </View>
            </View>
          )}
        </group.AppField>

        <View className="gap-2.5 pt-1">
          <Text className="font-sans-semibold text-[13px] text-muted-foreground">Resumo</Text>
          <group.Subscribe selector={(state) => state.values.description}>
            {(description) => (
              <Card className="flex-row items-center gap-3.5 px-3.5 py-3">
                <ItemVisualPreview icon={icon} photo={photo} size={56} />
                <View className="min-w-0 flex-1">
                  <Text className="font-sans-bold text-[16px] text-foreground" numberOfLines={1}>
                    {itemTitle.trim() || 'Sem nome'}
                  </Text>
                  <View className="mt-1 flex-row items-center gap-1.5">
                    <Icon3D name="localizacao" size={18} />
                    <Text
                      className="min-w-0 flex-1 font-sans-semibold text-[13px] text-primary"
                      numberOfLines={1}>
                      {summaryLocation(environmentTitle, description)}
                    </Text>
                  </View>
                </View>
              </Card>
            )}
          </group.Subscribe>
        </View>
      </View>
    );
  },
});

function appendNote(current: string, suggestion: string): string {
  const trimmed = current.trim();
  if (!trimmed) return suggestion;
  if (trimmed.toLocaleLowerCase().includes(suggestion.toLocaleLowerCase())) return current;
  return `${trimmed}, ${suggestion.toLocaleLowerCase()}`;
}

function summaryLocation(environmentTitle: string | undefined, description: string): string {
  const note = description.trim();
  const environment = environmentTitle ?? 'Sem ambiente';
  return note ? `${environment} · ${note}` : environment;
}
