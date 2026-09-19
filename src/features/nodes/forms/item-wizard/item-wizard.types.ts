import type { ItemWizardValues } from '@/features/nodes/schemas/node.schema';
import { DEFAULT_ITEM_ICON } from '@/features/nodes/services/item-icon';

/** As fotos não passam pelo formulário: ficam no rascunho de fotos do cadastro. */
export const ITEM_VISUAL_DEFAULTS: ItemWizardValues['visual'] = { icon: DEFAULT_ITEM_ICON };
export const ITEM_NAME_DEFAULTS: ItemWizardValues['name'] = { title: '' };
export const ITEM_LOCATION_DEFAULTS: ItemWizardValues['location'] = { parentId: '' };
export const ITEM_NOTE_DEFAULTS: ItemWizardValues['note'] = { description: '' };

export const ITEM_WIZARD_STEPS = ['visual', 'name', 'location', 'note'] as const;

export type ItemWizardStep = (typeof ITEM_WIZARD_STEPS)[number];
