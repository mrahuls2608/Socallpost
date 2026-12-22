import { useState } from 'react';
import { Image, Linking as RNLinking, View } from 'react-native';
import { Text } from '@/components/Text';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { haptic } from '@/lib/motion';
import { useApi } from '@/lib/useApi';
import { confirm, notify } from '@/lib/confirm';
import { colors } from '@/lib/theme';
import { compactNumber, timeAgo } from '@/lib/format';
import { PLATFORMS, PLATFORM_INFO, type Platform } from '@/lib/platforms';
import type { Account, Page } from '@/lib/types';
import { Badge, Button, Card, ErrorBanner, Loading, PageDot, Screen, SectionTitle } from '@/components/ui';
import { PlatformBubble } from '@/components/PlatformIcon';

function StatPill({ label, value }: { label: string; value?: number }) {
  if (value == null) return null;
  return (
    <View style={{ marginRight: 18 }}>
      <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>{compactNumber(value)}</Text>
      <Text style={{ color: colors.textFaint, fontSize: 11 }}>{label}</Text>
    </View>
  );
}

function AccountCard({ platform, account, busy, onLink, onSync, onUnlink }: { platform: Platform; account?: Account; busy: boolean; onLink: () => void; onSync: () => void; onUnlink: () => void }) {
  const info = PLATFORM_INFO[platform];
  if (!account)
    return (
      <Card style={{ marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <PlatformBubble platform={platform} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>{info.label}</Text>
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>Not linked</Text>
        </View>
        <Button title="Link" small icon="link" onPress={onLink} loading={busy} />
      </Card>
    );

  const bad = account.status !== 'active';
  return (
    <Card style={{ marginBottom: 10, borderColor: bad ? colors.warning + '66' : colors.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {account.avatarUrl ? <Image source={{ uri: account.avatarUrl }} style={{ width: 44, height: 44, borderRadius: 22 }} /> : <PlatformBubble platform={platform} size={44} />}
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>{info.label}</Text>
            {account.demo ? <Badge label="Demo" color={colors.warning} /> : null}
          </View>
          <Text style={{ color: colors.textMuted, fontSize: 13 }} numberOfLines={1}>
            @{account.username}
          </Text>
        </View>
        <Ionicons name={bad ? 'warning' : 'checkmark-circle'} size={20} color={bad ? colors.warning : colors.success} />
      </View>
      <View style={{ flexDirection: 'row', marginTop: 14 }}>
        <StatPill label={platform === 'youtube' ? 'Subscribers' : 'Followers'} value={account.stats.followers} />
        <StatPill label={platform === 'youtube' ? 'Videos' : 'Posts'} value={account.stats.posts} />
        <StatPill label="Views" value={account.stats.views} />
      </View>
      {bad && account.lastError ? <Text style={{ color: colors.warning, fontSize: 13, marginTop: 10 }}>{account.lastError}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
        {bad ? <Button title="Reconnect" small icon="refresh" onPress={onLink} loading={busy} /> : <Button title="Refresh" small variant="secondary" icon="sync" onPress={onSync} loading={busy} />}
        {account.profileUrl ? <Button title="Open" small variant="secondary" icon="open-outline" onPress={() => RNLinking.openURL(account.profileUrl!)} /> : null}
        <View style={{ flex: 1 }} />
        <Button title="Unlink" small variant="danger" onPress={onUnlink} />
      </View>
      {account.lastSyncedAt ? <Text style={{ color: colors.textFaint, fontSize: 11, marginTop: 10 }}>Updated {timeAgo(account.lastSyncedAt)}</Text> : null}
    </Card>
  );
}

export default function PageDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, refreshing, refresh, reload } = useApi<{ page: Page }>(`/api/pages/${id}`);
  const [busy, setBusy] = useState<Platform | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  if (loading && !data) return <Loading />;
  const page = data?.page;
  if (!page) return <Screen edges={['bottom']}><ErrorBanner message={error || 'Page not found'} /></Screen>;

  async function link(platform: Platform) {
    setBusy(platform);
    setActionError(null);
    try {
      const appRedirect = Linking.createURL('oauth');
      const { authUrl } = await api.post<{ authUrl: string }>(`/api/pages/${id}/connect/${platform}`, { appRedirect });
      const result = await WebBrowser.openAuthSessionAsync(authUrl, appRedirect);
      if (result.type === 'success') {
        const params = Linking.parse(result.url).queryParams ?? {};
        if (params.status === 'error') setActionError(String(params.message || 'Linking failed'));
        else {
          haptic.success();
          notify(`${PLATFORM_INFO[platform].label} linked`, 'You can now post to it from this page.');
        }
      }
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(null);
      reload();
    }
  }

  async function sync(account: Account) {
    setBusy(account.platform);
    try {
      await api.post(`/api/accounts/${account.id}/sync`);
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(null);
      reload();
    }
  }

  async function unlink(account: Account) {
    const ok = await confirm(`Unlink ${PLATFORM_INFO[account.platform].label}?`, 'Socallpost will stop posting to this account and delete its access. Scheduled posts skip it.', 'Unlink', true);
    if (!ok) return;
    await api.delete(`/api/accounts/${account.id}`).catch((e) => setActionError(e.message));
    reload();
  }

  async function remove() {
    const ok = await confirm(`Delete "${page!.name}"?`, 'This deletes the page, its linked accounts and all its posts in Socallpost. Posts already published stay on the platforms.', 'Delete', true);
    if (!ok) return;
    await api.delete(`/api/pages/${id}`);
    router.back();
  }

  const followers = page.accounts.reduce((s, a) => s + (a.stats.followers || 0), 0);
  const counts = page.postCounts ?? {};

  return (
    <Screen edges={['bottom']} refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: page.name, headerRight: () => <Ionicons name="create-outline" size={22} color={colors.text} onPress={() => router.push(`/page/${id}/edit`)} /> }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 8 }}>
        <PageDot color={page.color} name={page.name} size={60} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}>{page.name}</Text>
          {page.category ? <Text style={{ color: colors.textMuted }}>{page.category}</Text> : null}
        </View>
      </View>
      {page.description ? <Text style={{ color: colors.textMuted, lineHeight: 21, marginTop: 6 }}>{page.description}</Text> : null}

      <Card style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 16 }}>
        {[
          ['Followers', compactNumber(followers)],
          ['Linked', `${page.accounts.length}/4`],
          ['Scheduled', String(counts.scheduled ?? 0)],
          ['Posted', String((counts.published ?? 0) + (counts.partial ?? 0))],
        ].map(([l, v]) => (
          <View key={l} style={{ alignItems: 'center' }}>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>{v}</Text>
            <Text style={{ color: colors.textFaint, fontSize: 11, marginTop: 2 }}>{l}</Text>
          </View>
        ))}
      </Card>

      <Button title="Create post for this page" icon="create-outline" style={{ marginTop: 14 }} disabled={!page.accounts.length} onPress={() => router.push({ pathname: '/compose', params: { pageId: page.id } })} />

      <SectionTitle>Linked accounts</SectionTitle>
      <ErrorBanner message={actionError} />
      {PLATFORMS.map((p) => {
        const account = page.accounts.find((a) => a.platform === p);
        return <AccountCard key={p} platform={p} account={account} busy={busy === p} onLink={() => link(p)} onSync={() => account && sync(account)} onUnlink={() => account && unlink(account)} />;
      })}

      <Button title="Delete page" variant="danger" icon="trash-outline" style={{ marginTop: 20 }} onPress={remove} />
    </Screen>
  );
}
