import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/useApi';
import { colors, radius } from '@/lib/theme';
import { compactNumber } from '@/lib/format';
import { PLATFORMS, PLATFORM_INFO } from '@/lib/platforms';
import type { Dashboard, Page } from '@/lib/types';
import { Button, Card, Empty, ErrorBanner, Loading, Screen, SectionTitle } from '@/components/ui';
import { PlatformBubble } from '@/components/PlatformIcon';
import { PostCard } from '@/components/PostCard';

function Stat({ label, value, icon, color }: { label: string; value: string; icon: keyof typeof Ionicons.glyphMap; color: string }) {
  return (
    <Card style={{ flex: 1, padding: 14 }}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={{ color: colors.text, fontSize: 24, fontWeight: '800', marginTop: 8 }}>{value}</Text>
      <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{label}</Text>
    </Card>
  );
}

export default function Home() {
  const { user } = useAuth();
  const dash = useApi<Dashboard>('/api/dashboard');
  const pages = useApi<{ pages: Page[] }>('/api/pages');
  if (dash.loading && !dash.data) return <Loading />;
  const d = dash.data;
  const pageName = (id: string) => pages.data?.pages.find((p) => p.id === id)?.name;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <Screen refreshing={dash.refreshing} onRefresh={() => (dash.refresh(), pages.refresh())}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <View>
          <Text style={{ color: colors.textMuted, fontSize: 15 }}>{greeting},</Text>
          <Text style={{ color: colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 }}>{user?.name.split(' ')[0]}</Text>
        </View>
        <Pressable onPress={() => router.push('/compose')} style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="create-outline" size={22} color="#fff" />
        </Pressable>
      </View>
      <ErrorBanner message={dash.error} />

      {d && d.pages === 0 ? (
        <Empty
          icon="sparkles-outline"
          title="Welcome to Socallpost"
          text="Create your first page, then link Instagram, YouTube, LinkedIn and X to post everywhere at once."
          action={<Button title="Create your first page" icon="add" onPress={() => router.push('/page/new')} />}
        />
      ) : d ? (
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Stat label="Total followers" value={compactNumber(d.totalFollowers)} icon="people" color={colors.primary} />
            <Stat label="Scheduled" value={String(d.posts.scheduled ?? 0)} icon="time" color={colors.warning} />
            <Stat label="Published" value={String((d.posts.published ?? 0) + (d.posts.partial ?? 0))} icon="checkmark-circle" color={colors.success} />
          </View>

          {d.needsAttention ? (
            <Card style={{ marginTop: 12, borderColor: colors.warning + '66', flexDirection: 'row', gap: 10, alignItems: 'center' }} onPress={() => router.push('/pages')}>
              <Ionicons name="warning" size={20} color={colors.warning} />
              <Text style={{ color: colors.text, flex: 1 }}>
                {d.needsAttention} linked account{d.needsAttention > 1 ? 's need' : ' needs'} reconnecting
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Card>
          ) : null}

          <SectionTitle>Your platforms</SectionTitle>
          <Card style={{ paddingVertical: 6 }}>
            {PLATFORMS.map((p, i) => (
              <View key={p} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                <PlatformBubble platform={p} size={36} muted={!d.byPlatform[p].accounts} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ color: colors.text, fontWeight: '700' }}>{PLATFORM_INFO[p].label}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {d.byPlatform[p].accounts ? `${d.byPlatform[p].accounts} linked account${d.byPlatform[p].accounts > 1 ? 's' : ''}` : 'Not linked yet'}
                  </Text>
                </View>
                <Text style={{ color: colors.text, fontWeight: '700' }}>{d.byPlatform[p].accounts ? compactNumber(d.byPlatform[p].followers) : '—'}</Text>
              </View>
            ))}
          </Card>

          <Card style={{ marginTop: 14, flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#1E1A33', borderColor: colors.primary + '55' }} onPress={() => router.push('/settings/claude')}>
            <View style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: '#D97757', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="sparkles" size={20} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>Write posts with Claude</Text>
              <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 2 }}>Let Claude draft, schedule and auto-post for your pages.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Card>

          <SectionTitle action={<Text onPress={() => router.push('/posts')} style={{ color: colors.primary, fontWeight: '600' }}>See all</Text>}>Up next</SectionTitle>
          {d.upcoming.length ? (
            d.upcoming.map((p) => <PostCard key={p.id} post={p} pageName={pageName(p.pageId)} />)
          ) : (
            <Empty icon="calendar-outline" title="Nothing scheduled" text="Schedule posts and Socallpost publishes them for you." />
          )}

          {d.recent.length ? (
            <>
              <SectionTitle>Recently posted</SectionTitle>
              {d.recent.map((p) => (
                <PostCard key={p.id} post={p} pageName={pageName(p.pageId)} />
              ))}
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}
