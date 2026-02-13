import { Animated } from 'react-native';

export const COLORS = {
  primary: '#1A237E',
  secondary: '#283593',
  accent: '#FF6D00',
  background: '#F5F5F5',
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
};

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

export const CARD_STYLES = {
  backgroundColor: COLORS.surface,
  borderRadius: RADII.lg,
  shadowColor: COLORS.shadow,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.08,
  shadowRadius: 12,
  elevation: 3,
  padding: 16,
};

export const MODAL_STYLES = {
  backgroundColor: COLORS.surface,
  borderTopLeftRadius: 28,
  borderTopRightRadius: 28,
  padding: 20,
};

export const BUTTON_STYLES = {
  primary: {
    backgroundColor: COLORS.primary,
    borderRadius: RADII.lg,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accent: {
    backgroundColor: COLORS.accent,
    borderRadius: RADII.lg,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outline: {
    backgroundColor: 'transparent',
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
