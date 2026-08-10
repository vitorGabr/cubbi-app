import { useState } from 'react';
import { View } from 'react-native';

import { useCreateInventoryMutation } from '@/features/inventories/hooks/use-create-inventory-mutation';
import { inventoryFormSchema } from '@/features/inventories/schemas/inventory.schema';
import { useUpdateNodeMutation } from '@/features/nodes/hooks/use-update-node-mutation';
import type { Node } from '@/features/nodes/types/node.types';
import { FormError, useAppForm } from '@/shared/components/form';
import { getApiErrorMessage } from '@/shared/services/api-error';

type InventoryFormProps = {
  /** Node raiz sendo editado; ausente ao criar um inventário. */
  inventory?: Node;
  onSuccess: (inventory: Node) => void;
};

export function InventoryForm({ inventory, onSuccess }: InventoryFormProps) {
  const createMutation = useCreateInventoryMutation();
  // Editar um inventário é editar o node raiz — não há mais `PATCH /inventories/:id`.
  const updateMutation = useUpdateNodeMutation(inventory?.id ?? '');
  const [serverError, setServerError] = useState<string>();
  const form = useAppForm({
    defaultValues: {
      title: inventory?.title ?? '',
      description: inventory?.description ?? '',
    },
    validators: {
      onSubmit: inventoryFormSchema,
    },
    onSubmit: async ({ value }) => {
      setServerError(undefined);

      try {
        const input = {
          title: value.title.trim(),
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
      <form.AppField name="title">
        {(field) => (
          <field.TextField
            autoFocus
            label="Nome do inventário"
            maxLength={200}
            placeholder="Ex.: Minha casa"
            returnKeyType="next"
          />
        )}
      </form.AppField>

      <form.AppField name="description">
        {(field) => (
          <field.TextField
            label="Descrição (opcional)"
            maxLength={2000}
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
