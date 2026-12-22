import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, View, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useReducedMotion, type CSSStyle } from 'react-native-reanimated';
import { colors, radius } from '@/lib/theme';
import { PLATFORMS, PLATFORM_INFO } from '@/lib/platforms';
import { PlatformIcon } from './PlatformIcon';
import { Text } from './Text';

/**
 * The login screen's picture: a real-looking post, the way it appears in the
 * app, going out to all four platforms one after another. It shows what
 * Socallpost does instead of decorating the screen.
 */

type Status = 'queued' | 'posting' | 'posted';

const STEP_MS = 900; // one platform moves on every step
const STEPS = PLATFORMS.length * 2 + 4; // queued → posting → posted for each, then a pause

// A status swap is a short fade. It's a CSS animation on a keyed view, not a
// layout animation: replacing views that have `entering` set confuses
// Reanimated on web and knocks the rest of the screen out of place.
const SWAP: CSSStyle<ViewStyle> = {
  animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
  animationDuration: '220ms',
  animationTimingFunction: 'ease-out',
};

function statusAt(step: number, i: number): Status {
  // Platform i starts posting at step 2i and is posted at step 2i+1.
  if (step >= 2 * i + 2) return 'posted';
  if (step >= 2 * i + 1) return 'posting';
  return 'queued';
}

export function LoginHero() {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(reduced ? STEPS : 0);

  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => setStep((s) => (s + 1) % (STEPS + 1)), STEP_MS);
    return () => clearInterval(t);
  }, [reduced]);

  const doneCount = PLATFORMS.filter((_, i) => statusAt(step, i) === 'posted').length;

  return (
    <View
      style={{
        alignSelf: 'stretch',
        backgroundColor: colors.surface,
        borderRadius: radius.lg + 2,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        shadowColor: '#0B1220',
        shadowOpacity: 0.12,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 8 },
        elevation: 3,
      }}
      accessibilityLabel="Example: a bakery post being published to Instagram, YouTube, LinkedIn and X"
    >
      {/* Who is posting, and when. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: '#B45309', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>B</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontWeight: '600', fontSize: 15 }}>Bloom Bakery</Text>
          <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 1 }}>Today, 9:00 AM · 4 platforms</Text>
        </View>
        <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: (doneCount === 4 ? colors.success : colors.primary) + '1F' }}>
          <Text style={{ color: doneCount === 4 ? colors.success : colors.primary, fontSize: 11, fontWeight: '600' }}>{doneCount === 4 ? 'Published' : `${doneCount} of 4 sent`}</Text>
        </View>
      </View>

      {/* The post itself. */}
      <Image
        source={require('../../assets/sample-post.jpg')}
        style={{ width: '100%', height: 150, borderRadius: radius.md, backgroundColor: colors.surfaceAlt }}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
      <Text style={{ color: colors.text, fontSize: 14, lineHeight: 20, marginTop: 10 }} numberOfLines={2}>
        Fresh croissants out of the oven from 7 AM every morning. Come early, they go fast.
      </Text>

      {/* Where it's going. */}
      <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 12 }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 }}>
        {PLATFORMS.map((p, i) => (
          <PlatformStatus key={p} platform={p} status={statusAt(step, i)} />
        ))}
      </View>
    </View>
  );
}

function PlatformStatus({ platform, status }: { platform: (typeof PLATFORMS)[number]; status: Status }) {
  const reduced = useReducedMotion();
  const label = { queued: 'Queued', posting: 'Posting…', posted: 'Posted' }[status];
  const color = { queued: colors.textFaint, posting: colors.primary, posted: colors.success }[status];
  return (
    <View style={{ width: '50%', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
        <PlatformIcon platform={platform} size={14} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 13, fontWeight: '500' }}>{PLATFORM_INFO[platform].label}</Text>
        <Animated.View key={status} style={[{ flexDirection: 'row', alignItems: 'center', gap: 4 }, reduced ? null : SWAP]}>
          {status === 'posting' ? (
            <ActivityIndicator size="small" color={color} style={{ width: 12, height: 12, transform: [{ scale: 0.6 }] }} />
          ) : (
            <Ionicons name={status === 'posted' ? 'checkmark-circle' : 'time-outline'} size={12} color={color} />
          )}
          <Text style={{ color, fontSize: 12 }}>{label}</Text>
        </Animated.View>
      </View>
    </View>
  );
}
