import { useState } from 'react';
import { router } from 'expo-router';
import { Text } from '@/components/Text';
import { api } from '@/lib/api';
import { colors } from '@/lib/theme';
import { Button, ErrorBanner, Field, Screen } from '@/components/ui';

export default function ServerAddress() {
  const [url, setUrl] = useState(api.baseUrl);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setError(null);
    setStatus(null);
    const clean = url.trim().replace(/\/$/, '');
    try {
      const res = await fetch(`${clean}/health`);
      const body = await res.json();
      if (!body.ok) throw new Error();
      await api.setBaseUrl(clean);
      setStatus('Connected. Saved.');
      setTimeout(() => router.back(), 600);
    } catch {
      setError(`No Socallpost server answered at ${clean}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['bottom']}>
      <Text style={{ color: colors.textMuted, fontSize: 15, lineHeight: 22, marginBottom: 18 }}>
        The address of your Socallpost API, for example https://socallpost-api.onrender.com. Your pages, posts and linked accounts are stored there.
      </Text>
      <ErrorBanner message={error} />
      <Field label="Server address" value={url} onChangeText={setUrl} autoCapitalize="none" keyboardType="url" autoCorrect={false} />
      {status ? <Text style={{ color: colors.success, marginBottom: 12 }}>{status}</Text> : null}
      <Button title="Test and save" onPress={save} loading={busy} />
      <Button title="Reset to default" variant="ghost" style={{ marginTop: 8 }} onPress={() => setUrl(api.defaultUrl)} />
    </Screen>
  );
}
