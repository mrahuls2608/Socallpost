import { useLocalSearchParams } from 'expo-router';
import { useApi } from '@/lib/useApi';
import type { Page } from '@/lib/types';
import { ErrorBanner, Loading, Screen, Title } from '@/components/ui';
import { Composer } from '@/components/Composer';

export default function Compose() {
  const { pageId } = useLocalSearchParams<{ pageId?: string }>();
  const { data, error, loading } = useApi<{ pages: Page[] }>('/api/pages');
  if (loading && !data) return <Loading />;
  return (
    <Screen>
      <Title sub="Write once, post everywhere you choose.">Create post</Title>
      <ErrorBanner message={error} />
      {data ? <Composer key={pageId ?? 'new'} pages={data.pages} initialPageId={pageId} /> : null}
    </Screen>
  );
}
