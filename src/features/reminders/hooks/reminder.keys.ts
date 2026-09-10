export const reminderKeys = {
  all: ['reminders'] as const,
  lists: () => [...reminderKeys.all, 'list'] as const,
  list: (nodeId: string) => [...reminderKeys.lists(), nodeId] as const,

  preferences: () => [...reminderKeys.all, 'preferences'] as const,
};
