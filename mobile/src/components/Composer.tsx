import { useMemo, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { haptic } from '@/lib/motion';
import { colors, radius } from '@/lib/theme';
import { PLATFORMS, PLATFORM_INFO, problemsFor, type Platform } from '@/lib/platforms';
import type { Page, Post } from '@/lib/types';
import { Button, Card, Chip, Empty, ErrorBanner, Field, PageDot, SectionTitle } from './ui';
import { PlatformIcon } from './PlatformIcon';
import { DateTimeField } from './DateTimeField';

type Mode = 'now' | 'schedule' | 'draft';

const nextHour = () => {
  const d = new Date(Date.now() + 3600_000);
  d.setMinutes(0, 0, 0);
  return d;
};
const tomorrowAt = (h: number) => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(h, 0, 0, 0);
  return d;
};

export function Composer({ pages, initialPageId, post }: { pages: Page[]; initialPageId?: string; post?: Post }) {
  const [pageId, setPageId] = useState(post?.pageId || initialPageId || pages[0]?.id);
  const page = pages.find((p) => p.id === pageId);
  const linked = useMemo(() => new Set(page?.accounts.filter((a) => a.status !== 'expired').map((a) => a.platform) ?? []), [page]);

  const linkedOn = (p?: Page) => PLATFORMS.filter((pl) => p?.accounts.some((a) => a.platform === pl && a.status !== 'expired'));
  const [selected, setSelected] = useState<Platform[]>(post?.targets.map((t) => t.platform) ?? linkedOn(page));
  const [text, setText] = useState(post?.content.text ?? '');
  const [title, setTitle] = useState(post?.content.title ?? '');
  const [mediaUrl, setMediaUrl] = useState(post?.content.mediaUrl ?? '');
  const [mediaType, setMediaType] = useState<'image' | 'video' | null>(post?.content.mediaType ?? null);
  const [mode, setMode] = useState<Mode>(post?.status === 'scheduled' ? 'schedule' : post ? 'draft' : 'now');
  const [when, setWhen] = useState(post?.scheduledAt ? new Date(post.scheduledAt) : tomorrowAt(9));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const content = { text, title: title || undefined, mediaUrl: mediaUrl.trim() || undefined, mediaType: mediaUrl.trim() ? (mediaType ?? undefined) : undefined };
  const problems = mode === 'draft' ? [] : selected.flatMap((p) => problemsFor(p, content));
  const limit = selected.length ? Math.min(...selected.map((p) => PLATFORM_INFO[p].maxText)) : 5000;
  const toggle = (p: Platform) => setSelected((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p]));

  if (!pages.length)
    return (
      <Empty
        icon="albums-outline"
        title="Create a page first"
        text="A page groups the Instagram, YouTube, LinkedIn and X accounts you post to."
        action={<Button title="Create a page" icon="add" onPress={() => router.push('/page/new')} />}
      />
    );

  async function submit() {
    setError(null);
    if (!selected.length) return setError('Pick at least one platform');
    if (problems.length) return setError(problems[0]);
    setBusy(true);
    try {
      const body = { platforms: selected, content, mode, scheduledAt: mode === 'schedule' ? when.toISOString() : undefined };
      const res = post
        ? await api.patch<{ post: Post }>(`/api/posts/${post.id}`, body)
        : await api.post<{ post: Post }>('/api/posts', { ...body, pageId });
      haptic.success();
      if (post) {
        // Editing: go back to the post, which reloads on focus.
        router.back();
      } else {
        setText('');
        setTitle('');
        setMediaUrl('');
        router.push(`/post/${res.post.id}`);
      }
    } catch (e) {
      setError((e as Error).message);
      haptic.error();
    } finally {
      setBusy(false);
    }
  }

  return (
    <View>
      <ErrorBanner message={error} />

      {!post && pages.length > 1 ? (
        <>
          <SectionTitle>Page</SectionTitle>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {pages.map((p) => (
              <Chip key={p.id} label={p.name} selected={p.id === pageId} color={p.color} onPress={() => {
                  // Default to every platform linked on the chosen page.
                  setPageId(p.id);
                  setSelected(linkedOn(p));
                }} icon={<PageDot color={p.color} name={p.name} size={18} />} />
            ))}
          </View>
        </>
      ) : null}

      <SectionTitle>Post to</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {PLATFORMS.map((p) => {
          const ok = linked.has(p);
          return (
            <Chip
              key={p}
              label={ok ? PLATFORM_INFO[p].label : `${PLATFORM_INFO[p].label} · link`}
              selected={selected.includes(p)}
              color={p === 'x' ? '#8899A6' : PLATFORM_INFO[p].color}
              icon={<PlatformIcon platform={p} size={14} color={ok ? undefined : colors.textFaint} />}
              onPress={() => (ok ? toggle(p) : page && router.push(`/page/${page.id}`))}
            />
          );
        })}
      </View>

      <SectionTitle>Content</SectionTitle>
      {selected.includes('youtube') ? <Field label="Video title (YouTube)" value={title} onChangeText={setTitle} maxLength={100} placeholder="What's the video called?" /> : null}
      <Field
        label="Caption"
        value={text}
        onChangeText={setText}
        multiline
        placeholder="What do you want to share?"
        hint={`${text.length}/${limit}${selected.includes('x') ? ' · X allows 280' : ''}`}
        error={text.length > limit ? `Too long for ${selected.filter((p) => text.length > PLATFORM_INFO[p].maxText).map((p) => PLATFORM_INFO[p].label).join(', ')}` : undefined}
      />
      <Field
        label="Image or video link (optional)"
        value={mediaUrl}
        onChangeText={(v) => {
          setMediaUrl(v);
          if (v && !mediaType) setMediaType(/\.(mp4|mov|m4v|webm)(\?|$)/i.test(v) ? 'video' : 'image');
        }}
        placeholder="https://…"
        autoCapitalize="none"
        keyboardType="url"
        hint="A public https link. Instagram needs one; YouTube needs a video."
      />
      {mediaUrl ? (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: -6, marginBottom: 14 }}>
          <Chip label="Image" selected={mediaType === 'image'} onPress={() => setMediaType('image')} icon={<Ionicons name="image-outline" size={14} color={colors.textMuted} />} />
          <Chip label="Video" selected={mediaType === 'video'} onPress={() => setMediaType('video')} icon={<Ionicons name="videocam-outline" size={14} color={colors.textMuted} />} />
        </View>
      ) : null}
      {mediaUrl.startsWith('https://') && mediaType === 'image' ? (
        <Image source={{ uri: mediaUrl }} style={{ width: '100%', height: 180, borderRadius: radius.md, marginBottom: 14, backgroundColor: colors.surface }} resizeMode="cover" />
      ) : null}

      <SectionTitle>When</SectionTitle>
      <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.md, padding: 4, borderWidth: 1, borderColor: colors.border }}>
        {(
          [
            ['now', 'Post now', 'flash-outline'],
            ['schedule', 'Schedule', 'time-outline'],
            ['draft', 'Draft', 'document-outline'],
          ] as const
        ).map(([m, label, icon]) => (
          <Pressable
            key={m}
            onPress={() => setMode(m)}
            style={{ flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 9, backgroundColor: mode === m ? colors.primary : 'transparent' }}
          >
            <Ionicons name={icon} size={15} color={mode === m ? '#fff' : colors.textMuted} />
            <Text style={{ color: mode === m ? '#fff' : colors.textMuted, fontWeight: '700' }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {mode === 'schedule' ? (
        <View style={{ marginTop: 12 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <Chip label="In 1 hour" onPress={() => setWhen(nextHour())} />
            <Chip label="Tomorrow 9 AM" onPress={() => setWhen(tomorrowAt(9))} />
            <Chip label="Tomorrow 6 PM" onPress={() => setWhen(tomorrowAt(18))} />
          </View>
          <DateTimeField value={when} onChange={setWhen} />
          <Text style={{ color: colors.textFaint, fontSize: 12, marginTop: 6 }}>Socallpost posts it automatically at this time, even when your phone is off.</Text>
        </View>
      ) : null}

      {problems.length ? (
        <Card style={{ marginTop: 18, borderColor: colors.warning + '55' }}>
          {problems.map((p) => (
            <Text key={p} style={{ color: colors.warning, fontSize: 14, marginVertical: 2 }}>
              • {p}
            </Text>
          ))}
        </Card>
      ) : null}

      <Button
        style={{ marginTop: 22 }}
        title={mode === 'now' ? `Post to ${selected.length || 0} platform${selected.length === 1 ? '' : 's'}` : mode === 'schedule' ? 'Schedule post' : 'Save draft'}
        icon={mode === 'now' ? 'paper-plane' : mode === 'schedule' ? 'time' : 'save-outline'}
        loading={busy}
        disabled={!selected.length}
        onPress={submit}
      />
    </View>
  );
}
