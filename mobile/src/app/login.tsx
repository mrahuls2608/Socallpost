import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View, type TextInputInstance, type ViewStyle } from 'react-native';
import { Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { storage } from '@/lib/storage';
import { colors } from '@/lib/theme';
import { PLATFORMS } from '@/lib/platforms';
import Animated, { ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming, type CSSStyle } from 'react-native-reanimated';
import { haptic, POP_IN } from '@/lib/motion';
import { Appear, Button, ErrorBanner, Field, Screen } from '@/components/ui';
import { PlatformBubble } from '@/components/PlatformIcon';

const LAST_EMAIL = 'socallpost.lastEmail';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const passwordRef = useRef<TextInputInstance>(null);

  // Remember the last email used on this phone so signing back in is one field.
  useEffect(() => {
    storage.get(LAST_EMAIL).then((e) => e && setEmail((cur) => cur || e)).catch(() => {});
  }, []);

  // A short side-to-side shake of the form when sign-in fails.
  const shakeX = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.get() }] }));
  function shake() {
    const t = (to: number) => withTiming(to, { duration: 55, reduceMotion: ReduceMotion.System });
    shakeX.set(withSequence(t(-9), t(8), t(-5), t(3), t(0)));
  }

  async function submit() {
    if (!email || !password) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim().toLowerCase(), password);
      storage.set(LAST_EMAIL, email.trim().toLowerCase()).catch(() => {});
      router.replace('/');
    } catch (e) {
      setError((e as Error).message);
      shake();
      haptic.error();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ alignItems: 'center', marginTop: 36, marginBottom: 32 }}>
          <View style={{ width: 72, height: 72, marginBottom: 18, alignItems: 'center', justifyContent: 'center' }}>
            {/* A soft glow that breathes behind the logo. */}
            <Animated.View style={[glow.ring, !reduced && glow.breathe]} />
            <Animated.View entering={POP_IN} style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="megaphone" size={34} color="#fff" />
            </Animated.View>
          </View>
          <Appear delay={120}>
            <Text style={{ color: colors.text, fontSize: 32, fontWeight: '800', letterSpacing: -0.8, textAlign: 'center' }}>Socallpost</Text>
          </Appear>
          <Appear delay={180}>
            <Text style={{ color: colors.textMuted, fontSize: 16, marginTop: 6, textAlign: 'center' }}>All your social pages. One place to post.</Text>
          </Appear>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
            {PLATFORMS.map((p, i) => (
              <Appear key={p} index={i} delay={260}>
                <PlatformBubble platform={p} size={40} />
              </Appear>
            ))}
          </View>
        </View>

        <Animated.View style={shakeStyle}>
          <ErrorBanner message={error} />
          <Appear index={0} delay={380}>
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              keyboardType="email-address"
              placeholder="you@example.com"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
          </Appear>
          <Appear index={1} delay={380}>
            <Field
              ref={passwordRef}
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="password"
              textContentType="password"
              placeholder="Your password"
              returnKeyType="go"
              onSubmitEditing={submit}
            />
          </Appear>
          <Appear index={2} delay={380}>
            <Button title="Sign in" onPress={submit} loading={busy} disabled={!email || !password} />
          </Appear>
        </Animated.View>

        <Appear index={3} delay={380}>
          <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 22 }}>
            <Text style={{ color: colors.textMuted }}>New here? </Text>
            <Link href="/register" style={{ color: colors.primary, fontWeight: '700' }}>
              Create an account
            </Link>
          </View>
          <Link href="/server" asChild>
            <Pressable style={{ alignItems: 'center', marginTop: 28, padding: 8 }}>
              <Text style={{ color: colors.textFaint, fontSize: 12 }}>Server: {api.baseUrl.replace(/^https?:\/\//, '')} · change</Text>
            </Pressable>
          </Link>
        </Appear>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const glow: { ring: ViewStyle; breathe: CSSStyle<ViewStyle> } = {
  ring: { position: 'absolute', width: 72, height: 72, borderRadius: 26, backgroundColor: colors.primary, opacity: 0.35, transform: [{ scale: 1.15 }] },
  breathe: {
    animationName: {
      '0%': { opacity: 0.18, transform: [{ scale: 1.05 }] },
      '50%': { opacity: 0.4, transform: [{ scale: 1.28 }] },
      '100%': { opacity: 0.18, transform: [{ scale: 1.05 }] },
    },
    animationDuration: '2800ms',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'ease-in-out',
  },
};
