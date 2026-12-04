import type { QueryClient } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { recordItemsCreated } from '@/features/review/services/request-review';
import { subscriptionKeys } from '@/features/subscriptions/hooks/subscription.keys';
import type { Subscription } from '@/features/subscriptions/types/subscription.types';
import { track, type ItemOrigin } from '@/shared/analytics/analytics';

const FIRST_ITEM_KEY = 'cubbi.analytics.first-item';

let firstItemTracked: boolean | null = null;

export function trackCreatedItems(
  queryClient: QueryClient,
  origin: ItemOrigin,
  count: number,
): void {
  if (count < 1) return;
  void rememberCreatedItems(queryClient, origin, count);
}

export function alreadyHasStoredItems(queryClient: QueryClient): boolean {
  const roots = queryClient.getQueryData<unknown>(nodeKeys.roots());
  if (Array.isArray(roots)) {
    return roots.some((node) => isStoredNode(node) && node.childrenCount > 0);
  }

  const recent = queryClient.getQueriesData<unknown>({ queryKey: nodeKeys.recents() });
  for (const [, value] of recent) {
    if (!Array.isArray(value)) continue;
    if (value.some((node) => isStoredNode(node) && node.parentId !== null)) return true;
  }

  const subscription = queryClient.getQueryData<Subscription>(subscriptionKeys.current());
  return (subscription?.usage.nodes ?? 0) > 1;
}

async function rememberCreatedItems(
  queryClient: QueryClient,
  origin: ItemOrigin,
  count: number,
): Promise<void> {
  const repeat = (await readFirstItemTracked()) || alreadyHasStoredItems(queryClient);
  if (!repeat) track('first_item_created', { origin });

  firstItemTracked = true;
  await persistFirstItem();

  for (let index = 0; index < count; index += 1) {
    track('item_created', { origin });
  }

  recordItemsCreated(count);
}

async function readFirstItemTracked(): Promise<boolean> {
  if (firstItemTracked !== null) return firstItemTracked;

  try {
    const store = await import('expo-secure-store');
    firstItemTracked = store.getItem(FIRST_ITEM_KEY) === 'true';
  } catch {
    firstItemTracked = false;
  }

  return firstItemTracked;
}

async function persistFirstItem(): Promise<void> {
  try {
    const store = await import('expo-secure-store');
    store.setItem(FIRST_ITEM_KEY, 'true');
  } catch {
    return;
  }
}

type StoredNode = {
  parentId: string | null;
  childrenCount: number;
};

function isStoredNode(value: unknown): value is StoredNode {
  if (typeof value !== 'object' || value === null) return false;
  const node = value as { parentId?: unknown; childrenCount?: unknown };
  return (
    (node.parentId === null || typeof node.parentId === 'string') &&
    typeof node.childrenCount === 'number'
  );
}
