import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, BackHandler } from 'react-native';

import { hitPhotoLimit, useCommitPhotos } from '@/features/nodes/hooks/use-commit-photos';
import { openPhotosPaywall, usePhotoGate } from '@/features/nodes/hooks/use-photo-gate';
import { usePhotoSession } from '@/features/nodes/hooks/use-photo-session';
import { addNewPhotos, type DraftPhoto } from '@/features/nodes/services/photo-draft';
import {
  endPhotoSession,
  getPhotoSession,
  updatePhotoSession,
} from '@/features/nodes/services/photo-session';
import type { LocalNodeImage } from '@/features/nodes/types/node.types';
import { getApiErrorMessage } from '@/shared/services/api-error';

/**
 * `commit`: a tela abriu o fluxo e salva no servidor ao confirmar.
 * `draft`: a tela foi aberta por outra do mesmo fluxo e só devolve o rascunho.
 */
export type PhotoFlowMode = 'commit' | 'draft';

export function parsePhotoFlowMode(value: string | undefined): PhotoFlowMode {
  return value === 'commit' ? 'commit' : 'draft';
}

function leave(): void {
  router.back();
}

export function usePhotoFlow(sessionId: string | undefined, mode: PhotoFlowMode) {
  const session = usePhotoSession(sessionId);
  const gate = usePhotoGate();
  const committer = useCommitPhotos();
  const [snapshot] = useState(() => session?.photos);

  function currentSession() {
    return sessionId ? getPhotoSession(sessionId) : undefined;
  }

  function setPhotos(update: (photos: DraftPhoto[]) => DraftPhoto[]): void {
    const current = currentSession();

    if (current) {
      updatePhotoSession(current.id, { photos: update(current.photos) });
    }
  }

  function addFiles(files: LocalNodeImage[]): void {
    const current = currentSession();

    if (!current || files.length === 0) {
      return;
    }

    const result = addNewPhotos(current.photos, files, gate.imagesPerNode);
    updatePhotoSession(current.id, { photos: result.photos });

    if (result.skipped > 0) {
      gate.requestSlot(result.photos.length);
    }
  }

  function discard(): void {
    if (sessionId && mode === 'draft' && snapshot) {
      updatePhotoSession(sessionId, { photos: snapshot });
    }
    leave();
  }

  function requestClose(): void {
    if (committer.isPending) {
      return;
    }

    if (currentSession()?.photos === snapshot) {
      leave();
      return;
    }

    Alert.alert('Descartar alterações?', 'As mudanças nas fotos não serão salvas.', [
      { text: 'Continuar editando', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: discard },
    ]);
  }

  async function confirm(): Promise<void> {
    const current = currentSession();

    if (!current) {
      return;
    }

    if (mode === 'draft' || current.nodeId === null || current.photos === snapshot) {
      leave();
      return;
    }

    try {
      const result = await committer.commit({
        nodeId: current.nodeId,
        parentId: current.parentId,
        savedImages: current.savedImages,
        photos: current.photos,
      });
      updatePhotoSession(current.id, { savedImages: result.savedImages, photos: result.photos });

      if (result.failures.length === 0) {
        leave();
      } else if (hitPhotoLimit(result)) {
        openPhotosPaywall();
      } else {
        Alert.alert(
          'Algumas fotos não foram salvas',
          getApiErrorMessage(result.failures[0]?.error),
          [
            { text: 'Agora não', style: 'cancel', onPress: leave },
            { text: 'Tentar de novo', onPress: () => void confirm() },
          ],
        );
      }
    } catch (error) {
      Alert.alert('Não foi possível salvar as fotos', getApiErrorMessage(error));
    }
  }

  const latestRequestClose = useRef(requestClose);

  useEffect(() => {
    latestRequestClose.current = requestClose;
  });

  useEffect(() => {
    if (mode !== 'commit' || !sessionId) {
      return undefined;
    }
    return () => endPhotoSession(sessionId);
  }, [mode, sessionId]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        latestRequestClose.current();
        return true;
      });
      return () => subscription.remove();
    }, []),
  );

  return {
    session,
    photos: session?.photos ?? [],
    hasChanges: session !== undefined && session.photos !== snapshot,
    gate,
    isSaving: committer.isPending,
    savingLabel: committer.label,
    setPhotos,
    addFiles,
    requestClose,
    confirm,
  };
}
