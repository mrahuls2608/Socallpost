import { useState } from 'react';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { Button, ErrorBanner, Field, Screen, Title } from '@/components/ui';

export default function Register() {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await signUp(name.trim(), email.trim(), password);
      router.replace('/');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['bottom']}>
      <Title sub="Manage Instagram, YouTube, LinkedIn and X from one app.">Create your account</Title>
      <ErrorBanner message={error} />
      <Field label="Your name" value={name} onChangeText={setName} autoComplete="name" placeholder="Santhi" />
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="you@example.com" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" placeholder="At least 8 characters" hint="Use at least 8 characters with a letter and a number." />
      <Button title="Create account" onPress={submit} loading={busy} disabled={!name || !email || password.length < 8} />
    </Screen>
  );
}
