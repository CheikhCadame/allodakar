import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Alert, StyleSheet, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../utils/theme';
import { bookingAPI } from '../services/api';
import { BOOKING_STATUS_LABELS } from '../utils/constants';
import Button from '../components/Button';

const STATUS_COLORS = {
  pending: '#F59E0B',
  confirmed: '#3B82F6',
  refused: COLORS.error,
  cancelled: COLORS.textLight,
  completed: COLORS.success,
  no_show: COLORS.error,
};

export default function TripDetailScreen({ route, navigation }) {
  const { bookingId } = route.params;
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ratingScore, setRatingScore] = useState(0);

  useEffect(() => { fetchBooking(); }, []);

  const fetchBooking = async () => {
    try {
      const { data } = await bookingAPI.getMyBookings();
      const found = data.data.find((b) => b._id === bookingId);
      if (found) setBooking(found);
    } catch (err) {
      Alert.alert('Erreur', 'Impossible de charger la réservation');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    Alert.alert('Annuler', 'Voulez-vous annuler cette réservation ?', [
      { text: 'Non' },
      {
        text: 'Oui, annuler',
        style: 'destructive',
        onPress: async () => {
          try {
            await bookingAPI.cancel(bookingId, 'Annulé par passager');
            Alert.alert('Réservation annulée');
            navigation.goBack();
          } catch (err) {
            Alert.alert('Erreur', err.response?.data?.message || "Impossible d'annuler");
          }
        },
      },
    ]);
  };

  const handleRate = async (score) => {
    try {
      await bookingAPI.rate(bookingId, { score });
      Alert.alert('Merci !', 'Votre note a été enregistrée');
      setRatingScore(score);
      fetchBooking();
    } catch (err) {
      Alert.alert('Erreur', err.response?.data?.message || 'Impossible de noter');
    }
  };

  const callDriver = () => {
    if (booking?.driver?.phone) {
      Linking.openURL(`tel:${booking.driver.phone}`);
    }
  };

  if (loading || !booking) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.loadingText}>Chargement...</Text>
      </SafeAreaView>
    );
  }

  const statusColor = STATUS_COLORS[booking.status] || COLORS.textLight;
  const canCancel = ['pending', 'confirmed'].includes(booking.status);
  const canRate = booking.status === 'completed' && !booking.rating?.score;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} onPress={() => navigation.goBack()} />
          <Text style={styles.title}>Détail réservation</Text>
        </View>

        {/* Status */}
        <View style={[styles.statusCard, { borderLeftColor: statusColor }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {BOOKING_STATUS_LABELS[booking.status]}
          </Text>
          <Text style={styles.statusPrice}>{booking.price} FCFA</Text>
        </View>

        {/* Route */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Itinéraire</Text>
          <View style={styles.routeRow}>
            <Ionicons name="radio-button-on" size={14} color={COLORS.success} />
            <Text style={styles.routeText}>{booking.passengerQuarter}</Text>
          </View>
          <View style={styles.routeLine} />
          <View style={styles.routeRow}>
            <Ionicons name="location" size={14} color={COLORS.error} />
            <Text style={styles.routeText}>{booking.destinationArea}</Text>
          </View>
        </View>

        {/* Details */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Informations</Text>
          <InfoRow label="Places" value={`${booking.seats}`} />
          <InfoRow label="Bagages" value={booking.hasLuggage ? 'Oui' : 'Non'} />
          <InfoRow label="Prix/place" value={`${booking.trip?.pricePerSeat || '-'} FCFA`} />
          <InfoRow label="Total" value={`${booking.price} FCFA`} />
        </View>

        {/* Driver */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Chauffeur</Text>
          <View style={styles.driverRow}>
            <Ionicons name="person-circle" size={40} color={COLORS.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.driverName}>
                {booking.driver?.firstName} {booking.driver?.lastName}
              </Text>
              <Text style={styles.driverPhone}>{booking.driver?.phone}</Text>
            </View>
            {['confirmed', 'pending'].includes(booking.status) && (
              <Button title="Appeler" variant="outline" onPress={callDriver} style={styles.callBtn} />
            )}
          </View>
        </View>

        {/* Rating */}
        {canRate && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Notez votre trajet</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Ionicons
                  key={s}
                  name={s <= ratingScore ? 'star' : 'star-outline'}
                  size={36}
                  color="#F59E0B"
                  onPress={() => handleRate(s)}
                  style={{ marginHorizontal: 4 }}
                />
              ))}
            </View>
          </View>
        )}

        {booking.rating?.score && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Votre note</Text>
            <Text style={styles.ratingDisplay}>
              {'★'.repeat(booking.rating.score)}{'☆'.repeat(5 - booking.rating.score)}
            </Text>
          </View>
        )}

        {/* Cancel */}
        {canCancel && (
          <Button
            title="Annuler la réservation"
            variant="outline"
            onPress={handleCancel}
            style={{ marginTop: SPACING.md }}
            textStyle={{ color: COLORS.error }}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.md },
  loadingText: { textAlign: 'center', marginTop: 40, color: COLORS.textLight },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: SPACING.lg },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  statusCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderLeftWidth: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusText: { fontSize: 16, fontWeight: '700' },
  statusPrice: { fontSize: 22, fontWeight: '900', color: COLORS.primary },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    elevation: 1,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  routeLine: { width: 1, height: 14, backgroundColor: COLORS.border, marginLeft: 7 },
  routeText: { flex: 1, fontSize: 14, color: COLORS.text },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoLabel: { fontSize: 14, color: COLORS.textLight },
  infoValue: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  driverName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  driverPhone: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },
  callBtn: { height: 36, paddingHorizontal: 14 },
  starsRow: { flexDirection: 'row', justifyContent: 'center' },
  ratingDisplay: { fontSize: 28, color: '#F59E0B', textAlign: 'center' },
});
