import {Platform} from 'react-native';
import * as Haptics from 'expo-haptics';

const native = Platform.OS === 'ios' || Platform.OS === 'android';
const run = (fn: () => Promise<void>) => {
  if (native) fn().catch(() => undefined);
};

/** Haptic feedback for meaningful moments only; no-ops on web. */
export const haptic = {
  /** A control was pressed or a value was picked. */
  tap: () => run(() => Haptics.selectionAsync()),
  /** Something was saved. */
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** Something failed. */
  error: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
  /** A destructive action is about to happen. */
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
