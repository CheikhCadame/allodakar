import { Animated } from 'react-native';

export const LIGHT_COLORS = {
  primary: '#0f49bd',
  secondary: '#1a5cd4',
  accent: '#FF6D00',
  background: '#f6f6f8',
  surface: '#FFFFFF',
  text: '#1A1A2E',
  textLight: '#6B7280',
  textOnPrimary: '#FFFFFF',
  textOnAccent: '#FFFFFF',
  success: '#10B981',
  error: '#EF4444',
  warning: '#F59E0B',
  border: '#E5E7EB',
  shadow: '#000000',
  statusBar: 'dark',
};

export const DARK_COLORS = {
  primary: '#5B8DEF',
  secondary: '#6B9DF5',
  accent: '#FF8F00',
  background: '#121212',
  surface: '#1E1E1E',
  text: '#E0E0E0',
  textLight: '#9E9E9E',
  textOnPrimary: '#FFFFFF',
  textOnAccent: '#FFFFFF',
  success: '#34D399',
  error: '#F87171',
  warning: '#FBBF24',
  border: '#333333',
  shadow: '#000000',
  statusBar: 'light',
};

// Backward compat — default to light
export const COLORS = LIGHT_COLORS;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const RADII = {
  sm: 8,
  md: 12,
  lg: 20,
  xl: 24,
  full: 9999,
};

// ── Animations ──
const STAGGER_DELAY = 60;
const DURATION = 400;

export const createSlideIn = (fromX = 50, delay = 0) => {
  const anim = new Animated.Value(0);
  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [fromX, 0] });
  const opacity = anim;

  const start = () =>
    Animated.timing(anim, {
      toValue: 1,
      duration: DURATION,
      delay,
      useNativeDriver: true,
    }).start();

  return { translateX, opacity, start, anim };
};

export const staggerDelay = (index) => index * STAGGER_DELAY;
