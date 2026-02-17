import React, { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPACING } from '../utils/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import Input from '../components/Input';
import Button from '../components/Button';

export default function RegisterScreen({ navigation }) {
  const { colors } = useTheme();
  const { register } = useAuth();
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const styles = createStyles(colors);

  const set = (key) => (val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleRegister = async () => {
    const { firstName, lastName, phone, password, confirmPassword } = form;
    if (!firstName || !lastName || !phone || !password) return setError('Tous les champs sont requis');
    if (password !== confirmPassword) return setError('Les mots de passe ne correspondent pas');
    if (password.length < 6) return setError('Le mot de passe doit faire au moins 6 caractères');

    setError('');
    setLoading(true);
    try {
      await register({ firstName, lastName, phone, password });
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'inscription");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.logo}>Allo Dakar</Text>
            <Text style={styles.subtitle}>Créer votre compte</Text>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Input label="Prénom" placeholder="Moussa" icon="person-outline" value={form.firstName} onChangeText={set('firstName')} />
          <Input label="Nom" placeholder="Diop" icon="person-outline" value={form.lastName} onChangeText={set('lastName')} />
          <Input label="Téléphone" placeholder="77 123 45 67" icon="call-outline" keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
          <Input label="Mot de passe" placeholder="Min. 6 caractères" icon="lock-closed-outline" secureTextEntry value={form.password} onChangeText={set('password')} />
          <Input label="Confirmer" placeholder="Retapez le mot de passe" icon="lock-closed-outline" secureTextEntry value={form.confirmPassword} onChangeText={set('confirmPassword')} />

          <Button title="S'inscrire" onPress={handleRegister} loading={loading} style={{ marginTop: SPACING.md }} />

          <Button
            title="Déjà un compte ? Se connecter"
            variant="outline"
            onPress={() => navigation.goBack()}
            style={{ marginTop: SPACING.sm }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  scroll: { flexGrow: 1, padding: SPACING.xl, paddingTop: SPACING.lg },
  header: { alignItems: 'center', marginBottom: SPACING.lg },
  logo: { fontSize: 32, fontWeight: '900', color: C.primary },
  subtitle: { fontSize: 16, color: C.textLight, marginTop: 8 },
  error: { color: C.error, textAlign: 'center', marginBottom: SPACING.md, fontSize: 14 },
});
