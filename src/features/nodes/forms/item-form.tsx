import { useState } from 'react';
import { Text, View } from 'react-native';

import { EnvironmentPickerSheet } from '@/features/nodes/components/environment-picker-sheet';
import { ItemIconPicker } from '@/features/nodes/components/item-icon-picker';
import { ItemPhotosRow } from '@/features/nodes/components/photos/item-photos-row';
import { itemIconOf, withItemIcon, type ItemIconName } from '@/features/nodes/services/item-icon';
import { useCreateNodeMutation } from '@/features/nodes/hooks/use-create-node-mutation';
import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { useUpdateNodeMutation } from '@/features/nodes/hooks/use-update-node-mutation';
import { itemFormSchema } from '@/features/nodes/schemas/node.schema';
import type { Node, NodeImage } from '@/features/nodes/types/node.types';
import { FormError, useAppForm } from '@/shared/components/form';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { Input } from '@/shared/components/ui/input';
import { firstFormError } from '@/shared/lib/form-errors';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ItemFormProps = {
  initialParentId?: string;
  initialTitle?: string;
  node?: Node;
  images?: NodeImage[];
  submitLabel?: string;

  onSuccess: (node: Node) => void;
};

export function ItemForm({
  initialParentId = '',
  initialTitle = '',
  node,
  images = [],
  submitLabel = 'Salvar item',
  onSuccess,
}: ItemFormProps) {
  const [iconDraft, setIconDraft] = useState<ItemIconName>();
  const selectedIcon = iconDraft ?? itemIconOf(node ?? { metadata: {} });
  const [serverError, setServerError] = useState<string>();
  const createMutation = useCreateNodeMutation();
  const updateMutation = useUpdateNodeMutation(node?.id ?? '');
  const rootsQuery = useRootNodesQuery();
  const [pickerVisible, setPickerVisible] = useState(false);

  const form = useAppForm({
    defaultValues: {
      title: node?.title ?? initialTitle,
      parentId: node?.parentId ?? initialParentId,
      description: node?.description ?? '',
    },
    validators: { onSubmit: itemFormSchema },
    onSubmit: async ({ value }) => {
      setServerError(undefined);
      const input = {
        title: value.title.trim(),
        description: value.description.trim() || null,
        ...(iconDraft ? { metadata: withItemIcon(node?.metadata, iconDraft) } : {}),
      };

      try {
        const saved = node
          ? await updateMutation.mutateAsync(input)
          : await createMutation.mutateAsync({ ...input, parentId: value.parentId });

        onSuccess(saved);
      } catch (error) {
        setServerError(getApiErrorMessage(error));
      }
    },
  });

  return (
    <View className="gap-3">
      {node ? <ItemPhotosRow images={images} node={node} /> : null}

      <View className="gap-2 pt-1">
        <Text className="px-1 font-sans-semibold text-[12px] leading-4 text-muted-foreground">
          Ícone
        </Text>
        <ItemIconPicker value={selectedIcon} onChange={setIconDraft} />
        {images.length > 0 ? (
          <Text className="px-1 font-sans text-[12px] text-muted-foreground-3">
            O ícone aparece nas listas quando o item fica sem foto.
          </Text>
        ) : null}
      </View>

      <View className="gap-3 pt-2">
        <form.AppField name="title">
          {(field) => (
            <field.TextField
              autoFocus={!node}
              label="Nome do item"
              leading={<Icon3D name="etiqueta" size={36} />}
              maxLength={200}
              placeholder="Ex.: Chaves de casa"
              returnKeyType="next"
            />
          )}
        </form.AppField>

        <form.Field name="parentId">
          {(field) => {
            const environment = rootsQuery.data?.find((root) => root.id === field.state.value);
            return (
              <Input
                editable={false}
                errorMessage={firstFormError(field.state.meta.errors)}
                label="Onde está?"
                leading={<Icon3D name="localizacao" size={36} />}
                placeholder="Escolher ambiente"
                trailing={
                  <AppIcon
                    colorClassName="accent-muted-foreground-3"
                    name="chevron-right"
                    size={18}
                  />
                }
                value={environment?.title ?? ''}
                onPress={() => {
                  setPickerVisible(true);
                }}
              />
            );
          }}
        </form.Field>

        <form.AppField name="description">
          {(field) => (
            <field.TextField
              label="Observação"
              leading={<Icon3D name="bloco-de-notas" size={36} />}
              maxLength={2000}
              multiline
              placeholder="Ex.: gaveta de cima, caixa azul"
            />
          )}
        </form.AppField>
        <Text className="-mt-1 px-1 font-sans text-[12px] text-muted-foreground-3">
          Observação é opcional. Diga o lugar exato para achar mais rápido.
        </Text>
      </View>

      <FormError message={serverError} />

      <form.AppForm>
        <View className="pt-3">
          <form.SubmitButton label={submitLabel} />
        </View>
      </form.AppForm>

      <form.Subscribe selector={(state) => state.values.parentId}>
        {(parentId) => (
          <EnvironmentPickerSheet
            selectedId={parentId}
            visible={pickerVisible}
            onClose={() => setPickerVisible(false)}
            onConfirm={(environment) => {
              form.setFieldValue('parentId', environment.id);
              setPickerVisible(false);
            }}
          />
        )}
      </form.Subscribe>
    </View>
  );
}
