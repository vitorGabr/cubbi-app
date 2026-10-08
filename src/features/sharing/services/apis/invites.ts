import type {
  CreateShareInviteInput,
  Share,
  ShareInvite,
  ShareInvitePreview,
} from '@/features/sharing/types/share.types';
import { apiClient } from '@/shared/services/api-client';

function invitePath(code: string): string {
  return `/invites/${encodeURIComponent(code)}`;
}

export async function getShareInvites(shareId: string): Promise<ShareInvite[]> {
  const response = await apiClient.get<ShareInvite[]>(`/shares/${shareId}/invites`);
  return response.data;
}

export async function createShareInvite(
  shareId: string,
  input: CreateShareInviteInput,
): Promise<ShareInvite> {
  const response = await apiClient.post<ShareInvite>(`/shares/${shareId}/invites`, input);
  return response.data;
}

export async function resendShareInvite(shareId: string, inviteId: string): Promise<ShareInvite> {
  const response = await apiClient.post<ShareInvite>(
    `/shares/${shareId}/invites/${inviteId}/resend`,
  );
  return response.data;
}

export async function revokeShareInvite(shareId: string, inviteId: string): Promise<void> {
  await apiClient.delete(`/shares/${shareId}/invites/${inviteId}`);
}

export async function getMyInvites(): Promise<ShareInvitePreview[]> {
  const response = await apiClient.get<ShareInvitePreview[]>('/invites');
  return response.data;
}

export async function getInvitePreview(code: string): Promise<ShareInvitePreview> {
  const response = await apiClient.get<ShareInvitePreview>(invitePath(code));
  return response.data;
}

export async function acceptInvite(code: string): Promise<Share> {
  const response = await apiClient.post<Share>(`${invitePath(code)}/accept`);
  return response.data;
}

export async function declineInvite(code: string): Promise<void> {
  await apiClient.post(`${invitePath(code)}/decline`);
}
