import { z } from 'zod';

export const nodeNameStepSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Informe o nome do item.')
    .max(200, 'Use no máximo 200 caracteres.'),
});

export const nodePhotoStepSchema = z.object({
  image: z
    .object({
      uri: z.string().min(1, 'A foto selecionada é inválida.'),
      mimeType: z.string().optional(),
    })
    .nullable(),
});

export const nodeLocationStepSchema = z.object({
  description: z.string().trim().max(2000, 'Use no máximo 2.000 caracteres.'),
  parentId: z.string().min(1, 'Escolha onde o item foi guardado.'),
});

export const nodeCreateFormSchema = z.object({
  identification: nodeNameStepSchema,
  photo: nodePhotoStepSchema,
  location: nodeLocationStepSchema,
});

export const nodeFormSchema = z.object({
  title: nodeNameStepSchema.shape.title,
  description: nodeLocationStepSchema.shape.description,
});

export type NodeFormValues = z.infer<typeof nodeFormSchema>;
export type NodeCreateFormValues = z.infer<typeof nodeCreateFormSchema>;
