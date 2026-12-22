import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { Appear, Button, ErrorBanner, Field, PasswordRules, Screen, Title, emailOk, passwordOk } from '@/components/ui';
import { haptic } from '@/lib/motion';

export default function Register() {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailTouched, setEmailTouched] = useState(false);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const ready = !!name.trim() && emailOk(email) && passwordOk(password);

  async function submit() {
    if (!ready) return;
    setBusy(true);
    setError(null);
    try {
      await signUp(name.trim(), email.trim().toLowerCase(), password);
      router.replace('/');
    } catch (e) {
      setError((e as Error).message);
      haptic.error();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['bottom']}>
      <Appear>
        <Title sub="Manage Instagram, YouTube, LinkedIn and X from one app.">Create your account</Title>
      </Appear>
      <ErrorBanner message={error} />
      <Appear index={1}>
        <Field
          label="Your name"
          value={name}
          onChangeText={setName}
          autoComplete="name"
          textContentType="name"
          autoCapitalize="words"
          placeholder="Your name"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
        />
      </Appear>
      <Appear index={2}>
        <Field
          ref={emailRef}
          label="Email"
          value={email}
          onChangeText={setEmail}
          onBlur={() => setEmailTouched(true)}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          placeholder="you@example.com"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          error={emailTouched && email && !emailOk(email) ? 'That email doesn\'t look right' : undefined}
        />
      </Appear>
      <Appear index={3}>
        <Field
          ref={passwordRef}
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          placeholder="Create a password"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        <PasswordRules password={password} />
      </Appear>
      <Appear index={4}>
        <Button title="Create account" onPress={submit} loading={busy} disabled={!ready} />
      </Appear>
    </Screen>
  );
}
