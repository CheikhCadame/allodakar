import React, { useState, useEffect } from 'react';
import {
  View, Text, Modal, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING } from '../utils/theme';
import { useTheme } from '../context/ThemeContext';
import { bookingAPI } from '../services/api';
import { THIES_QUARTERS, DAKAR_DEPARTMENTS } from '../data/locations';
import { PRICE_PER_SEAT } from '../utils/constants';
import SelectModal from './SelectModal';

// Heures (5h-22h) et minutes
const HOURS = Array.from({ length: 18 }, (_, i) => `${String(i + 5).padStart(2, '0')}h`);
const MINUTES = ['00', '15', '30', '45'];

export default function BookingConfigModal({ visible, driver, mode = 'direct', onClose, onBooked }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [seats, setSeats] = useState(1);
  const [quarter, setQuarter] = useState('');
  const [destArea, setDestArea] = useState('');
  const [hasLuggage, setHasLuggage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [agreedHour, setAgreedHour] = useState('');
  const [agreedMinute, setAgreedMinute] = useState('');
  const [selectedDay, setSelectedDay] = useState('today'); // 'today' | 'tomorrow'

  useEffect(() => {
    if (visible) reset();
  }, [visible]);

  if (!visible || !driver) return null;

  const hasTrip = driver.hasSchedule && driver.tripId;
  const maxSeats = hasTrip ? Math.min(driver.availableSeats, 4) : 4;
  const totalPrice = seats * PRICE_PER_SEAT;
  const needsTimePicker = mode === 'after-call' && !hasTrip;

  // Labels pour aujourd'hui/demain
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const formatDay = (d) => d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const todayLabel = formatDay(today);
  const tomorrowLabel = formatDay(tomorrow);

  const handleBook = async () => {
    if (!quarter) return Alert.alert('Erreur', 'Sélectionnez votre quartier de départ');
    if (!destArea) return Alert.alert('Erreur', 'Sélectionnez votre zone de destination');

    if (needsTimePicker) {
      if (!agreedHour || !agreedMinute) {
        return Alert.alert('Erreur', "Indiquez l'heure de départ convenue");
      }
    }

    setLoading(true);
    try {
      const payload = {
        driverId: driver._id,
        seats,
        passengerQuarter: quarter,
        destinationArea: destArea,
        hasLuggage,
      };

      if (needsTimePicker && agreedHour && agreedMinute) {
        const hourNum = parseInt(agreedHour.replace('h', ''));
        const minNum = parseInt(agreedMinute);
        const baseDate = selectedDay === 'tomorrow' ? tomorrow : today;
        const depTime = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), hourNum, minNum);
        payload.departureTime = depTime.toISOString();
      }

      await bookingAPI.create(payload);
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
    setSelectedDay('today');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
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
                <Ionicons name="close" size={24} color={colors.textLight} />
              </TouchableOpacity>
            </View>

            {/* Driver info */}
            <View style={styles.driverRow}>
              <Ionicons name="person-circle" size={36} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.driverName}>{driver.firstName} {driver.lastName}</Text>
                <Text style={styles.routeSmall}>Thiès → Dakar</Text>
              </View>
            </View>

            {/* Departure time info */}
            <View style={styles.timeCard}>
              {mode === 'direct' && driver.departureTime ? (
                <>
                  <Ionicons name="time" size={18} color={colors.accent} />
                  <Text style={styles.timeText}>
                    Départ : {new Date(driver.departureTime).toLocaleString('fr-FR', {
                      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                    })}
                  </Text>
                </>
              ) : mode === 'after-call' ? (
                <>
                  <Ionicons name="call" size={18} color={colors.success} />
                  <Text style={[styles.timeText, { color: colors.success }]}>
                    Heure convenue par téléphone
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons name="flash" size={18} color={colors.success} />
                  <Text style={[styles.timeText, { color: colors.success }]}>Disponible</Text>
                </>
              )}
            </View>

            {/* Date + Time picker for after-call mode */}
            {needsTimePicker && (
              <View style={styles.timePickerSection}>
                {/* Day selector: Aujourd'hui / Demain */}
                <Text style={styles.label}>Jour de départ</Text>
                <View style={styles.dayRow}>
                  <TouchableOpacity
                    style={[styles.dayBtn, selectedDay === 'today' && styles.dayBtnActive]}
                    onPress={() => setSelectedDay('today')}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name="today-outline"
                      size={16}
                      color={selectedDay === 'today' ? '#FFF' : colors.textLight}
                    />
                    <Text style={[styles.dayBtnText, selectedDay === 'today' && styles.dayBtnTextActive]}>
                      Aujourd'hui
                    </Text>
                    <Text style={[styles.dayBtnDate, selectedDay === 'today' && styles.dayBtnDateActive]}>
                      {todayLabel}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.dayBtn, selectedDay === 'tomorrow' && styles.dayBtnActive]}
                    onPress={() => setSelectedDay('tomorrow')}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name="calendar-outline"
                      size={16}
                      color={selectedDay === 'tomorrow' ? '#FFF' : colors.textLight}
                    />
                    <Text style={[styles.dayBtnText, selectedDay === 'tomorrow' && styles.dayBtnTextActive]}>
                      Demain
                    </Text>
                    <Text style={[styles.dayBtnDate, selectedDay === 'tomorrow' && styles.dayBtnDateActive]}>
                      {tomorrowLabel}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.label}>Heure de départ convenue</Text>
                <View style={styles.timePickerRow}>
                  <View style={{ flex: 1 }}>
                    <SelectModal
                      label="Heure"
                      value={agreedHour}
                      options={HOURS}
                      placeholder="Heure"
                      onSelect={setAgreedHour}
                      icon="time-outline"
                    />
                  </View>
                  <Text style={styles.timeSeparator}>:</Text>
                  <View style={{ flex: 1 }}>
                    <SelectModal
                      label="Minutes"
                      value={agreedMinute}
                      options={MINUTES}
                      placeholder="Min"
                      onSelect={setAgreedMinute}
                      icon="time-outline"
                    />
                  </View>
                </View>
              </View>
            )}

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
                  <Text style={[
                    styles.seatBtnText,
                    seats === n && styles.seatBtnTextActive,
                    n > maxSeats && { color: colors.border },
                  ]}>
                    {n}
                  </Text>
                </TouchableOpacity>
              ))}
              {hasTrip && <Text style={styles.seatsInfo}>{driver.availableSeats} dispo</Text>}
            </View>

            {/* Quarter (Thiès) */}
            <Text style={styles.label}>Quartier de départ (Thiès)</Text>
            <SelectModal
              label="Quartier de départ"
              value={quarter}
              options={THIES_QUARTERS}
              placeholder="Choisir votre quartier..."
              onSelect={setQuarter}
              icon="location-outline"
            />

            {/* Destination (Dakar department) */}
            <Text style={styles.label}>Département d'arrivée (Dakar)</Text>
            <SelectModal
              label="Département d'arrivée"
              value={destArea}
              options={DAKAR_DEPARTMENTS}
              placeholder="Choisir le département..."
              onSelect={setDestArea}
              icon="navigate-outline"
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
                color={hasLuggage ? colors.primary : colors.textLight}
              />
              <Text style={styles.luggageText}>J'ai des bagages</Text>
            </TouchableOpacity>

            {/* Price summary */}
            <View style={styles.priceCard}>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>
                  {seats} place{seats > 1 ? 's' : ''} x {PRICE_PER_SEAT.toLocaleString()} FCFA
                </Text>
                <Text style={styles.priceTotal}>{totalPrice.toLocaleString()} FCFA</Text>
              </View>
            </View>

            {/* Book button */}
            <TouchableOpacity
              style={[styles.bookBtn, loading && { opacity: 0.6 }]}
              onPress={handleBook}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.bookBtnText}>
                  Réserver pour {totalPrice.toLocaleString()} FCFA
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (C) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  container: {
    backgroundColor: C.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: SPACING.lg,
    maxHeight: '90%',
  },
  handle: {
    width: 40, height: 4, backgroundColor: C.border,
    borderRadius: 2, alignSelf: 'center', marginBottom: SPACING.md,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  title: { fontSize: 20, fontWeight: '800', color: C.text },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: SPACING.md },
  driverName: { fontSize: 15, fontWeight: '700', color: C.text },
  routeSmall: { fontSize: 12, color: C.textLight, marginTop: 2 },
  timeCard: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: C.background, padding: SPACING.sm,
    borderRadius: 12, marginBottom: SPACING.md,
  },
  timeText: { fontSize: 14, fontWeight: '600', color: C.accent },
  label: { fontSize: 14, fontWeight: '600', color: C.text, marginBottom: 8, marginTop: 4 },

  // Day selector
  dayRow: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md },
  dayBtn: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: C.border,
    backgroundColor: C.background,
  },
  dayBtnActive: {
    borderColor: C.primary,
    backgroundColor: C.primary,
  },
  dayBtnText: { fontSize: 14, fontWeight: '700', color: C.text },
  dayBtnTextActive: { color: '#FFF' },
  dayBtnDate: { fontSize: 11, color: C.textLight },
  dayBtnDateActive: { color: 'rgba(255,255,255,0.8)' },

  // Time picker
  timePickerSection: { marginBottom: SPACING.sm },
  timePickerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeSeparator: { fontSize: 24, fontWeight: '800', color: C.text, marginBottom: 8 },

  // Seats
  seatsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md },
  seatBtn: {
    width: 48, height: 48, borderRadius: 12,
    borderWidth: 2, borderColor: C.border,
    justifyContent: 'center', alignItems: 'center',
  },
  seatBtnActive: { borderColor: C.primary, backgroundColor: C.primary + '10' },
  seatBtnDisabled: { opacity: 0.3 },
  seatBtnText: { fontSize: 18, fontWeight: '700', color: C.textLight },
  seatBtnTextActive: { color: C.primary },
  seatsInfo: { fontSize: 12, color: C.textLight, marginLeft: 'auto' },

  luggageRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: SPACING.sm, marginBottom: SPACING.sm,
  },
  luggageText: { fontSize: 15, color: C.text },
  priceCard: {
    backgroundColor: C.primary + '08',
    borderRadius: 12, padding: SPACING.md, marginBottom: SPACING.md,
  },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceLabel: { fontSize: 14, color: C.textLight },
  priceTotal: { fontSize: 22, fontWeight: '900', color: C.primary },
  bookBtn: {
    backgroundColor: C.primary, borderRadius: 14, height: 54,
    justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.md,
  },
  bookBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});
