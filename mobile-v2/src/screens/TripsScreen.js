import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, Alert, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING } from '../utils/theme';
import { useTheme } from '../context/ThemeContext';
import { bookingAPI } from '../services/api';
import { BOOKING_STATUS_LABELS } from '../utils/constants';
import Toast from '../components/Toast';

const getStatusColors = (C) => ({
  pending: { bg: '#FEF3C7', text: '#B45309' },
  confirmed: { bg: C.primary + '15', text: C.primary },
  refused: { bg: '#FEE2E2', text: '#DC2626' },
  cancelled: { bg: C.border + '40', text: C.textLight },
  completed: { bg: '#D1FAE5', text: '#059669' },
  no_show: { bg: '#FEE2E2', text: '#DC2626' },
});

export default function TripsScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const STATUS_COLORS = getStatusColors(colors);

  const [bookings, setBookings] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });
  const showToast = (message, type = 'success') => setToast({ visible: true, message, type });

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

  useFocusEffect(useCallback(() => {
    fetchBookings();
    const interval = setInterval(fetchBookings, 8000);
    return () => clearInterval(interval);
  }, []));

  const handleCancel = (bookingId) => {
    Alert.alert('Annuler', 'Voulez-vous annuler cette réservation ?', [
      { text: 'Non' },
      {
        text: 'Oui, annuler', style: 'destructive',
        onPress: async () => {
          try {
            await bookingAPI.cancel(bookingId, 'Annulé par le passager');
            showToast('Réservation annulée', 'info');
            fetchBookings();
          } catch (err) {
            Alert.alert('Erreur', err.response?.data?.message || "Impossible d'annuler");
          }
        },
      },
    ]);
  };

  const handleDelete = (bookingId) => {
    Alert.alert('Supprimer', 'Retirer cette réservation de votre liste ?', [
      { text: 'Non' },
      {
        text: 'Supprimer', style: 'destructive',
        onPress: async () => {
          try {
            await bookingAPI.delete(bookingId);
            showToast('Réservation supprimée');
            fetchBookings();
          } catch (err) {
            Alert.alert('Erreur', err.response?.data?.message || 'Impossible de supprimer');
          }
        },
      },
    ]);
  };

  const handleCallDriver = (phone) => {
    if (phone) Linking.openURL(`tel:${phone}`);
  };

  const renderBooking = ({ item }) => {
    const statusStyle = STATUS_COLORS[item.status] || { bg: colors.border + '40', text: colors.textLight };
    const canCancel = ['pending', 'confirmed'].includes(item.status);
    const canDelete = ['cancelled', 'refused', 'completed'].includes(item.status);
    const canCall = item.driver?.phone;
    const isRefused = item.status === 'refused';
    const isCompleted = item.status === 'completed';
    const isInactive = ['refused', 'cancelled'].includes(item.status);
    const departureTime = item.trip?.departureTime;
    const timeStr = departureTime
      ? new Date(departureTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
      : null;

    return (
      <TouchableOpacity
        style={[styles.card, isInactive && styles.cardInactive]}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('TripDetail', { bookingId: item._id })}
      >
        {/* Header: Status + Time + Price */}
        <View style={styles.cardHeader}>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, { backgroundColor: statusStyle.bg }]}>
              <Text style={[styles.badgeText, { color: statusStyle.text }]}>
                {BOOKING_STATUS_LABELS[item.status] || item.status}
              </Text>
            </View>
            {timeStr && (
              <View style={[styles.timeBadge, isInactive && styles.timeBadgeInactive]}>
                <Text style={[styles.timeBadgeText, isInactive && styles.timeBadgeTextInactive]}>{timeStr}</Text>
              </View>
            )}
          </View>
          <Text style={[styles.price, isRefused && styles.priceStrikethrough, isInactive && { color: colors.textLight }]}>
            {item.price} FCFA
          </Text>
        </View>

        {/* Driver info */}
        <View style={styles.driverRow}>
          <View style={styles.driverAvatar}>
            <Ionicons name="person" size={18} color={colors.primary} />
          </View>
          <View>
            <Text style={styles.driverLabel}>Chauffeur</Text>
            <Text style={styles.driverName}>{item.driver?.firstName} {item.driver?.lastName}</Text>
          </View>
        </View>

        {/* Route visualization */}
        <View style={styles.routeViz}>
          <View style={styles.routeDots}>
            <View style={[styles.routeDot, { backgroundColor: '#10B981' }]} />
            <View style={styles.routeVerticalLine} />
            <View style={[styles.routeDot, { backgroundColor: '#EF4444' }]} />
          </View>
          <View style={styles.routeTexts}>
            <View style={styles.routeStop}>
              <Text style={styles.routeStopLabel}>Départ</Text>
              <Text style={styles.routeStopName}>{item.passengerQuarter}</Text>
            </View>
            <View style={styles.routeStop}>
              <Text style={styles.routeStopLabel}>Destination</Text>
              <Text style={styles.routeStopName}>{item.destinationArea}</Text>
            </View>
          </View>
        </View>

        {/* Metadata row */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={13} color={colors.textLight} />
            <Text style={styles.metaText}>
              {new Date(item.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="person-outline" size={13} color={colors.textLight} />
            <Text style={styles.metaText}>{item.seats} Place{item.seats > 1 ? 's' : ''}</Text>
          </View>
          {item.hasLuggage && (
            <View style={styles.metaItem}>
              <Ionicons name="briefcase-outline" size={13} color={colors.textLight} />
              <Text style={styles.metaText}>Bagages</Text>
            </View>
          )}
        </View>

        {/* Action buttons */}
        {canCancel && !isCompleted && (
          <View style={styles.actionRow}>
            {item.status === 'confirmed' && canCall && (
              <TouchableOpacity
                style={styles.actionBtnPrimary}
                onPress={() => handleCallDriver(item.driver.phone)}
              >
                <Ionicons name="call" size={14} color="#FFF" />
                <Text style={styles.actionBtnPrimaryText}>Appeler</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.actionBtnOutline, item.status === 'pending' && { flex: 1 }]}
              onPress={() => handleCancel(item._id)}
            >
              <Text style={styles.actionBtnOutlineText}>
                {item.status === 'pending' ? 'Annuler la réservation' : 'Annuler'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {isRefused && canCall && (
          <TouchableOpacity
            style={styles.actionBtnSoft}
            onPress={() => handleCallDriver(item.driver.phone)}
          >
            <Ionicons name="call" size={14} color={colors.primary} />
            <Text style={styles.actionBtnSoftText}>Appeler pour comprendre</Text>
          </TouchableOpacity>
        )}

        {isCompleted && (
          <View style={styles.completedFooter}>
            {canDelete && (
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleDelete(item._id)}
              >
                <Ionicons name="trash-outline" size={14} color={colors.error} />
                <Text style={styles.deleteBtnText}>Supprimer</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {item.status === 'cancelled' && canDelete && (
          <TouchableOpacity
            style={styles.actionBtnSoft}
            onPress={() => handleDelete(item._id)}
          >
            <Ionicons name="trash-outline" size={14} color={colors.error} />
            <Text style={[styles.actionBtnSoftText, { color: colors.error }]}>Supprimer</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <Toast {...toast} onHide={() => setToast((t) => ({ ...t, visible: false }))} />
      <View style={styles.header}>
        <Text style={styles.title}>Mes réservations</Text>
        <View style={styles.historyBtn}>
          <Ionicons name="time" size={20} color={colors.primary} />
        </View>
      </View>

      <FlatList
        data={bookings}
        keyExtractor={(item) => item._id}
        renderItem={renderBooking}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchBookings(); }} colors={[colors.primary]} />
        }
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Ionicons name="document-text-outline" size={48} color={colors.border} />
              <Text style={styles.emptyText}>Aucune réservation</Text>
              <Text style={styles.emptyHint}>Réservez depuis l'accueil</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const createStyles = (C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md + 4,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  title: { fontSize: 28, fontWeight: '800', color: C.text, letterSpacing: -0.5 },
  historyBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.primary + '12',
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: { paddingHorizontal: SPACING.md + 4, paddingTop: SPACING.sm },

  // Card
  card: {
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 4,
    borderWidth: 1,
    borderColor: C.border + '80',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  cardInactive: { opacity: 0.75 },

  // Header
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  timeBadge: {
    backgroundColor: '#F97316',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  timeBadgeInactive: { backgroundColor: C.textLight },
  timeBadgeText: { fontSize: 11, fontWeight: '700', color: '#FFF' },
  timeBadgeTextInactive: { color: '#FFF' },
  price: { fontSize: 17, fontWeight: '800', color: C.primary },
  priceStrikethrough: { textDecorationLine: 'line-through' },

  // Driver
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: SPACING.md,
  },
  driverAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverLabel: { fontSize: 12, color: C.textLight },
  driverName: { fontSize: 15, fontWeight: '600', color: C.text },

  // Route visualization
  routeViz: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  routeDots: {
    width: 24,
    alignItems: 'center',
    paddingTop: 4,
  },
  routeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2.5,
    borderColor: C.surface,
  },
  routeVerticalLine: {
    width: 2,
    flex: 1,
    backgroundColor: C.border,
    marginVertical: 2,
  },
  routeTexts: {
    flex: 1,
    gap: 12,
    paddingLeft: 8,
  },
  routeStop: {},
  routeStopLabel: { fontSize: 11, color: C.textLight },
  routeStopName: { fontSize: 14, fontWeight: '500', color: C.text },

  // Metadata
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingTop: SPACING.sm + 4,
    borderTopWidth: 1,
    borderTopColor: C.border + '60',
    marginBottom: SPACING.sm,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, color: C.textLight },

  // Actions
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: SPACING.sm,
  },
  actionBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.primary,
    paddingVertical: 12,
    borderRadius: 10,
  },
  actionBtnPrimaryText: { fontSize: 14, fontWeight: '600', color: '#FFF' },
  actionBtnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  actionBtnOutlineText: { fontSize: 14, fontWeight: '600', color: C.textLight },
  actionBtnSoft: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.primary + '10',
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: SPACING.sm,
  },
  actionBtnSoftText: { fontSize: 14, fontWeight: '600', color: C.primary },

  completedFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  deleteBtnText: { fontSize: 13, fontWeight: '600', color: C.error },

  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { fontSize: 16, fontWeight: '600', color: C.text, marginTop: 12 },
  emptyHint: { fontSize: 13, color: C.textLight, marginTop: 4 },
});
