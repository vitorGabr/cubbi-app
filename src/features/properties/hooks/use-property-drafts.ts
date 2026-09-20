import { useSyncExternalStore } from 'react';

import {
  getPropertyDrafts,
  subscribePropertyDrafts,
} from '@/features/properties/services/property-draft-session';
import type { PropertyDraft } from '@/features/properties/types/property.types';

export function usePropertyDrafts(sessionId: string | undefined): readonly PropertyDraft[] {
  return useSyncExternalStore(subscribePropertyDrafts, () => getPropertyDrafts(sessionId));
}
