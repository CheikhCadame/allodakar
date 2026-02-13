import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../utils/theme';

export default function DriverCard({ trip, onPress }) {
  const driver = trip.driver;
  const seatsLeft = trip.availableSeats;
  const isFull = seatsLeft === 0;

  return (
    <TouchableOpacity
      style={[styles.card, isFull && styles.cardFull]}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={isFull}
    >
      <View style={styles.top}>
        <View style={styles.driverInfo}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={20} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.driverName}>
              {driver?.firstName} {driver?.lastName}
            </Text>
            {driver?.rating > 0 && (
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={12} color="#F59E0B" />
                <Text style={styles.ratingText}>{driver.rating}</Text>
              </View>
            )}
          </View>
        </View>
        <View style={styles.priceBox}>
          <Text style={styles.price}>{trip.pricePerSeat}</Text>
          <Text style={styles.priceSuffix}>FCFA/place</Text>
        </View>
      </View>

      <View style={styles.route}>
        <View style={styles.routeRow}>
          <Ionicons name="radio-button-on" size={12} color={COLORS.success} />
          <Text style={styles.routeText} numberOfLines={1}>{trip.departure?.address}</Text>
        </View>
        <View style={styles.routeLine} />
        <View style={styles.routeRow}>
          <Ionicons name="location" size={12} color={COLORS.error} />
          <Text style={styles.routeText} numberOfLines={1}>{trip.destination?.address}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.seatsBadge}>
          <Ionicons name="people" size={14} color={isFull ? COLORS.error : COLORS.primary} />
          <Text style={[styles.seatsText, isFull && { color: COLORS.error }]}>
            {isFull ? 'Complet' : `${seatsLeft} place${seatsLeft > 1 ? 's' : ''}`}
          </Text>
        </View>

        {trip.departureTime ? (
          <View style={styles.timeBadge}>
            <Ionicons name="time-outline" size={13} color={COLORS.accent} />
            <Text style={styles.timeText}>
              {new Date(trip.departureTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        ) : (
          <View style={styles.timeBadge}>
            <Ionicons name="flash" size={13} color={COLORS.success} />
            <Text style={[styles.timeText, { color: COLORS.success }]}>Départ immédiat</Text>
          </View>
        )}

        {trip.currentBookings > 0 && (
          <Text style={styles.bookingsCount}>{trip.currentBookings} résa</Text>
        )}
      </View>
    </TouchableOpacity>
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
  route: { marginTop: SPACING.sm, marginBottom: SPACING.sm },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  routeLine: { width: 1, height: 12, backgroundColor: COLORS.border, marginLeft: 5.5 },
  routeText: { flex: 1, fontSize: 13, color: COLORS.text },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  seatsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary + '10',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  seatsText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.accent + '10',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  timeText: { fontSize: 12, fontWeight: '600', color: COLORS.accent },
  bookingsCount: { fontSize: 11, color: COLORS.textLight, marginLeft: 'auto' },
});
