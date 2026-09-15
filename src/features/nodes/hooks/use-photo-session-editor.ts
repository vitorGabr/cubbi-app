import { usePhotoGate } from '@/features/nodes/hooks/use-photo-gate';
import { usePhotoSession } from '@/features/nodes/hooks/use-photo-session';
import { addNewPhotos, type DraftPhoto } from '@/features/nodes/services/photo-draft';
import { getPhotoSession, updatePhotoSession } from '@/features/nodes/services/photo-session';
import type { LocalNodeImage } from '@/features/nodes/types/node.types';

/** Lê o rascunho de fotos e aplica mudanças respeitando o limite do plano. */
export function usePhotoSessionEditor(sessionId: string | undefined) {
  const session = usePhotoSession(sessionId);
  const gate = usePhotoGate();

  function setPhotos(update: (photos: DraftPhoto[]) => DraftPhoto[]): void {
    const current = sessionId ? getPhotoSession(sessionId) : undefined;

    if (current) {
      updatePhotoSession(current.id, { photos: update(current.photos) });
    }
  }

  function addFiles(files: LocalNodeImage[]): void {
    const current = sessionId ? getPhotoSession(sessionId) : undefined;

    if (!current || files.length === 0) {
      return;
    }

    const result = addNewPhotos(current.photos, files, gate.imagesPerNode);
    updatePhotoSession(current.id, { photos: result.photos });

    if (result.skipped > 0) {
      gate.requestSlot(result.photos.length);
    }
  }

  return {
    session,
    photos: session?.photos ?? [],
    gate,
    setPhotos,
    addFiles,
  };
}
