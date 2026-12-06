import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import * as v from 'valibot';

import { ItemIconQuickPicker } from '@/features/nodes/components/item-icon-quick-picker';
import { ItemPhotosRow } from '@/features/nodes/components/photos/item-photos-row';
import { itemIconOf, withItemIcon, type ItemIconName } from '@/features/nodes/services/item-icon';
import { useMoveNodeMutation } from '@/features/nodes/hooks/use-move-node-mutation';
import { useNodePathQuery } from '@/features/nodes/hooks/use-node-path-query';
import { listenLocationPick } from '@/features/nodes/services/location-pick-session';
import { trailLabel } from '@/features/nodes/services/location-trail';
import { openLocationPicker } from '@/features/nodes/services/open-location-picker';
import { useUpdateNodeMutation } from '@/features/nodes/hooks/use-update-node-mutation';
import { itemFormSchema } from '@/features/nodes/schemas/node.schema';
import type { Node, NodeImage } from '@/features/nodes/types/node.types';
import { FormError, useAppForm } from '@/shared/components/form';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { Input } from '@/shared/components/ui/input';
import { firstFormError } from '@/shared/lib/form-errors';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ItemFormProps = {
  node: Node;
  images: NodeImage[];
  onSuccess: (node: Node) => void;
};

export function ItemForm({ node, images, onSuccess }: ItemFormProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const [iconDraft, setIconDraft] = useState<ItemIconName>();
  const selectedIcon = iconDraft ?? itemIconOf(node);
  const moveMutation = useMoveNodeMutation(node.id, node.parentId);
  const updateMutation = useUpdateNodeMutation(node.id);
  const pickSession = useId();
  const [pickedId, setPickedId] = useState<string>();
  const locationPathQuery = useNodePathQuery(pickedId ?? node.parentId);
  const locationLabel = trailLabel(locationPathQuery.data ?? []);
  const error = moveMutation.error ?? updateMutation.error;

  const form = useAppForm({
    defaultValues: {
      title: node.title,
      parentId: node.parentId ?? '',
      description: node.description ?? '',
    },
    validators: { onSubmit: itemFormSchema },
    onSubmit: async ({ value }) => {
      const data = v.parse(itemFormSchema, value);
      const input = {
        title: data.title,
        description: data.description || null,
        ...(iconDraft ? { metadata: withItemIcon(node.metadata, iconDraft) } : {}),
      };

      async function save(): Promise<Node> {
        if (data.parentId !== node.parentId) {
          await moveMutation.mutateAsync({ parentId: data.parentId });
        }
        return updateMutation.mutateAsync(input);
      }

      await save().then(onSuccess, () => undefined);
    },
  });

  useEffect(
    () =>
      listenLocationPick(pickSession, (locationId) => {
        setPickedId(locationId);
        form.setFieldValue('parentId', locationId);
      }),
    [pickSession, form],
  );

  return (
    <View className="gap-3">
      <ItemPhotosRow images={images} node={node} />

      <View className="gap-2 pt-1">
        <Text className="px-1 font-sans-semibold text-xs leading-4 text-muted-foreground">
          {t('nodes:itemForm.iconLabel')}
        </Text>
        <ItemIconQuickPicker value={selectedIcon} onChange={setIconDraft} />
        {images.length > 0 ? (
          <Text className="px-1 font-sans text-xs text-muted-foreground-3">
            {t('nodes:itemForm.iconHint')}
          </Text>
        ) : null}
      </View>

      <View className="gap-3 pt-2">
        <form.AppField name="title">
          {(field) => (
            <field.TextField
              label={t('nodes:itemForm.nameLabel')}
              leading={<GlyphTile name="etiqueta" size={36} />}
              maxLength={200}
              placeholder={t('nodes:itemForm.namePlaceholder')}
              returnKeyType="next"
            />
          )}
        </form.AppField>

        <form.Field name="parentId">
          {(field) => {
            return (
              <Input
                editable={false}
                errorMessage={firstFormError(field.state.meta.errors)}
                label={t('nodes:itemForm.whereLabel')}
                leading={<GlyphTile name="localizacao" size={36} />}
                placeholder={t('nodes:itemForm.wherePlaceholder')}
                trailing={
                  <AppIcon
                    colorClassName="accent-muted-foreground-3"
                    name="chevron-right"
                    size={18}
                  />
                }
                value={locationLabel}
                onPress={() =>
                  openLocationPicker({
                    nodeId: node.id,
                    currentId: field.state.value || undefined,
                    session: pickSession,
                  })
                }
              />
            );
          }}
        </form.Field>

        <form.AppField name="description">
          {(field) => (
            <field.TextField
              label={t('nodes:itemForm.noteLabel')}
              leading={<GlyphTile name="bloco-de-notas" size={36} />}
              maxLength={2000}
              multiline
              placeholder={t('nodes:itemForm.notePlaceholder')}
            />
          )}
        </form.AppField>
        <Text className="-mt-1 px-1 font-sans text-xs text-muted-foreground-3">
          {t('nodes:itemForm.noteHint')}
        </Text>
      </View>

      <FormError message={error ? getApiErrorMessage(error) : undefined} />

      <form.AppForm>
        <View className="pt-3">
          <form.SubmitButton label={t('nodes:itemForm.saveChanges')} />
        </View>
      </form.AppForm>
    </View>
  );
}
