import { Appearance, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export type ThemeMode = 'system' | 'light' | 'dark';
export type Scheme = 'light' | 'dark';

// A calm blue and neutral greys: the palette of tools people trust with their accounts.
const dark = {
  bg: '#0B0D12',
  surface: '#141821',
  surfaceAlt: '#1B2030',
  border: '#262C3B',
  text: '#F3F5F8',
  textMuted: '#A3ABBA',
  textFaint: '#6E7789',
  primary: '#4A7DFF',
  primaryDark: '#2F62E8',
  success: '#2FBF71',
  warning: '#F0A93B',
  danger: '#F0525F',
  accentSurface: '#16213D',
  codeBg: '#080A0F',
};

const light: typeof dark = {
  bg: '#F6F7F9',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF1F5',
  border: '#E1E5EB',
  text: '#111827',
  textMuted: '#4B5563',
  textFaint: '#8A94A6',
  primary: '#2457E6',
  primaryDark: '#1D47BF',
  success: '#15924F',
  warning: '#B7770A',
  danger: '#D93645',
  accentSurface: '#EAF0FF',
  codeBg: '#F1F3F7',
};

const MODE_KEY = 'socallpost.themeMode';

// Read synchronously at startup so the first frame is already in the right colors.
function readMode(): ThemeMode {
  try {
    const v = Platform.OS === 'web' ? globalThis.localStorage?.getItem(MODE_KEY) : SecureStore.getItem(MODE_KEY);
    return v === 'light' || v === 'dark' || v === 'system' ? v : 'system';
  } catch {
    return 'system';
  }
}

export function resolveScheme(mode: ThemeMode): Scheme {
  if (mode !== 'system') return mode;
  return Appearance.getColorScheme() === 'light' ? 'light' : 'dark';
}

let currentMode = readMode();

/**
 * The active palette. It is one object that is updated in place when the mode
 * changes, and the app re-renders from the root (see ThemeModeProvider), so every
 * screen that reads `colors.x` while rendering picks up the new colors.
 */
export const colors = { ...(resolveScheme(currentMode) === 'light' ? light : dark) };

export const isLight = () => colors.bg === light.bg;

export function getMode() {
  return currentMode;
}

export function applyMode(mode: ThemeMode): Scheme {
  currentMode = mode;
  const scheme = resolveScheme(mode);
  Object.assign(colors, scheme === 'light' ? light : dark);
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(MODE_KEY, mode);
    else SecureStore.setItem(MODE_KEY, mode);
  } catch {}
  return scheme;
}

/** Re-apply the palette for the current mode, e.g. when the phone switches light/dark. */
export function syncSystemScheme(): Scheme {
  const scheme = resolveScheme(currentMode);
  Object.assign(colors, scheme === 'light' ? light : dark);
  return scheme;
}

export const radius = { sm: 8, md: 12, lg: 16, xl: 22 };
export const space = (n: number) => n * 4;

export const pageColors = ['#2457E6', '#FF7675', '#00B894', '#0984E3', '#FDCB6E', '#E84393', '#00CEC9', '#E17055'];
