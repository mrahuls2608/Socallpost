import { useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { Text } from '@/components/Text';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { confirm } from '@/lib/confirm';
import { colors, radius } from '@/lib/theme';
import { formatWhen } from '@/lib/format';
import { PLATFORM_INFO } from '@/lib/platforms';
import type { Page, Post } from '@/lib/types';
import { Badge, Button, Card, ErrorBanner, Loading, PageDot, Screen, SectionTitle } from '@/components/ui';
import { PlatformBubble } from '@/components/PlatformIcon';
import { STATUS_STYLE } from '@/components/PostCard';

const TARGET = {
  pending: { label: 'Waiting', get color() { return colors.textMuted; }, icon: 'time-outline' },
  publishing: { label: 'Posting…', get color() { return colors.warning; }, icon: 'sync' },
  published: { label: 'Posted', get color() { return colors.success; }, icon: 'checkmark-circle' },
  failed: { label: 'Failed', get color() { return colors.danger; }, icon: 'close-circle' },
} as const;

export default function PostDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, setData, refresh, refreshing } = useApi<{ post: Post }>(`/api/posts/${id}`);
  const pages = useApi<{ pages: Page[] }>('/api/pages');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (loading && !data) return <Loading />;
  const post = data?.post;
  if (!post) return <Screen edges={['bottom']}><ErrorBanner message={error || 'Post not found'} /></Screen>;
  const page = pages.data?.pages.find((p) => p.id === post.pageId);
  const s = STATUS_STYLE[post.status];
  const canEdit = ['draft', 'scheduled', 'failed'].includes(post.status);
  const canPublish = ['draft', 'scheduled', 'failed', 'partial'].includes(post.status);

  async function publish() {
    setBusy(true);
    setActionError(null);
    try {
      setData(await api.post<{ post: Post }>(`/api/posts/${id}/publish`));
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!(await confirm('Delete this post?', post!.status === 'published' ? 'It stays on the platforms; it is only removed from Socallpost.' : 'It will not be posted.', 'Delete', true))) return;
    await api.delete(`/api/posts/${id}`).catch((e) => setActionError(e.message));
    router.back();
  }

  return (
    <Screen edges={['bottom']} refreshing={refreshing} onRefresh={refresh}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {page ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <PageDot color={page.color} name={page.name} size={32} />
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{page.name}</Text>
          </View>
        ) : (
          <View />
        )}
        <Badge label={s.label} color={s.color} />
      </View>
      {post.status === 'scheduled' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 }}>
          <Ionicons name="time" size={16} color={colors.primary} />
          <Text style={{ color: colors.text }}>Posts automatically {formatWhen(post.scheduledAt).replace(/^(Today|Tomorrow)/, (m) => m.toLowerCase())}</Text>
        </View>
      ) : null}

      <Card style={{ marginTop: 16 }}>
        {post.content.title ? <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700', marginBottom: 8 }}>{post.content.title}</Text> : null}
        <Text style={{ color: colors.text, fontSize: 16, lineHeight: 23 }}>{post.content.text || '(no text)'}</Text>
        {post.content.mediaUrl && post.content.mediaType === 'image' ? (
          <Image source={{ uri: post.content.mediaUrl }} style={{ width: '100%', height: 220, borderRadius: radius.md, marginTop: 12, backgroundColor: colors.surfaceAlt }} resizeMode="cover" />
        ) : post.content.mediaUrl ? (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 12, padding: 12, backgroundColor: colors.surfaceAlt, borderRadius: radius.md }}>
            <Ionicons name="videocam" size={18} color={colors.textMuted} />
            <Text style={{ color: colors.textMuted, flex: 1 }} numberOfLines={1}>{post.content.mediaUrl}</Text>
          </View>
        ) : null}
      </Card>

      <SectionTitle>Platforms</SectionTitle>
      <ErrorBanner message={actionError} />
      {post.targets.map((t) => {
        const st = TARGET[t.status];
        return (
          <Card key={t.platform} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <PlatformBubble platform={t.platform} size={38} />
              <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700', flex: 1 }}>{PLATFORM_INFO[t.platform].label}</Text>
              <Ionicons name={st.icon} size={18} color={st.color} />
              <Text style={{ color: st.color, fontWeight: '600' }}>{st.label}</Text>
            </View>
            {t.error ? <Text style={{ color: colors.danger, fontSize: 13, marginTop: 10, lineHeight: 19 }}>{t.error}</Text> : null}
            {t.url ? <Button title="View post" small variant="secondary" icon="open-outline" style={{ marginTop: 12, alignSelf: 'flex-start' }} onPress={() => Linking.openURL(t.url!)} /> : null}
          </Card>
        );
      })}

      <View style={{ gap: 10, marginTop: 14 }}>
        {canPublish ? <Button title={post.status === 'failed' || post.status === 'partial' ? 'Retry failed platforms' : 'Post now'} icon="paper-plane" onPress={publish} loading={busy} /> : null}
        {canEdit ? <Button title="Edit" variant="secondary" icon="create-outline" onPress={() => router.push(`/post/${id}/edit`)} /> : null}
        {post.status !== 'publishing' ? <Button title="Delete" variant="danger" icon="trash-outline" onPress={remove} /> : null}
      </View>
    </Screen>
  );
}
