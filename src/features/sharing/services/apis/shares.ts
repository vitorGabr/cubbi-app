import type {
  Share,
  ShareList,
  ShareRoom,
  UpdateShareMemberInput,
} from '@/features/sharing/types/share.types';
import { apiClient } from '@/shared/services/api-client';

export async function getShares(): Promise<ShareList> {
  const response = await apiClient.get<ShareList>('/shares');
  return response.data;
}

export async function getShare(shareId: string): Promise<Share> {
  const response = await apiClient.get<Share>(`/shares/${shareId}`);
  return response.data;
}

export async function createShare(nodeId: string): Promise<Share> {
  const response = await apiClient.post<Share>('/shares', { nodeId });
  return response.data;
}

export async function deleteShare(shareId: string): Promise<void> {
  await apiClient.delete(`/shares/${shareId}`);
}

export async function getShareRooms(shareId: string): Promise<ShareRoom[]> {
  const response = await apiClient.get<ShareRoom[]>(`/shares/${shareId}/rooms`);
  return response.data;
}

export async function setShareRoom(
  shareId: string,
  nodeId: string,
  shared: boolean,
): Promise<ShareRoom[]> {
  const response = await apiClient.put<ShareRoom[]>(`/shares/${shareId}/rooms/${nodeId}`, {
    shared,
  });
  return response.data;
}

export async function updateShareMember(
  shareId: string,
  memberId: string,
  input: UpdateShareMemberInput,
): Promise<Share> {
  const response = await apiClient.patch<Share>(`/shares/${shareId}/members/${memberId}`, input);
  return response.data;
}

export async function removeShareMember(shareId: string, memberId: string): Promise<void> {
  await apiClient.delete(`/shares/${shareId}/members/${memberId}`);
}
