import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../utils/theme';
import { useAuth } from '../context/AuthContext';

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler' },
      { text: 'Oui', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.avatar}>
          <Ionicons name="person-circle" size={80} color={COLORS.primary} />
          <Text style={styles.name}>{user?.firstName} {user?.lastName}</Text>
          <Text style={styles.phone}>{user?.phone}</Text>
          <View style={[styles.roleBadge, user?.role === 'driver' && styles.driverBadge]}>
            <Text style={styles.roleText}>
              {user?.role === 'driver' ? 'Chauffeur' : 'Passager'}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          {user?.role !== 'driver' && (
            <MenuItem
              icon="car-sport-outline"
              label="Devenir chauffeur"
              onPress={() => navigation.navigate('BecomeDriver')}
            />
          )}
          <MenuItem icon="document-text-outline" label="Historique des trajets" onPress={() => navigation.navigate('Trips', { screen: 'TripsList' })} />
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color={COLORS.error} />
          <Text style={styles.logoutText}>Se déconnecter</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuItem({ icon, label, onPress }) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.6}>
      <Ionicons name={icon} size={22} color={COLORS.primary} />
      <Text style={styles.menuLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={COLORS.textLight} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.md },
  avatar: { alignItems: 'center', paddingVertical: SPACING.lg },
  name: { fontSize: 22, fontWeight: '800', color: COLORS.text, marginTop: 8 },
  phone: { fontSize: 14, color: COLORS.textLight, marginTop: 4 },
  roleBadge: {
    marginTop: 8,
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 20,
  },
  driverBadge: { backgroundColor: COLORS.accent + '20' },
  roleText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: SPACING.lg,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  menuLabel: { flex: 1, fontSize: 16, color: COLORS.text },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: SPACING.md,
    backgroundColor: COLORS.error + '10',
    borderRadius: 12,
  },
  logoutText: { fontSize: 16, fontWeight: '600', color: COLORS.error },
});
