import { z } from 'zod';

export const inventoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Informe o nome do inventário.')
    .max(100, 'Use no máximo 100 caracteres.'),
  description: z.string().trim().max(500, 'Use no máximo 500 caracteres.'),
});

export type InventoryFormValues = z.infer<typeof inventoryFormSchema>;
