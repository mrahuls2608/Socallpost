import { StatusBar } from 'expo-status-bar';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';
import { Loading } from '@/components/ui';

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, border: colors.border, primary: colors.primary, text: colors.text },
};

function RootNavigator() {
  const { user, ready } = useAuth();
  if (!ready) return <Loading />;
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.bg },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="page/new" options={{ title: 'New page', presentation: 'modal' }} />
        <Stack.Screen name="page/[id]/index" options={{ title: 'Page' }} />
        <Stack.Screen name="page/[id]/edit" options={{ title: 'Edit page', presentation: 'modal' }} />
        <Stack.Screen name="post/[id]/index" options={{ title: 'Post' }} />
        <Stack.Screen name="post/[id]/edit" options={{ title: 'Edit post' }} />
        <Stack.Screen name="settings/claude" options={{ title: 'Claude connector' }} />
        <Stack.Screen name="settings/delete-account" options={{ title: 'Delete account', presentation: 'modal' }} />
        <Stack.Screen name="oauth" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ title: '' }} />
      </Stack.Protected>
      <Stack.Screen name="server" options={{ title: 'Server address', presentation: 'modal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <AuthProvider>
          <StatusBar style="light" />
          <RootNavigator />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
