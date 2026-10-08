import * as Haptics from 'expo-haptics';

function play(feedback: () => Promise<void>): void {
  void feedback().catch(() => undefined);
}

export const haptics = {
  selection: (): void => play(() => Haptics.selectionAsync()),
  tap: (): void => play(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  press: (): void => play(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  success: (): void =>
    play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: (): void =>
    play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  error: (): void => play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};

export function withSuccessHaptic<Args extends unknown[], Result>(
  run: (...args: Args) => Result,
): (...args: Args) => Result {
  return (...args) => {
    haptics.success();
    return run(...args);
  };
}
