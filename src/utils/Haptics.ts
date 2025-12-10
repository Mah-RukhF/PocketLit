/**
 * Haptics.ts
 * Minimal haptic feedback utility
 *
 * Note: React Native's Vibration API doesn't support iOS's Taptic Engine.
 * On iOS, Vibration always produces a notification-style vibration which is too strong.
 * Therefore, we disable haptics on iOS and only use them sparingly on Android.
 *
 * For proper iOS haptics, consider using react-native-haptic-feedback library.
 */

import { Platform, Vibration } from 'react-native';

// Only enable haptics on Android - iOS Vibration API is too aggressive
const HAPTICS_ENABLED = Platform.OS === 'android';

/**
 * Trigger haptic feedback for destructive actions (delete, clear)
 * This is the only haptic we use - for important/destructive actions
 */
export const hapticWarning = (): void => {
  if (!HAPTICS_ENABLED) return;

  try {
    // Short vibration pattern for warning/destructive action
    Vibration.vibrate(50);
  } catch (error) {
    // Silently fail - haptics are non-critical
  }
};

/**
 * Light tap haptic - for button presses (Android only)
 */
export const hapticTap = (): void => {
  if (!HAPTICS_ENABLED) return;

  try {
    Vibration.vibrate(10);
  } catch (error) {
    // Silently fail
  }
};

/**
 * Medium impact haptic - for confirmations like send (Android only)
 */
export const hapticImpact = (): void => {
  if (!HAPTICS_ENABLED) return;

  try {
    Vibration.vibrate(20);
  } catch (error) {
    // Silently fail
  }
};

/**
 * Success haptic (Android only)
 */
export const hapticSuccess = (): void => {
  if (!HAPTICS_ENABLED) return;

  try {
    Vibration.vibrate([0, 10, 50, 10]);
  } catch (error) {
    // Silently fail
  }
};

/**
 * Error haptic (Android only)
 */
export const hapticError = (): void => {
  if (!HAPTICS_ENABLED) return;

  try {
    Vibration.vibrate([0, 30, 50, 30]);
  } catch (error) {
    // Silently fail
  }
};

export default {
  hapticTap,
  hapticImpact,
  hapticSuccess,
  hapticWarning,
  hapticError,
};
