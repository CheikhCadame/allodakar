import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, FlatList, RefreshControl, TextInput,
  TouchableOpacity, StyleSheet, AppState, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { tripAPI } from '../services/api';
import DriverCard from '../components/DriverCard';
import BookingConfigModal from '../components/BookingConfigModal';

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  // Modal de réservation
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState('direct');

  // Détection d'appel — approche par timestamp
  const lastCalledDriver = useRef(null);
  const callStartTime = useRef(null);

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

  // ── Détection retour d'appel via useFocusEffect ──
  useFocusEffect(useCallback(() => {
    fetchDrivers();

    if (lastCalledDriver.current && callStartTime.current) {
      const elapsed = Date.now() - callStartTime.current;
      if (elapsed > 3000 && elapsed < 600000) {
        const driver = lastCalledDriver.current;
        lastCalledDriver.current = null;
        callStartTime.current = null;
        setTimeout(() => {
          setSelectedDriver(driver);
          setModalMode('after-call');
          setModalVisible(true);
        }, 500);
      } else {
        lastCalledDriver.current = null;
        callStartTime.current = null;
      }
    }

    const interval = setInterval(fetchDrivers, 8000);
    return () => clearInterval(interval);
  }, []));

  // Backup : détection via AppState aussi (certains Android)
  useEffect(() => {
    const appStateRef = { current: AppState.currentState };
    const sub = AppState.addEventListener('change', (nextState) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextState === 'active' &&
        lastCalledDriver.current &&
        callStartTime.current
      ) {
        const elapsed = Date.now() - callStartTime.current;
        if (elapsed > 3000 && elapsed < 600000) {
          const driver = lastCalledDriver.current;
          lastCalledDriver.current = null;
          callStartTime.current = null;
          setTimeout(() => {
            setSelectedDriver(driver);
            setModalMode('after-call');
            setModalVisible(true);
          }, 500);
        }
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, []);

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
        d.lastName?.toLowerCase().includes(s)
      );
    })
    .sort((a, b) => {
      if (a.isFull && !b.isFull) return 1;
      if (!a.isFull && b.isFull) return -1;
      if (!a.hasSchedule && b.hasSchedule) return -1;
      if (a.hasSchedule && !b.hasSchedule) return 1;
      return 0;
    });

  // ── Appeler un chauffeur ──
  const handleCallDriver = (driver) => {
    if (!driver.phone) return;
    lastCalledDriver.current = driver;
    callStartTime.current = Date.now();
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
      {/* Header arrondi */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>Salam {user?.firstName} !</Text>
            <Text style={styles.subtitle}>Trouvez un chauffeur de confiance</Text>
          </View>
          <View style={styles.headerAvatar}>
            <Ionicons name="person" size={22} color={colors.primary} />
          </View>
        </View>
      </View>

      {/* Floating search bar */}
      <View style={styles.searchWrapper}>
        <View style={styles.searchBar}>
          <View style={styles.searchLeft}>
            <Ionicons name="search" size={18} color={colors.textLight} />
            <TextInput
              style={styles.searchInput}
              placeholder="Où allez-vous ?"
              placeholderTextColor={colors.textLight}
              value={search}
              onChangeText={setSearch}
            />
          </View>
          {search.length > 0 ? (
            <TouchableOpacity onPress={() => setSearch('')} style={styles.filterBtn}>
              <Ionicons name="close-circle" size={20} color={colors.textLight} />
            </TouchableOpacity>
          ) : (
            <View style={styles.filterBtn}>
              <Ionicons name="options" size={18} color="#FFF" />
            </View>
          )}
        </View>
      </View>

      {/* Section title */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Chauffeurs à proximité</Text>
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
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
        }
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Ionicons name="car-outline" size={48} color={colors.border} />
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
        onClose={() => { setModalVisible(false); setTimeout(() => setSelectedDriver(null), 300); }}
        onBooked={() => {
          setModalVisible(false);
          setTimeout(() => setSelectedDriver(null), 300);
          fetchDrivers();
          navigation.navigate('Trips');
        }}
      />
    </SafeAreaView>
  );
}

const createStyles = (C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  header: {
    backgroundColor: C.primary,
    paddingHorizontal: SPACING.md + 4,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl + 12,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: { fontSize: 24, fontWeight: '800', color: '#FFF' },
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  searchWrapper: {
    marginTop: -24,
    paddingHorizontal: SPACING.md + 4,
    zIndex: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surface,
    borderRadius: 14,
    paddingLeft: SPACING.md,
    paddingRight: 4,
    height: 52,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    borderWidth: 1,
    borderColor: C.border + '60',
  },
  searchLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, color: C.text },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: C.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md + 4,
    marginTop: SPACING.md + 4,
    marginBottom: SPACING.sm,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: C.text },
  list: { paddingHorizontal: SPACING.md + 4, paddingBottom: 20 },
  empty: { alignItems: 'center', marginTop: 80 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: C.text, marginTop: 12 },
  emptyHint: { fontSize: 13, color: C.textLight, marginTop: 4 },
});
