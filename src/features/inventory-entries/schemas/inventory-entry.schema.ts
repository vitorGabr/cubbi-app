import { z } from 'zod';

import { inventoryEntryKinds } from '@/features/inventory-entries/types/inventory-entry.types';

export const inventoryEntryFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Informe o nome do item.')
    .max(200, 'Use no máximo 200 caracteres.'),
  description: z.string().trim().max(2000, 'Use no máximo 2.000 caracteres.'),
  kind: z.enum(inventoryEntryKinds),
  isContainer: z.boolean(),
});

export type InventoryEntryFormValues = z.infer<typeof inventoryEntryFormSchema>;
