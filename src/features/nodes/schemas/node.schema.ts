import * as v from 'valibot';

import { ITEM_ICONS } from '@/features/nodes/services/item-icon';
import { ENVIRONMENT_ICONS } from '@/shared/components/ui/icon-3d/icon-3d.catalog';

export const nodeNameStepSchema = v.object({
  title: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, 'Informe o nome do item.'),
    v.maxLength(200, 'Use no máximo 200 caracteres.'),
  ),
});

export const nodePhotoStepSchema = v.object({
  image: v.nullable(
    v.object({
      uri: v.pipe(v.string(), v.minLength(1, 'A foto selecionada é inválida.')),
      mimeType: v.optional(v.string()),
    }),
  ),
});

export const nodeLocationStepSchema = v.object({
  description: v.pipe(v.string(), v.trim(), v.maxLength(2000, 'Use no máximo 2.000 caracteres.')),

  parentId: v.string(),
});

export const nodeCreateFormSchema = v.object({
  identification: nodeNameStepSchema,
  photo: nodePhotoStepSchema,
  location: nodeLocationStepSchema,
});

export const nodeFormSchema = v.object({
  title: nodeNameStepSchema.entries.title,
  description: nodeLocationStepSchema.entries.description,
});

const environmentIconNames = ENVIRONMENT_ICONS.map((entry) => entry.name);

export const environmentFormSchema = v.object({
  title: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, 'Informe o nome do ambiente.'),
    v.maxLength(200, 'Use no máximo 200 caracteres.'),
  ),
  icon: v.picklist(environmentIconNames, 'Escolha um ícone.'),
});

export const itemFormSchema = v.object({
  title: nodeNameStepSchema.entries.title,
  parentId: v.pipe(v.string(), v.minLength(1, 'Escolha em qual ambiente o item está.')),
  description: nodeLocationStepSchema.entries.description,
});

export type ItemFormValues = v.InferOutput<typeof itemFormSchema>;
export type EnvironmentFormValues = v.InferOutput<typeof environmentFormSchema>;
export type NodeFormValues = v.InferOutput<typeof nodeFormSchema>;
export type NodeCreateFormValues = v.InferOutput<typeof nodeCreateFormSchema>;

const itemIconNames = ITEM_ICONS.map((icon) => icon.name);

export const itemVisualStepSchema = v.object({
  icon: v.picklist(itemIconNames, 'Escolha um ícone.'),
  photo: nodePhotoStepSchema.entries.image,
});

export const itemNameStepSchema = v.object({
  title: nodeNameStepSchema.entries.title,
});

export const itemLocationStepSchema = v.object({
  parentId: itemFormSchema.entries.parentId,
});

export const itemNoteStepSchema = v.object({
  description: nodeLocationStepSchema.entries.description,
});

export const itemWizardSchema = v.object({
  visual: itemVisualStepSchema,
  name: itemNameStepSchema,
  location: itemLocationStepSchema,
  note: itemNoteStepSchema,
});

export type ItemWizardValues = v.InferOutput<typeof itemWizardSchema>;
