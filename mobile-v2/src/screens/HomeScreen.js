import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, FlatList, RefreshControl, TextInput,
  TouchableOpacity, StyleSheet, AppState, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as IntentLauncher from 'expo-intent-launcher';
import { COLORS, SPACING } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { tripAPI } from '../services/api';
import DriverCard from '../components/DriverCard';
import BookingConfigModal from '../components/BookingConfigModal';

const SORT_OPTIONS = [
  { key: 'price', label: 'Prix', icon: 'cash-outline' },
  { key: 'seats', label: 'Places', icon: 'people-outline' },
  { key: 'time', label: 'Départ', icon: 'time-outline' },
  { key: 'rating', label: 'Note', icon: 'star-outline' },
];

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [drivers, setDrivers] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('price');
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [location, setLocation] = useState(null);

  // Détection appel → ouvrir modal automatiquement
  const appState = useRef(AppState.currentState);
  const lastBackground = useRef(null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (appState.current === 'active' && nextState.match(/inactive|background/)) {
        lastBackground.current = Date.now();
      }
      // Retour d'un appel court (< 3 min) → proposer réservation
      if (
        appState.current.match(/inactive|background/) &&
        nextState === 'active' &&
        lastBackground.current
      ) {
        const duration = Date.now() - lastBackground.current;
        if (duration > 5000 && duration < 180000 && drivers.length > 0) {
          // Court passage en background = probable appel téléphonique
          setSelectedTrip(drivers[0]);
          setModalVisible(true);
        }
        lastBackground.current = null;
      }
      appState.current = nextState;
    });
    return () => sub.remove();
  }, [drivers]);

  // Obtenir la position
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({});
      setLocation({ lat: loc.coords.latitude, lng: loc.coords.longitude });
    })();
  }, []);

  // Charger les chauffeurs
  const fetchDrivers = async () => {
    try {
      const params = {};
      if (location) {
        params.lat = location.lat;
        params.lng = location.lng;
        params.radius = 30;
      }
      if (search.trim()) {
        params.destination = search.trim();
      }
      const { data } = await tripAPI.getAvailableDrivers(params);
      setDrivers(data.data || []);
    } catch (err) {
      console.log('Fetch drivers error:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchDrivers(); }, [location]));

  // Tri intelligent
  useEffect(() => {
    let sorted = [...drivers];
    switch (sortBy) {
      case 'price':
        sorted.sort((a, b) => a.pricePerSeat - b.pricePerSeat);
        break;
      case 'seats':
        sorted.sort((a, b) => b.availableSeats - a.availableSeats);
        break;
      case 'time':
        sorted.sort((a, b) => {
          if (a.isImmediate && !b.isImmediate) return -1;
          if (!a.isImmediate && b.isImmediate) return 1;
          if (a.departureTime && b.departureTime) return new Date(a.departureTime) - new Date(b.departureTime);
          return 0;
        });
        break;
      case 'rating':
        sorted.sort((a, b) => (b.driver?.rating || 0) - (a.driver?.rating || 0));
        break;
    }
    setFiltered(sorted);
  }, [drivers, sortBy]);

  // Recherche textuelle
  useEffect(() => {
    const timer = setTimeout(() => { fetchDrivers(); }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDrivers();
  };

  const handleDriverPress = (trip) => {
    setSelectedTrip(trip);
    setModalVisible(true);
  };

  const handleCallDriver = (trip) => {
    const phone = trip.driver?.phone;
    if (!phone) return;
    if (Platform.OS === 'android') {
      IntentLauncher.startActivityAsync('android.intent.action.DIAL', {
        data: `tel:${phone}`,
      }).catch(() => {});
    }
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
          placeholder="Rechercher une destination..."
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

      {/* Sort chips */}
      <View style={styles.sortRow}>
        {SORT_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.key}
            style={[styles.sortChip, sortBy === opt.key && styles.sortChipActive]}
            onPress={() => setSortBy(opt.key)}
          >
            <Ionicons
              name={opt.icon}
              size={14}
              color={sortBy === opt.key ? '#FFF' : COLORS.textLight}
            />
            <Text style={[styles.sortText, sortBy === opt.key && styles.sortTextActive]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Driver list */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <DriverCard
            trip={item}
            onPress={() => handleDriverPress(item)}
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

      {/* Booking Modal */}
      <BookingConfigModal
        visible={modalVisible}
        trip={selectedTrip}
        onClose={() => { setModalVisible(false); setSelectedTrip(null); }}
        onBooked={() => {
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
  sortRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: 8,
  },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sortChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  sortText: { fontSize: 12, fontWeight: '600', color: COLORS.textLight },
  sortTextActive: { color: '#FFF' },
  list: { paddingHorizontal: SPACING.md, paddingBottom: 20 },
  empty: { alignItems: 'center', marginTop: 80 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginTop: 12 },
  emptyHint: { fontSize: 13, color: COLORS.textLight, marginTop: 4 },
});
