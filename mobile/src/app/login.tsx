import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { colors } from '@/lib/theme';
import { PLATFORMS } from '@/lib/platforms';
import { Button, ErrorBanner, Field, Screen } from '@/components/ui';
import { PlatformBubble } from '@/components/PlatformIcon';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
      router.replace('/');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ alignItems: 'center', marginTop: 36, marginBottom: 32 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}>
            <Ionicons name="megaphone" size={34} color="#fff" />
          </View>
          <Text style={{ color: colors.text, fontSize: 32, fontWeight: '800', letterSpacing: -0.8 }}>Socallpost</Text>
          <Text style={{ color: colors.textMuted, fontSize: 16, marginTop: 6, textAlign: 'center' }}>All your social pages. One place to post.</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
            {PLATFORMS.map((p) => (
              <PlatformBubble key={p} platform={p} size={40} />
            ))}
          </View>
        </View>

        <ErrorBanner message={error} />
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" placeholder="Your password" onSubmitEditing={submit} />
        <Button title="Sign in" onPress={submit} loading={busy} disabled={!email || !password} />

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
      </KeyboardAvoidingView>
    </Screen>
  );
}
