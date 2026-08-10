import { Alert, Text, View } from 'react-native';
import { useState } from 'react';

import { EntryImagePicker } from '@/features/inventory-entries/components/entry-image-picker';
import {
  inventoryEntryKindIcons,
  inventoryEntryKindLabels,
} from '@/features/inventory-entries/components/inventory-entry-kind';
import { useUploadEntryImageMutation } from '@/features/inventory-entries/hooks/use-entry-image-mutations';
import { useCreateInventoryEntryMutation } from '@/features/inventory-entries/hooks/use-create-inventory-entry-mutation';
import { useUpdateInventoryEntryMutation } from '@/features/inventory-entries/hooks/use-update-inventory-entry-mutation';
import { inventoryEntryFormSchema } from '@/features/inventory-entries/schemas/inventory-entry.schema';
import type {
  InventoryEntry,
  InventoryEntryKind,
  LocalEntryImage,
} from '@/features/inventory-entries/types/inventory-entry.types';
import { inventoryEntryKinds } from '@/features/inventory-entries/types/inventory-entry.types';
import { FormError, useAppForm, type ChipSelectOption } from '@/shared/components/form';
import { Divider } from '@/shared/components/ui/divider';
import { getApiErrorMessage } from '@/shared/services/api-error';

type InventoryEntryFormProps = {
  inventoryId: string;
  parentId: string | null;
  entry?: InventoryEntry;
  onSuccess: (entry: InventoryEntry) => void;
};

const kindOptions: readonly ChipSelectOption<InventoryEntryKind>[] = inventoryEntryKinds.map(
  (kind) => ({
    value: kind,
    label: inventoryEntryKindLabels[kind],
    icon: inventoryEntryKindIcons[kind],
  }),
);

export function InventoryEntryForm({
  inventoryId,
  parentId,
  entry,
  onSuccess,
}: InventoryEntryFormProps) {
  const [image, setImage] = useState<LocalEntryImage>();
  const [serverError, setServerError] = useState<string>();
  const createMutation = useCreateInventoryEntryMutation(inventoryId);
  const updateMutation = useUpdateInventoryEntryMutation(inventoryId, entry?.id ?? '', parentId);
  const uploadMutation = useUploadEntryImageMutation(inventoryId);
  const form = useAppForm({
    defaultValues: {
      title: entry?.title ?? '',
      description: entry?.description ?? '',
      kind: entry?.kind ?? ('item' as InventoryEntryKind),
      isContainer: entry?.isContainer ?? false,
    },
    validators: {
      onSubmit: inventoryEntryFormSchema,
    },
    onSubmit: async ({ value }) => {
      setServerError(undefined);

      try {
        const input = {
          title: value.title.trim(),
          description: value.description.trim() || null,
          kind: value.kind,
          isContainer: value.isContainer,
        };
        const savedEntry = entry
          ? await updateMutation.mutateAsync(input)
          : await createMutation.mutateAsync({ ...input, parentId });

        if (image) {
          try {
            await uploadMutation.mutateAsync({ entryId: savedEntry.id, image });
          } catch (error) {
            Alert.alert('Item salvo sem a foto', getApiErrorMessage(error));
          }
        }

        onSuccess(savedEntry);
      } catch (error) {
        setServerError(getApiErrorMessage(error));
      }
    },
  });

  return (
    <View className="gap-5">
      <form.AppField name="title">
        {(field) => (
          <field.TextField
            autoFocus={!entry}
            label="Nome do item"
            maxLength={200}
            placeholder="Ex.: Óculos de sol"
          />
        )}
      </form.AppField>

      <View className="gap-2">
        <Text className="font-jakarta-bold text-[13px] text-label">Onde guardou?</Text>
        <EntryImagePicker value={image} onChange={setImage} />
        <Divider className="px-1 py-0.5" label="ou descreva" />
        <form.AppField name="description">
          {(field) => (
            <field.TextField
              label="Descrição do local"
              maxLength={2000}
              multiline
              placeholder="Ex.: no bolso da mochila cinza…"
            />
          )}
        </form.AppField>
      </View>

      <form.AppField name="kind">
        {(field) => (
          <field.ChipSelectField
            label="Tipo"
            options={kindOptions}
            onSelect={(kind) => {
              if (kind !== 'item') {
                form.setFieldValue('isContainer', true);
              }
            }}
          />
        )}
      </form.AppField>

      <form.AppField name="isContainer">
        {(field) => (
          <field.SwitchField
            hint="Ative para cômodos, armários, caixas e pastas."
            label="Pode guardar outros itens"
          />
        )}
      </form.AppField>

      <FormError message={serverError} />

      <form.AppForm>
        <form.SubmitButton
          label={entry ? 'Salvar alterações' : 'Salvar item'}
          pending={uploadMutation.isPending}
        />
      </form.AppForm>
    </View>
  );
}
