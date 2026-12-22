import { Platform, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { cubicBezier, Easing, type CSSStyle } from 'react-native-reanimated';

// Curves. Strong ease-out for things entering; never ease-in on UI.
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const EASE_OUT_CSS = cubicBezier(0.23, 1, 0.32, 1);

// Entrances are CSS animations that play once when a view mounts. (Reanimated's
// `entering` layout animations pin views with position: absolute on web, which
// breaks the layout around them.) Callers drop them when Reduce Motion is on.
type Motion = CSSStyle<ViewStyle>;

const RISE = { from: { opacity: 0, transform: [{ translateY: 12 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } };
const POP = { from: { opacity: 0, transform: [{ scale: 0.9 }, { translateY: 6 }] }, to: { opacity: 1, transform: [{ scale: 1 }, { translateY: 0 }] } };
const DROP = { from: { opacity: 0, transform: [{ translateY: -6 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } };

function once(name: Motion['animationName'], ms: number, delay = 0): Motion {
  return { animationName: name, animationDuration: `${ms}ms`, animationDelay: `${delay}ms`, animationFillMode: 'backwards', animationTimingFunction: EASE_OUT_CSS };
}

/** Content rising into place; stagger 45ms per item, capped so a long list never waits more than ~0.3s. */
export const rise = (index = 0, base = 0) => once(RISE, 320, base + Math.min(index, 6) * 45);
/** An icon or logo arriving: from 90% size, never from nothing. */
export const pop = (delay = 0) => once(POP, 420, delay);
/** An error banner sliding in. */
export const drop = () => once(DROP, 220);

// Haptics: one per user action, always next to a visual change. Silent on web.
export const haptic = {
  success() {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  error() {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  },
};
