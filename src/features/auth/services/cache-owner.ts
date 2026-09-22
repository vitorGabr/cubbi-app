export function belongsToAnotherUser(
  owner: string | null | undefined,
  userId: string | null,
): boolean {
  return owner !== userId;
}
