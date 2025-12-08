/**
 * Theme.ts
 * Centralized theming system for light/dark mode
 */

export interface ThemeColors {
  // Backgrounds
  background: string;
  surface: string;
  surfaceSecondary: string;

  // Text
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;

  // Borders
  border: string;
  borderLight: string;

  // Accents
  primary: string;
  primaryLight: string;
  primaryMuted: string;
  success: string;
  error: string;
  errorLight: string;
  warning: string;
  accent: string;
  accentLight: string;

  // Message bubbles
  userBubble: string;
  userBubbleText: string;
  assistantBubble: string;
  assistantBubbleText: string;
  assistantBubbleBorder: string;

  // Input
  inputBackground: string;
  inputBorder: string;
  inputText: string;
  placeholder: string;

  // Header
  headerBackground: string;
  headerBorder: string;

  // Buttons
  buttonDisabled: string;
}

export const lightTheme: ThemeColors = {
  // Backgrounds
  background: '#FFFFFF',
  surface: '#F8FAFC',
  surfaceSecondary: '#F1F5F9',

  // Text
  textPrimary: '#1E293B',
  textSecondary: '#64748B',
  textTertiary: '#94A3B8',

  // Borders
  border: '#E2E8F0',
  borderLight: '#F1F5F9',

  // Accents
  primary: '#3B82F6',
  primaryLight: '#DBEAFE',
  primaryMuted: '#2563EB',
  success: '#10B981',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  warning: '#F59E0B',
  accent: '#7C3AED',
  accentLight: '#F3E8FF',

  // Message bubbles
  userBubble: '#3B82F6',
  userBubbleText: '#FFFFFF',
  assistantBubble: '#FFFFFF',
  assistantBubbleText: '#334155',
  assistantBubbleBorder: '#E2E8F0',

  // Input
  inputBackground: '#F8FAFC',
  inputBorder: '#E2E8F0',
  inputText: '#1E293B',
  placeholder: '#94A3B8',

  // Header
  headerBackground: '#FFFFFF',
  headerBorder: '#F1F5F9',

  // Buttons
  buttonDisabled: '#F1F5F9',
};

export const darkTheme: ThemeColors = {
  // Backgrounds
  background: '#0F172A',
  surface: '#1E293B',
  surfaceSecondary: '#334155',

  // Text
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  textTertiary: '#64748B',

  // Borders
  border: '#334155',
  borderLight: '#1E293B',

  // Accents
  primary: '#60A5FA',
  primaryLight: '#1E3A5F',
  primaryMuted: '#3B82F6',
  success: '#10B981',
  error: '#EF4444',
  errorLight: '#4C1D1D',
  warning: '#F59E0B',
  accent: '#A78BFA',
  accentLight: '#2D2250',

  // Message bubbles
  userBubble: '#3B82F6',
  userBubbleText: '#FFFFFF',
  assistantBubble: '#1E293B',
  assistantBubbleText: '#E2E8F0',
  assistantBubbleBorder: '#334155',

  // Input
  inputBackground: '#1E293B',
  inputBorder: '#334155',
  inputText: '#F1F5F9',
  placeholder: '#64748B',

  // Header
  headerBackground: '#0F172A',
  headerBorder: '#1E293B',

  // Buttons
  buttonDisabled: '#1E293B',
};

export function getTheme(isDarkMode: boolean): ThemeColors {
  return isDarkMode ? darkTheme : lightTheme;
}
