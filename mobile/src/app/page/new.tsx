import { router } from 'expo-router';
import { api } from '@/lib/api';
import type { Page } from '@/lib/types';
import { Screen } from '@/components/ui';
import { PageForm } from '@/components/PageForm';

export default function NewPage() {
  return (
    <Screen edges={['bottom']}>
      <PageForm
        submitLabel="Create page"
        onSubmit={async (v) => {
          const { page } = await api.post<{ page: Page }>('/api/pages', v);
          router.replace(`/page/${page.id}`);
        }}
      />
    </Screen>
  );
}
