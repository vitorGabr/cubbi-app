import { useSyncExternalStore } from 'react';

import {
  getPhotoSession,
  type PhotoSession,
  subscribePhotoSessions,
} from '@/features/nodes/services/photo-session';

export function usePhotoSession(id: string | undefined): PhotoSession | undefined {
  return useSyncExternalStore(subscribePhotoSessions, () => (id ? getPhotoSession(id) : undefined));
}
