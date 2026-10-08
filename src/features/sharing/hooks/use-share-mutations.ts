import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { shareKeys } from '@/features/sharing/hooks/share.keys';
import {
  acceptInvite,
  createShare,
  createShareInvite,
  declineInvite,
  deleteShare,
  removeShareMember,
  resendShareInvite,
  revokeShareInvite,
  setShareRoom,
  updateShareMember,
} from '@/features/sharing/services/apis';
import type {
  CreateShareInviteInput,
  ShareRoom,
  UpdateShareMemberInput,
} from '@/features/sharing/types/share.types';
import { haptics } from '@/shared/lib/haptics';

function invalidateShares(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: shareKeys.all });
}

export function useCreateShareMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (nodeId: string) => createShare(nodeId),
    onSuccess: () => {
      haptics.success();
      return invalidateShares(queryClient);
    },
    onError: haptics.error,
  });
}

export function useDeleteShareMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (shareId: string) => deleteShare(shareId),
    onSuccess: () => {
      haptics.success();
      return invalidateShares(queryClient);
    },
    onError: haptics.error,
  });
}

type SetShareRoomVariables = {
  nodeId: string;
  shared: boolean;
};

export function useSetShareRoomMutation(shareId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ nodeId, shared }: SetShareRoomVariables) =>
      setShareRoom(shareId, nodeId, shared),
    onMutate: async ({ nodeId, shared }) => {
      const key = shareKeys.rooms(shareId);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ShareRoom[]>(key);
      queryClient.setQueryData<ShareRoom[]>(key, (rooms) =>
        rooms?.map((room) => (room.nodeId === nodeId ? { ...room, shared } : room)),
      );
      return { previous };
    },
    onSuccess: (rooms) => {
      queryClient.setQueryData(shareKeys.rooms(shareId), rooms);
      return invalidateShares(queryClient);
    },
    onError: (_error, _variables, context) => {
      haptics.error();
      queryClient.setQueryData(shareKeys.rooms(shareId), context?.previous);
    },
  });
}

type UpdateShareMemberVariables = {
  memberId: string;
  input: UpdateShareMemberInput;
};

export function useUpdateShareMemberMutation(shareId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ memberId, input }: UpdateShareMemberVariables) =>
      updateShareMember(shareId, memberId, input),
    onSuccess: (share) => {
      haptics.success();
      queryClient.setQueryData(shareKeys.detail(shareId), share);
      return invalidateShares(queryClient);
    },
    onError: haptics.error,
  });
}

export function useRemoveShareMemberMutation(shareId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (memberId: string) => removeShareMember(shareId, memberId),
    onSuccess: () => {
      haptics.success();
      return Promise.all([
        invalidateShares(queryClient),
        queryClient.invalidateQueries({ queryKey: nodeKeys.all }),
      ]);
    },
    onError: haptics.error,
  });
}

export function useCreateShareInviteMutation(shareId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateShareInviteInput) => createShareInvite(shareId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shareKeys.invites(shareId) }),
    onError: haptics.error,
  });
}

export function useResendShareInviteMutation(shareId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (inviteId: string) => resendShareInvite(shareId, inviteId),
    onSuccess: () => {
      haptics.success();
      return queryClient.invalidateQueries({ queryKey: shareKeys.invites(shareId) });
    },
    onError: haptics.error,
  });
}

export function useRevokeShareInviteMutation(shareId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (inviteId: string) => revokeShareInvite(shareId, inviteId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shareKeys.invites(shareId) }),
    onError: haptics.error,
  });
}

export function useAcceptInviteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (code: string) => acceptInvite(code),
    onSuccess: (share) => {
      haptics.success();
      queryClient.setQueryData(shareKeys.detail(share.id), share);
      return invalidateShares(queryClient);
    },
    onError: haptics.error,
  });
}

export function useDeclineInviteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (code: string) => declineInvite(code),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shareKeys.myInvites() }),
    onError: haptics.error,
  });
}
