import { describe, expect, it } from 'bun:test';

import {
  daysUntil,
  firstNameOf,
  roomParticipants,
  shareParticipants,
} from '@/features/sharing/services/share-participants';
import type { Share } from '@/features/sharing/types/share.types';

const share: Share = {
  id: 'share-1',
  kind: 'home',
  nodeId: 'node-1',
  title: 'Casa',
  metadata: {},
  role: 'owner',
  owner: { userId: 'u-owner', name: 'Ana Souza', email: 'ana@example.com', image: null },
  members: [
    {
      id: 'm-1',
      userId: 'u-1',
      name: 'João Souza',
      email: 'joao@example.com',
      image: null,
      role: 'editor',
      nodeIds: ['room-1'],
      joinedAt: '2026-10-01T00:00:00.000Z',
    },
    {
      id: 'm-2',
      userId: 'u-2',
      name: 'Lia Souza',
      email: 'lia@example.com',
      image: null,
      role: 'viewer',
      nodeIds: [],
      joinedAt: '2026-10-02T00:00:00.000Z',
    },
  ],
  roomsCount: 1,
  itemsCount: 3,
  createdAt: '2026-10-01T00:00:00.000Z',
};

describe('shareParticipants', () => {
  it('lists the owner first, followed by the members', () => {
    const participants = shareParticipants(share);

    expect(participants.map((participant) => participant.userId)).toEqual([
      'u-owner',
      'u-1',
      'u-2',
    ]);
    expect(participants[0]?.memberId).toBeNull();
    expect(participants[1]?.memberId).toBe('m-1');
  });
});

describe('roomParticipants', () => {
  it('keeps the owner and the members granted to the room', () => {
    const participants = roomParticipants(shareParticipants(share), { memberIds: ['m-1'] });

    expect(participants.map((participant) => participant.userId)).toEqual(['u-owner', 'u-1']);
  });
});

describe('firstNameOf', () => {
  it('returns the first word of the name', () => {
    expect(firstNameOf('  Ana Souza ')).toBe('Ana');
  });
});

describe('daysUntil', () => {
  it('counts calendar days and never goes negative', () => {
    const now = new Date(2026, 9, 8, 12);

    expect(daysUntil(new Date(2026, 9, 14, 9).toISOString(), now)).toBe(6);
    expect(daysUntil(new Date(2026, 9, 1, 9).toISOString(), now)).toBe(0);
  });
});
