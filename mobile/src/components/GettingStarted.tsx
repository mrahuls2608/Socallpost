import { Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { colors, radius } from '@/lib/theme';
import type { Dashboard, Page } from '@/lib/types';
import { pop } from '@/lib/motion';
import { Appear } from './ui';

/** Three steps to a first post. Shown on Home until all three are done. */
export function GettingStarted({ dash, pages }: { dash: Dashboard; pages: Page[] }) {
  const reduced = useReducedMotion();
  const posted = Object.values(dash.posts).some((n) => (n ?? 0) > 0);
  const firstPage = pages[0];
  const steps = [
    { done: dash.pages > 0, title: 'Create a page', text: 'One page per brand or profile you manage.', go: () => router.push('/page/new') },
    {
      done: dash.linkedAccounts > 0,
      title: 'Link your accounts',
      text: 'Tap Link and sign in to Instagram, YouTube, LinkedIn or X.',
      go: () => router.push(firstPage ? `/page/${firstPage.id}` : '/page/new'),
    },
    { done: posted, title: 'Make your first post', text: 'Write once, then post now or pick a time.', go: () => router.push('/compose') },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;
  const next = steps.findIndex((s) => !s.done);

  return (
    <Appear style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
        <Animated.View style={[{ width: 40, height: 40, borderRadius: 13, backgroundColor: colors.primary + '22', alignItems: 'center', justifyContent: 'center' }, reduced ? null : pop()]}>
          <Ionicons name="list-outline" size={20} color={colors.primary} />
        </Animated.View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>{dash.pages ? 'Get set up' : 'Welcome to Socallpost'}</Text>
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>{doneCount} of 3 done</Text>
        </View>
      </View>
      {/* Progress bar: three segments, one per step. */}
      <View style={{ flexDirection: 'row', gap: 4, marginVertical: 10 }}>
        {steps.map((s, i) => (
          <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: s.done ? colors.success : colors.surfaceAlt }} />
        ))}
      </View>
      {steps.map((s, i) => {
        const isNext = i === next;
        return (
          <Pressable
            key={s.title}
            onPress={s.go}
            disabled={s.done}
            accessibilityRole="button"
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              padding: 12,
              marginTop: 6,
              borderRadius: radius.md,
              backgroundColor: isNext ? colors.primary + (pressed ? '30' : '1A') : 'transparent',
              borderWidth: 1,
              borderColor: isNext ? colors.primary + '66' : 'transparent',
            })}
          >
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: s.done ? colors.success : isNext ? colors.primary : colors.surfaceAlt,
              }}
            >
              {s.done ? <Ionicons name="checkmark" size={17} color="#fff" /> : <Text style={{ color: isNext ? '#fff' : colors.textMuted, fontWeight: '800' }}>{i + 1}</Text>}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: s.done ? colors.textMuted : colors.text, fontWeight: '700', textDecorationLine: s.done ? 'line-through' : 'none' }}>{s.title}</Text>
              {!s.done ? <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 2 }}>{s.text}</Text> : null}
            </View>
            {isNext ? <Ionicons name="arrow-forward" size={18} color={colors.primary} /> : null}
          </Pressable>
        );
      })}
    </Appear>
  );
}
