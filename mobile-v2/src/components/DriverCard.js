import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING } from '../utils/theme';
import { useTheme } from '../context/ThemeContext';

export default function DriverCard({ driver, onCall, onReserve }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  // 3 états : complet, avec heure programmée, disponible (sans heure)
  if (driver.isFull) {
    return <FullCard driver={driver} onCall={onCall} colors={colors} styles={styles} />;
  }
  if (driver.hasSchedule) {
    return <ScheduledCard driver={driver} onCall={onCall} onReserve={onReserve} colors={colors} styles={styles} />;
  }
  return <AvailableCard driver={driver} onCall={onCall} colors={colors} styles={styles} />;
}

// ─── Avatar + nom + note + véhicule ───
function DriverInfo({ driver, colors, styles }) {
  return (
    <View style={styles.driverInfo}>
      <View style={styles.avatarWrapper}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={22} color={colors.primary} />
        </View>
        {!driver.isFull && (
          <View style={styles.onlineIndicator} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <View style={styles.nameRatingRow}>
          <Text style={styles.driverName}>{driver.firstName} {driver.lastName}</Text>
          {driver.rating > 0 && (
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={11} color="#F59E0B" />
              <Text style={styles.ratingText}>{driver.rating}</Text>
              {driver.totalTrips > 0 && (
                <Text style={styles.ratingCount}>({driver.totalTrips})</Text>
              )}
            </View>
          )}
        </View>
        {driver.vehicleModel && (
          <Text style={styles.vehicleText}>{driver.vehicleModel} {driver.vehicleColor ? `• ${driver.vehicleColor}` : ''}</Text>
        )}
      </View>
    </View>
  );
}

// ─── ÉTAT 1 : Chauffeur disponible (pas d'heure) → bouton Appeler ───
function AvailableCard({ driver, onCall, colors, styles }) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <DriverInfo driver={driver} colors={colors} styles={styles} />
        <View style={[styles.statusBadge, { backgroundColor: '#dcfce7' }]}>
          <Text style={[styles.statusBadgeText, { color: '#16a34a' }]}>Disponible</Text>
        </View>
      </View>

      {driver.currentBookings > 0 && (
        <Text style={styles.bookingsCount}>{driver.currentBookings} passager{driver.currentBookings > 1 ? 's' : ''}</Text>
      )}

      <TouchableOpacity style={styles.callBtn} onPress={() => onCall?.(driver)} activeOpacity={0.7}>
        <Ionicons name="call" size={18} color="#FFF" />
        <Text style={styles.callBtnText}>Appeler</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── ÉTAT 2 : Chauffeur avec trajet programmé → boutons Réserver + Appeler ───
function ScheduledCard({ driver, onCall, onReserve, colors, styles }) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <DriverInfo driver={driver} colors={colors} styles={styles} />
        <View style={[styles.statusBadge, { backgroundColor: colors.primary + '15' }]}>
          <Text style={[styles.statusBadgeText, { color: colors.primary }]}>Planifié</Text>
        </View>
      </View>

      <View style={styles.infoBadges}>
        {driver.departureTime && (
          <View style={styles.infoBadge}>
            <Ionicons name="time-outline" size={12} color={colors.textLight} />
            <Text style={styles.infoBadgeText}>
              Départ: {new Date(driver.departureTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        )}
        <View style={styles.infoBadge}>
          <Ionicons name="people-outline" size={12} color={colors.textLight} />
          <Text style={styles.infoBadgeText}>
            {driver.availableSeats} place{driver.availableSeats > 1 ? 's' : ''}
          </Text>
        </View>
        {driver.currentBookings > 0 && (
          <Text style={styles.bookingsCount}>{driver.currentBookings} résa</Text>
        )}
      </View>

      <View style={styles.buttonsRow}>
        <TouchableOpacity
          style={styles.reserveBtn}
          onPress={() => onReserve?.(driver)}
          activeOpacity={0.7}
        >
          <Text style={styles.reserveBtnText}>Réserver</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.callBtnOutline}
          onPress={() => onCall?.(driver)}
          activeOpacity={0.7}
        >
          <Ionicons name="call" size={18} color={colors.success} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── ÉTAT 3 : Complet → bouton Appeler quand même ───
function FullCard({ driver, onCall, colors, styles }) {
  return (
    <View style={[styles.card, styles.cardFull]}>
      <View style={styles.top}>
        <DriverInfo driver={driver} colors={colors} styles={styles} />
        <View style={[styles.statusBadge, { backgroundColor: '#fee2e2' }]}>
          <Text style={[styles.statusBadgeText, { color: '#dc2626' }]}>Complet</Text>
        </View>
      </View>

      {driver.departureTime && (
        <View style={styles.infoBadges}>
          <View style={styles.infoBadge}>
            <Ionicons name="time-outline" size={12} color={colors.textLight} />
            <Text style={styles.infoBadgeText}>
              {new Date(driver.departureTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        </View>
      )}

      <TouchableOpacity
        style={[styles.callBtn, { backgroundColor: colors.textLight }]}
        onPress={() => onCall?.(driver)}
        activeOpacity={0.7}
      >
        <Ionicons name="call" size={18} color="#FFF" />
        <Text style={styles.callBtnText}>Appeler quand même</Text>
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (C) => StyleSheet.create({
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
  cardFull: { opacity: 0.55 },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  driverInfo: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  avatarWrapper: { position: 'relative' },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: C.primary + '12',
    justifyContent: 'center',
    alignItems: 'center',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#22c55e',
    borderWidth: 2.5,
    borderColor: C.surface,
  },
  nameRatingRow: { gap: 2 },
  driverName: { fontSize: 15, fontWeight: '700', color: C.text },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { fontSize: 12, color: '#F59E0B', fontWeight: '600' },
  ratingCount: { fontSize: 11, color: C.textLight },
  vehicleText: { fontSize: 12, color: C.textLight, marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    marginLeft: 8,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: SPACING.sm + 2,
  },
  infoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.background,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  infoBadgeText: { fontSize: 11, fontWeight: '500', color: C.textLight },
  bookingsCount: { fontSize: 11, color: C.textLight, marginLeft: 'auto' },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: C.success,
    borderRadius: 10,
    height: 46,
    marginTop: SPACING.sm + 4,
  },
  callBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  buttonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: SPACING.sm + 4,
  },
  reserveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: C.primary,
    borderRadius: 10,
    height: 46,
  },
  reserveBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  callBtnOutline: {
    width: 46,
    height: 46,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: C.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
