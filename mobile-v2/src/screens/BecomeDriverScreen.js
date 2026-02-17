import React, { useState } from 'react';
import { View, Text, ScrollView, Alert, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SPACING } from '../utils/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { userAPI, vehicleAPI } from '../services/api';
import Input from '../components/Input';
import Button from '../components/Button';

export default function BecomeDriverScreen({ navigation }) {
  const { colors } = useTheme();
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({ make: '', model: '', plateNumber: '', year: '', color: '' });
  const [loading, setLoading] = useState(false);
  const styles = createStyles(colors);

  const set = (key) => (val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async () => {
    const { make, model, plateNumber } = form;
    if (!make || !model || !plateNumber) {
      return Alert.alert('Erreur', 'Marque, modèle et plaque sont requis');
    }

    setLoading(true);
    try {
      // 1. Become driver
      await userAPI.becomeDriver({ licenseNumber: 'SN-' + Date.now() });
      // 2. Register vehicle
      await vehicleAPI.create({
        make: form.make,
        model: form.model,
        plateNumber: form.plateNumber.toUpperCase(),
        year: form.year ? parseInt(form.year) : undefined,
        color: form.color || undefined,
      });
      await refreshUser();
      Alert.alert('Bienvenue chauffeur !', 'Votre véhicule a été enregistré. Vous pouvez maintenant accepter des trajets.');
      navigation.goBack();
    } catch (err) {
      Alert.alert('Erreur', err.response?.data?.message || 'Impossible de continuer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Ionicons name="arrow-back" size={24} color={colors.text} onPress={() => navigation.goBack()} />
          <Text style={styles.title}>Devenir chauffeur</Text>
        </View>

        <Text style={styles.desc}>
          Renseignez les informations de votre véhicule pour commencer à accepter des trajets.
        </Text>

        <Input label="Marque" placeholder="Toyota" icon="car-outline" value={form.make} onChangeText={set('make')} />
        <Input label="Modèle" placeholder="Corolla" icon="car-sport-outline" value={form.model} onChangeText={set('model')} />
        <Input label="Plaque d'immatriculation" placeholder="DK 1234 AB" icon="document-outline" value={form.plateNumber} onChangeText={set('plateNumber')} autoCapitalize="characters" />
        <Input label="Année (optionnel)" placeholder="2020" icon="calendar-outline" keyboardType="numeric" value={form.year} onChangeText={set('year')} />
        <Input label="Couleur (optionnel)" placeholder="Blanc" icon="color-palette-outline" value={form.color} onChangeText={set('color')} />

        <Button title="Enregistrer mon véhicule" onPress={handleSubmit} loading={loading} style={{ marginTop: SPACING.lg }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  scroll: { padding: SPACING.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: SPACING.lg },
  title: { fontSize: 20, fontWeight: '800', color: C.text },
  desc: { fontSize: 14, color: C.textLight, marginBottom: SPACING.lg, lineHeight: 20 },
});
