import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, BackHandler } from 'react-native';

import { hitPhotoLimit, useCommitPhotos } from '@/features/nodes/hooks/use-commit-photos';
import { openPhotosPaywall } from '@/features/nodes/hooks/use-photo-gate';
import { usePhotoSessionEditor } from '@/features/nodes/hooks/use-photo-session-editor';
import {
  endPhotoSession,
  getPhotoSession,
  updatePhotoSession,
} from '@/features/nodes/services/photo-session';
import { haptics } from '@/shared/lib/haptics';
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
  const { t } = useTranslation(['nodes', 'common']);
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

    Alert.alert(t('nodes:photos.discardTitle'), t('nodes:photos.discardBody'), [
      { text: t('nodes:photos.keepEditing'), style: 'cancel' },
      { text: t('nodes:photos.discard'), style: 'destructive', onPress: discard },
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
        haptics.success();
        leave();
      } else if (hitPhotoLimit(result)) {
        haptics.warning();
        openPhotosPaywall();
      } else {
        haptics.error();
        Alert.alert(
          t('nodes:photos.someFailedTitle'),
          getApiErrorMessage(result.failures[0]?.error),
          [
            { text: t('nodes:photos.notNow'), style: 'cancel', onPress: leave },
            { text: t('nodes:photos.retry'), onPress: () => void confirm() },
          ],
        );
      }
    } catch (error) {
      haptics.error();
      Alert.alert(t('nodes:photos.saveFailed'), getApiErrorMessage(error));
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
