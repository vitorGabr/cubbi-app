import { useMutation, useQueryClient } from '@tanstack/react-query';

import { shareRequestKeys } from '@/features/sharing/hooks/share-request.query-options';
import {
  createShareRequest,
  replyShareRequest,
  resolveShareRequest,
} from '@/features/sharing/services/apis/requests';
import type { ShareRequest } from '@/features/sharing/types/share-request.types';
import { haptics } from '@/shared/lib/haptics';

function useStoreRequest(shareId: string) {
  const queryClient = useQueryClient();

  return (request: ShareRequest): Promise<void> => {
    queryClient.setQueryData(shareRequestKeys.request(shareId, request.id), request);
    return queryClient.invalidateQueries({ queryKey: shareRequestKeys.requests(shareId) });
  };
}

export function useCreateShareRequestMutation(shareId: string) {
  const storeRequest = useStoreRequest(shareId);

  return useMutation({
    mutationFn: (question: string) => createShareRequest(shareId, question),
    onSuccess: (request) => {
      haptics.success();
      return storeRequest(request);
    },
    onError: haptics.error,
  });
}

export function useReplyShareRequestMutation(shareId: string, requestId: string) {
  const storeRequest = useStoreRequest(shareId);

  return useMutation({
    mutationFn: (body: string) => replyShareRequest(shareId, requestId, body),
    onSuccess: storeRequest,
    onError: haptics.error,
  });
}

export function useResolveShareRequestMutation(shareId: string, requestId: string) {
  const storeRequest = useStoreRequest(shareId);

  return useMutation({
    mutationFn: (nodeId?: string | null) => resolveShareRequest(shareId, requestId, nodeId),
    onSuccess: (request) => {
      haptics.success();
      return storeRequest(request);
    },
    onError: haptics.error,
  });
}
