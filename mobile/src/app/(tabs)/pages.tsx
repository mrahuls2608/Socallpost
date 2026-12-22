import { View } from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApi } from '@/lib/useApi';
import { colors } from '@/lib/theme';
import { compactNumber } from '@/lib/format';
import { PLATFORMS } from '@/lib/platforms';
import type { Page } from '@/lib/types';
import { Appear, Button, Card, Empty, ErrorBanner, Loading, PageDot, Screen, Title } from '@/components/ui';
import { PlatformBubble } from '@/components/PlatformIcon';

export default function Pages() {
  const { data, error, loading, refreshing, refresh } = useApi<{ pages: Page[] }>('/api/pages');
  if (loading && !data) return <Loading />;
  const pages = data?.pages ?? [];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Title sub="Each page groups the accounts you post to.">Pages</Title>
        </View>
        <Button title="New" icon="add" small style={{ marginTop: 4 }} onPress={() => router.push('/page/new')} />
      </View>
      <ErrorBanner message={error} />
      {!pages.length ? (
        <Empty
          icon="albums-outline"
          title="No pages yet"
          text="Create a page for each brand, business or creator profile you manage."
          action={<Button title="Create a page" icon="add" onPress={() => router.push('/page/new')} />}
        />
      ) : (
        pages.map((p, i) => {
          const followers = p.accounts.reduce((s, a) => s + (a.stats.followers || 0), 0);
          const attention = p.accounts.some((a) => a.status !== 'active');
          return (
            <Appear key={p.id} index={i}>
            <Card onPress={() => router.push(`/page/${p.id}`)} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <PageDot color={p.color} name={p.name} size={46} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>{p.name}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 2 }} numberOfLines={1}>
                    {p.category ? `${p.category} · ` : ''}
                    {p.accounts.length}/4 linked · {compactNumber(followers)} followers
                  </Text>
                </View>
                {attention ? <Ionicons name="warning" size={18} color={colors.warning} /> : <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />}
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                {PLATFORMS.map((pl) => (
                  <PlatformBubble key={pl} platform={pl} size={32} muted={!p.accounts.some((a) => a.platform === pl)} />
                ))}
              </View>
            </Card>
            </Appear>
          );
        })
      )}
    </Screen>
  );
}
