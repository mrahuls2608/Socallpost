import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Appearance } from 'react-native';
import { applyMode, getMode, resolveScheme, syncSystemScheme, type Scheme, type ThemeMode } from './theme';

const Ctx = createContext<{ mode: ThemeMode; scheme: Scheme; setMode: (m: ThemeMode) => void }>({
  mode: 'system',
  scheme: 'dark',
  setMode: () => {},
});

export function ThemeModeProvider({ children }: { children: (scheme: Scheme) => ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(getMode);
  const [scheme, setScheme] = useState<Scheme>(() => resolveScheme(getMode()));

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    setScheme(applyMode(m));
  }, []);

  // Follow the phone's light/dark setting while in System mode.
  useEffect(() => {
    const sub = Appearance.addChangeListener(() => setScheme(syncSystemScheme()));
    return () => sub.remove();
  }, []);

  return <Ctx.Provider value={{ mode, scheme, setMode }}>{children(scheme)}</Ctx.Provider>;
}

export const useThemeMode = () => useContext(Ctx);
