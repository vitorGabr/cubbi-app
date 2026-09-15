import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, BackHandler } from 'react-native';

import { hitPhotoLimit, useCommitPhotos } from '@/features/nodes/hooks/use-commit-photos';
import { openPhotosPaywall } from '@/features/nodes/hooks/use-photo-gate';
import { usePhotoSessionEditor } from '@/features/nodes/hooks/use-photo-session-editor';
import {
  endPhotoSession,
  getPhotoSession,
  updatePhotoSession,
} from '@/features/nodes/services/photo-session';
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
  const editor = usePhotoSessionEditor(sessionId);
  const committer = useCommitPhotos();
  const [snapshot] = useState(() => editor.session?.photos);

  function currentSession() {
    return sessionId ? getPhotoSession(sessionId) : undefined;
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
    ...editor,
    hasChanges: editor.session !== undefined && editor.session.photos !== snapshot,
    isSaving: committer.isPending,
    savingLabel: committer.label,
    requestClose,
    confirm,
  };
}
