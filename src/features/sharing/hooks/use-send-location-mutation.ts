import { useMutation, useQueryClient } from '@tanstack/react-query';

import { shareRequestKeys } from '@/features/sharing/hooks/share-request.query-options';
import { createShareRequest, resolveShareRequest } from '@/features/sharing/services/apis/requests';
import { haptics } from '@/shared/lib/haptics';

type SendLocationInput = {
  shareId: string;
  nodeId: string;
  title: string;
};

export function useSendLocationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ shareId, nodeId, title }: SendLocationInput) => {
      const request = await createShareRequest(shareId, title);

      return resolveShareRequest(shareId, request.id, nodeId);
    },
    onSuccess: (request, { shareId }) => {
      haptics.success();
      queryClient.setQueryData(shareRequestKeys.request(shareId, request.id), request);

      return queryClient.invalidateQueries({ queryKey: shareRequestKeys.requests(shareId) });
    },
    onError: haptics.error,
  });
}
