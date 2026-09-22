import { type CameraType, type CameraView, useCameraPermissions } from 'expo-camera';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import type { LocalNodeImage } from '@/features/nodes/types/node.types';

export type FlashSetting = 'auto' | 'on' | 'off';

const nextFlash: Record<FlashSetting, FlashSetting> = { auto: 'on', on: 'off', off: 'auto' };

export function useCameraCapture(cameraRef: RefObject<CameraView | null>) {
  const { t } = useTranslation(['nodes', 'common']);
  const capturingRef = useRef(false);
  const askedRef = useRef(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashSetting>('auto');
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setActive(state === 'active');
      setReady(false);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain && !askedRef.current) {
      askedRef.current = true;
      void requestPermission();
    }
  }, [permission, requestPermission]);

  async function capture(): Promise<LocalNodeImage | undefined> {
    if (!cameraRef.current || !ready || capturingRef.current) {
      return undefined;
    }
    capturingRef.current = true;
    setCapturing(true);
    setError(undefined);
    try {
      const picture = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      return { uri: picture.uri };
    } catch {
      setError(t('nodes:photos.camera.captureFailed'));
      return undefined;
    } finally {
      capturingRef.current = false;
      setCapturing(false);
    }
  }

  const flashLabels: Record<FlashSetting, string> = {
    auto: t('nodes:photos.camera.flashAuto'),
    on: t('nodes:photos.camera.flashOn'),
    off: t('nodes:photos.camera.flashOff'),
  };

  return {
    active,
    capture,
    capturing,
    error,
    facing,
    flash,
    flashLabel: flashLabels[flash],
    permission,
    ready,
    requestPermission,
    setError,
    setReady,
    cycleFlash: () => setFlash((current) => nextFlash[current]),
    flip: () => {
      setReady(false);
      setError(undefined);
      setFacing((current) => (current === 'back' ? 'front' : 'back'));
    },
  };
}

export type CameraCapture = ReturnType<typeof useCameraCapture>;
