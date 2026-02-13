import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../utils/theme';

export default function DriverCard({ driver, onCall, onReserve }) {
  // 3 états : complet, avec heure programmée, disponible (sans heure)
  if (driver.isFull) {
    return <FullCard driver={driver} />;
  }
  if (driver.hasSchedule) {
    return <ScheduledCard driver={driver} onReserve={onReserve} />;
  }
  return <AvailableCard driver={driver} onCall={onCall} />;
}

// ─── Avatar + nom + note ───
function DriverInfo({ driver }) {
  return (
    <View style={styles.driverInfo}>
      <View style={styles.avatar}>
        <Ionicons name="person" size={20} color={COLORS.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.driverName}>{driver.firstName} {driver.lastName}</Text>
        {driver.rating > 0 && (
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={12} color="#F59E0B" />
            <Text style={styles.ratingText}>{driver.rating}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

// ─── ÉTAT 1 : Chauffeur disponible (pas d'heure) → bouton Appeler ───
function AvailableCard({ driver, onCall }) {
  const handleCall = () => {
    if (onCall) onCall(driver);
  };

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <DriverInfo driver={driver} />
      </View>

      <View style={styles.statusRow}>
        <View style={[styles.badge, { backgroundColor: COLORS.success + '15' }]}>
          <Ionicons name="radio-button-on" size={10} color={COLORS.success} />
          <Text style={[styles.badgeText, { color: COLORS.success }]}>Disponible</Text>
        </View>
        {driver.currentBookings > 0 && (
          <Text style={styles.bookingsCount}>{driver.currentBookings} passager{driver.currentBookings > 1 ? 's' : ''}</Text>
        )}
      </View>

      <TouchableOpacity style={styles.callBtn} onPress={handleCall} activeOpacity={0.7}>
        <Ionicons name="call" size={18} color="#FFF" />
        <Text style={styles.callBtnText}>Appeler</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── ÉTAT 2 : Chauffeur avec trajet programmé → bouton Réserver ───
function ScheduledCard({ driver, onReserve }) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <DriverInfo driver={driver} />
        {driver.pricePerSeat && (
          <View style={styles.priceBox}>
            <Text style={styles.price}>{driver.pricePerSeat}</Text>
            <Text style={styles.priceSuffix}>FCFA/place</Text>
          </View>
        )}
      </View>

      {/* Itinéraire */}
      {driver.departure && (
        <View style={styles.route}>
          <View style={styles.routeRow}>
            <Ionicons name="radio-button-on" size={12} color={COLORS.success} />
            <Text style={styles.routeText} numberOfLines={1}>{driver.departure.address}</Text>
          </View>
          <View style={styles.routeLine} />
          <View style={styles.routeRow}>
            <Ionicons name="location" size={12} color={COLORS.error} />
            <Text style={styles.routeText} numberOfLines={1}>{driver.destination?.address}</Text>
          </View>
        </View>
      )}

      <View style={styles.footer}>
        <View style={[styles.badge, { backgroundColor: COLORS.primary + '10' }]}>
          <Ionicons name="people" size={14} color={COLORS.primary} />
          <Text style={[styles.badgeText, { color: COLORS.primary }]}>
            {driver.availableSeats} place{driver.availableSeats > 1 ? 's' : ''}
          </Text>
        </View>

        {driver.departureTime ? (
          <View style={[styles.badge, { backgroundColor: COLORS.accent + '10' }]}>
            <Ionicons name="time-outline" size={13} color={COLORS.accent} />
            <Text style={[styles.badgeText, { color: COLORS.accent }]}>
              {new Date(driver.departureTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        ) : (
          <View style={[styles.badge, { backgroundColor: COLORS.success + '10' }]}>
            <Ionicons name="flash" size={13} color={COLORS.success} />
            <Text style={[styles.badgeText, { color: COLORS.success }]}>Immédiat</Text>
          </View>
        )}

        {driver.currentBookings > 0 && (
          <Text style={styles.bookingsCount}>{driver.currentBookings} résa</Text>
        )}
      </View>

      <TouchableOpacity
        style={styles.reserveBtn}
        onPress={() => onReserve?.(driver)}
        activeOpacity={0.7}
      >
        <Ionicons name="bookmark" size={16} color="#FFF" />
        <Text style={styles.reserveBtnText}>Réserver</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── ÉTAT 3 : Complet ───
function FullCard({ driver }) {
  return (
    <View style={[styles.card, styles.cardFull]}>
      <View style={styles.top}>
        <DriverInfo driver={driver} />
      </View>

      {driver.departure && (
        <View style={styles.route}>
          <View style={styles.routeRow}>
            <Ionicons name="radio-button-on" size={12} color={COLORS.textLight} />
            <Text style={[styles.routeText, { color: COLORS.textLight }]} numberOfLines={1}>
              {driver.departure.address}
            </Text>
          </View>
          <View style={styles.routeLine} />
          <View style={styles.routeRow}>
            <Ionicons name="location" size={12} color={COLORS.textLight} />
            <Text style={[styles.routeText, { color: COLORS.textLight }]} numberOfLines={1}>
              {driver.destination?.address}
            </Text>
          </View>
        </View>
      )}

      <View style={[styles.badge, { backgroundColor: COLORS.error + '15', alignSelf: 'flex-start' }]}>
        <Ionicons name="close-circle" size={14} color={COLORS.error} />
        <Text style={[styles.badgeText, { color: COLORS.error }]}>Complet</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
  cardFull: { opacity: 0.5 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  driverInfo: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  ratingText: { fontSize: 12, color: '#F59E0B', fontWeight: '600' },
  priceBox: { alignItems: 'flex-end' },
  price: { fontSize: 20, fontWeight: '900', color: COLORS.primary },
  priceSuffix: { fontSize: 10, color: COLORS.textLight },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: SPACING.sm },
  route: { marginTop: SPACING.sm, marginBottom: SPACING.sm },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  routeLine: { width: 1, height: 12, backgroundColor: COLORS.border, marginLeft: 5.5 },
  routeText: { flex: 1, fontSize: 13, color: COLORS.text },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: SPACING.sm },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: { fontSize: 12, fontWeight: '600' },
  bookingsCount: { fontSize: 11, color: COLORS.textLight, marginLeft: 'auto' },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.success,
    borderRadius: 12,
    height: 44,
    marginTop: SPACING.sm,
  },
  callBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  reserveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    height: 44,
  },
  reserveBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
});
