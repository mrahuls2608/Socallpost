import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Easing, FadeInDown, FadeOut, Keyframe, ReduceMotion } from 'react-native-reanimated';

// Curves. Strong ease-out for things entering; never ease-in on UI.
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

// Content rising into place. Layout animations already skip themselves when
// the system's "reduce motion" setting is on; ReduceMotion.System makes that explicit.
const rise = FadeInDown.duration(320).easing(EASE_OUT).withInitialValues({ opacity: 0, transform: [{ translateY: 12 }] }).reduceMotion(ReduceMotion.System);

// Stagger 45ms per item, capped so a long list never waits more than ~0.3s.
export function enter(index = 0, base = 0) {
  return rise.delay(base + Math.min(index, 6) * 45);
}

// Logo / icon arriving: from 90% size, never from nothing.
export const POP_IN = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.9 }, { translateY: 6 }] },
  100: { opacity: 1, transform: [{ scale: 1 }, { translateY: 0 }], easing: EASE_OUT },
})
  .duration(420)
  .reduceMotion(ReduceMotion.System);

export const BANNER_IN = FadeInDown.duration(220).easing(EASE_OUT).reduceMotion(ReduceMotion.System);
export const BANNER_OUT = FadeOut.duration(160).reduceMotion(ReduceMotion.System);

// Haptics: one per user action, always next to a visual change. Silent on web.
export const haptic = {
  success() {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  error() {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  },
};
