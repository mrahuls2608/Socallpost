import { useEffect, useState } from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type CSSStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { colors } from '@/lib/theme';
import { PLATFORMS, PLATFORM_INFO, type Platform } from '@/lib/platforms';
import { EASE_OUT, POP_IN } from '@/lib/motion';
import { PlatformBubble } from './PlatformIcon';

/**
 * The login screen's illustration: the Socallpost logo at the centre, the four
 * platforms circling it, colour blobs drifting behind, and little "posted" and
 * "scheduled" cards floating around. All drawn with views, so it follows
 * Light/Dark mode, and all CSS animations, so it runs on the UI thread.
 * With Reduce Motion on, it's the same picture, standing still.
 */

const SIZE = 300; // the square the illustration lives in
const RING = 112; // orbit radius
const BUBBLE = 46;
const ORBIT_MS = 24000;
const center = SIZE / 2;

type Style = CSSStyle<ViewStyle>;

const drift = (dx: number, dy: number, ms: number): Style => ({
  animationName: { from: { transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] }, to: { transform: [{ translateX: dx }, { translateY: dy }, { scale: 1.15 }] } },
  animationDuration: `${ms}ms`,
  animationIterationCount: 'infinite',
  animationDirection: 'alternate',
  animationTimingFunction: 'ease-in-out',
});

const bob = (ms: number, delay: number): Style => ({
  animationName: { '0%': { transform: [{ translateY: 0 }] }, '50%': { transform: [{ translateY: -7 }] }, '100%': { transform: [{ translateY: 0 }] } },
  animationDuration: `${ms}ms`,
  animationDelay: `${delay}ms`,
  animationIterationCount: 'infinite',
  animationTimingFunction: 'ease-in-out',
});

const twinkle = (delay: number): Style => ({
  animationName: {
    '0%': { opacity: 0.15, transform: [{ scale: 0.6 }] },
    '50%': { opacity: 1, transform: [{ scale: 1.15 }] },
    '100%': { opacity: 0.15, transform: [{ scale: 0.6 }] },
  },
  animationDuration: '2400ms',
  animationDelay: `${delay}ms`,
  animationIterationCount: 'infinite',
  animationTimingFunction: 'ease-in-out',
});

const breathe: Style = {
  animationName: {
    '0%': { opacity: 0.2, transform: [{ scale: 1.05 }] },
    '50%': { opacity: 0.45, transform: [{ scale: 1.35 }] },
    '100%': { opacity: 0.2, transform: [{ scale: 1.05 }] },
  },
  animationDuration: '2800ms',
  animationIterationCount: 'infinite',
  animationTimingFunction: 'ease-in-out',
};

// A ripple that leaves the logo, like a post being sent out.
const pulse = (delay: number): Style => ({
  animationName: { from: { opacity: 0.5, transform: [{ scale: 0.6 }] }, to: { opacity: 0, transform: [{ scale: 2.6 }] } },
  animationDuration: '3000ms',
  animationDelay: `${delay}ms`,
  animationIterationCount: 'infinite',
  animationTimingFunction: 'ease-out',
});

const SPARKS = [
  { x: 36, y: 58, d: 0 },
  { x: 256, y: 40, d: 600 },
  { x: 274, y: 208, d: 1200 },
  { x: 22, y: 232, d: 1800 },
  { x: 150, y: 14, d: 900 },
  { x: 160, y: 282, d: 300 },
];

const enterLate = (ms: number) => FadeInDown.duration(380).delay(ms).easing(EASE_OUT).reduceMotion(ReduceMotion.System);

