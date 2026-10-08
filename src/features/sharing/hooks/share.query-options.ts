import { queryOptions } from '@tanstack/react-query';

import { shareKeys } from '@/features/sharing/hooks/share.keys';
import {
  getInvitePreview,
  getMyInvites,
  getShare,
  getShareInvites,
  getShareRooms,
  getShares,
} from '@/features/sharing/services/apis';

export function sharesQueryOptions() {
  return queryOptions({
    queryKey: shareKeys.list(),
    queryFn: getShares,

    staleTime: 60_000,
  });
}

export function shareQueryOptions(shareId: string) {
  return queryOptions({
    queryKey: shareKeys.detail(shareId),
    queryFn: () => getShare(shareId),

    staleTime: 60_000,
  });
}

export function shareRoomsQueryOptions(shareId: string) {
  return queryOptions({
    queryKey: shareKeys.rooms(shareId),
    queryFn: () => getShareRooms(shareId),

    staleTime: 60_000,
  });
}

export function shareInvitesQueryOptions(shareId: string) {
  return queryOptions({
    queryKey: shareKeys.invites(shareId),
    queryFn: () => getShareInvites(shareId),

    staleTime: 60_000,
  });
}

export function myInvitesQueryOptions() {
  return queryOptions({
    queryKey: shareKeys.myInvites(),
    queryFn: getMyInvites,

    staleTime: 60_000,
  });
}

export function invitePreviewQueryOptions(code: string) {
  return queryOptions({
    queryKey: shareKeys.invitePreview(code),
    queryFn: () => getInvitePreview(code),

    staleTime: 30_000,
  });
}
