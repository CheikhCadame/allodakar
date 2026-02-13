import React, { useState } from 'react';
import {
  View, Text, Modal, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../utils/theme';
import { tripAPI } from '../services/api';
import Input from './Input';

export default function CreateTripModal({ visible, onClose, onCreated }) {
  const [departure, setDeparture] = useState('');
  const [destination, setDestination] = useState('');
  const [pricePerSeat, setPricePerSeat] = useState('');
  const [totalSeats, setTotalSeats] = useState(4);
  const [isImmediate, setIsImmediate] = useState(true);
  const [departureHour, setDepartureHour] = useState('');
  const [departureMin, setDepartureMin] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!departure.trim()) return Alert.alert('Erreur', 'Indiquez le lieu de départ');
    if (!destination.trim()) return Alert.alert('Erreur', 'Indiquez la destination');
    if (!pricePerSeat || parseInt(pricePerSeat) <= 0) return Alert.alert('Erreur', 'Indiquez un prix par place');

    let departureTime = null;
    if (!isImmediate) {
      const h = parseInt(departureHour);
      const m = parseInt(departureMin) || 0;
      if (isNaN(h) || h < 0 || h > 23) return Alert.alert('Erreur', 'Heure invalide (0-23)');
      const dt = new Date();
      dt.setHours(h, m, 0, 0);
      if (dt <= new Date()) dt.setDate(dt.getDate() + 1);
      departureTime = dt.toISOString();
    }

    setLoading(true);
    try {
      await tripAPI.create({
        departure: {
          address: departure.trim(),
          coordinates: { type: 'Point', coordinates: [-17.4467, 14.6928] }, // Dakar par défaut
        },
        destination: {
          address: destination.trim(),
          coordinates: { type: 'Point', coordinates: [-17.4467, 14.6928] },
        },
        pricePerSeat: parseInt(pricePerSeat),
        totalSeats,
        isImmediate,
        departureTime,
      });
      Alert.alert('Trajet créé', 'Les passagers peuvent maintenant réserver.');
      reset();
      onCreated?.();
    } catch (err) {
      Alert.alert('Erreur', err.response?.data?.message || 'Impossible de créer le trajet');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setDeparture('');
    setDestination('');
    setPricePerSeat('');
    setTotalSeats(4);
    setIsImmediate(true);
    setDepartureHour('');
    setDepartureMin('');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.handle} />

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={styles.header}>
              <Text style={styles.title}>Nouveau trajet</Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color={COLORS.textLight} />
              </TouchableOpacity>
            </View>

            <Input
              label="Lieu de départ"
              placeholder="Ex: Gare routière Thiès"
              icon="radio-button-on-outline"
              value={departure}
              onChangeText={setDeparture}
            />

            <Input
              label="Destination"
              placeholder="Ex: Plateau, Dakar"
              icon="location-outline"
              value={destination}
              onChangeText={setDestination}
            />

            <Input
              label="Prix par place (FCFA)"
              placeholder="1500"
              icon="cash-outline"
              keyboardType="numeric"
              value={pricePerSeat}
              onChangeText={setPricePerSeat}
            />

            {/* Seats selector */}
            <Text style={styles.label}>Nombre de places</Text>
            <View style={styles.seatsRow}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <TouchableOpacity
                  key={n}
                  style={[styles.seatBtn, totalSeats === n && styles.seatBtnActive]}
                  onPress={() => setTotalSeats(n)}
                >
                  <Text style={[styles.seatBtnText, totalSeats === n && styles.seatBtnTextActive]}>
                    {n}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Immediate toggle */}
            <View style={styles.toggleRow}>
              <Ionicons name="flash" size={18} color={isImmediate ? COLORS.success : COLORS.textLight} />
              <Text style={styles.toggleLabel}>Départ immédiat</Text>
              <Switch
                value={isImmediate}
                onValueChange={setIsImmediate}
                trackColor={{ true: COLORS.success + '40', false: COLORS.border }}
                thumbColor={isImmediate ? COLORS.success : COLORS.textLight}
              />
            </View>

            {/* Time picker (si pas immédiat) */}
            {!isImmediate && (
              <View style={styles.timeRow}>
                <Ionicons name="time-outline" size={18} color={COLORS.accent} />
                <Input
                  placeholder="HH"
                  keyboardType="numeric"
                  value={departureHour}
                  onChangeText={(v) => setDepartureHour(v.replace(/\D/g, '').slice(0, 2))}
                  style={styles.timeInput}
                />
                <Text style={styles.timeSep}>:</Text>
                <Input
                  placeholder="MM"
                  keyboardType="numeric"
                  value={departureMin}
                  onChangeText={(v) => setDepartureMin(v.replace(/\D/g, '').slice(0, 2))}
                  style={styles.timeInput}
                />
              </View>
            )}

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitBtn, loading && { opacity: 0.6 }]}
              onPress={handleCreate}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.submitText}>Créer le trajet</Text>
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
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  seatsRow: { flexDirection: 'row', gap: 6, marginBottom: SPACING.md, flexWrap: 'wrap' },
  seatBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  seatBtnActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '10' },
  seatBtnText: { fontSize: 16, fontWeight: '700', color: COLORS.textLight },
  seatBtnTextActive: { color: COLORS.primary },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.background,
    padding: SPACING.sm,
    borderRadius: 12,
  },
  toggleLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.text },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.md,
  },
  timeInput: { width: 60, marginBottom: 0 },
  timeSep: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  submitText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});
