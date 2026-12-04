import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { useSavePhotoItemsMutation } from '@/features/photo-catalog/hooks/use-save-photo-items-mutation';
import { trackCreatedItems } from '@/features/nodes/services/track-created-items';
import { suggestPhotoItems } from '@/features/photo-catalog/services/apis/photo-catalog';
import { pickCatalogPhotoFromGallery } from '@/features/photo-catalog/services/photo-source';
import {
  blankDraft,
  itemsToSave,
  type PhotoItemDraftChanges,
  remainingNodeSlots,
  selectAll,
  toDrafts,
  updateDraft,
} from '@/features/photo-catalog/services/photo-review';
import type {
  PhotoCatalogPlace,
  PhotoItemDraft,
} from '@/features/photo-catalog/types/photo-catalog.types';
import { useSubscriptionQuery } from '@/features/subscriptions/hooks/use-subscription-query';
import { haptics } from '@/shared/lib/haptics';

type PhotoCatalogPhase = 'capture' | 'analyzing' | 'review';

export function usePhotoCatalog(place: PhotoCatalogPlace) {
  const queryClient = useQueryClient();
  const [photoUri, setPhotoUri] = useState<string>();
  const [drafts, setDrafts] = useState<PhotoItemDraft[]>();
  const subscription = useSubscriptionQuery().data;
  const analysis = useMutation({
    mutationFn: (uri: string) => suggestPhotoItems(place.id, uri),
    onSuccess: (items) => {
      if (items.length > 0) {
        haptics.success();
      } else {
        haptics.warning();
      }
      setDrafts(toDrafts(items));
    },
    onError: haptics.error,
  });
  const saving = useSavePhotoItemsMutation(place);

  const selected = drafts ? itemsToSave(drafts) : [];
  const remaining =
    subscription?.plan === 'pro'
      ? undefined
      : remainingNodeSlots(subscription?.limits, subscription?.usage);

  function analyze(uri: string): void {
    setDrafts(undefined);
    saving.reset();
    setPhotoUri(uri);
    analysis.mutate(uri);
  }

  async function pickFromGallery(): Promise<void> {
    const uri = await pickCatalogPhotoFromGallery();

    if (uri) {
      analyze(uri);
    }
  }

  function retryAnalysis(): void {
    if (photoUri) {
      analysis.mutate(photoUri);
    }
  }

  function change(key: string, changes: PhotoItemDraftChanges): void {
    setDrafts((current) => (current ? updateDraft(current, key, changes) : current));
  }

  function setAllSelected(checked: boolean): void {
    setDrafts((current) => (current ? selectAll(current, checked) : current));
  }

  function addBlank(): void {
    setDrafts((current) => [...(current ?? []), blankDraft()]);
  }

  async function save(): Promise<boolean> {
    if (!photoUri || selected.length === 0) {
      return false;
    }

    try {
      const saved = await saving.mutateAsync({ items: selected, photoUri });
      trackCreatedItems(queryClient, 'photo', saved.length);
      return true;
    } catch {
      return false;
    }
  }

  return {
    phase: phaseOf(analysis.isPending, drafts),
    photoUri,
    drafts: drafts ?? [],
    selectedCount: selected.length,
    remaining,
    exceedsPlan: remaining !== undefined && selected.length > remaining,
    analysisError: analysis.error,
    saveError: saving.error,
    isSaving: saving.isPending,
    analyze,
    pickFromGallery,
    retryAnalysis,
    change,
    addBlank,
    setAllSelected,
    save,
  };
}

function phaseOf(isAnalyzing: boolean, drafts: PhotoItemDraft[] | undefined): PhotoCatalogPhase {
  if (isAnalyzing) {
    return 'analyzing';
  }

  return drafts ? 'review' : 'capture';
}
