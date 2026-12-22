import { Appearance, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export type ThemeMode = 'system' | 'light' | 'dark';
export type Scheme = 'light' | 'dark';

const dark = {
  bg: '#0E0E16',
  surface: '#171723',
  surfaceAlt: '#1F1F2E',
  border: '#2A2A3C',
  text: '#F4F4FA',
  textMuted: '#9A9AB0',
  textFaint: '#6B6B80',
  primary: '#7C6CF2',
  primaryDark: '#5B4BD6',
  success: '#2ECC8F',
  warning: '#F5B84A',
  danger: '#F2606A',
  accentSurface: '#1E1A33',
  codeBg: '#0A0A12',
};

const light: typeof dark = {
  bg: '#F5F5FA',
  surface: '#FFFFFF',
  surfaceAlt: '#EDEDF4',
  border: '#E1E1EA',
  text: '#15151F',
  textMuted: '#5D5D70',
  textFaint: '#8B8B9D',
  primary: '#6C5CE7',
  primaryDark: '#5B4BD6',
  success: '#17A26B',
  warning: '#C2850E',
  danger: '#DC3F4C',
  accentSurface: '#EFEBFF',
  codeBg: '#F0F0F6',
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

export const pageColors = ['#7C6CF2', '#FF7675', '#00B894', '#0984E3', '#FDCB6E', '#E84393', '#00CEC9', '#E17055'];
