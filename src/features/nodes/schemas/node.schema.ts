import * as v from 'valibot';

import { ITEM_ICONS } from '@/features/nodes/services/item-icon';
import { ENVIRONMENT_ICONS } from '@/shared/components/ui/icon-3d/icon-3d.catalog';

const itemTitleSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1, 'Informe o nome do item.'),
  v.maxLength(200, 'Use no máximo 200 caracteres.'),
);

const itemDescriptionSchema = v.pipe(
  v.string(),
  v.trim(),
  v.maxLength(2000, 'Use no máximo 2.000 caracteres.'),
);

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
  title: itemTitleSchema,
  parentId: v.pipe(v.string(), v.minLength(1, 'Escolha em qual ambiente o item está.')),
  description: itemDescriptionSchema,
});

const itemIconNames = ITEM_ICONS.map((icon) => icon.name);

export const itemVisualStepSchema = v.object({
  icon: v.picklist(itemIconNames, 'Escolha um ícone.'),
});

export const itemNameStepSchema = v.object({
  title: itemTitleSchema,
});

export const itemLocationStepSchema = v.object({
  parentId: itemFormSchema.entries.parentId,
});

export const itemNoteStepSchema = v.object({
  description: itemDescriptionSchema,
});

export const itemWizardSchema = v.object({
  visual: itemVisualStepSchema,
  name: itemNameStepSchema,
  location: itemLocationStepSchema,
  note: itemNoteStepSchema,
});

export type ItemWizardValues = v.InferOutput<typeof itemWizardSchema>;
