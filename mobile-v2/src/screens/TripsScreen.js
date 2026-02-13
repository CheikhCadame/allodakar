import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../utils/theme';
import { bookingAPI } from '../services/api';
import { BOOKING_STATUS_LABELS } from '../utils/constants';

const STATUS_COLORS = {
  pending: '#F59E0B',
  confirmed: '#3B82F6',
  refused: COLORS.error,
  cancelled: COLORS.textLight,
  completed: COLORS.success,
  no_show: COLORS.error,
};

export default function TripsScreen({ navigation }) {
  const [bookings, setBookings] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchBookings = async () => {
    try {
      const { data } = await bookingAPI.getMyBookings();
      setBookings(data.data);
    } catch (err) {
      console.log('Fetch bookings error:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchBookings(); }, []));

  const renderBooking = ({ item }) => {
    const statusColor = STATUS_COLORS[item.status] || COLORS.textLight;
    const trip = item.trip;

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('TripDetail', { bookingId: item._id })}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.badge, { backgroundColor: statusColor + '20' }]}>
            <Text style={[styles.badgeText, { color: statusColor }]}>
              {BOOKING_STATUS_LABELS[item.status] || item.status}
            </Text>
          </View>
          <Text style={styles.price}>{item.price} FCFA</Text>
        </View>

        <View style={styles.route}>
          <View style={styles.routeRow}>
            <Ionicons name="radio-button-on" size={12} color={COLORS.success} />
            <Text style={styles.routeText} numberOfLines={1}>
              {item.passengerQuarter}
            </Text>
          </View>
          <View style={styles.routeLine} />
          <View style={styles.routeRow}>
            <Ionicons name="location" size={12} color={COLORS.error} />
            <Text style={styles.routeText} numberOfLines={1}>
              {item.destinationArea}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.seats}>{item.seats} place{item.seats > 1 ? 's' : ''}</Text>
          {item.hasLuggage && (
            <View style={styles.luggageTag}>
              <Ionicons name="briefcase" size={12} color={COLORS.accent} />
              <Text style={styles.luggageText}>Bagages</Text>
            </View>
          )}
          <Text style={styles.driver}>
            {item.driver?.firstName} {item.driver?.lastName}
          </Text>
          <Text style={styles.date}>
            {new Date(item.createdAt).toLocaleDateString('fr-FR', {
              day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
            })}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Mes réservations</Text>
      </View>

      <FlatList
        data={bookings}
        keyExtractor={(item) => item._id}
        renderItem={renderBooking}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchBookings(); }} colors={[COLORS.primary]} />
        }
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Ionicons name="document-text-outline" size={48} color={COLORS.border} />
              <Text style={styles.emptyText}>Aucune réservation</Text>
              <Text style={styles.emptyHint}>Réservez depuis l'accueil</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: SPACING.md, paddingTop: SPACING.sm },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  list: { padding: SPACING.md, paddingTop: 0 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  price: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  route: { marginBottom: 8 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  routeLine: { width: 1, height: 10, backgroundColor: COLORS.border, marginLeft: 5.5 },
  routeText: { flex: 1, fontSize: 13, color: COLORS.text },
  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  seats: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  luggageTag: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  luggageText: { fontSize: 11, color: COLORS.accent, fontWeight: '600' },
  driver: { fontSize: 12, color: COLORS.textLight },
  date: { fontSize: 11, color: COLORS.textLight, marginLeft: 'auto' },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginTop: 12 },
  emptyHint: { fontSize: 13, color: COLORS.textLight, marginTop: 4 },
});
