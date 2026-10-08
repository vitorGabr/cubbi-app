export const shareKeys = {
  all: ['shares'] as const,

  list: () => [...shareKeys.all, 'list'] as const,
  details: () => [...shareKeys.all, 'detail'] as const,
  detail: (shareId: string) => [...shareKeys.details(), shareId] as const,
  rooms: (shareId: string) => [...shareKeys.detail(shareId), 'rooms'] as const,
  invites: (shareId: string) => [...shareKeys.detail(shareId), 'invites'] as const,

  myInvites: () => [...shareKeys.all, 'my-invites'] as const,
  invitePreview: (code: string) => [...shareKeys.all, 'invite', code] as const,
};
