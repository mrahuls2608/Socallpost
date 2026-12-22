import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useApi } from '@/lib/useApi';
import type { Page, Post } from '@/lib/types';
import { Appear, Button, Chip, Empty, ErrorBanner, Loading, Screen, Title } from '@/components/ui';
import { PostCard } from '@/components/PostCard';

const FILTERS = [
  { key: 'scheduled', label: 'Upcoming', empty: 'Nothing scheduled yet.' },
  { key: 'published,partial', label: 'Published', empty: 'Nothing posted yet.' },
  { key: 'draft', label: 'Drafts', empty: 'No drafts.' },
  { key: 'failed', label: 'Failed', empty: 'No failed posts. Nice.' },
] as const;

export default function Posts() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>(FILTERS[0]);
  const posts = useApi<{ posts: Post[] }>(`/api/posts?status=${filter.key}`);
  const pages = useApi<{ pages: Page[] }>('/api/pages');
  const name = (id: string) => pages.data?.pages.find((p) => p.id === id)?.name;

  return (
    <Screen refreshing={posts.refreshing} onRefresh={posts.refresh}>
      <Title sub="Everything scheduled, posted and in progress.">Posts</Title>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }} contentContainerStyle={{ gap: 8 }}>
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} selected={f.key === filter.key} onPress={() => setFilter(f)} />
        ))}
      </ScrollView>
      <ErrorBanner message={posts.error} />
      {posts.loading && !posts.data ? (
        <Loading />
      ) : posts.data?.posts.length ? (
        posts.data.posts.map((p, i) => (
          <Appear key={p.id} index={i}>
            <PostCard post={p} pageName={name(p.pageId)} />
          </Appear>
        ))
      ) : (
        <View>
          <Empty icon="calendar-clear-outline" title={filter.empty} action={<Button title="Create a post" icon="add" onPress={() => router.push('/compose')} />} />
        </View>
      )}
    </Screen>
  );
}
