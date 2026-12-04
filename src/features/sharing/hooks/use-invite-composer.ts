import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  shareQueryOptions,
  shareRoomsQueryOptions,
} from '@/features/sharing/hooks/share.query-options';
import { useCopyText } from '@/features/sharing/hooks/use-copy-text';
import { useCreateShareInviteMutation } from '@/features/sharing/hooks/use-share-mutations';
import { normalizedInviteEmail } from '@/features/sharing/services/invite-link';
import {
  shareInviteMessage,
  shareInviteOnWhatsApp,
} from '@/features/sharing/services/invite-sharing';
import type { ShareInvite, ShareRole } from '@/features/sharing/types/share.types';
import { track } from '@/shared/analytics/analytics';
import { haptics } from '@/shared/lib/haptics';
import { sortedCopy } from '@/shared/lib/sorted-copy';

type InviteMode = 'link' | 'email';

type CreatedInvite = {
  signature: string;
  invite: ShareInvite;
};

export function useInviteComposer(shareId: string, onSent: () => void) {
  const { t } = useTranslation('invites');
  const shareQuery = useQuery(shareQueryOptions(shareId));
  const roomsQuery = useQuery(shareRoomsQueryOptions(shareId));
  const createInvite = useCreateShareInviteMutation(shareId);
  const [mode, setMode] = useState<InviteMode>('link');
  const [role, setRole] = useState<ShareRole>('editor');
  const [email, setEmail] = useState('');
  const [chosenRoomIds, setChosenRoomIds] = useState<string[] | null>(null);
  const [created, setCreated] = useState<CreatedInvite | null>(null);
  const [qrRequested, setQrRequested] = useState(false);
  const clipboard = useCopyText();

  const share = shareQuery.data;
  const rooms = roomsQuery.data;
  const wholeHome = share?.kind === 'home';
  const roomIds =
    chosenRoomIds ?? rooms?.filter((room) => room.shared).map((room) => room.nodeId) ?? [];
  const nodeIds = wholeHome ? roomIds : undefined;
  const signature = `${role}:${sortedCopy(roomIds).join(',')}`;
  const link = created?.signature === signature ? created.invite : undefined;
  const validEmail = normalizedInviteEmail(email);
  const hasRooms = !wholeHome || roomIds.length > 0;
  const ready = share !== undefined && (!wholeHome || rooms !== undefined);
  const canShare = ready && hasRooms;
  const canSendEmail = canShare && validEmail !== undefined;

  function toggleRoom(nodeId: string): void {
    setChosenRoomIds(
      roomIds.includes(nodeId) ? roomIds.filter((id) => id !== nodeId) : [...roomIds, nodeId],
    );
  }

  async function ensureLink(): Promise<ShareInvite | undefined> {
    if (link) {
      return link;
    }
    try {
      const invite = await createInvite.mutateAsync({ role, nodeIds });
      setCreated({ signature, invite });
      return invite;
    } catch {
      return undefined;
    }
  }

  function messageFor(invite: ShareInvite): string {
    return t('invite.message', { title: share?.title ?? '', url: invite.url });
  }

  async function copyLink(): Promise<void> {
    const invite = await ensureLink();
    if (invite) {
      await clipboard.copy(invite.url);
      track('invite_sent', { channel: 'copy' });
    }
  }

  async function showQrCode(): Promise<void> {
    if (await ensureLink()) {
      setQrRequested(true);
      track('invite_sent', { channel: 'qr' });
    }
  }

  async function sendWhatsApp(): Promise<void> {
    const invite = await ensureLink();
    if (invite && (await shareInviteOnWhatsApp(messageFor(invite)))) {
      track('invite_sent', { channel: 'whatsapp' });
    }
  }

  async function sendLink(): Promise<void> {
    const invite = await ensureLink();
    if (invite && (await shareInviteMessage(messageFor(invite)))) {
      track('invite_sent', { channel: 'share' });
      haptics.success();
      onSent();
    }
  }

  function sendEmail(): void {
    if (validEmail) {
      createInvite.mutate(
        { role, nodeIds, email: validEmail },
        {
          onSuccess: () => {
            track('invite_sent', { channel: 'email' });
            haptics.success();
            onSent();
          },
        },
      );
    }
  }

  return {
    share,
    rooms,
    wholeHome,
    mode,
    setMode,
    role,
    setRole,
    email,
    setEmail,
    roomIds,
    toggleRoom,
    link,
    canShare,
    canSendEmail,
    hasRooms,
    loadError: shareQuery.error ?? (wholeHome ? roomsQuery.error : null),
    pending: createInvite.isPending,
    error: createInvite.error,
    copyLink,
    copied: clipboard.copied,
    qrUrl: qrRequested ? link?.url : undefined,
    showQrCode,
    hideQrCode: () => setQrRequested(false),
    sendWhatsApp,
    send: mode === 'email' ? sendEmail : sendLink,
  };
}
