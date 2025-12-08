/**
 * Haptics.ts
 * Simple haptic feedback utility using React Native's Vibration API
 * with platform-specific optimizations
 */

import { Platform, Vibration } from 'react-native';

// Haptic feedback types
export type HapticType = 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error';

// Vibration patterns (in ms) for different feedback types
const HAPTIC_PATTERNS: Record<HapticType, number | number[]> = {
  light: 10,
  medium: 20,
  heavy: 30,
  success: Platform.OS === 'ios' ? 10 : [0, 10, 50, 10],
  warning: Platform.OS === 'ios' ? 20 : [0, 20, 100, 20],
  error: Platform.OS === 'ios' ? 30 : [0, 30, 50, 30, 50, 30],
};

/**
 * Trigger haptic feedback
 * @param type - The type of haptic feedback
 */
export const triggerHaptic = (type: HapticType = 'light'): void => {
  try {
    const pattern = HAPTIC_PATTERNS[type];

    if (typeof pattern === 'number') {
      Vibration.vibrate(pattern);
    } else {
      Vibration.vibrate(pattern);
    }
  } catch (error) {
    // Silently fail - haptics are non-critical
    console.debug('Haptic feedback not available:', error);
  }
};

/**
 * Trigger a light tap haptic - for button presses
 */
export const hapticTap = (): void => {
  triggerHaptic('light');
};

/**
 * Trigger a medium impact haptic - for confirmations
 */
export const hapticImpact = (): void => {
  triggerHaptic('medium');
};

/**
 * Trigger a success haptic - for successful actions
 */
export const hapticSuccess = (): void => {
  triggerHaptic('success');
};

/**
 * Trigger a warning haptic - for warnings
 */
export const hapticWarning = (): void => {
  triggerHaptic('warning');
};

/**
 * Trigger an error haptic - for errors
 */
export const hapticError = (): void => {
  triggerHaptic('error');
};

export default {
  triggerHaptic,
  hapticTap,
  hapticImpact,
  hapticSuccess,
  hapticWarning,
  hapticError,
};
