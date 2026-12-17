import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import type { Page } from '@/lib/types';
import { Loading, Screen } from '@/components/ui';
import { PageForm } from '@/components/PageForm';

export default function EditPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useApi<{ page: Page }>(`/api/pages/${id}`);
  if (!data) return <Loading />;
  return (
    <Screen edges={['bottom']}>
      <PageForm
        initial={data.page}
        submitLabel="Save changes"
        onSubmit={async (v) => {
          await api.patch(`/api/pages/${id}`, v);
          router.back();
        }}
      />
    </Screen>
  );
}
