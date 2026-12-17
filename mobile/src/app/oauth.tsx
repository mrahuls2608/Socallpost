import { useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Loading } from '@/components/ui';

// Landing route for socallpost://oauth?... after linking an account.
// Normally the auth session hands the URL straight back to the page screen; this covers the rest.
WebBrowser.maybeCompleteAuthSession();

export default function OAuthReturn() {
  const { pageId } = useLocalSearchParams<{ pageId?: string }>();
  useEffect(() => {
    const t = setTimeout(() => {
      if (pageId) router.replace(`/page/${pageId}`);
      else router.replace('/');
    }, 300);
    return () => clearTimeout(t);
  }, [pageId]);
  return <Loading />;
}
