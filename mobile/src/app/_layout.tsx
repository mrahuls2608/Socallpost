import { StatusBar } from 'expo-status-bar';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { AuthProvider, useAuth } from '@/lib/auth';
import { colors, type Scheme } from '@/lib/theme';
import { ThemeModeProvider } from '@/lib/themeMode';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold } from '@expo-google-fonts/inter';
import { FONT } from '@/components/Text';
import { Loading } from '@/components/ui';

function navTheme(scheme: Scheme) {
  const base = scheme === 'light' ? DefaultTheme : DarkTheme;
  return {
    ...base,
    colors: { ...base.colors, background: colors.bg, card: colors.bg, border: colors.border, primary: colors.primary, text: colors.text },
    fonts: {
      regular: { fontFamily: FONT.regular, fontWeight: 'normal' as const },
      medium: { fontFamily: FONT.medium, fontWeight: 'normal' as const },
      bold: { fontFamily: FONT.bold, fontWeight: 'normal' as const },
      heavy: { fontFamily: FONT.extrabold, fontWeight: 'normal' as const },
    },
  };
}

function RootNavigator() {
  const { user, ready } = useAuth();
  const reduced = useReducedMotion();
  if (!ready) return <Loading />;
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: FONT.bold },
        contentStyle: { backgroundColor: colors.bg },
        headerBackButtonDisplayMode: 'minimal',
        // The platform's own push and modal transitions; a plain fade when the user asked for less motion.
        animation: reduced ? 'fade' : 'default',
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
  // Inter ships inside the app, so this is quick and works offline.
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold });
  if (!fontsLoaded && !fontError) return <Loading />;
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ThemeModeProvider>
          {(scheme) => (
            // Keyed by scheme: switching Light/Dark redraws every screen in the new colors.
            <ThemeProvider key={scheme} value={navTheme(scheme)}>
              <StatusBar style={scheme === 'light' ? 'dark' : 'light'} />
              <RootNavigator />
            </ThemeProvider>
          )}
        </ThemeModeProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
