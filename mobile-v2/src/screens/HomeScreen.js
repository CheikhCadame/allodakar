import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, FlatList, RefreshControl, TextInput,
  TouchableOpacity, StyleSheet, AppState, Platform, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { tripAPI } from '../services/api';
import DriverCard from '../components/DriverCard';
import BookingConfigModal from '../components/BookingConfigModal';

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  // Modal de réservation
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState('direct'); // 'direct' ou 'after-call'

  // Détection d'appel
  const lastCalledDriver = useRef(null);
  const appState = useRef(AppState.currentState);
  const lastBackground = useRef(null);

  // ── Détection retour d'appel ──
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (appState.current === 'active' && nextState.match(/inactive|background/)) {
        lastBackground.current = Date.now();
      }
      if (
        appState.current.match(/inactive|background/) &&
        nextState === 'active' &&
        lastBackground.current &&
        lastCalledDriver.current
      ) {
        const duration = Date.now() - lastBackground.current;
        // Appel court (5s - 3min) → ouvrir modal après appel
        if (duration > 5000 && duration < 180000) {
          setSelectedDriver(lastCalledDriver.current);
          setModalMode('after-call');
          setModalVisible(true);
          lastCalledDriver.current = null;
        }
        lastBackground.current = null;
      }
      appState.current = nextState;
    });
    return () => sub.remove();
  }, []);

  // ── Charger les chauffeurs ──
  const fetchDrivers = async () => {
    try {
      const { data } = await tripAPI.getAvailableDrivers();
      setDrivers(data.data || []);
    } catch (err) {
      console.log('Fetch drivers error:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchDrivers(); }, []));

  // Recherche textuelle avec debounce
  useEffect(() => {
    const timer = setTimeout(() => { fetchDrivers(); }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  // ── Tri : sans heure en haut, complets en bas ──
  const sortedDrivers = [...drivers]
    .filter((d) => {
      if (!search.trim()) return true;
      const s = search.toLowerCase();
      return (
        d.firstName?.toLowerCase().includes(s) ||
        d.lastName?.toLowerCase().includes(s) ||
        d.departure?.address?.toLowerCase().includes(s) ||
        d.destination?.address?.toLowerCase().includes(s)
      );
    })
    .sort((a, b) => {
      // Complets en bas
      if (a.isFull && !b.isFull) return 1;
      if (!a.isFull && b.isFull) return -1;
      // Sans heure (disponibles) en haut
      if (!a.hasSchedule && b.hasSchedule) return -1;
      if (a.hasSchedule && !b.hasSchedule) return 1;
      return 0;
    });

  // ── Appeler un chauffeur ──
  const handleCallDriver = (driver) => {
    if (!driver.phone) return;
    lastCalledDriver.current = driver;
    Linking.openURL(`tel:${driver.phone}`);
  };

  // ── Réserver directement (chauffeur avec heure) ──
  const handleReserveDriver = (driver) => {
    setSelectedDriver(driver);
    setModalMode('direct');
    setModalVisible(true);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchDrivers();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.greeting}>Salam {user?.firstName} !</Text>
        <Text style={styles.subtitle}>Trouvez un chauffeur</Text>
      </View>

      {/* Search bar */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={COLORS.textLight} />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher un chauffeur, destination..."
          placeholderTextColor={COLORS.textLight}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textLight} />
          </TouchableOpacity>
        )}
      </View>

      {/* Driver list */}
      <FlatList
        data={sortedDrivers}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <DriverCard
            driver={item}
            onCall={handleCallDriver}
            onReserve={handleReserveDriver}
          />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
        }
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Ionicons name="car-outline" size={48} color={COLORS.border} />
              <Text style={styles.emptyTitle}>Aucun chauffeur disponible</Text>
              <Text style={styles.emptyHint}>Tirez vers le bas pour actualiser</Text>
            </View>
          )
        }
      />

      {/* Booking Modal - 2 modes */}
      <BookingConfigModal
        visible={modalVisible}
        driver={selectedDriver}
        mode={modalMode}
        onClose={() => { setModalVisible(false); setSelectedDriver(null); }}
        onBooked={() => {
          setModalVisible(false);
          setSelectedDriver(null);
          fetchDrivers();
          navigation.navigate('Trips');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: { backgroundColor: COLORS.primary, padding: SPACING.md, paddingBottom: SPACING.sm },
  greeting: { fontSize: 22, fontWeight: '900', color: '#FFF' },
  subtitle: { fontSize: 14, color: '#FFF', opacity: 0.8, marginTop: 2 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.md,
    marginTop: -12,
    borderRadius: 14,
    paddingHorizontal: SPACING.md,
    height: 48,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.text },
  list: { paddingHorizontal: SPACING.md, paddingTop: SPACING.md, paddingBottom: 20 },
  empty: { alignItems: 'center', marginTop: 80 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginTop: 12 },
  emptyHint: { fontSize: 13, color: COLORS.textLight, marginTop: 4 },
});
