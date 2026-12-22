import { View } from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Card, Badge } from './ui';
import { PlatformIcon } from './PlatformIcon';
import { colors } from '@/lib/theme';
import { formatWhen, timeAgo } from '@/lib/format';
import type { Post, PostStatus } from '@/lib/types';

export const STATUS_STYLE: Record<PostStatus, { label: string; color: string }> = {
  draft: { label: 'Draft', get color() { return colors.textMuted; } },
  scheduled: { label: 'Scheduled', get color() { return colors.primary; } },
  publishing: { label: 'Publishing', get color() { return colors.warning; } },
  published: { label: 'Published', get color() { return colors.success; } },
  partial: { label: 'Partly posted', get color() { return colors.warning; } },
  failed: { label: 'Failed', get color() { return colors.danger; } },
};

export function PostCard({ post, pageName }: { post: Post; pageName?: string }) {
  const s = STATUS_STYLE[post.status];
  const when =
    post.status === 'scheduled' ? formatWhen(post.scheduledAt) : post.publishedAt ? `Posted ${timeAgo(post.publishedAt)}` : `Created ${timeAgo(post.createdAt)}`;
  return (
    <Card onPress={() => router.push(`/post/${post.id}`)} style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          {post.targets.map((t) => (
            <View key={t.platform} style={{ opacity: t.status === 'failed' ? 0.4 : 1 }}>
              <PlatformIcon platform={t.platform} size={16} />
            </View>
          ))}
          {pageName ? <Text style={{ color: colors.textMuted, fontSize: 13 }}>· {pageName}</Text> : null}
        </View>
        <Badge label={s.label} color={s.color} />
      </View>
      {post.content.title ? <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 4 }}>{post.content.title}</Text> : null}
      <Text style={{ color: colors.text, fontSize: 15, lineHeight: 21 }} numberOfLines={3}>
        {post.content.text || (post.content.mediaUrl ? '(media only)' : '(empty draft)')}
      </Text>
      <Text style={{ color: colors.textFaint, fontSize: 12, marginTop: 10 }}>{when}</Text>
    </Card>
  );
}
