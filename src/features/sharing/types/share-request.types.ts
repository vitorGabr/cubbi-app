import type { ShareNodeMetadata, SharePerson } from '@/features/sharing/types/share.types';

export type ShareRequestStatus = 'open' | 'found';

export type ShareNodeLocation = {
  id: string;
  title: string;
  metadata: ShareNodeMetadata;
  path: { id: string; title: string }[];
  lastActor: SharePerson | null;
  lastActivityAt: string;
};

export type ShareRequestReply = {
  id: string;
  author: SharePerson;
  body: string;
  createdAt: string;
};

export type ShareRequest = {
  id: string;
  question: string;
  status: ShareRequestStatus;
  askedBy: SharePerson;
  suggestion: ShareNodeLocation | null;
  found: ShareNodeLocation | null;
  resolvedBy: SharePerson | null;
  resolvedAt: string | null;
  repliesCount: number;
  replies: ShareRequestReply[];
  createdAt: string;
};

export type ShareActivityKind = 'created' | 'moved' | 'lent';

export type ShareActivity = {
  kind: ShareActivityKind;
  actor: SharePerson | null;
  node: { id: string; title: string; metadata: ShareNodeMetadata };
  place: { id: string; title: string } | null;
  borrowerName: string | null;
  at: string;
};
