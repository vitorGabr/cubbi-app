import * as v from 'valibot';

import { ITEM_ICONS } from '@/features/nodes/services/item-icon';
import { ENVIRONMENT_ICONS } from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import { t } from '@/shared/i18n/translate';

const itemTitleSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1, () => t('nodes:itemForm.titleRequired')),
  v.maxLength(200, () => t('nodes:itemForm.titleMax')),
);

const itemDescriptionSchema = v.pipe(
  v.string(),
  v.trim(),
  v.maxLength(2000, () => t('nodes:itemForm.descriptionMax')),
);

const environmentIconNames = ENVIRONMENT_ICONS.map((entry) => entry.name);

export const environmentFormSchema = v.object({
  title: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, () => t('nodes:environments.form.nameRequired')),
    v.maxLength(200, () => t('nodes:environments.form.nameMax')),
  ),
  icon: v.picklist(environmentIconNames, () => t('nodes:environments.form.iconRequired')),
});

export const itemFormSchema = v.object({
  title: itemTitleSchema,
  parentId: v.pipe(
    v.string(),
    v.minLength(1, () => t('nodes:itemForm.parentRequired')),
  ),
  description: itemDescriptionSchema,
});

const itemIconNames = ITEM_ICONS.map((icon) => icon.name);

export const itemVisualStepSchema = v.object({
  icon: v.picklist(itemIconNames, () => t('nodes:itemForm.iconRequired')),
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
