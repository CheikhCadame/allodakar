import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export default function Toast({ visible, message, type = 'success', onHide, duration = 2500 }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const TOAST_CONFIGS = {
    success: { icon: 'checkmark-circle', color: colors.success, bg: colors.success + '15' },
    error: { icon: 'close-circle', color: colors.error, bg: colors.error + '15' },
    info: { icon: 'information-circle', color: colors.primary, bg: colors.primary + '15' },
  };

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-30)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start();

      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
          Animated.timing(translateY, { toValue: -30, duration: 200, useNativeDriver: true }),
        ]).start(() => onHide?.());
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [visible]);

  if (!visible) return null;

  const config = TOAST_CONFIGS[type] || TOAST_CONFIGS.success;

  return (
    <Animated.View style={[styles.container, { backgroundColor: config.bg, opacity, transform: [{ translateY }] }]}>
      <Ionicons name={config.icon} size={20} color={config.color} />
      <Text style={[styles.text, { color: config.color }]}>{message}</Text>
    </Animated.View>
  );
}

const createStyles = (C) => StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    zIndex: 9999,
  },
  text: { flex: 1, fontSize: 14, fontWeight: '600' },
});
