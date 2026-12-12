import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AccessibilitySettings } from '../types';
import { storage } from '../utils/storage';

export const FONT_SCALES = [0.875, 1, 1.125, 1.25, 1.375, 1.5];

export const DEFAULT_SETTINGS: AccessibilitySettings = {
  fontScale: 1,
  highContrast: false,
  darkMode: false,
  voiceReading: true,
  speechRate: 1,
  fontFamily: 'inter',
  language: 'es-CO',
  reduceMotion: false,
  strongFocus: true,
};

interface Ctx {
  settings: AccessibilitySettings;
  update: (patch: Partial<AccessibilitySettings>) => void;
  toggle: (key: 'highContrast' | 'darkMode' | 'voiceReading' | 'reduceMotion' | 'strongFocus') => void;
  increaseFont: () => void;
  decreaseFont: () => void;
  resetFont: () => void;
  reset: () => void;
}

const AccessibilityContext = createContext<Ctx | null>(null);

const nearestScaleIndex = (scale: number) =>
  FONT_SCALES.reduce((best, s, i) => (Math.abs(s - scale) < Math.abs(FONT_SCALES[best] - scale) ? i : best), 0);

/** Aplica las preferencias al elemento <html> para que funcionen en toda la app. */
export const applySettingsToDocument = (s: AccessibilitySettings) => {
  const root = document.documentElement;
  root.style.setProperty('--font-scale', String(s.fontScale));
  root.classList.toggle('dark', s.darkMode);
  root.classList.toggle('hc', s.highContrast);
  root.classList.toggle('font-atkinson', s.fontFamily === 'atkinson');
  root.classList.toggle('reduce-motion', s.reduceMotion);
  root.classList.toggle('focus-strong', s.strongFocus);
  root.lang = s.language.slice(0, 2);
};

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AccessibilitySettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...storage.get<Partial<AccessibilitySettings>>('a11y', {}),
  }));

  useEffect(() => {
    applySettingsToDocument(settings);
    storage.set('a11y', settings);
  }, [settings]);

  const update = useCallback((patch: Partial<AccessibilitySettings>) => setSettings((s) => ({ ...s, ...patch })), []);
  const toggle = useCallback<Ctx['toggle']>((key) => setSettings((s) => ({ ...s, [key]: !s[key] })), []);
  const increaseFont = useCallback(
    () => setSettings((s) => ({ ...s, fontScale: FONT_SCALES[Math.min(FONT_SCALES.length - 1, nearestScaleIndex(s.fontScale) + 1)] })),
    [],
  );
  const decreaseFont = useCallback(
    () => setSettings((s) => ({ ...s, fontScale: FONT_SCALES[Math.max(0, nearestScaleIndex(s.fontScale) - 1)] })),
    [],
  );
  const resetFont = useCallback(() => setSettings((s) => ({ ...s, fontScale: 1 })), []);
  const reset = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  const value = useMemo(
    () => ({ settings, update, toggle, increaseFont, decreaseFont, resetFont, reset }),
    [settings, update, toggle, increaseFont, decreaseFont, resetFont, reset],
  );
  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) throw new Error('useAccessibility debe usarse dentro de AccessibilityProvider');
  return ctx;
}
