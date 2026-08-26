/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
    primary: '#0E7C61',
    primaryForeground: '#ffffff',
    accent: '#F2B134',
    success: '#1E8E5A',
    danger: '#C2410C',
    warning: '#B45309',
    border: '#E2E4E8',
    card: '#ffffff',
    muted: '#8A8F98',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
    primary: '#25B487',
    primaryForeground: '#00110B',
    accent: '#F2B134',
    success: '#34D399',
    danger: '#FB7185',
    warning: '#FBBF24',
    border: '#2E3135',
    card: '#17181A',
    muted: '#8A8F98',
  },
} as const;

/** Brand accents for each provider on the payment checkout screen — used
 * outside the light/dark ThemeColor system since a provider's brand color
 * stays the same regardless of app color scheme. */
export const ProviderColors = {
  wave: '#1DC8E8',
  orange_money: '#FF6600',
  mock: '#8A8F98',
} as const;

/** RBAC-role accent color, purely a visual cue on dashboards/badges (never
 * used for access control itself — that's enforced server-side, see
 * src/auth/roles.ts). */
export const RoleColors = {
  student: '#0E7C61',
  professeur: '#2563EB',
  censeur: '#7C3AED',
  admin_ecole: '#B45309',
  guardian: '#0F766E',
  // Deliberately distinct/attention-grabbing — a visual reminder that this
  // is a platform-level test/ops account, not a real school/guardian/student.
  super_admin: '#DC2626',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
