import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { confirm } from '@/lib/confirm';
import { colors, radius } from '@/lib/theme';
import { timeAgo } from '@/lib/format';
import type { ApiKey } from '@/lib/types';
import { Button, Card, ErrorBanner, Field, Screen, SectionTitle } from '@/components/ui';

function CopyBlock({ label, value, secret }: { label?: string; value: string; secret?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <View style={{ marginBottom: 12 }}>
      {label ? <Text style={{ color: colors.textMuted, fontSize: 13, fontWeight: '600', marginBottom: 6 }}>{label}</Text> : null}
      <Pressable
        onPress={async () => {
          await Clipboard.setStringAsync(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        style={{ backgroundColor: colors.codeBg, borderRadius: radius.md, borderWidth: 1, borderColor: secret ? colors.warning + '66' : colors.border, padding: 12, flexDirection: 'row', gap: 10 }}
      >
        <Text selectable style={{ color: colors.text, fontFamily: 'monospace', fontSize: 12.5, flex: 1, lineHeight: 18 }}>
          {value}
        </Text>
        <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={18} color={copied ? colors.success : colors.textMuted} />
      </Pressable>
    </View>
  );
}

const EXAMPLES = [
  'Write 5 posts for my Bloom Bakery page about our Christmas menu and schedule them daily at 9 AM starting tomorrow.',
  'Post "We are open on Sunday!" to X and LinkedIn on all my pages now.',
  "What's scheduled this week? Move Friday's post to Saturday 6 PM.",
  'Look at my last 10 posts and plan a month of content in the same tone.',
];

export default function ClaudeConnector() {
  const keys = useApi<{ keys: ApiKey[] }>('/api/keys');
  const [name, setName] = useState('Claude');
  const [newKey, setNewKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mcpUrl = `${api.baseUrl}/mcp`;
  const key = newKey ?? 'sp_YOUR_KEY';

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const res = await api.post<{ key: string }>('/api/keys', { name: name.trim() || 'Claude' });
      setNewKey(res.key);
      keys.reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function revoke(k: ApiKey) {
    if (!(await confirm(`Revoke "${k.name}"?`, 'Claude (or anything using this key) will immediately lose access.', 'Revoke', true))) return;
    await api.delete(`/api/keys/${k.id}`).catch((e) => setError(e.message));
    keys.reload();
  }

  return (
    <Screen edges={['bottom']}>
      <Card style={{ backgroundColor: colors.accentSurface, borderColor: colors.primary + '55' }}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 10 }}>
          <View style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: '#D97757', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="sparkles" size={20} color="#fff" />
          </View>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', flex: 1 }}>Claude writes, Socallpost posts</Text>
        </View>
        <Text style={{ color: colors.textMuted, lineHeight: 21 }}>
          Connect Claude to Socallpost with MCP. Ask Claude for posts in plain words; it writes them for each platform and publishes now or schedules them. Scheduled posts go out automatically.
        </Text>
      </Card>

      <SectionTitle>1 · Create a key for Claude</SectionTitle>
      <ErrorBanner message={error} />
      {newKey ? (
        <Card style={{ borderColor: colors.warning + '66' }}>
          <Text style={{ color: colors.warning, fontWeight: '700', marginBottom: 10 }}>Copy this key now. It won&apos;t be shown again.</Text>
          <CopyBlock value={newKey} secret />
          <Button title="Done" variant="secondary" small onPress={() => setNewKey(null)} />
        </Card>
      ) : (
        <View>
          <Field label="Key name" value={name} onChangeText={setName} maxLength={60} />
          <Button title="Create key" icon="key-outline" onPress={create} loading={busy} />
        </View>
      )}

      <SectionTitle>2 · Add Socallpost to Claude</SectionTitle>
      <CopyBlock label="Connector URL" value={mcpUrl} />
      <CopyBlock label="Claude Code (terminal)" value={`claude mcp add --transport http socallpost ${mcpUrl} --header "Authorization: Bearer ${key}"`} />
      <CopyBlock
        label="Claude Desktop (Settings → Developer → Edit config)"
        value={JSON.stringify({ mcpServers: { socallpost: { command: 'npx', args: ['-y', 'mcp-remote', mcpUrl, '--header', 'Authorization: Bearer ${SOCALLPOST_KEY}'], env: { SOCALLPOST_KEY: key } } } }, null, 2)}
      />
      <Text style={{ color: colors.textFaint, fontSize: 12, lineHeight: 18 }}>
        Claude must be able to reach this server. A hosted server (https) works from anywhere; localhost only works for Claude on the same computer.
      </Text>

      <SectionTitle>3 · Ask Claude</SectionTitle>
      {EXAMPLES.map((e) => (
        <Card key={e} style={{ marginBottom: 8, flexDirection: 'row', gap: 10 }}>
          <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.primary} />
          <Text style={{ color: colors.text, flex: 1, lineHeight: 20 }}>{e}</Text>
        </Card>
      ))}

      <SectionTitle>Your keys</SectionTitle>
      {keys.data?.keys.length ? (
        keys.data.keys.map((k) => (
          <Card key={k.id} style={{ marginBottom: 8, flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="key-outline" size={18} color={colors.textMuted} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>{k.name}</Text>
              <Text style={{ color: colors.textFaint, fontSize: 12 }}>
                {k.prefix}… · {k.lastUsedAt ? `used ${timeAgo(k.lastUsedAt)}` : 'never used'}
              </Text>
            </View>
            <Button title="Revoke" small variant="danger" onPress={() => revoke(k)} />
          </Card>
        ))
      ) : (
        <Text style={{ color: colors.textFaint }}>No keys yet.</Text>
      )}
    </Screen>
  );
}
