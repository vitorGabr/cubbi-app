import { recordItemsCreated } from '@/features/review/services/request-review';
import { track, type ItemOrigin } from '@/shared/analytics/analytics';

export function trackCreatedItems(origin: ItemOrigin, count: number): void {
  if (count < 1) return;

  for (let index = 0; index < count; index += 1) {
    track('item_created', { origin });
  }

  recordItemsCreated(count);
}
