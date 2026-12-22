import { useState } from 'react';
import { Text } from '@/components/Text';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';
import { Button, ErrorBanner, Field, Screen } from '@/components/ui';

export default function DeleteAccount() {
  const { signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await api.delete('/api/auth/me', { password });
      await signOut();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Screen edges={['bottom']}>
      <Text style={{ color: colors.text, fontSize: 16, lineHeight: 23, marginBottom: 18 }}>
        This permanently deletes your Socallpost account, your pages, linked accounts (and their access tokens), scheduled posts and API keys. Posts already published stay on the platforms.
      </Text>
      <ErrorBanner message={error} />
      <Field label="Confirm with your password" value={password} onChangeText={setPassword} secureTextEntry />
      <Button title="Delete my account" variant="danger" onPress={submit} loading={busy} disabled={!password} />
    </Screen>
  );
}