export function LoginHero() {
  const reduced = useReducedMotion();
  const anim = (s: Style) => (reduced ? null : s);

  // One shared clock for the orbit, 0 → 1 per lap, on the UI thread.
  const turn = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    turn.set(withRepeat(withTiming(1, { duration: ORBIT_MS, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(turn);
  }, [reduced, turn]);

  return (
    <View style={{ width: SIZE, height: SIZE, alignSelf: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Colour blobs drifting behind everything. */}
      <Animated.View style={[blob(colors.primary, 190, 10, 30), anim(drift(30, 22, 7000))]} />
      <Animated.View style={[blob(PLATFORM_INFO.instagram.color, 150, 150, 0), anim(drift(-26, 30, 8500))]} />
      <Animated.View style={[blob(PLATFORM_INFO.linkedin.color, 150, 40, 150), anim(drift(24, -20, 9500))]} />

      {/* Twinkling sparks. */}
      {SPARKS.map((s, i) => (
        <Animated.View
          key={i}
          style={[{ position: 'absolute', left: s.x, top: s.y, width: 6, height: 6, borderRadius: 3, backgroundColor: i % 2 ? colors.primary : colors.warning, opacity: 0.6 }, anim(twinkle(s.d))]}
        />
      ))}

      {/* The orbit ring. */}
      <Animated.View
        entering={FadeIn.duration(500).reduceMotion(ReduceMotion.System)}
        style={{ position: 'absolute', left: center - RING, top: center - RING, width: RING * 2, height: RING * 2, borderRadius: RING, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary + '55' }}
      />

      {/* Ripples going out from the logo. */}
      {[0, 1000, 2000].map((d) => (
        <Animated.View
          key={d}
          style={[{ position: 'absolute', left: center - 40, top: center - 40, width: 80, height: 80, borderRadius: 40, borderWidth: 2, borderColor: colors.primary, opacity: 0 }, anim(pulse(d))]}
        />
      ))}

      {/* The logo with its breathing glow. */}
      <View style={{ position: 'absolute', left: center - 42, top: center - 42, width: 84, height: 84, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ position: 'absolute', width: 84, height: 84, borderRadius: 30, backgroundColor: colors.primary, opacity: 0.3, transform: [{ scale: 1.2 }] }, anim(breathe)]} />
        <Animated.View entering={POP_IN} style={{ width: 84, height: 84, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="megaphone" size={40} color="#fff" />
        </Animated.View>
      </View>

      {/* Little cards floating around, showing what the app does. */}
      <Animated.View entering={enterLate(700)} style={{ position: 'absolute', left: -6, top: 22 }}>
        <Animated.View style={anim(bob(3200, 0))}>
          <Chip icon="checkmark-circle" iconColor={colors.success} text="Posted to 4" />
        </Animated.View>
      </Animated.View>
      <Animated.View entering={enterLate(900)} style={{ position: 'absolute', right: -10, bottom: 34 }}>
        <Animated.View style={anim(bob(3600, 500))}>
          <Chip icon="time" iconColor={colors.warning} text="Tomorrow 9:00" />
        </Animated.View>
      </Animated.View>
      <Animated.View entering={enterLate(1100)} style={{ position: 'absolute', left: 4, bottom: 6 }}>
        <Animated.View style={anim(bob(3000, 1000))}>
          <Chip icon="sparkles" iconColor="#D97757" text="Written by Claude" />
        </Animated.View>
      </Animated.View>

      {/* The four platforms circling the logo, drawn last so they pass in front of the cards. */}
      {PLATFORMS.map((p, i) => (
        <OrbitBubble key={p} platform={p} index={i} turn={turn} />
      ))}
    </View>
  );
}

// A platform bubble placed on the orbit by plain x/y translation, so it never tilts.
function OrbitBubble({ platform, index, turn }: { platform: Platform; index: number; turn: SharedValue<number> }) {
  const start = (index / PLATFORMS.length) * Math.PI * 2 - Math.PI / 4;
  const style = useAnimatedStyle(() => {
    const a = start + turn.get() * Math.PI * 2;
    return { transform: [{ translateX: RING * Math.cos(a) }, { translateY: RING * Math.sin(a) }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: center - BUBBLE / 2, top: center - BUBBLE / 2 }, style]}>
      <Animated.View entering={POP_IN.delay(250 + index * 90)}>
        <View style={{ borderRadius: BUBBLE / 3, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
          <PlatformBubble platform={platform} size={BUBBLE} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

function Chip({ icon, iconColor, text }: { icon: keyof typeof Ionicons.glyphMap; iconColor: string; text: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderRadius: 12,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        shadowColor: '#000',
        shadowOpacity: 0.18,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
      }}
    >
      <Ionicons name={icon} size={15} color={iconColor} />
      <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}

function blob(color: string, size: number, left: number, top: number): ViewStyle {
  return { position: 'absolute', left, top, width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: 0.14 };
}

/** "Post to Instagram" → "Post to YouTube" → … cycling under the title. */
export function CyclingPlatform() {
  const [i, setI] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => setI((n) => (n + 1) % PLATFORMS.length), 1800);
    return () => clearInterval(t);
  }, [reduced]);
  const info = PLATFORM_INFO[PLATFORMS[i]];
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', height: 24, marginTop: 6 }}>
      <Text style={{ color: colors.textMuted, fontSize: 16 }}>Post to </Text>
      <Animated.Text
        key={i}
        entering={FadeInDown.duration(260).easing(EASE_OUT).reduceMotion(ReduceMotion.System)}
        style={{ color: info.color, fontSize: 16, fontWeight: '800' }}
      >
        {info.label}
      </Animated.Text>
      <Text style={{ color: colors.textMuted, fontSize: 16 }}> from one app</Text>
    </View>
  );
}
