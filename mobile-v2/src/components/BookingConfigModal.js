import React, { useState, useEffect } from 'react';
import {
  View, Text, Modal, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../utils/theme';
import { bookingAPI, tripAPI } from '../services/api';
import Input from './Input';

/**
 * Modal de réservation avec 2 modes :
 * - "direct" : chauffeur avec heure programmée → heure en lecture seule, réservation sur trip existant
 * - "after-call" : chauffeur sans heure → demande l'heure au passager, crée un trip si besoin
 */
export default function BookingConfigModal({ visible, driver, mode = 'direct', onClose, onBooked }) {
  const [seats, setSeats] = useState(1);
  const [quarter, setQuarter] = useState('');
  const [destArea, setDestArea] = useState('');
  const [hasLuggage, setHasLuggage] = useState(false);
  const [loading, setLoading] = useState(false);

  // Mode after-call : heure convenue avec le chauffeur
  const [agreedHour, setAgreedHour] = useState('');
  const [agreedMinute, setAgreedMinute] = useState('');

  useEffect(() => {
    if (visible) reset();
  }, [visible]);

  if (!driver) return null;

  const hasTrip = driver.hasSchedule && driver.tripId;
  const maxSeats = hasTrip ? Math.min(driver.availableSeats, 4) : 4;
  const pricePerSeat = driver.pricePerSeat || 0;
  const totalPrice = seats * pricePerSeat;

  const handleBook = async () => {
    if (!quarter.trim()) return Alert.alert('Erreur', 'Indiquez votre quartier de départ');
    if (!destArea.trim()) return Alert.alert('Erreur', 'Indiquez votre zone de destination');

    if (mode === 'after-call' && !hasTrip) {
      // Pas de trip existant → on crée juste la réservation sur le trip du chauffeur
      // Si le chauffeur n'a pas de trip, on ne peut pas réserver (il doit créer son trip)
      return Alert.alert(
        'Pas de trajet',
        "Ce chauffeur n'a pas encore de trajet actif. Rappelez-le pour qu'il crée son trajet depuis l'app."
      );
    }

    setLoading(true);
    try {
      await bookingAPI.create({
        tripId: driver.tripId,
        seats,
        passengerQuarter: quarter.trim(),
        destinationArea: destArea.trim(),
        hasLuggage,
      });
      Alert.alert('Réservation envoyée', 'Le chauffeur va confirmer votre réservation.');
      onBooked?.();
    } catch (err) {
      Alert.alert('Erreur', err.response?.data?.message || 'Impossible de réserver');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setSeats(1);
    setQuarter('');
    setDestArea('');
    setHasLuggage(false);
    setAgreedHour('');
    setAgreedMinute('');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.handle} />

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.title}>
                {mode === 'after-call' ? 'Réserver après appel' : 'Réserver une place'}
              </Text>
              <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="close" size={24} color={COLORS.textLight} />
              </TouchableOpacity>
            </View>

            {/* Driver info */}
            <View style={styles.driverRow}>
              <Ionicons name="person-circle" size={36} color={COLORS.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.driverName}>
                  {driver.firstName} {driver.lastName}
                </Text>
                {driver.departure && (
                  <Text style={styles.routeSmall}>
                    {driver.departure.address} → {driver.destination?.address}
                  </Text>
                )}
              </View>
            </View>

            {/* Departure time info */}
            <View style={styles.timeCard}>
              {mode === 'direct' && driver.departureTime ? (
                <>
                  <Ionicons name="time" size={18} color={COLORS.accent} />
                  <Text style={styles.timeText}>
                    Départ : {new Date(driver.departureTime).toLocaleString('fr-FR', {
                      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                    })}
                  </Text>
                </>
              ) : mode === 'direct' ? (
                <>
                  <Ionicons name="flash" size={18} color={COLORS.success} />
                  <Text style={[styles.timeText, { color: COLORS.success }]}>Départ immédiat</Text>
                </>
              ) : (
                <>
                  <Ionicons name="call" size={18} color={COLORS.success} />
                  <Text style={[styles.timeText, { color: COLORS.success }]}>
                    Heure convenue par téléphone
                  </Text>
                </>
              )}
            </View>

            {/* Seats selector */}
            <Text style={styles.label}>Nombre de places</Text>
            <View style={styles.seatsRow}>
              {[1, 2, 3, 4].map((n) => (
                <TouchableOpacity
                  key={n}
                  style={[
                    styles.seatBtn,
                    seats === n && styles.seatBtnActive,
                    n > maxSeats && styles.seatBtnDisabled,
                  ]}
                  onPress={() => n <= maxSeats && setSeats(n)}
                  disabled={n > maxSeats}
                >
                  <Text
                    style={[
                      styles.seatBtnText,
                      seats === n && styles.seatBtnTextActive,
                      n > maxSeats && { color: COLORS.border },
                    ]}
                  >
                    {n}
                  </Text>
                </TouchableOpacity>
              ))}
              {hasTrip && <Text style={styles.seatsInfo}>{driver.availableSeats} dispo</Text>}
            </View>

            {/* Quarter */}
            <Input
              label="Votre quartier"
              placeholder="Ex: Médina Fall, HLM..."
              icon="location-outline"
              value={quarter}
              onChangeText={setQuarter}
            />

            {/* Destination area */}
            <Input
              label="Zone de destination"
              placeholder="Ex: Plateau, Parcelles..."
              icon="navigate-outline"
              value={destArea}
              onChangeText={setDestArea}
            />

            {/* Luggage toggle */}
            <TouchableOpacity
              style={styles.luggageRow}
              onPress={() => setHasLuggage(!hasLuggage)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={hasLuggage ? 'checkbox' : 'square-outline'}
                size={22}
                color={hasLuggage ? COLORS.primary : COLORS.textLight}
              />
              <Text style={styles.luggageText}>J'ai des bagages</Text>
            </TouchableOpacity>

            {/* Price summary */}
            {pricePerSeat > 0 && (
              <View style={styles.priceCard}>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>
                    {seats} place{seats > 1 ? 's' : ''} x {pricePerSeat} FCFA
                  </Text>
                  <Text style={styles.priceTotal}>{totalPrice} FCFA</Text>
                </View>
              </View>
            )}

            {/* Book button */}
            <TouchableOpacity
              style={[styles.bookBtn, (loading || !hasTrip) && { opacity: 0.6 }]}
              onPress={handleBook}
              disabled={loading || !hasTrip}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : !hasTrip ? (
                <Text style={styles.bookBtnText}>Pas de trajet actif</Text>
              ) : (
                <Text style={styles.bookBtnText}>
                  {totalPrice > 0 ? `Réserver pour ${totalPrice} FCFA` : 'Réserver'}
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  container: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: SPACING.lg,
    maxHeight: '90%',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: SPACING.md },
  driverName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  routeSmall: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  timeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    padding: SPACING.sm,
    borderRadius: 12,
    marginBottom: SPACING.md,
  },
  timeText: { fontSize: 14, fontWeight: '600', color: COLORS.accent },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  seatsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md },
  seatBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  seatBtnActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '10' },
  seatBtnDisabled: { opacity: 0.3 },
  seatBtnText: { fontSize: 18, fontWeight: '700', color: COLORS.textLight },
  seatBtnTextActive: { color: COLORS.primary },
  seatsInfo: { fontSize: 12, color: COLORS.textLight, marginLeft: 'auto' },
  luggageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  luggageText: { fontSize: 15, color: COLORS.text },
  priceCard: {
    backgroundColor: COLORS.primary + '08',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceLabel: { fontSize: 14, color: COLORS.textLight },
  priceTotal: { fontSize: 22, fontWeight: '900', color: COLORS.primary },
  bookBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  bookBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});
