import React, { useState } from 'react';
import { View, TextInput, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING } from '../utils/theme';
import { useTheme } from '../context/ThemeContext';

export default function Input({ label, error, secureTextEntry, icon, style, ...props }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [secure, setSecure] = useState(secureTextEntry);

  return (
    <View style={[styles.container, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.inputRow, error && styles.inputError]}>
        {icon && <Ionicons name={icon} size={20} color={colors.textLight} style={styles.icon} />}
        <TextInput
          style={styles.input}
          placeholderTextColor={colors.textLight}
          secureTextEntry={secure}
          {...props}
        />
        {secureTextEntry && (
          <TouchableOpacity onPress={() => setSecure(!secure)} style={styles.eyeBtn}>
            <Ionicons name={secure ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textLight} />
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const createStyles = (C) => StyleSheet.create({
  container: { marginBottom: SPACING.md },
  label: { fontSize: 14, fontWeight: '600', color: C.text, marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    height: 52,
    paddingHorizontal: SPACING.md,
  },
  inputError: { borderColor: C.error },
  icon: { marginRight: 8 },
  input: { flex: 1, fontSize: 16, color: C.text },
  eyeBtn: { padding: 4 },
  error: { color: C.error, fontSize: 12, marginTop: 4 },
});
