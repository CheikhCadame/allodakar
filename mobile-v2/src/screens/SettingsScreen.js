import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Switch, Alert, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SPACING } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { userAPI } from '../services/api';

export default function SettingsScreen({ navigation }) {
  const { user, refreshUser } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const styles = createStyles(colors);

  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFirstName(user?.firstName || '');
    setLastName(user?.lastName || '');
    setEmail(user?.email || '');
  }, [user]);

  const handleSave = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      return Alert.alert('Erreur', 'Le prénom et nom sont obligatoires');
    }
    setSaving(true);
    try {
      await userAPI.updateProfile({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() || undefined });
      await refreshUser();
      setEditing(false);
      Alert.alert('Succès', 'Profil mis à jour');
    } catch (err) {
      Alert.alert('Erreur', err.response?.data?.message || 'Impossible de sauvegarder');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Paramètres</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Edit profile section */}
        <Text style={styles.sectionTitle}>Informations personnelles</Text>
        <View style={styles.section}>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Prénom</Text>
            {editing ? (
              <TextInput
                style={styles.fieldInput}
                value={firstName}
                onChangeText={setFirstName}
                placeholderTextColor={colors.textLight}
              />
            ) : (
              <Text style={styles.fieldValue}>{user?.firstName}</Text>
            )}
          </View>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Nom</Text>
            {editing ? (
              <TextInput
                style={styles.fieldInput}
                value={lastName}
                onChangeText={setLastName}
                placeholderTextColor={colors.textLight}
              />
            ) : (
              <Text style={styles.fieldValue}>{user?.lastName}</Text>
            )}
          </View>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Téléphone</Text>
            <Text style={styles.fieldValue}>{user?.phone}</Text>
          </View>
          <View style={[styles.fieldRow, styles.fieldRowLast]}>
            <Text style={styles.fieldLabel}>Email</Text>
            {editing ? (
              <TextInput
                style={styles.fieldInput}
                value={email}
                onChangeText={setEmail}
                placeholder="optionnel"
                placeholderTextColor={colors.textLight}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            ) : (
              <Text style={styles.fieldValue}>{user?.email || 'Non renseigné'}</Text>
            )}
          </View>
        </View>

        {editing ? (
          <View style={styles.editBtns}>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSave}
              disabled={saving}
            >
              <Text style={styles.saveBtnText}>{saving ? 'Sauvegarde...' : 'Sauvegarder'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelEditBtn}
              onPress={() => { setEditing(false); setFirstName(user?.firstName || ''); setLastName(user?.lastName || ''); setEmail(user?.email || ''); }}
            >
              <Text style={styles.cancelEditBtnText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.editBtn} onPress={() => setEditing(true)}>
            <Ionicons name="create-outline" size={16} color={colors.primary} />
            <Text style={styles.editBtnText}>Modifier mes informations</Text>
          </TouchableOpacity>
        )}

        {/* Appearance */}
        <Text style={styles.sectionTitle}>Apparence</Text>
        <View style={styles.section}>
          <View style={[styles.settingRow, styles.fieldRowLast]}>
            <View style={styles.settingLeft}>
              <Ionicons name={isDark ? 'moon' : 'moon-outline'} size={20} color={colors.primary} />
              <Text style={styles.settingLabel}>Mode sombre</Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.primary + '80' }}
              thumbColor={isDark ? colors.primary : '#FFF'}
            />
          </View>
        </View>

        {/* About */}
        <Text style={styles.sectionTitle}>À propos</Text>
        <View style={styles.section}>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Application</Text>
            <Text style={styles.aboutValue}>Allo Dakar</Text>
          </View>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Version</Text>
            <Text style={styles.aboutValue}>2.4.0</Text>
          </View>
          <View style={[styles.aboutRow, styles.fieldRowLast]}>
            <Text style={styles.aboutLabel}>Trajet</Text>
            <Text style={styles.aboutValue}>Thiès → Dakar</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 4,
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  topTitle: { fontSize: 17, fontWeight: '700', color: C.text },
  scroll: { paddingHorizontal: SPACING.md + 4, paddingBottom: SPACING.xl },

  sectionTitle: {
    fontSize: 13, fontWeight: '700', color: C.textLight, textTransform: 'uppercase',
    letterSpacing: 0.5, marginBottom: SPACING.sm, marginTop: SPACING.md,
  },
  section: {
    backgroundColor: C.surface, borderRadius: 14, overflow: 'hidden',
    marginBottom: SPACING.sm, borderWidth: 1, borderColor: C.border + '60',
  },
  fieldRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: SPACING.md, borderBottomWidth: 1, borderBottomColor: C.border + '40',
  },
  fieldRowLast: { borderBottomWidth: 0 },
  fieldLabel: { fontSize: 14, color: C.textLight, fontWeight: '500' },
  fieldValue: { fontSize: 14, fontWeight: '600', color: C.text },
  fieldInput: {
    fontSize: 14, fontWeight: '600', color: C.text, textAlign: 'right',
    flex: 1, marginLeft: SPACING.md, padding: 0,
  },

  editBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 10, marginBottom: SPACING.sm,
  },
  editBtnText: { fontSize: 14, fontWeight: '600', color: C.primary },
  editBtns: { gap: 8, marginBottom: SPACING.sm },
  saveBtn: {
    backgroundColor: C.primary, borderRadius: 12, paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 15, fontWeight: '700', color: '#FFF' },
  cancelEditBtn: { alignItems: 'center', paddingVertical: 10 },
  cancelEditBtnText: { fontSize: 14, fontWeight: '600', color: C.textLight },

  settingRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: SPACING.md, borderBottomWidth: 1, borderBottomColor: C.border + '40',
  },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  settingLabel: { fontSize: 15, fontWeight: '500', color: C.text },

  aboutRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: SPACING.md, borderBottomWidth: 1, borderBottomColor: C.border + '40',
  },
  aboutLabel: { fontSize: 14, color: C.textLight },
  aboutValue: { fontSize: 14, fontWeight: '600', color: C.text },
});
