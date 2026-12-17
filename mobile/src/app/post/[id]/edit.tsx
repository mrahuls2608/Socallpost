import { useLocalSearchParams } from 'expo-router';
import { useApi } from '@/lib/useApi';
import type { Page, Post } from '@/lib/types';
import { Loading, Screen } from '@/components/ui';
import { Composer } from '@/components/Composer';

export default function EditPost() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const post = useApi<{ post: Post }>(`/api/posts/${id}`);
  const pages = useApi<{ pages: Page[] }>('/api/pages');
  if (!post.data || !pages.data) return <Loading />;
  return (
    <Screen edges={['bottom']}>
      <Composer pages={pages.data.pages} post={post.data.post} />
    </Screen>
  );
}
