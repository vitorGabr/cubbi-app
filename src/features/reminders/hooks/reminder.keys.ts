export const reminderKeys = {
  all: ['reminders'] as const,
  lists: () => [...reminderKeys.all, 'list'] as const,
  list: (nodeId: string) => [...reminderKeys.lists(), nodeId] as const,

  upcoming: () => [...reminderKeys.all, 'upcoming'] as const,

  preferences: () => [...reminderKeys.all, 'preferences'] as const,
};
