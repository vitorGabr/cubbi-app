import { queryOptions } from '@tanstack/react-query';

import { shareKeys } from '@/features/sharing/hooks/share.keys';
import {
  getShareActivity,
  getShareRequest,
  getShareRequests,
} from '@/features/sharing/services/apis/requests';

export const SHARE_ACTIVITY_PREVIEW_LIMIT = 3;
export const SHARE_ACTIVITY_LIMIT = 50;

export const shareRequestKeys = {
  activity: (shareId: string, limit: number) =>
    [...shareKeys.detail(shareId), 'activity', limit] as const,
  requests: (shareId: string) => [...shareKeys.detail(shareId), 'requests'] as const,
  openRequests: (shareId: string) => [...shareRequestKeys.requests(shareId), 'open'] as const,
  request: (shareId: string, requestId: string) =>
    [...shareRequestKeys.requests(shareId), requestId] as const,
};

export function shareActivityQueryOptions(shareId: string, limit = SHARE_ACTIVITY_PREVIEW_LIMIT) {
  return queryOptions({
    queryKey: shareRequestKeys.activity(shareId, limit),
    queryFn: () => getShareActivity(shareId, limit),

    staleTime: 30_000,
  });
}

export function openShareRequestsQueryOptions(shareId: string) {
  return queryOptions({
    queryKey: shareRequestKeys.openRequests(shareId),
    queryFn: () => getShareRequests(shareId, 'open'),

    staleTime: 30_000,
  });
}

export function shareRequestQueryOptions(shareId: string, requestId: string) {
  return queryOptions({
    queryKey: shareRequestKeys.request(shareId, requestId),
    queryFn: () => getShareRequest(shareId, requestId),

    staleTime: 15_000,
  });
}
