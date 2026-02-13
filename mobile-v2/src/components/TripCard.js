import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../utils/theme';

const STATUS_LABELS = {
  requested: 'Demandé',
  accepted: 'Accepté',
  driver_en_route: 'Chauffeur en route',
  in_progress: 'En cours',
  completed: 'Terminé',
  cancelled: 'Annulé',
};

const STATUS_COLORS = {
  requested: '#F59E0B',
  accepted: '#3B82F6',
  driver_en_route: '#8B5CF6',
  in_progress: COLORS.accent,
  completed: COLORS.success,
  cancelled: COLORS.error,
};

export default function TripCard({ trip, onPress }) {
  const statusColor = STATUS_COLORS[trip.status] || COLORS.textLight;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: statusColor + '20' }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>
            {STATUS_LABELS[trip.status] || trip.status}
          </Text>
        </View>
        {trip.fare && <Text style={styles.fare}>{trip.fare} FCFA</Text>}
      </View>

      <View style={styles.route}>
        <View style={styles.routeRow}>
          <Ionicons name="radio-button-on" size={14} color={COLORS.success} />
          <Text style={styles.address} numberOfLines={1}>{trip.pickup?.address || 'Départ'}</Text>
        </View>
        <View style={styles.line} />
        <View style={styles.routeRow}>
          <Ionicons name="location" size={14} color={COLORS.error} />
          <Text style={styles.address} numberOfLines={1}>{trip.destination?.address || 'Arrivée'}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        {trip.distance && <Text style={styles.meta}>{trip.distance} km</Text>}
        {trip.estimatedDuration && <Text style={styles.meta}>{trip.estimatedDuration} min</Text>}
        <Text style={styles.date}>
          {new Date(trip.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  fare: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  route: { marginVertical: SPACING.sm },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  line: { width: 1, height: 16, backgroundColor: COLORS.border, marginLeft: 7 },
  address: { flex: 1, fontSize: 14, color: COLORS.text },
  footer: { flexDirection: 'row', gap: 12, marginTop: SPACING.sm },
  meta: { fontSize: 12, color: COLORS.textLight, fontWeight: '600' },
  date: { fontSize: 12, color: COLORS.textLight, marginLeft: 'auto' },
});
