import { Tabs } from 'expo-router/js-tabs';
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/lib/theme';
import { FONT } from '@/components/Text';

type IconName = keyof typeof Ionicons.glyphMap;
function icon(name: IconName, active: IconName) {
  const TabIcon = ({ color, focused }: { color: import('react-native').ColorValue; focused: boolean }) => <Ionicons name={focused ? active : name} size={24} color={color as string} />;
  return TabIcon;
}

export default function TabsLayout() {
  // Android draws its navigation bar (or gesture bar) over the app, so the tab bar
  // grows by the bottom inset and keeps its icons and labels above it.
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 10);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.border, height: 62 + bottom, paddingTop: 8, paddingBottom: bottom },
        // Tabs are peers: switching between them doesn't slide or fade.
        animation: 'none',
        tabBarLabelStyle: { fontSize: 11, fontFamily: FONT.semibold },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home-outline', 'home') }} />
      <Tabs.Screen name="pages" options={{ title: 'Pages', tabBarIcon: icon('albums-outline', 'albums') }} />
      <Tabs.Screen
        name="compose"
        options={{
          title: 'Create',
          tabBarIcon: () => (
            <View style={{ width: 46, height: 34, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="add" size={26} color="#fff" />
            </View>
          ),
        }}
      />
      <Tabs.Screen name="posts" options={{ title: 'Posts', tabBarIcon: icon('calendar-outline', 'calendar') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: icon('settings-outline', 'settings') }} />
    </Tabs>
  );
}
