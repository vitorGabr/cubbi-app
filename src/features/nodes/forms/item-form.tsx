import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import * as v from 'valibot';

import { LocationPickerSheet } from '@/features/nodes/components/location-picker-sheet';
import { ItemIconPicker } from '@/features/nodes/components/item-icon-picker';
import { ItemPhotosRow } from '@/features/nodes/components/photos/item-photos-row';
import { itemIconOf, withItemIcon, type ItemIconName } from '@/features/nodes/services/item-icon';
import { useMoveNodeMutation } from '@/features/nodes/hooks/use-move-node-mutation';
import { useNodePathQuery } from '@/features/nodes/hooks/use-node-path-query';
import { trailLabel } from '@/features/nodes/services/location-trail';
import { useUpdateNodeMutation } from '@/features/nodes/hooks/use-update-node-mutation';
import { itemFormSchema } from '@/features/nodes/schemas/node.schema';
import type { Node, NodeImage, NodePathItem } from '@/features/nodes/types/node.types';
import { FormError, useAppForm } from '@/shared/components/form';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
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
  const parentPathQuery = useNodePathQuery(node.parentId);
  const [pickedTrail, setPickedTrail] = useState<NodePathItem[]>();
  const [pickerVisible, setPickerVisible] = useState(false);
  const locationLabel = trailLabel(pickedTrail ?? parentPathQuery.data ?? []);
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

  return (
    <View className="gap-3">
      <ItemPhotosRow images={images} node={node} />

      <View className="gap-2 pt-1">
        <Text className="px-1 font-sans-semibold text-xs leading-4 text-muted-foreground">
          {t('nodes:itemForm.iconLabel')}
        </Text>
        <ItemIconPicker value={selectedIcon} onChange={setIconDraft} />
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
              leading={<Icon3D name="etiqueta" size={36} />}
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
                leading={<Icon3D name="localizacao" size={36} />}
                placeholder={t('nodes:itemForm.wherePlaceholder')}
                trailing={
                  <AppIcon
                    colorClassName="accent-muted-foreground-3"
                    name="chevron-right"
                    size={18}
                  />
                }
                value={locationLabel}
                onPress={() => setPickerVisible(true)}
              />
            );
          }}
        </form.Field>

        <form.AppField name="description">
          {(field) => (
            <field.TextField
              label={t('nodes:itemForm.noteLabel')}
              leading={<Icon3D name="bloco-de-notas" size={36} />}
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

      <form.Subscribe selector={(state) => state.values.parentId}>
        {(parentId) => (
          <LocationPickerSheet
            excludeId={node.id}
            selectedId={parentId}
            visible={pickerVisible}
            onClose={() => setPickerVisible(false)}
            onConfirm={(trail) => {
              form.setFieldValue('parentId', trail.at(-1)?.id ?? '');
              setPickedTrail(trail);
              setPickerVisible(false);
            }}
          />
        )}
      </form.Subscribe>
    </View>
  );
}
