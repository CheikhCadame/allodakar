import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, StyleSheet, Switch, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
let ImagePicker = null;
try { ImagePicker = require('expo-image-picker'); } catch {}
import { SPACING } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { userAPI } from '../services/api';

export default function ProfileScreen({ navigation }) {
  const { user, logout, refreshUser } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const styles = createStyles(colors);

  const [stats, setStats] = useState({ totalTrips: 0, avgRating: null, years: '--' });
  const [avatarUri, setAvatarUri] = useState(user?.avatar || null);

  const fetchStats = async () => {
    try {
      const { data } = await userAPI.getProfileStats();
      if (data.data) setStats(data.data);
    } catch {}
  };

  useFocusEffect(useCallback(() => {
    fetchStats();
  }, []));

  const handleLogout = () => {
    Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler' },
      { text: 'Oui', style: 'destructive', onPress: logout },
    ]);
  };

  const handlePickAvatar = async () => {
    if (!ImagePicker) {
      return Alert.alert('Mise à jour requise', "Veuillez installer la dernière version de l'app pour changer votre avatar.");
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      return Alert.alert('Permission refusée', "Autorisez l'accès aux photos pour changer votre avatar.");
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      const uri = result.assets[0].uri;
      setAvatarUri(uri);
      try {
        await userAPI.updateProfile({ avatar: uri });
        refreshUser();
      } catch {}
    }
  };

  const canGoBack = navigation.canGoBack();

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top bar: back + title + spacer */}
      <View style={styles.topBar}>
        {canGoBack ? (
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
        ) : (
          <View style={styles.spacer} />
        )}
        <Text style={styles.topTitle}>Mon Profil</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Avatar section */}
        <View style={styles.avatarSection}>
          <TouchableOpacity style={styles.avatarWrapper} onPress={handlePickAvatar} activeOpacity={0.8}>
            <View style={styles.avatarCircle}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
              ) : (
                <Ionicons name="person-circle" size={80} color={colors.primary} />
              )}
            </View>
            <View style={styles.editBadge}>
              <Ionicons name="pencil" size={12} color={colors.primary} />
            </View>
          </TouchableOpacity>
          <Text style={styles.name}>{user?.firstName} {user?.lastName}</Text>
          <Text style={styles.phone}>{user?.phone}</Text>
          <View style={[styles.roleBadge, user?.roles?.includes('driver') && styles.driverBadge]}>
            <Text style={[styles.roleText, user?.roles?.includes('driver') && styles.driverRoleText]}>
              {user?.roles?.includes('driver') ? 'Chauffeur' : 'Passager'}
            </Text>
          </View>
        </View>

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.totalTrips}</Text>
            <Text style={styles.statLabel}>Trajets</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.avgRating ?? '--'}</Text>
            <Text style={styles.statLabel}>Note</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.years}</Text>
            <Text style={styles.statLabel}>Années</Text>
          </View>
        </View>

        {/* Main menu */}
        <View style={styles.section}>
          {!user?.roles?.includes('driver') && (
            <MenuItem
              colors={colors}
              styles={styles}
              icon="car-sport"
              iconBg="#DBEAFE"
              iconColor="#2563EB"
              label="Devenir chauffeur"
              onPress={() => navigation.navigate('BecomeDriver')}
            />
          )}
          <MenuItem
            colors={colors}
            styles={styles}
            icon="document-text"
            iconBg="#E0E7FF"
            iconColor="#4F46E5"
            label="Historique des trajets"
            onPress={() => {
              if (user?.roles?.includes('driver')) {
                navigation.navigate('TripsList');
              } else {
                navigation.navigate('Trips', { screen: 'TripsList' });
              }
            }}
          />
          <View style={styles.menuItem}>
            <View style={[styles.menuIconBox, { backgroundColor: isDark ? '#334155' : '#F1F5F9' }]}>
              <Ionicons name={isDark ? 'moon' : 'moon-outline'} size={18} color={isDark ? '#CBD5E1' : '#475569'} />
            </View>
            <Text style={styles.menuLabel}>Mode sombre</Text>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.primary + '80' }}
              thumbColor={isDark ? colors.primary : '#FFF'}
            />
          </View>
        </View>

        {/* Secondary menu */}
        <View style={styles.section}>
          <MenuItem
            colors={colors}
            styles={styles}
            icon="help-circle-outline"
            iconBg="#F1F5F9"
            iconColor="#475569"
            label="Aide & Assistance"
            onPress={() => navigation.navigate('Help')}
          />
          <MenuItem
            colors={colors}
            styles={styles}
            icon="settings-outline"
            iconBg="#F1F5F9"
            iconColor="#475569"
            label="Paramètres"
            last
            onPress={() => navigation.navigate('Settings')}
          />
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.logoutText}>Déconnexion</Text>
        </TouchableOpacity>

        <Text style={styles.version}>Version 2.4.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuItem({ colors, styles, icon, iconBg, iconColor, label, onPress, last }) {
  return (
    <TouchableOpacity style={[styles.menuItem, last && styles.menuItemLast]} onPress={onPress} activeOpacity={0.6}>
      <View style={[styles.menuIconBox, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <Text style={styles.menuLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
    </TouchableOpacity>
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
  spacer: { width: 36 },
  scroll: { paddingHorizontal: SPACING.md + 4 },

  // Avatar
  avatarSection: { alignItems: 'center', paddingVertical: SPACING.md },
  avatarWrapper: { position: 'relative', marginBottom: 12 },
  avatarCircle: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: C.primary + '12',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: C.surface,
    elevation: 2, shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4,
    overflow: 'hidden',
  },
  avatarImage: { width: 88, height: 88, borderRadius: 44 },
  editBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: C.surface, justifyContent: 'center', alignItems: 'center',
    elevation: 3, shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.12, shadowRadius: 3,
  },
  name: { fontSize: 22, fontWeight: '800', color: C.text },
  phone: { fontSize: 14, color: C.textLight, marginTop: 2 },
  roleBadge: {
    marginTop: 10, backgroundColor: C.primary + '15',
    paddingHorizontal: 16, paddingVertical: 5, borderRadius: 20,
  },
  driverBadge: { backgroundColor: C.accent + '20' },
  roleText: { fontSize: 12, fontWeight: '700', color: C.primary, textTransform: 'uppercase', letterSpacing: 0.8 },
  driverRoleText: { color: C.accent },

  // Stats
  statsRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginVertical: SPACING.lg,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '800', color: C.text },
  statLabel: { fontSize: 11, color: C.textLight, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 2 },
  statDivider: { width: 1, height: 32, backgroundColor: C.border },

  // Menu
  section: {
    backgroundColor: C.surface, borderRadius: 14, overflow: 'hidden',
    marginBottom: SPACING.md, borderWidth: 1, borderColor: C.border + '60',
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center',
    padding: SPACING.md, borderBottomWidth: 1, borderBottomColor: C.border + '40', gap: 12,
  },
  menuItemLast: { borderBottomWidth: 0 },
  menuIconBox: {
    width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center',
  },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: '500', color: C.text },

  // Logout
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: SPACING.md, backgroundColor: C.error + '08', borderRadius: 14,
  },
  logoutText: { fontSize: 16, fontWeight: '700', color: C.error },

  // Version
  version: {
    textAlign: 'center', fontSize: 12, color: C.textLight + '80',
    marginTop: SPACING.lg, marginBottom: SPACING.xl, letterSpacing: 0.5,
  },
});
