import { z } from 'zod';

import { ENVIRONMENT_ICONS } from '@/shared/components/ui/icon-3d/icon-3d.catalog';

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
  /** Vazio é válido: o item nasce no topo da árvore e entra na lista de "sem local". */
  parentId: z.string(),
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

const environmentIconNames = ENVIRONMENT_ICONS.map((entry) => entry.name);

export const environmentFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Informe o nome do ambiente.')
    .max(200, 'Use no máximo 200 caracteres.'),
  icon: z.enum(environmentIconNames, 'Escolha um ícone.'),
});

/** Formulário único de item da v2: nome, ambiente obrigatório e observação livre. */
export const itemFormSchema = z.object({
  title: nodeNameStepSchema.shape.title,
  parentId: z.string().min(1, 'Escolha em qual ambiente o item está.'),
  description: nodeLocationStepSchema.shape.description,
});

export type ItemFormValues = z.infer<typeof itemFormSchema>;
export type EnvironmentFormValues = z.infer<typeof environmentFormSchema>;
export type NodeFormValues = z.infer<typeof nodeFormSchema>;
export type NodeCreateFormValues = z.infer<typeof nodeCreateFormSchema>;
