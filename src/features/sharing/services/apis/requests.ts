import type {
  ShareActivity,
  ShareRequest,
  ShareRequestStatus,
} from '@/features/sharing/types/share-request.types';
import { apiClient } from '@/shared/services/api-client';

export async function getShareActivity(shareId: string, limit: number): Promise<ShareActivity[]> {
  const response = await apiClient.get<ShareActivity[]>(`/shares/${shareId}/activity`, {
    params: { limit },
  });
  return response.data;
}

export async function getShareRequests(
  shareId: string,
  status?: ShareRequestStatus,
): Promise<ShareRequest[]> {
  const response = await apiClient.get<ShareRequest[]>(`/shares/${shareId}/requests`, {
    params: status === undefined ? {} : { status },
  });
  return response.data;
}

export async function getShareRequest(shareId: string, requestId: string): Promise<ShareRequest> {
  const response = await apiClient.get<ShareRequest>(`/shares/${shareId}/requests/${requestId}`);
  return response.data;
}

export async function createShareRequest(shareId: string, question: string): Promise<ShareRequest> {
  const response = await apiClient.post<ShareRequest>(`/shares/${shareId}/requests`, {
    question,
  });
  return response.data;
}

export async function replyShareRequest(
  shareId: string,
  requestId: string,
  body: string,
): Promise<ShareRequest> {
  const response = await apiClient.post<ShareRequest>(
    `/shares/${shareId}/requests/${requestId}/replies`,
    { body },
  );
  return response.data;
}

export async function resolveShareRequest(
  shareId: string,
  requestId: string,
  nodeId?: string | null,
): Promise<ShareRequest> {
  const response = await apiClient.post<ShareRequest>(
    `/shares/${shareId}/requests/${requestId}/found`,
    nodeId === undefined ? {} : { nodeId },
  );
  return response.data;
}
