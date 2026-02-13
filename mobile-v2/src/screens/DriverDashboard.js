import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, Alert, TouchableOpacity,
  StyleSheet, RefreshControl, SectionList, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../utils/theme';
import { tripAPI, bookingAPI } from '../services/api';
import { useLocation } from '../hooks/useLocation';
import { TRIP_STATUS_LABELS, BOOKING_STATUS_LABELS } from '../utils/constants';
import Button from '../components/Button';
import CreateTripModal from '../components/CreateTripModal';

const BOOKING_STATUS_COLORS = {
  pending: '#F59E0B',
  confirmed: '#3B82F6',
  refused: COLORS.error,
  cancelled: COLORS.textLight,
  completed: COLORS.success,
  no_show: COLORS.error,
};

export default function DriverDashboard() {
  const [trips, setTrips] = useState([]);
  const [stats, setStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [expandedTrip, setExpandedTrip] = useState(null);
  const [tripBookings, setTripBookings] = useState({});
  const { location } = useLocation(true);

  const fetchData = async () => {
    try {
      const [tripsRes, statsRes] = await Promise.all([
        tripAPI.getMyTrips(),
        tripAPI.getStats().catch(() => ({ data: { data: null } })),
      ]);
      setTrips(tripsRes.data.data || []);
      setStats(statsRes.data.data);
    } catch (err) {
      console.log('Driver fetch error:', err.message);
    } finally {
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  // Charger les bookings d'un trip
  const loadBookings = async (tripId) => {
    if (expandedTrip === tripId) {
      setExpandedTrip(null);
      return;
    }
    try {
      const { data } = await bookingAPI.getTripBookings(tripId);
      setTripBookings((prev) => ({ ...prev, [tripId]: data.data }));
      setExpandedTrip(tripId);
    } catch (err) {
      Alert.alert('Erreur', 'Impossible de charger les réservations');
    }
  };

  // Actions booking
  const handleConfirm = async (bookingId, tripId) => {
    try {
      await bookingAPI.confirm(bookingId);
      loadBookings(tripId);
    } catch (err) {
      Alert.alert('Erreur', err.response?.data?.message || 'Impossible de confirmer');
    }
  };

  const handleRefuse = (bookingId, tripId) => {
    Alert.alert('Refuser', 'Voulez-vous refuser cette réservation ?', [
      { text: 'Non' },
      {
        text: 'Oui, refuser',
        style: 'destructive',
        onPress: async () => {
          try {
            await bookingAPI.refuse(bookingId, 'Refusé par chauffeur');
            loadBookings(tripId);
            fetchData();
          } catch (err) {
            Alert.alert('Erreur', err.response?.data?.message || 'Impossible de refuser');
          }
        },
      },
    ]);
  };

  // Actions trip
  const handleDepart = (tripId) => {
    Alert.alert('Démarrer', 'Confirmer le départ ?', [
      { text: 'Annuler' },
      {
        text: 'Démarrer',
        onPress: async () => {
          try {
            await tripAPI.depart(tripId);
            fetchData();
          } catch (err) {
            Alert.alert('Erreur', err.response?.data?.message || 'Impossible de démarrer');
          }
        },
      },
    ]);
  };

  const handleComplete = (tripId) => {
    Alert.alert('Terminer', 'Le trajet est terminé ?', [
      { text: 'Non' },
      {
        text: 'Oui, terminé',
        onPress: async () => {
          try {
            await tripAPI.complete(tripId);
            fetchData();
          } catch (err) {
            Alert.alert('Erreur', err.response?.data?.message || 'Erreur');
          }
        },
      },
    ]);
  };

  const handleCancelTrip = (tripId) => {
    Alert.alert('Annuler le trajet', 'Toutes les réservations seront annulées.', [
      { text: 'Non' },
      {
        text: 'Oui, annuler',
        style: 'destructive',
        onPress: async () => {
          try {
            await tripAPI.cancel(tripId, 'Annulé par chauffeur');
            fetchData();
          } catch (err) {
            Alert.alert('Erreur', err.response?.data?.message || 'Erreur');
          }
        },
      },
    ]);
  };

  const callPassenger = (phone) => {
    if (phone) Linking.openURL(`tel:${phone}`);
  };

  // Séparer trips actifs / historique
  const activeTrips = trips.filter((t) => ['active', 'full', 'departed'].includes(t.status));
  const pastTrips = trips.filter((t) => ['completed', 'cancelled'].includes(t.status));

  const renderBookingItem = (booking, tripId) => {
    const color = BOOKING_STATUS_COLORS[booking.status] || COLORS.textLight;
    const isPending = booking.status === 'pending';

    return (
      <View key={booking._id} style={styles.bookingCard}>
        <View style={styles.bookingTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.passengerName}>{booking.passengerName}</Text>
            <Text style={styles.passengerPhone}>{booking.passengerPhone}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: color + '20' }]}>
            <Text style={[styles.statusBadgeText, { color }]}>
              {BOOKING_STATUS_LABELS[booking.status]}
            </Text>
          </View>
        </View>

        <View style={styles.bookingDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={14} color={COLORS.success} />
            <Text style={styles.detailText}>{booking.passengerQuarter}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="navigate-outline" size={14} color={COLORS.error} />
            <Text style={styles.detailText}>{booking.destinationArea}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="people-outline" size={14} color={COLORS.primary} />
            <Text style={styles.detailText}>
              {booking.seats} place{booking.seats > 1 ? 's' : ''} · {booking.price} FCFA
            </Text>
            {booking.hasLuggage && (
              <>
                <Ionicons name="briefcase-outline" size={14} color={COLORS.accent} style={{ marginLeft: 8 }} />
                <Text style={[styles.detailText, { color: COLORS.accent }]}>Bagages</Text>
              </>
            )}
          </View>
        </View>

        {/* Actions chauffeur */}
        <View style={styles.bookingActions}>
          {isPending && (
            <>
              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={() => handleConfirm(booking._id, tripId)}
              >
                <Ionicons name="checkmark-circle" size={18} color="#FFF" />
                <Text style={styles.actionBtnText}>Confirmer</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.refuseBtn}
                onPress={() => handleRefuse(booking._id, tripId)}
              >
                <Ionicons name="close-circle" size={18} color={COLORS.error} />
                <Text style={[styles.actionBtnText, { color: COLORS.error }]}>Refuser</Text>
              </TouchableOpacity>
            </>
          )}
          {['confirmed', 'pending'].includes(booking.status) && (
            <TouchableOpacity
              style={styles.callBtn}
              onPress={() => callPassenger(booking.passengerPhone)}
            >
              <Ionicons name="call" size={16} color={COLORS.primary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const renderTripCard = (trip) => {
    const isActive = ['active', 'full'].includes(trip.status);
    const isDeparted = trip.status === 'departed';
    const isExpanded = expandedTrip === trip._id;
    const bookings = tripBookings[trip._id] || [];

    return (
      <View style={styles.tripCard} key={trip._id}>
        {/* Trip header */}
        <TouchableOpacity style={styles.tripHeader} onPress={() => loadBookings(trip._id)} activeOpacity={0.7}>
          <View style={{ flex: 1 }}>
            <View style={styles.tripRouteRow}>
              <Text style={styles.tripRoute} numberOfLines={1}>
                {trip.departure?.address}
              </Text>
              <Ionicons name="arrow-forward" size={14} color={COLORS.textLight} />
              <Text style={styles.tripRoute} numberOfLines={1}>
                {trip.destination?.address}
              </Text>
            </View>
            <View style={styles.tripMeta}>
              <Text style={styles.tripPrice}>{trip.pricePerSeat} FCFA/place</Text>
              <Text style={styles.tripSeats}>
                {trip.availableSeats}/{trip.totalSeats} places
              </Text>
              <View style={[styles.tripStatusBadge, { backgroundColor: (isActive ? COLORS.success : isDeparted ? COLORS.accent : COLORS.textLight) + '20' }]}>
                <Text style={[styles.tripStatusText, { color: isActive ? COLORS.success : isDeparted ? COLORS.accent : COLORS.textLight }]}>
                  {TRIP_STATUS_LABELS[trip.status]}
                </Text>
              </View>
            </View>
          </View>
          <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={20} color={COLORS.textLight} />
        </TouchableOpacity>

        {/* Trip actions */}
        {(isActive || isDeparted) && (
          <View style={styles.tripActions}>
            {isActive && (
              <TouchableOpacity style={styles.departBtn} onPress={() => handleDepart(trip._id)}>
                <Ionicons name="car" size={16} color="#FFF" />
                <Text style={styles.departBtnText}>Démarrer</Text>
              </TouchableOpacity>
            )}
            {isDeparted && (
              <TouchableOpacity style={styles.completeBtn} onPress={() => handleComplete(trip._id)}>
                <Ionicons name="checkmark-done" size={16} color="#FFF" />
                <Text style={styles.departBtnText}>Terminer</Text>
              </TouchableOpacity>
            )}
            {isActive && (
              <TouchableOpacity style={styles.cancelTripBtn} onPress={() => handleCancelTrip(trip._id)}>
                <Ionicons name="close" size={16} color={COLORS.error} />
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Expanded bookings */}
        {isExpanded && (
          <View style={styles.bookingsList}>
            {bookings.length === 0 ? (
              <Text style={styles.noBookings}>Aucune réservation</Text>
            ) : (
              bookings.map((b) => renderBookingItem(b, trip._id))
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Tableau de bord</Text>
          {stats && (
            <Text style={styles.headerStats}>
              {stats.completedTrips} trajets · {stats.totalPassengers} passagers · {stats.avgRating ? `${stats.avgRating}★` : '-'}
            </Text>
          )}
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowCreate(true)}>
          <Ionicons name="add" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* Revenue card */}
      {stats && stats.totalRevenue > 0 && (
        <View style={styles.revenueCard}>
          <Ionicons name="wallet-outline" size={22} color={COLORS.success} />
          <Text style={styles.revenueLabel}>Revenus totaux</Text>
          <Text style={styles.revenueAmount}>{stats.totalRevenue.toLocaleString()} FCFA</Text>
        </View>
      )}

      {/* Trip list */}
      <FlatList
        data={[...activeTrips, ...pastTrips]}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => renderTripCard(item)}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={[COLORS.primary]} />
        }
        ListHeaderComponent={
          activeTrips.length > 0 ? (
            <Text style={styles.sectionLabel}>Trajets actifs ({activeTrips.length})</Text>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="car-outline" size={48} color={COLORS.border} />
            <Text style={styles.emptyTitle}>Aucun trajet</Text>
            <Text style={styles.emptyHint}>Créez un trajet pour commencer</Text>
            <Button
              title="Créer un trajet"
              onPress={() => setShowCreate(true)}
              style={{ marginTop: SPACING.md }}
            />
          </View>
        }
      />

      {/* Create trip modal */}
      <CreateTripModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => { setShowCreate(false); fetchData(); }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    padding: SPACING.md,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#FFF' },
  headerStats: { fontSize: 12, color: '#FFF', opacity: 0.8, marginTop: 2 },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  revenueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.success + '10',
    margin: SPACING.md,
    marginBottom: 0,
    padding: SPACING.sm,
    borderRadius: 12,
  },
  revenueLabel: { flex: 1, fontSize: 14, color: COLORS.text },
  revenueAmount: { fontSize: 18, fontWeight: '800', color: COLORS.success },
  list: { padding: SPACING.md },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: COLORS.textLight, marginBottom: SPACING.sm },

  // Trip card
  tripCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    marginBottom: SPACING.sm,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  tripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    gap: 8,
  },
  tripRouteRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  tripRoute: { fontSize: 13, color: COLORS.text, fontWeight: '600', maxWidth: '42%' },
  tripMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  tripPrice: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  tripSeats: { fontSize: 12, color: COLORS.textLight },
  tripStatusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  tripStatusText: { fontSize: 11, fontWeight: '700' },

  tripActions: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  departBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  completeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.success,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  departBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  cancelTripBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.error + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 'auto',
  },

  // Bookings list
  bookingsList: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: SPACING.sm,
  },
  noBookings: { textAlign: 'center', color: COLORS.textLight, paddingVertical: SPACING.md, fontSize: 13 },

  // Booking card
  bookingCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  bookingTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  passengerName: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  passengerPhone: { fontSize: 12, color: COLORS.textLight, marginTop: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },

  bookingDetails: { marginTop: 6, gap: 3 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  detailText: { fontSize: 12, color: COLORS.text },

  bookingActions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.success,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  refuseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.error + '10',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  actionBtnText: { fontSize: 12, fontWeight: '700', color: '#FFF' },
  callBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 'auto',
  },

  empty: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginTop: 12 },
  emptyHint: { fontSize: 13, color: COLORS.textLight, marginTop: 4 },
});
