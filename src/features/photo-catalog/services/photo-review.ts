import { DEFAULT_ITEM_ICON, guessItemIcon } from '@/features/nodes/services/item-icon';
import type {
  PhotoItem,
  PhotoItemDraft,
  PhotoItemToSave,
} from '@/features/photo-catalog/types/photo-catalog.types';

export const MAX_ITEMS_PER_SAVE = 50;
export const MAX_ITEM_QUANTITY = 9_999;

export type PhotoItemDraftChanges = Partial<
  Pick<PhotoItemDraft, 'title' | 'quantity' | 'selected'>
>;

let lastDraftKey = 0;

function nextDraftKey(): string {
  lastDraftKey += 1;
  return `draft-${lastDraftKey}`;
}

export function toDrafts(items: readonly PhotoItem[]): PhotoItemDraft[] {
  return items.map((item) => ({
    ...item,
    icon: guessItemIcon(item.title),
    key: nextDraftKey(),
    selected: true,
  }));
}

export function blankDraft(): PhotoItemDraft {
  return {
    title: '',
    quantity: 1,
    brand: null,
    color: null,
    icon: DEFAULT_ITEM_ICON,
    key: nextDraftKey(),
    selected: true,
  };
}

export function updateDraft(
  drafts: readonly PhotoItemDraft[],
  key: string,
  changes: PhotoItemDraftChanges,
): PhotoItemDraft[] {
  return drafts.map((draft) => {
    if (draft.key !== key) {
      return draft;
    }

    const updated = { ...draft, ...changes };
    return changes.title === undefined
      ? updated
      : { ...updated, icon: guessItemIcon(changes.title) };
  });
}

export function selectAll(drafts: readonly PhotoItemDraft[], selected: boolean): PhotoItemDraft[] {
  return drafts.map((draft) => ({ ...draft, selected }));
}

export function itemsToSave(drafts: readonly PhotoItemDraft[]): PhotoItemToSave[] {
  return drafts
    .filter((draft) => draft.selected && draft.title.trim().length > 0)
    .map((draft) => ({
      title: draft.title.trim(),
      quantity: draft.quantity,
      brand: optionalText(draft.brand),
      color: optionalText(draft.color),
      icon: draft.icon === DEFAULT_ITEM_ICON ? null : draft.icon,
    }));
}

export function draftDetails(draft: PhotoItem): string[] {
  return [draft.brand, draft.color].filter((detail): detail is string => Boolean(detail));
}

export function remainingNodeSlots(
  limits: { nodes: number } | undefined,
  usage: { nodes: number } | undefined,
): number | undefined {
  if (!limits || !usage) {
    return undefined;
  }

  return Math.max(limits.nodes - usage.nodes, 0);
}

function optionalText(text: string | null): string | null {
  const trimmed = text?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}
