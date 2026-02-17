import React, { useState } from 'react';
import {
  View, Text, Modal, TouchableOpacity, FlatList,
  StyleSheet, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING } from '../utils/theme';
import { useTheme } from '../context/ThemeContext';

/**
 * Sélecteur custom lisible — remplace le Picker natif Android
 */
export default function SelectModal({ label, value, options, placeholder, onSelect, icon }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = options.filter((o) =>
    o.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (item) => {
    onSelect(item);
    setVisible(false);
    setSearch('');
  };

  return (
    <>
      {/* Bouton déclencheur */}
      <TouchableOpacity style={styles.trigger} onPress={() => setVisible(true)} activeOpacity={0.7}>
        <Ionicons name={icon || 'chevron-down'} size={18} color={value ? colors.primary : colors.textLight} />
        <Text style={[styles.triggerText, !value && styles.placeholder]} numberOfLines={1}>
          {value || placeholder || 'Sélectionnez...'}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.textLight} />
      </TouchableOpacity>

      {/* Modal liste */}
      <Modal visible={visible} animationType="slide" transparent onRequestClose={() => setVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.container}>
            <View style={styles.handle} />

            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.title}>{label}</Text>
              <TouchableOpacity onPress={() => { setVisible(false); setSearch(''); }}>
                <Ionicons name="close" size={24} color={colors.textLight} />
              </TouchableOpacity>
            </View>

            {/* Recherche */}
            {options.length > 8 && (
              <View style={styles.searchBar}>
                <Ionicons name="search" size={16} color={colors.textLight} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Rechercher..."
                  placeholderTextColor={colors.textLight}
                  value={search}
                  onChangeText={setSearch}
                  autoFocus
                />
              </View>
            )}

            {/* Liste */}
            <FlatList
              data={filtered}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.option, item === value && styles.optionActive]}
                  onPress={() => handleSelect(item)}
                  activeOpacity={0.6}
                >
                  <Text style={[styles.optionText, item === value && styles.optionTextActive]}>
                    {item}
                  </Text>
                  {item === value && (
                    <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              )}
              style={styles.list}
              ListEmptyComponent={
                <Text style={styles.emptyText}>Aucun résultat</Text>
              }
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

const createStyles = (C) => StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
    marginBottom: SPACING.sm,
  },
  triggerText: { flex: 1, fontSize: 15, color: C.text, fontWeight: '500' },
  placeholder: { color: C.textLight },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  container: {
    backgroundColor: C.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '70%',
    paddingBottom: 20,
  },
  handle: {
    width: 40, height: 4, backgroundColor: C.border,
    borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 8,
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm,
  },
  title: { fontSize: 18, fontWeight: '800', color: C.text },

  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: C.background, marginHorizontal: SPACING.lg,
    borderRadius: 12, paddingHorizontal: 12, height: 42, marginBottom: 8,
  },
  searchInput: { flex: 1, fontSize: 15, color: C.text },

  list: { paddingHorizontal: SPACING.lg },
  option: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, paddingHorizontal: 4,
    borderBottomWidth: 1, borderBottomColor: C.border + '60',
  },
  optionActive: { backgroundColor: C.primary + '08' },
  optionText: { fontSize: 16, color: C.text },
  optionTextActive: { color: C.primary, fontWeight: '700' },
  emptyText: { textAlign: 'center', color: C.textLight, marginTop: 20, fontSize: 14 },
});
