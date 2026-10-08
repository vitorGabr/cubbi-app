import { environmentIconOf } from '@/features/nodes/services/environment';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import type { ShareParticipant } from '@/features/sharing/services/share-participants';
import { firstNameOf } from '@/features/sharing/services/share-participants';
import type {
  Share,
  ShareKind,
  ShareNodeMetadata,
  ShareRole,
} from '@/features/sharing/types/share.types';
import type { Icon3DName } from '@/shared/components/ui/icon-3d';
import { t } from '@/shared/i18n/translate';

export function shareIconOf(share: Pick<Share, 'kind' | 'metadata'>): Icon3DName {
  return share.kind === 'home' ? environmentIconOf(share) : roomIconOf(share);
}

export function roomIconOf(node: { metadata: ShareNodeMetadata }): Icon3DName {
  return itemIconOf(node);
}

export function roomsCountLabel(count: number): string {
  return t('sharing:counts.rooms', { count });
}

export function itemsCountLabel(count: number): string {
  return t('sharing:counts.items', { count });
}

export function peopleCountLabel(count: number): string {
  return t('sharing:counts.people', { count });
}

export function shareSummary(share: Pick<Share, 'members' | 'itemsCount'>): string {
  return [peopleCountLabel(share.members.length + 1), itemsCountLabel(share.itemsCount)].join(
    ' · ',
  );
}

export function roleLabel(role: ShareRole): string {
  return role === 'editor' ? t('sharing:people.roleEditor') : t('sharing:people.roleViewer');
}

export function ownerLabel(kind: ShareKind): string {
  return kind === 'home' ? t('sharing:people.owner_home') : t('sharing:people.owner_room');
}

export function participantLabel(
  participant: Pick<ShareParticipant, 'userId' | 'name'>,
  viewerId: string | undefined,
): string {
  return participant.userId === viewerId ? t('sharing:detail.you') : firstNameOf(participant.name);
}

export function sharedRoomSubtitle(share: Pick<Share, 'members'>): string {
  if (share.members.length === 0) {
    return t('sharing:list.roomAlone');
  }

  const [first] = share.members;
  const others = share.members.length - 1;
  const names = others > 0 ? `${firstNameOf(first.name)} +${others}` : firstNameOf(first.name);
  const roles = new Set(share.members.map((member) => member.role));
  const [role] = roles;

  return t('sharing:list.roomWith', {
    context: roles.size === 1 ? role : 'mixed',
    names,
  });
}

export function joinedShareSubtitle(
  share: Pick<Share, 'kind' | 'owner' | 'roomsCount' | 'role'>,
): string {
  const name = firstNameOf(share.owner.name);

  if (share.kind === 'home') {
    return t('sharing:list.joinedHome', { name, rooms: roomsCountLabel(share.roomsCount) });
  }

  return t('sharing:list.joinedRoom', {
    context: share.role === 'editor' ? 'editor' : 'viewer',
    name,
  });
}
