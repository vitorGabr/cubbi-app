import { useState } from 'react';
import { Text, View } from 'react-native';

import { EnvironmentPickerSheet } from '@/features/nodes/components/environment-picker-sheet';
import { ItemPhotoBox } from '@/features/nodes/components/item-photo-box';
import { ItemIconPicker } from '@/features/nodes/components/item-icon-picker';
import { itemIconOf, withItemIcon, type ItemIconName } from '@/features/nodes/services/item-icon';
import { Chip } from '@/shared/components/ui/chip';
import { useCreateNodeMutation } from '@/features/nodes/hooks/use-create-node-mutation';
import { useSaveNodePhotoMutation } from '@/features/nodes/hooks/use-node-image-mutations';
import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { useUpdateNodeMutation } from '@/features/nodes/hooks/use-update-node-mutation';
import { itemFormSchema } from '@/features/nodes/schemas/node.schema';
import {
  resolveNodePhotoEdit,
  type NodePhotoDraft,
} from '@/features/nodes/services/node-photo-edit';
import type { Node, NodeImage } from '@/features/nodes/types/node.types';
import { FormError, useAppForm } from '@/shared/components/form';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { Input } from '@/shared/components/ui/input';
import { colors } from '@/shared/design/theme';
import { firstFormError } from '@/shared/lib/form-errors';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ItemFormProps = {
  /** Ambiente pré-selecionado (vindo do detalhe do ambiente). Ignorado na edição. */
  initialParentId?: string;
  initialTitle?: string;
  node?: Node;
  images?: NodeImage[];
  submitLabel?: string;
  /** `photoFailed` avisa quando o item foi salvo mas a foto não subiu. */
  onSuccess: (node: Node, result: { photoFailed: boolean }) => void;
};

/** Formulário único de item (criação e edição): foto, nome, ambiente e observação. */
export function ItemForm({
  initialParentId = '',
  initialTitle = '',
  node,
  images = [],
  submitLabel = 'Salvar item',
  onSuccess,
}: ItemFormProps) {
  const [photoDraft, setPhotoDraft] = useState<NodePhotoDraft>();
  const [iconDraft, setIconDraft] = useState<ItemIconName>();
  const [visualMode, setVisualMode] = useState<'photo' | 'icon'>(
    node?.metadata.icon && images.length === 0 ? 'icon' : 'photo',
  );
  const selectedIcon = iconDraft ?? itemIconOf(node ?? { metadata: {} });
  const [serverError, setServerError] = useState<string>();
  const createMutation = useCreateNodeMutation();
  const updateMutation = useUpdateNodeMutation(node?.id ?? '');
  const savePhotoMutation = useSaveNodePhotoMutation();
  const rootsQuery = useRootNodesQuery();
  const [pickerVisible, setPickerVisible] = useState(false);
  const photoEdit = resolveNodePhotoEdit(images, photoDraft);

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

        let photoFailed = false;
        if (photoDraft !== undefined) {
          try {
            await savePhotoMutation.mutateAsync({
              nodeId: saved.id,
              parentId: saved.parentId,
              upload: photoEdit.upload,
              removeImageIds: photoEdit.removeImageIds,
            });
          } catch {
            photoFailed = true;
          }
        }

        onSuccess(saved, { photoFailed });
      } catch (error) {
        setServerError(getApiErrorMessage(error));
      }
    },
  });

  return (
    <View className="gap-3">
      <View className="flex-row gap-2">
        <Chip
          label="Foto"
          selected={visualMode === 'photo'}
          onPress={() => setVisualMode('photo')}
        />
        <Chip
          label="Ícone"
          selected={visualMode === 'icon'}
          onPress={() => {
            setVisualMode('icon');
            setIconDraft(selectedIcon);
          }}
        />
      </View>
      {visualMode === 'icon' ? (
        <View className="gap-3">
          <ItemIconPicker value={selectedIcon} onChange={setIconDraft} />
          {photoEdit.preview ? (
            <Text className="font-sans text-[13px] text-muted-foreground">
              A foto será a capa do item. Para usar só o ícone, remova a foto na aba Foto.
            </Text>
          ) : null}
        </View>
      ) : (
        <ItemPhotoBox
          value={photoEdit.preview}
          onChange={(image) => {
            // Descartar a seleção nova volta para a foto salva; remover a salva é `null`.
            setPhotoDraft(image ?? (photoDraft ? undefined : null));
          }}
        />
      )}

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
                  <AppIcon color={colors.mutedForeground3} name="chevron-right" size={18} />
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
          <form.SubmitButton label={submitLabel} pending={savePhotoMutation.isPending} />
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
