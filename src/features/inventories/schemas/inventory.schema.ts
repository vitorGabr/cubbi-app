import { z } from 'zod';

export const inventoryFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Informe o nome do inventário.')
    .max(200, 'Use no máximo 200 caracteres.'),
  description: z.string().trim().max(2000, 'Use no máximo 2.000 caracteres.'),
});

export type InventoryFormValues = z.infer<typeof inventoryFormSchema>;
