import { DEFAULT_ITEM_ICON, type ItemIconName } from '@/features/nodes/services/item-icon';

/** As fotos não passam pelo formulário: ficam no rascunho de fotos do cadastro. */
export type ItemVisualValues = {
  icon: ItemIconName;
};

export type ItemNameValues = {
  title: string;
};

export type ItemLocationValues = {
  parentId: string;
};

export type ItemNoteValues = {
  description: string;
};

/** Valores do cadastro em etapas, um grupo por tela. */
export type ItemWizardValues = {
  visual: ItemVisualValues;
  name: ItemNameValues;
  location: ItemLocationValues;
  note: ItemNoteValues;
};

export const ITEM_VISUAL_DEFAULTS: ItemVisualValues = { icon: DEFAULT_ITEM_ICON };
export const ITEM_NAME_DEFAULTS: ItemNameValues = { title: '' };
export const ITEM_LOCATION_DEFAULTS: ItemLocationValues = { parentId: '' };
export const ITEM_NOTE_DEFAULTS: ItemNoteValues = { description: '' };

export const ITEM_WIZARD_STEPS = ['visual', 'name', 'location', 'note'] as const;

export type ItemWizardStep = (typeof ITEM_WIZARD_STEPS)[number];
