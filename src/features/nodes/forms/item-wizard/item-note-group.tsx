import { useTranslation } from 'react-i18next';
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
import { GlyphTile } from '@/shared/components/ui/glyph';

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
    const { t } = useTranslation(['nodes', 'common']);
    return (
      <View className="gap-5">
        <StepHeading
          subtitle={t('nodes:itemWizard.noteStep.subtitle')}
          title={t('nodes:itemWizard.noteStep.title')}
        />

        <group.AppField
          name="description"
          validators={{ onSubmit: itemNoteStepSchema.entries.description }}>
          {(field) => (
            <View className="gap-3.5">
              <field.TextField
                autoFocus
                className="rounded-xl"
                inputClassName="text-body leading-6"
                leading={<GlyphTile name="bloco-de-notas" size={36} />}
                maxLength={2000}
                multiline
                placeholder={t('nodes:itemWizard.noteStep.placeholder')}
              />
              <View className="flex-row flex-wrap gap-2">
                {t('nodes:itemWizard.noteStep.suggestions', { returnObjects: true }).map(
                  (suggestion) => (
                    <Chip
                      key={suggestion}
                      label={suggestion}
                      size="sm"
                      onPress={() => field.handleChange(appendNote(field.state.value, suggestion))}
                    />
                  ),
                )}
              </View>
            </View>
          )}
        </group.AppField>

        <View className="gap-2.5 pt-1">
          <Text className="font-sans-semibold text-footnote text-muted-foreground">
            {t('nodes:itemWizard.noteStep.summary')}
          </Text>
          <group.Subscribe selector={(state) => state.values.description}>
            {(description) => (
              <Card className="flex-row items-center gap-3.5 px-3.5 py-3">
                <ItemVisualPreview icon={icon} photo={photo} size={56} />
                <View className="min-w-0 flex-1">
                  <Text className="font-sans-bold text-base text-foreground" numberOfLines={1}>
                    {itemTitle.trim() || t('nodes:itemWizard.noteStep.noName')}
                  </Text>
                  <View className="mt-1 flex-row items-center gap-1.5">
                    <GlyphTile name="localizacao" size={18} />
                    <Text
                      className="min-w-0 flex-1 font-sans-semibold text-footnote text-primary"
                      numberOfLines={1}>
                      {summaryLocation(
                        environmentTitle ?? t('nodes:itemWizard.noteStep.noEnvironment'),
                        description,
                      )}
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

function summaryLocation(environment: string, description: string): string {
  const note = description.trim();
  return note ? `${environment} · ${note}` : environment;
}
