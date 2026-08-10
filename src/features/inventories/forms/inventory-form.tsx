import { useState } from 'react';
import { View } from 'react-native';

import { useCreateInventoryMutation } from '@/features/inventories/hooks/use-create-inventory-mutation';
import { useUpdateInventoryMutation } from '@/features/inventories/hooks/use-update-inventory-mutation';
import { inventoryFormSchema } from '@/features/inventories/schemas/inventory.schema';
import type { Inventory } from '@/features/inventories/types/inventory.types';
import { FormError, useAppForm } from '@/shared/components/form';
import { getApiErrorMessage } from '@/shared/services/api-error';

type InventoryFormProps = {
  inventory?: Inventory;
  onSuccess: (inventory: Inventory) => void;
};

export function InventoryForm({ inventory, onSuccess }: InventoryFormProps) {
  const createMutation = useCreateInventoryMutation();
  const updateMutation = useUpdateInventoryMutation(inventory?.id ?? '');
  const [serverError, setServerError] = useState<string>();
  const form = useAppForm({
    defaultValues: {
      name: inventory?.name ?? '',
      description: inventory?.description ?? '',
    },
    validators: {
      onSubmit: inventoryFormSchema,
    },
    onSubmit: async ({ value }) => {
      setServerError(undefined);

      try {
        const input = {
          name: value.name.trim(),
          description: value.description.trim() || null,
        };
        const savedInventory = inventory
          ? await updateMutation.mutateAsync(input)
          : await createMutation.mutateAsync(input);
        onSuccess(savedInventory);
      } catch (error) {
        setServerError(getApiErrorMessage(error));
      }
    },
  });

  return (
    <View className="gap-5">
      <form.AppField name="name">
        {(field) => (
          <field.TextField
            autoFocus
            label="Nome do inventário"
            maxLength={100}
            placeholder="Ex.: Minha casa"
            returnKeyType="next"
          />
        )}
      </form.AppField>

      <form.AppField name="description">
        {(field) => (
          <field.TextField
            label="Descrição (opcional)"
            maxLength={500}
            multiline
            placeholder="Ex.: Apartamento principal"
          />
        )}
      </form.AppField>

      <FormError message={serverError} />

      <form.AppForm>
        <form.SubmitButton label={inventory ? 'Salvar alterações' : 'Criar inventário'} />
      </form.AppForm>
    </View>
  );
}
