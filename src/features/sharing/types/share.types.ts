export const shareRoles = ['editor', 'viewer'] as const;

export type ShareRole = (typeof shareRoles)[number];

export type ShareViewerRole = 'owner' | ShareRole;

export type ShareKind = 'home' | 'room';

export type ShareInviteState = 'pending' | 'accepted' | 'declined' | 'revoked' | 'expired';

export type ShareNodeMetadata = { icon?: string } & Record<string, unknown>;

export type SharePerson = {
  userId: string;
  name: string;
  email: string;
  image: string | null;
};

export type ShareMember = SharePerson & {
  id: string;
  role: ShareRole;
  nodeIds: string[];
  joinedAt: string;
};

export type Share = {
  id: string;
  kind: ShareKind;
  nodeId: string;
  title: string;
  metadata: ShareNodeMetadata;
  role: ShareViewerRole;
  owner: SharePerson;
  members: ShareMember[];
  roomsCount: number;
  itemsCount: number;
  createdAt: string;
};

export type ShareList = {
  owned: Share[];
  joined: Share[];
};

export type ShareRoom = {
  nodeId: string;
  title: string;
  metadata: ShareNodeMetadata;
  itemsCount: number;
  shared: boolean;
  memberIds: string[];
  updatedAt: string;
};

export type ShareInvite = {
  id: string;
  code: string;
  url: string;
  role: ShareRole;
  nodeIds: string[];
  email: string | null;
  state: ShareInviteState;
  expiresAt: string;
  createdAt: string;
};

export type ShareInvitePreview = {
  code: string;
  state: ShareInviteState;
  role: ShareRole;
  expiresAt: string;
  inviter: SharePerson;
  share: {
    id: string;
    kind: ShareKind;
    title: string;
    metadata: ShareNodeMetadata;
    roomsCount: number;
    itemsCount: number;
    peopleCount: number;
  };
  alreadyMember: boolean;
};

export type CreateShareInviteInput = {
  role: ShareRole;
  nodeIds?: string[];
  email?: string;
};

export type UpdateShareMemberInput = {
  role?: ShareRole;
  nodeIds?: string[];
};
