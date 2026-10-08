import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';
import { parseISO } from 'date-fns/parseISO';

import type { Share, ShareRoom, ShareViewerRole } from '@/features/sharing/types/share.types';

export type ShareParticipant = {
  key: string;
  userId: string;
  memberId: string | null;
  name: string;
  email: string;
  imageUri: string | null;
  role: ShareViewerRole;
};

export function isShareOwner(share: Pick<Share, 'role'>): boolean {
  return share.role === 'owner';
}

export function shareParticipants(share: Share): ShareParticipant[] {
  const owner: ShareParticipant = {
    key: `owner-${share.owner.userId}`,
    userId: share.owner.userId,
    memberId: null,
    name: share.owner.name,
    email: share.owner.email,
    imageUri: share.owner.image,
    role: 'owner',
  };

  return [
    owner,
    ...share.members.map((member): ShareParticipant => ({
      key: member.id,
      userId: member.userId,
      memberId: member.id,
      name: member.name,
      email: member.email,
      imageUri: member.image,
      role: member.role,
    })),
  ];
}

export function roomParticipants(
  participants: readonly ShareParticipant[],
  room: Pick<ShareRoom, 'memberIds'>,
): ShareParticipant[] {
  return participants.filter(
    (participant) => participant.memberId === null || room.memberIds.includes(participant.memberId),
  );
}

export function findViewerMember(
  share: Share,
  viewerId: string | undefined,
): Share['members'][number] | undefined {
  return share.members.find((member) => member.userId === viewerId);
}

export function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function daysUntil(isoDate: string, now: Date = new Date()): number {
  return Math.max(0, differenceInCalendarDays(parseISO(isoDate), now));
}
