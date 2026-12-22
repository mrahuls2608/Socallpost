import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View, type TextInputInstance } from 'react-native';
import { Text } from '@/components/Text';
import { Link, router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { storage } from '@/lib/storage';
import { colors } from '@/lib/theme';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { haptic } from '@/lib/motion';
import { Appear, Button, ErrorBanner, Field, Screen } from '@/components/ui';
import { LoginHero } from '@/components/LoginHero';
import { Ionicons } from '@expo/vector-icons';

const LAST_EMAIL = 'socallpost.lastEmail';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
        <Appear style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <View style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="paper-plane" size={17} color="#fff" />
          </View>
          <Text style={{ color: colors.text, fontSize: 20, fontWeight: '700', letterSpacing: -0.3 }}>Socallpost</Text>
        </Appear>
        <Appear delay={60}>
          <Text style={{ color: colors.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.6, lineHeight: 34, marginTop: 22 }}>Sign in</Text>
          <Text style={{ color: colors.textMuted, fontSize: 15, lineHeight: 22, marginTop: 6 }}>
            Plan, schedule and publish to Instagram, YouTube, LinkedIn and X from one place.
          </Text>
        </Appear>
        <Appear delay={140} style={{ marginTop: 20, marginBottom: 24 }}>
          <LoginHero />
        </Appear>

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
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, paddingHorizontal: 2 }}>
            <Ionicons name="shield-checkmark-outline" size={16} color={colors.textMuted} style={{ marginTop: 1 }} />
            <Text style={{ color: colors.textMuted, fontSize: 12, lineHeight: 17, flex: 1 }}>
              Your social accounts connect through each platform’s official sign-in. Socallpost never sees those passwords.
            </Text>
          </View>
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

