import { Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { confirm } from '@/lib/confirm';
import { colors } from '@/lib/theme';
import type { PlatformStatus } from '@/lib/types';
import { Badge, Card, Screen, SectionTitle, Title } from '@/components/ui';
import { useThemeMode } from '@/lib/themeMode';
import type { ThemeMode } from '@/lib/theme';
import { PlatformIcon } from '@/components/PlatformIcon';

function Row({ icon, label, value, onPress, danger }: { icon: keyof typeof Ionicons.glyphMap; label: string; value?: string; onPress?: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, opacity: pressed ? 0.7 : 1 })}>
      <Ionicons name={icon} size={20} color={danger ? colors.danger : colors.textMuted} />
      <Text style={{ color: danger ? colors.danger : colors.text, fontSize: 16, flex: 1, marginLeft: 14 }}>{label}</Text>
      {value ? <Text style={{ color: colors.textFaint, marginRight: 6, maxWidth: 170 }} numberOfLines={1}>{value}</Text> : null}
      {onPress && !danger ? <Ionicons name="chevron-forward" size={18} color={colors.textFaint} /> : null}
    </Pressable>
  );
}

// Read while rendering so the colors follow Light/Dark mode.
const MODE = {
  live: { label: 'Live', get color() { return colors.success; } },
  demo: { label: 'Demo', get color() { return colors.warning; } },
  unavailable: { label: 'Off', get color() { return colors.textFaint; } },
};

const MODES: { mode: ThemeMode; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { mode: 'system', label: 'Auto', icon: 'phone-portrait-outline' },
  { mode: 'light', label: 'Light', icon: 'sunny-outline' },
  { mode: 'dark', label: 'Dark', icon: 'moon-outline' },
];

function AppearancePicker() {
  const { mode, setMode } = useThemeMode();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 8, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 5 }}>
      {MODES.map((m) => {
        const on = m.mode === mode;
        return (
          <Pressable
            key={m.mode}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => setMode(m.mode)}
            style={{ flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 10, backgroundColor: on ? colors.primary : 'transparent' }}
          >
            <Ionicons name={m.icon} size={16} color={on ? '#fff' : colors.textMuted} />
            <Text style={{ color: on ? '#fff' : colors.textMuted, fontWeight: '700' }}>{m.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Settings() {
  const { user, signOut } = useAuth();
  const platforms = useApi<{ platforms: PlatformStatus[] }>('/api/platforms');

  return (
    <Screen>
      <Title>Settings</Title>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>{user?.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>{user?.name}</Text>
          <Text style={{ color: colors.textMuted }}>{user?.email}</Text>
        </View>
      </Card>

      <SectionTitle>Appearance</SectionTitle>
      <AppearancePicker />
      <Text style={{ color: colors.textFaint, fontSize: 12, marginTop: 8 }}>Auto follows your phone’s light or dark setting.</Text>

      <SectionTitle>Automation</SectionTitle>
      <Card style={{ paddingVertical: 0 }}>
        <Row icon="sparkles-outline" label="Claude connector" value="Write & auto-post" onPress={() => router.push('/settings/claude')} />
      </Card>

      <SectionTitle>Platforms on this server</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        {platforms.data?.platforms.map((p, i) => (
          <View key={p.platform} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
            <View style={{ width: 24, alignItems: 'center' }}>
              <PlatformIcon platform={p.platform} />
            </View>
            <Text style={{ color: colors.text, fontSize: 16, flex: 1, marginLeft: 12 }}>{p.label}</Text>
            <Badge label={MODE[p.mode].label} color={MODE[p.mode].color} />
          </View>
        ))}
      </Card>
      {platforms.data?.platforms.some((p) => p.mode === 'demo') ? (
        <Text style={{ color: colors.textFaint, fontSize: 12, marginTop: 8, lineHeight: 18 }}>
          Demo platforms let you try linking and posting without real accounts. Nothing reaches the real platform until its developer keys are added to the server.
        </Text>
      ) : null}

      <SectionTitle>App</SectionTitle>
      <Card style={{ paddingVertical: 0 }}>
        <Row icon="server-outline" label="Server address" value={api.baseUrl.replace(/^https?:\/\//, '')} onPress={() => router.push('/server')} />
      </Card>

      <SectionTitle>Account</SectionTitle>
      <Card style={{ paddingVertical: 0 }}>
        <Row icon="log-out-outline" label="Sign out" onPress={async () => (await confirm('Sign out?', 'You can sign back in any time.', 'Sign out')) && signOut()} />
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <Row icon="trash-outline" label="Delete account" danger onPress={() => router.push('/settings/delete-account')} />
      </Card>
      <Text style={{ color: colors.textFaint, fontSize: 12, textAlign: 'center', marginTop: 24 }}>Socallpost 1.0.0</Text>
    </Screen>
  );
}
